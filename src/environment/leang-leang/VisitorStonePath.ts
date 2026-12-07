/** Replaces the Blender-authored boardwalk planks with collision-checked cobbles. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const DEFAULT_MODEL_URL = '/models/VisitorPath.glb?v=stone-path-1';
const GENERATED_ROOT_NAME = 'Jalan_Batu_Visitor';
const OLD_PATH_NAME = /^Papan_(?:Utama|Cabang)_\d+(?:\.\d{3})*$/i;
const LEGACY_PATH_NAME = /^(?:visitor[_\s-]?path|boardwalk)(?:\.\d{3})*(?:[_\s-].*)?$/i;
const GROUND_NAME = /(?:^|_)(?:tanah|ground|terrain|floor|lantai)(?:_|$)/i;
const STONE_COLOR = new THREE.Color('#55524e');

export interface VisitorStonePathOptions {
  /** Scene-local height of the stone undersides. */
  groundY?: number;
  /** Minimum horizontal and vertical separation from surrounding solid meshes. */
  safetyClearance?: number;
  /** Stable seed makes the generated stone arrangement repeatable. */
  seed?: number;
  /** Extra scene branches to check (for example, the rest of the loaded park). */
  collisionRoots?: THREE.Object3D[];
}

export interface VisitorStonePathResult {
  group: THREE.Group;
  walkableMeshes: THREE.Mesh[];
  removedBoardCount: number;
  placedStoneCount: number;
  mainPathEndZ: number;
  branchPathEndX: number;
}

interface ObstacleBounds {
  mesh: THREE.Mesh;
  bounds: THREE.Box3;
}

/** Loads the supplied scene and replaces its old boards at runtime. */
export async function loadVisitorStonePath(
  url = DEFAULT_MODEL_URL,
  options: VisitorStonePathOptions = {},
): Promise<{ scene: THREE.Group; path: VisitorStonePathResult }> {
  const gltf = await new GLTFLoader().loadAsync(url);
  return {
    scene: gltf.scene,
    path: replaceVisitorBoardwalkWithStones(gltf.scene, options),
  };
}

/** Removes legacy visitor-path objects from another already loaded scene root. */
export function removeLegacyVisitorPathMeshes(sceneRoot: THREE.Object3D): number {
  return removeOldPathAndDisposeUnusedResources(sceneRoot, [sceneRoot]);
}

export function isLegacyVisitorPathName(name: string): boolean {
  return (
    OLD_PATH_NAME.test(name) ||
    LEGACY_PATH_NAME.test(name) ||
    name === GENERATED_ROOT_NAME ||
    name.startsWith(`${GENERATED_ROOT_NAME}_`)
  );
}

/** Releases source-scene geometry after its generated path has been detached. */
export function disposeVisitorPathContext(sceneRoot: THREE.Object3D): void {
  disposeObjectResources(sceneRoot);
  sceneRoot.clear();
}

export function disposeVisitorStonePath(path: VisitorStonePathResult): void {
  path.group.parent?.remove(path.group);
  disposeObjectResources(path.group);
  path.group.clear();
}

/**
 * Removes Papan_Utama_* and Papan_Cabang_* objects, then builds the orthogonal
 * stone path in the supplied scene's local coordinates. Solid scene meshes are
 * checked using world-space bounding boxes expanded by the configured margin.
 */
