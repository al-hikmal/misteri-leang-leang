import * as THREE from 'three';
import { SITE_FACILITIES } from '../environment/leang-leang/SiteLayoutConfig';

export interface AABBCollider {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  minY?: number;
  maxY?: number;
}

export interface CylinderCollider {
  id: string;
  x: number;
  z: number;
  radius: number;
  minY?: number;
  maxY?: number;
}

export interface WorldBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CollisionWorld {
  aabbs: AABBCollider[];
  cylinders: CylinderCollider[];
  meshObstacles?: THREE.Object3D[];
  walkableMeshes?: THREE.Object3D[];
  bounds: WorldBounds;
  getGroundHeight: (x: number, z: number, currentY?: number) => number;
}

export interface Vec2XZ {
  x: number;
  z: number;
}

/** Character asset height in world units (feet at y=0, head at y~=1.90). */
export const PLAYER_COLLIDER_HEIGHT = 1.9;

export interface StairMeshGroups {
  walkableMeshes: THREE.Mesh[];
  obstacleMeshes: THREE.Mesh[];
}

const meshCollisionRaycaster = new THREE.Raycaster();
const horizontalCollisionDirections = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
});

// Local-space bounds of Lantai_Dalam_Gua in public/models/LeangPettae.glb.
// The terrain mask applies the configured facility transform before evaluating
// this footprint, so it stays aligned with the cave's authored world rotation.
const PETTAE_FLOOR_LOCAL_BOUNDS = {
  minX: -4.9,
  maxX: 4.9,
  minZ: -24.6,
  maxZ: -3.5,
};
const PETTAE_FLOOR_FALLOFF = 4.0;
const PETTAE_ENTRY_LOCAL_BOUNDS = {
  minX: -2.8,
  maxX: 2.8,
  minZ: -3.5,
  maxZ: 6.0,
};
const PETTAE_ENTRY_FALLOFF = 2.2;

function smoothStep01(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function distanceToLocalRect(
  x: number,
  z: number,
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
): number {
  const dx = Math.max(bounds.minX - x, 0, x - bounds.maxX);
  const dz = Math.max(bounds.minZ - z, 0, z - bounds.maxZ);
  return Math.hypot(dx, dz);
}

/** Depresses the cave floor and blends an even access path back into the lawn. */
function applyLeangPettaeTerrainMask(x: number, z: number, terrainY: number): number {
  const config = SITE_FACILITIES.leangPettae;
  const dx = x - config.position[0];
  const dz = z - config.position[2];
  const cosY = Math.cos(config.rotation[1]);
  const sinY = Math.sin(config.rotation[1]);
  const localX = (cosY * dx - sinY * dz) / config.scale[0];
  const localZ = (sinY * dx + cosY * dz) / config.scale[2];

  const caveDistance = distanceToLocalRect(localX, localZ, PETTAE_FLOOR_LOCAL_BOUNDS);
  const caveWeight = 1 - smoothStep01(caveDistance / PETTAE_FLOOR_FALLOFF);
  const caveFloorY = config.position[1] - 0.5 * config.scale[1];
  let maskedY = THREE.MathUtils.lerp(terrainY, caveFloorY, caveWeight);

  const entryDistance = distanceToLocalRect(localX, localZ, PETTAE_ENTRY_LOCAL_BOUNDS);
  const entryWeight = 1 - smoothStep01(entryDistance / PETTAE_ENTRY_FALLOFF);
  const entryProgress = smoothStep01(
    (localZ - PETTAE_ENTRY_LOCAL_BOUNDS.minZ) /
      (PETTAE_ENTRY_LOCAL_BOUNDS.maxZ - PETTAE_ENTRY_LOCAL_BOUNDS.minZ),
  );
  const entryTargetY = caveFloorY * (1 - entryProgress) + config.position[1] * entryProgress;
  maskedY = THREE.MathUtils.lerp(maskedY, entryTargetY, entryWeight);

  return maskedY;
}

/** Collects solid meshes from selected scene branches and caches final world bounds. */
export function registerCollisionMeshes(
  roots: THREE.Object3D[],
  excludedMeshes: ReadonlySet<THREE.Object3D> = new Set(),
): THREE.Mesh[] {
  const registered = new Set<THREE.Mesh>();
  for (const root of roots) {
    root.updateMatrixWorld(true);
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || excludedMeshes.has(mesh)) return;
      if (mesh.userData.collisionIgnore || mesh.userData.walkableSurface) return;
      if (Array.isArray(mesh.material) ? mesh.material.every((material) => !material.visible) : !mesh.material.visible) return;

      for (let parent = mesh.parent; parent; parent = parent.parent) {
        if (parent.userData.dynamicCollisionBounds) {
          mesh.userData.dynamicCollisionBounds = true;
          break;
        }
      }

      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
      const bounds = new THREE.Box3().setFromObject(mesh);
      if (bounds.isEmpty()) return;

      mesh.userData.collisionBounds = bounds;
      mesh.userData.playerCollision = true;
      registered.add(mesh);
    });
  }
  return [...registered];
}

