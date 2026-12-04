import { PETTA_KERE_STAIR_PATH } from '../environment/leang-leang/SiteLayoutConfig';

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
  bounds: WorldBounds;
  getGroundHeight: (x: number, z: number) => number;
}

export interface Vec2XZ {
  x: number;
  z: number;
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
  world: Pick<CollisionWorld, 'aabbs' | 'cylinders' | 'bounds'>,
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
        if (box.minY !== undefined && playerY + 1.65 <= box.minY) continue;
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
        if (cyl.minY !== undefined && playerY + 1.65 <= cyl.minY) continue;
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
  // Eastern karst foothill rises behind X > 38 (leaving Leang Pettae at X=31.5 level)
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

  return baseHeight + gentleLawn + riverDip;
}

/**
 * Deterministic walkable ground elevation profile for Level 1 (Taman Arkeologi Leang-Leang).
 * Includes the arched wooden footbridge, Leang Petta Kere 15m cliff staircase & terrace,
 * Leang Pettae rocky terrace, and full river corridor.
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

  // Follow the exact three-flight switchback centerline used by the visible stairs.
  let nearestStairDistance = Infinity;
  let stairElevation = 0;
  for (let i = 0; i < PETTA_KERE_STAIR_PATH.length - 1; i++) {
    const [x1, y1, z1] = PETTA_KERE_STAIR_PATH[i];
    const [x2, y2, z2] = PETTA_KERE_STAIR_PATH[i + 1];
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 0 ? clampToRange(((x - x1) * dx + (z - z1) * dz) / lenSq, 0, 1) : 0;
    const nearestX = x1 + dx * t;
    const nearestZ = z1 + dz * t;
    const distance = Math.hypot(x - nearestX, z - nearestZ);
    if (distance < nearestStairDistance) {
      nearestStairDistance = distance;
      stairElevation = y1 + (y2 - y1) * t;
    }
  }
  if (nearestStairDistance <= 1.25) return stairElevation;

  // Leang Petta Kere cliff terrace & grotto interior floor (~14.8m elevation)
  if (x > 39.0 && x <= 46.5 && z >= -87.8 && z <= -80.2) {
    return 14.8;
  }

  // Leang Pettae front terrace & cave floor at ground level
  if (Math.hypot(x - 31.5, z + 40.0) < 6.0) {
    return 0.25;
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