export function replaceVisitorBoardwalkWithStones(
  sceneRoot: THREE.Object3D,
  options: VisitorStonePathOptions = {},
): VisitorStonePathResult {
  const groundY = options.groundY ?? 0.02;
  const clearance = Math.max(0, options.safetyClearance ?? 0.12);
  const random = createSeededRandom(options.seed ?? 0x5eed);
  const roots = uniqueObjects([sceneRoot, ...(options.collisionRoots ?? [])]);
  const removedBoardCount = removeOldPathAndDisposeUnusedResources(sceneRoot, roots);

  sceneRoot.updateWorldMatrix(true, true);
  const obstacles = collectObstacleBounds(roots);
  const group = new THREE.Group();
  group.name = GENERATED_ROOT_NAME;
  group.userData.generatedVisitorPath = true;
  sceneRoot.add(group);

  const walkableMeshes: THREE.Mesh[] = [];
  const occupiedStoneBounds: THREE.Box3[] = [];
  const raycaster = new THREE.Raycaster();
  const stoneMaterial = new THREE.MeshStandardMaterial({
    color: STONE_COLOR,
    roughness: 0.85,
    metalness: 0.05,
    vertexColors: true,
  });
  const pathEndpoints = getClearPathEndpoints(sceneRoot, obstacles, raycaster, groundY, clearance);
  let placedStoneCount = 0;
  let stoneIndex = 0;

  const placeStone = (
    x: number,
    z: number,
    width: number,
    depth: number,
    yaw: number,
  ): void => {
    const height = 0.055 + random() * 0.045;
    const shade = 0.92 + random() * 0.16;
    const geometry = createFlatStoneGeometry(width, depth, height, random, shade);
    const stone = new THREE.Mesh(geometry, stoneMaterial);
    stone.name = `${GENERATED_ROOT_NAME}_${String(++stoneIndex).padStart(3, '0')}`;
    stone.position.set(x, groundY, z);
    stone.rotation.y = yaw;
    stone.castShadow = true;
    stone.receiveShadow = true;
    stone.userData.walkableSurface = true;
    stone.userData.visitorPathStone = true;
    stone.userData.collisionIgnore = true;
    group.add(stone);
    stone.updateWorldMatrix(true, false);

    const bounds = new THREE.Box3().setFromObject(stone);
    const clearanceBounds = bounds.clone().expandByVector(
      new THREE.Vector3(clearance, clearance, clearance),
    );
    const obstacleHit = obstacles.some((obstacle) => clearanceBounds.intersectsBox(obstacle.bounds));
    const stoneHit = occupiedStoneBounds.some((existing) =>
      existing.intersectsBox(bounds.clone().expandByScalar(0.015)),
    );
    if (obstacleHit || stoneHit) {
      group.remove(stone);
      geometry.dispose();
      return;
    }

    stone.userData.collisionBounds = bounds;
    occupiedStoneBounds.push(bounds);
    walkableMeshes.push(stone);
    placedStoneCount++;
  };

  // Main path: straight on Z, from just beyond the entrance threshold.
  const mainLength = 5.1 - pathEndpoints.mainEndZ;
  for (let distance = 0.22; distance <= mainLength - 0.24; distance += 0.48) {
    const z = 5.1 - distance + (random() - 0.5) * 0.045;
    const threeStoneRow = Math.floor(distance / 0.96) % 4 === 2;
    const columns = threeStoneRow ? [-0.55, 0, 0.55] : [-0.405, 0.405];
    for (const columnX of columns) {
      placeStone(
        columnX + (random() - 0.5) * 0.045,
        z,
        threeStoneRow ? 0.47 : 0.68,
        0.39 + random() * 0.07,
        (random() - 0.5) * 0.12,
      );
    }
  }

  // Branch: strict 90-degree turn west (negative X) at Z = -4.35.
  const branchLength = -1.25 - pathEndpoints.branchEndX;
  for (let distance = 0.34; distance <= branchLength - 0.30; distance += 0.5) {
    const x = -1.25 - distance + (random() - 0.5) * 0.045;
    const zRows = Math.floor(distance / 1.0) % 4 === 1
      ? [-4.68, -4.35, -4.02]
      : [-4.63, -4.07];
    for (const z of zRows) {
      placeStone(
        x,
        z + (random() - 0.5) * 0.035,
        0.43 + random() * 0.05,
        zRows.length === 3 ? 0.31 : 0.46,
        (random() - 0.5) * 0.14,
      );
    }
  }

  if (walkableMeshes.length > 0) {
    const acceptedStones = [...walkableMeshes];
    const geometries = acceptedStones.map((stone) => {
      stone.updateMatrix();
      const geometry = stone.geometry;
      geometry.applyMatrix4(stone.matrix);
      return geometry;
    });
    const mergedGeometry = mergeGeometries(geometries, false);
    for (const stone of acceptedStones) {
      group.remove(stone);
      stone.geometry.dispose();
    }
    if (mergedGeometry) {
      mergedGeometry.computeBoundingBox();
      mergedGeometry.computeBoundingSphere();
      const mergedStones = new THREE.Mesh(mergedGeometry, stoneMaterial);
      mergedStones.name = `${GENERATED_ROOT_NAME}_Mesh`;
      mergedStones.castShadow = true;
      mergedStones.receiveShadow = true;
      mergedStones.userData.walkableSurface = true;
      mergedStones.userData.visitorPathStone = true;
      mergedStones.userData.collisionIgnore = true;
      group.add(mergedStones);
      mergedStones.updateWorldMatrix(true, false);
      mergedStones.userData.collisionBounds = new THREE.Box3().setFromObject(mergedStones);
      walkableMeshes.splice(0, walkableMeshes.length, mergedStones);
    } else {
      stoneMaterial.dispose();
      walkableMeshes.length = 0;
    }
  } else {
    stoneMaterial.dispose();
  }

  group.updateWorldMatrix(true, true);
  return {
    group,
    walkableMeshes,
    removedBoardCount,
    placedStoneCount,
    mainPathEndZ: pathEndpoints.mainEndZ,
    branchPathEndX: pathEndpoints.branchEndX,
  };
}