/**
 * Resolves circle-vs-AABB and circle-vs-cylinder horizontal collisions
 * iteratively so the player slides cleanly along walls and rocks without
 * tunneling or getting stuck. Supports optional vertical height filtering via playerY.
 */
export function resolvePlayerCollision(
  x: number,
  z: number,
  radius: number,
  world: Pick<CollisionWorld, 'aabbs' | 'cylinders' | 'bounds' | 'meshObstacles'>,
  playerY?: number,
): Vec2XZ {
  let px = x;
  let pz = z;

  // Two relaxation passes handle corner contacts smoothly.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < world.aabbs.length; i++) {
      const box = world.aabbs[i];
      if (playerY !== undefined) {
        if (box.maxY !== undefined && playerY >= box.maxY) continue;
        if (box.minY !== undefined && playerY + PLAYER_COLLIDER_HEIGHT <= box.minY) continue;
      }

      const closestX = Math.max(box.minX, Math.min(px, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(pz, box.maxZ));

      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          // Player center is inside the AABB: push out along nearest face.
          const leftPen = Math.abs(px - box.minX);
          const rightPen = Math.abs(box.maxX - px);
          const topPen = Math.abs(pz - box.minZ);
          const bottomPen = Math.abs(box.maxZ - pz);
          const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

          if (minPen === leftPen) px = box.minX - radius;
          else if (minPen === rightPen) px = box.maxX + radius;
          else if (minPen === topPen) pz = box.minZ - radius;
          else pz = box.maxZ + radius;
        }
      }
    }

    for (let i = 0; i < world.cylinders.length; i++) {
      const cyl = world.cylinders[i];
      if (playerY !== undefined) {
        if (cyl.maxY !== undefined && playerY >= cyl.maxY) continue;
        if (cyl.minY !== undefined && playerY + PLAYER_COLLIDER_HEIGHT <= cyl.minY) continue;
      }

      const dx = px - cyl.x;
      const dz = pz - cyl.z;
      const minDist = radius + cyl.radius;
      const distSq = dx * dx + dz * dz;

      if (distSq < minDist * minDist) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = minDist - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          px += minDist;
        }
      }
    }

    if (playerY !== undefined && world.meshObstacles?.length) {
      // Sweep short horizontal rays around the capsule at torso and shoulder
      // height. Ray hits use the real GLB triangles, so stair treads stay open
      // while railings, sign panels, and cave walls block movement.
      const heights = [0.25, 0.65, 1.1, 1.55, PLAYER_COLLIDER_HEIGHT - 0.1];
      const rayOrigin = new THREE.Vector3();
      const horizontalCandidates = world.meshObstacles.filter((mesh) => {
        let bounds = mesh.userData.collisionBounds as THREE.Box3 | undefined;
        if (mesh.userData.dynamicCollisionBounds) {
          mesh.updateWorldMatrix(true, false);
          if (bounds) bounds.setFromObject(mesh);
          else {
            bounds = new THREE.Box3().setFromObject(mesh);
            mesh.userData.collisionBounds = bounds;
          }
        }
        return (
          !bounds ||
          (bounds.max.x >= px - radius &&
            bounds.min.x <= px + radius &&
            bounds.max.z >= pz - radius &&
            bounds.min.z <= pz + radius)
        );
      });
      for (const height of heights) {
        const nearbyMeshes = horizontalCandidates.filter((mesh) => {
          const bounds = mesh.userData.collisionBounds as THREE.Box3 | undefined;
          return (
            !bounds ||
            (bounds.max.y >= playerY + height - 0.08 && bounds.min.y <= playerY + height + 0.08)
          );
        });
        if (nearbyMeshes.length === 0) continue;
        for (const direction of horizontalCollisionDirections) {
          rayOrigin.set(px, playerY + height, pz);
          meshCollisionRaycaster.set(rayOrigin, direction);
          meshCollisionRaycaster.near = 0.015;
          meshCollisionRaycaster.far = radius + 0.06;
          const hit = meshCollisionRaycaster.intersectObjects(nearbyMeshes, true)[0];
          if (!hit) continue;

          const push = radius + 0.015 - hit.distance;
          px -= direction.x * push;
          pz -= direction.z * push;
        }
      }
    }

    px = clampToRange(px, world.bounds.minX + radius, world.bounds.maxX - radius);
    pz = clampToRange(pz, world.bounds.minZ + radius, world.bounds.maxZ - radius);
  }

  return { x: px, z: pz };
}