function getClearPathEndpoints(
  sceneRoot: THREE.Object3D,
  obstacles: ObstacleBounds[],
  raycaster: THREE.Raycaster,
  groundY: number,
  clearance: number,
): { mainEndZ: number; branchEndX: number } {
  const clip = (start: THREE.Vector3, end: THREE.Vector3, halfStoneLength: number): THREE.Vector3 => {
    const worldStart = sceneRoot.localToWorld(start.clone());
    worldStart.y = sceneRoot.localToWorld(new THREE.Vector3(start.x, groundY + 0.2, start.z)).y;
    const worldEnd = sceneRoot.localToWorld(end.clone());
    const direction = worldEnd.sub(worldStart);
    const fullLength = direction.length();
    if (fullLength <= 0) return end.clone();
    direction.normalize();
    raycaster.set(worldStart, direction);
    raycaster.near = 0.02;
    raycaster.far = fullLength;
    const hits = raycaster.intersectObjects(obstacles.map((item) => item.mesh), false);
    const hit = hits.find((candidate) => candidate.distance > 0.08);
    if (!hit) return end.clone();
    const safeLength = Math.max(0, hit.distance - clearance - halfStoneLength);
    return start.clone().lerp(end, THREE.MathUtils.clamp(safeLength / fullLength, 0, 1));
  };

  const mainEnd = clip(
    new THREE.Vector3(0, groundY + 0.2, 5.1),
    new THREE.Vector3(0, groundY + 0.2, -5.8),
    0.32,
  );
  const branchEnd = clip(
    new THREE.Vector3(-1.25, groundY + 0.2, -4.35),
    new THREE.Vector3(-9.8, groundY + 0.2, -4.35),
    0.34,
  );
  return { mainEndZ: mainEnd.z, branchEndX: branchEnd.x };
}

function collectObstacleBounds(roots: THREE.Object3D[]): ObstacleBounds[] {
  const seen = new Set<THREE.Mesh>();
  const obstacles: ObstacleBounds[] = [];
  for (const root of roots) {
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || seen.has(mesh) || !mesh.visible || mesh.userData.collisionIgnore) return;
      if (mesh.name === GENERATED_ROOT_NAME || mesh.name.startsWith(`${GENERATED_ROOT_NAME}_`)) return;
      if (OLD_PATH_NAME.test(mesh.name) || GROUND_NAME.test(mesh.name)) return;
      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      const bounds = new THREE.Box3().setFromObject(mesh);
      if (bounds.isEmpty()) return;
      seen.add(mesh);
      obstacles.push({ mesh, bounds });
    });
  }
  return obstacles;
}