export function clampToRange(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

const RIVER_POINTS: ReadonlyArray<[number, number]> = [
  [16.0, -145.0],
  [13.0, -115.0],
  [11.0, -95.0],
  [10.5, -75.0],
  [12.5, -52.0],
  [18.0, -30.0],
  [26.5, -10.0],
  [33.0, 12.0],
  [38.0, 38.0],
];

/**
 * Shared terrain-only ground height (without bridge or cliff stairs) used by both
 * SiteTerrain mesh generation and player ground collision.
 */
export function computeLeangLeangTerrainHeight(x: number, z: number): number {
  // Keep main entrance driveway & central plaza cleanly level
  if (Math.abs(x) <= 7.0 && z >= -18 && z <= 32) {
    return 0;
  }

  // Distance to meandering river centerline
  let minDistToRiver = 999;
  for (let i = 0; i < RIVER_POINTS.length - 1; i++) {
    const [x1, z1] = RIVER_POINTS[i];
    const [x2, z2] = RIVER_POINTS[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const segLenSq = dx * dx + dz * dz;
    const t = clampToRange(((x - x1) * dx + (z - z1) * dz) / segLenSq, 0, 1);
    const dist = Math.hypot(x - (x1 + t * dx), z - (z1 + t * dz));
    if (dist < minDistToRiver) minDistToRiver = dist;
  }

  let riverDip = 0;
  const riverHalfWidth = 3.8;
  const bankWidth = 2.4;
  if (minDistToRiver < riverHalfWidth) {
    riverDip = -1.35;
  } else if (minDistToRiver < riverHalfWidth + bankWidth) {
    const factor = (minDistToRiver - riverHalfWidth) / bankWidth;
    riverDip = -1.35 * (1 - factor);
  }

  // Keep building & cave footprints flat so foundations sit seamlessly on ground
  let baseHeight = 0;
  // Eastern karst foothill rises behind the Leang Pettae terrace.
  if (x > 38) {
    baseHeight += Math.min(18, (x - 38) * 0.55);
  }
  // Northern karst foothill rises behind Z < -122
  if (z < -122) {
    baseHeight += Math.min(15, (-122 - z) * 0.4);
  }

  const gentleLawn =
    (Math.sin(x * 0.08) * Math.cos(z * 0.07) * 0.1 +
      Math.sin(x * 0.03 + z * 0.04) * 0.06) *
    clampToRange((Math.hypot(x, z) - 6) / 10, 0, 1);

  const naturalHeight = baseHeight + gentleLawn + riverDip;

  // Flat access terrace beneath the Leang Petta Kere stair flight. Its center
  // matches the natural eastern foothill height, and the edges blend back into
  // the karst slope so the stair base does not start on a hillside.
  const terraceY = 1.68;
  const terraceX = clampToRange(x, 31, 42);
  const distanceToAccessStrip = Math.hypot(x - terraceX, z + 84);
  if (distanceToAccessStrip <= 5.0) {
    return applyLeangPettaeTerrainMask(x, z, terraceY);
  }
  if (distanceToAccessStrip < 8.0) {
    const t = (distanceToAccessStrip - 5.0) / 3.0;
    const smooth = t * t * (3 - 2 * t);
    return applyLeangPettaeTerrainMask(
      x,
      z,
      THREE.MathUtils.lerp(terraceY, naturalHeight, smooth),
    );
  }

  return applyLeangPettaeTerrainMask(x, z, naturalHeight);
}

/**
 * Deterministic walkable ground elevation profile for Level 1 (Taman Arkeologi Leang-Leang).
 * Includes the arched wooden footbridge, Leang Pettae rocky terrace, and river corridor.
 * The Petta Kere GLB walkable meshes supply its stair and cave-floor elevations at runtime.
 */
export function computeLevel1GroundHeight(x: number, z: number): number {
  // Flat compacted gravel footpath along x ≈ 0 near gate
  const trailCenterX = Math.sin(z * 0.08) * 1.4;
  if (Math.abs(x - trailCenterX) < 2.8 && z > -18 && z < 32) {
    return 0;
  }

  // Arched wooden footbridge spanning X: 4.5..16.5 at Z ≈ -75
  if (x >= 4.2 && x <= 16.8 && z >= -76.6 && z <= -73.4) {
    const u = clampToRange((x - 4.5) / 12.0, 0, 1);
    return 0.12 + Math.sin(u * Math.PI) * 0.85;
  }

  // Leang Pettae front terrace & cave floor follow its configured layout.
  const pettaePosition = SITE_FACILITIES.leangPettae.position;
  if (Math.hypot(x - pettaePosition[0], z - pettaePosition[2]) < 6.0) {
    return applyLeangPettaeTerrainMask(x, z, 0.25);
  }

  return computeLeangLeangTerrainHeight(x, z);
}

export function computeLevel2GroundHeight(x: number, z: number): number {
  const trailCenterX = Math.sin(z * 0.09) * 3.2;
  const distFromTrail = Math.abs(x - trailCenterX);
  if (distFromTrail < 2.6) {
    return 0.05 * Math.sin(z * 0.15);
  }
  const blend = clampToRange((distFromTrail - 2.6) / 5.5, 0, 1);
  // Left side drops slightly toward terraced rice paddies, right side rises to karst ridge
  const terrace = x < -7 ? -0.35 : Math.sin(x * 0.12) * Math.cos(z * 0.1) * 0.5;
  return terrace * blend;
}

/**
 * Deterministic ground elevation profile for Level 3 (The Lost Archive subterranean sanctum):
 * - Central stepped Sanctum dais around (0, -2.5)
 * - Slightly raised northern Challenge terrace (z < -12.5)
 * - Western Hidden Route corridor (x < -12.5)
 */
export function computeLevel3GroundHeight(x: number, z: number): number {
  // Raised central Sanctum Altar dais
  const daisDist = Math.hypot(x, z + 2.5);
  if (daisDist < 3.6) {
    return 0.28;
  }
  if (daisDist < 4.7) {
    const t = 1 - (daisDist - 3.6) / 1.1;
    return 0.28 * t;
  }

  // Raised North Challenge Terrace
  if (z < -12.5 && Math.abs(x) < 7.5) {
    const ramp = clampToRange((-12.5 - z) / 2.0, 0, 1);
    return 0.24 * ramp;
  }

  // Western Hidden Route floor slightly recessed
  if (x < -12.5) {
    const blend = clampToRange((-12.5 - x) / 2.2, 0, 1);
    return -0.06 * blend;
  }

  return 0;
}

/**
 * Menyaring node dari model glTF Tangga Leang Pettakere menjadi
 * permukaan yang bisa dipijak (walkable) dan penghalang fisik (obstacles),
 * sekaligus menghitung world-space collisionBounds untuk optimasi raycasting.
 */
export function categorizeStairGltfNodes(root: THREE.Object3D): StairMeshGroups {
  const walkableMeshes: THREE.Mesh[] = [];
  const obstacleMeshes: THREE.Mesh[] = [];

  // Pola nama node glTF yang berfungsi sebagai lantai / pijakan
  const walkablePatterns = [
    /^Anak_Tangga_/i,
    /^Lantai_Platform_/i,
    /^Pelat_Lantai_Mulut_Gua$/i,
    /^Lantai_Gua_Segmen_/i,
  ];

  // Pola nama node glTF yang berfungsi sebagai penghalang tumbukan
  const obstaclePatterns = [
    /^Railing_/i,
    /^Tiang_Utama_/i,
    /^Balok_Horizontal_/i,
    /^Bracing_Diagonal_/i,
    /^Papan_Nama_/i,
    /^Tiang_U_/i,
    /^Papan_Biru/i,
  ];

  root.updateMatrixWorld(true);

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;

    // Hitung bounding box & bounding sphere lokal serta world-space collisionBounds
    child.geometry.computeBoundingBox();
    child.geometry.computeBoundingSphere();

    const worldBounds = new THREE.Box3().setFromObject(child);
    child.userData.collisionBounds = worldBounds;

    // Cek nama node itu sendiri maupun parent group-nya (misal: Papan_Nama_Leang_Pettakere)
    const nodeName = child.name;
    const parentName = child.parent?.name ?? '';

    const isWalkable = walkablePatterns.some(
      (regex) => regex.test(nodeName) || regex.test(parentName),
    );

    if (isWalkable) {
      walkableMeshes.push(child);
      return;
    }

    const isObstacle = obstaclePatterns.some(
      (regex) => regex.test(nodeName) || regex.test(parentName),
    );

    if (isObstacle || !child.userData.collisionIgnore) {
      obstacleMeshes.push(child);
    }
  });

  return { walkableMeshes, obstacleMeshes };
}