function removeOldPathAndDisposeUnusedResources(
  sceneRoot: THREE.Object3D,
  resourceRoots: THREE.Object3D[],
): number {
  const candidates: THREE.Object3D[] = [];
  sceneRoot.traverse((object) => {
    if (isLegacyVisitorPathName(object.name)) candidates.push(object);
  });
  const removalRoots = candidates.filter((object) => !hasMatchingAncestor(object, candidates));
  const removedMeshes = new Set<THREE.Mesh>();
  for (const root of removalRoots) {
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) removedMeshes.add(mesh);
    });
    root.parent?.remove(root);
  }

  const usedGeometries = new Set<THREE.BufferGeometry>();
  const usedMaterials = new Set<THREE.Material>();
  const usedTextures = new Set<THREE.Texture>();
  for (const root of resourceRoots) {
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || removedMeshes.has(mesh)) return;
      usedGeometries.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        usedMaterials.add(material);
        collectMaterialTextures(material, usedTextures);
      }
    });
  }

  const oldGeometries = new Set<THREE.BufferGeometry>();
  const oldMaterials = new Set<THREE.Material>();
  for (const mesh of removedMeshes) {
    oldGeometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      oldMaterials.add(material);
    }
  }
  for (const geometry of oldGeometries) if (!usedGeometries.has(geometry)) geometry.dispose();
  for (const material of oldMaterials) {
    if (usedMaterials.has(material)) continue;
    const textures = new Set<THREE.Texture>();
    collectMaterialTextures(material, textures);
    for (const texture of textures) if (!usedTextures.has(texture)) texture.dispose();
    material.dispose();
  }
  return removedMeshes.size;
}

function collectMaterialTextures(material: THREE.Material, into: Set<THREE.Texture>): void {
  for (const value of Object.values(material)) {
    if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
      into.add(value as THREE.Texture);
    }
  }
}

function disposeObjectResources(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      collectMaterialTextures(material, textures);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const texture of textures) texture.dispose();
}

function hasMatchingAncestor(object: THREE.Object3D, candidates: THREE.Object3D[]): boolean {
  for (let parent = object.parent; parent; parent = parent.parent) {
    if (candidates.includes(parent)) return true;
  }
  return false;
}

function uniqueObjects(objects: THREE.Object3D[]): THREE.Object3D[] {
  return [...new Set(objects)];
}

function createFlatStoneGeometry(
  width: number,
  depth: number,
  height: number,
  random: () => number,
  shade: number,
): THREE.BufferGeometry {
  const sides = 8;
  const positions: number[] = [];
  const indices: number[] = [];
  const radii = Array.from({ length: sides }, () => 0.88 + random() * 0.24);
  for (let ring = 0; ring < 2; ring++) {
    const inset = ring === 0 ? 1 : 0.87;
    const y = ring === 0 ? 0 : height;
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * Math.PI * 2;
      const radius = radii[i] * inset;
      positions.push(
        Math.cos(angle) * width * 0.5 * radius,
        y,
        Math.sin(angle) * depth * 0.5 * radius,
      );
    }
  }
  const topCenter = positions.length / 3;
  positions.push(0, height, 0);
  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    indices.push(i, next, sides + next, i, sides + next, sides + i);
    indices.push(sides + i, sides + next, topCenter);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const colorValues = new Float32Array((topCenter + 1) * 3);
  for (let i = 0; i < colorValues.length; i += 3) {
    colorValues[i] = shade;
    colorValues[i + 1] = shade;
    colorValues[i + 2] = shade;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colorValues, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