const downRaycaster = new THREE.Raycaster();
const downOrigin = new THREE.Vector3();
const downDirection = new THREE.Vector3(0, -1, 0);

/**
 * Menghitung ketinggian permukaan tertinggi di bawah posisi pemain,
 * menggabungkan kontur tanah level dengan anak tangga / platform glTF.
 */
export function resolveEffectiveGroundHeight(
  x: number,
  z: number,
  currentPlayerY: number,
  baseGroundY: number,
  walkableMeshes?: THREE.Object3D[],
  maxStepUp: number = 0.48,
): number {
  let highestY = baseGroundY;

  if (!walkableMeshes || walkableMeshes.length === 0) {
    return highestY;
  }

  // Filter cepat berdasarkan world-space bounds di sumbu XZ
  const nearbyWalkables = walkableMeshes.filter((mesh) => {
    const bounds = mesh.userData.collisionBounds as THREE.Box3 | undefined;
    if (!bounds) return true;
    return (
      bounds.max.x >= x - 0.1 &&
      bounds.min.x <= x + 0.1 &&
      bounds.max.z >= z - 0.1 &&
      bounds.min.z <= z + 0.1
    );
  });

  if (nearbyWalkables.length === 0) {
    return highestY;
  }

  // Tembakkan sinar dari atas pinggang pemain ke bawah agar tidak menembus lantai platform atas
  const rayStartY = currentPlayerY + maxStepUp + 0.2;
  downOrigin.set(x, rayStartY, z);

  downRaycaster.set(downOrigin, downDirection);
  downRaycaster.near = 0;
  downRaycaster.far = rayStartY - baseGroundY + 1.0;

  const hits = downRaycaster.intersectObjects(nearbyWalkables, false);

  for (let i = 0; i < hits.length; i++) {
    const hitY = hits[i].point.y;
    // Hanya izinkan naik jika selisih tinggi masih dalam batas langkah wajar (maxStepUp)
    if (hitY <= currentPlayerY + maxStepUp && hitY > highestY) {
      highestY = hitY;
    }
  }

  return highestY;
}
