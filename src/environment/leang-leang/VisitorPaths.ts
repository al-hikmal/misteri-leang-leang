/** Visitor route assembled from the supplied Blender-authored path planks. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getSiteGroundHeight } from './SiteTerrain';

const MODEL_URL = '/models/VisitorPath.glb';

const ROUTES: Array<Array<[number, number]>> = [
  // Main spine reaches the inside edge of the existing asphalt road at the
  // entrance, then bends around the large tree at the southern junction.
  [[0, 8], [0, -46], [4.5, -54.5], [4.5, -75]],
  // Connect the main spine to the information-center entrance, then continue
  // directly to the east-facing meeting-room door. The endpoints are derived
  // from the building transforms in SiteLayoutConfig / FacilityBuildings.
  [[0, -26], [-14, -26], [-14, -25], [-14, -58]],
  // Retain the southern visitor loop around the service buildings.
  [[-36, -57], [-13.5, -57]],
  // Keep the western loop clear of the large tree at (-2, -52) by taking
  // its connecting leg around the southern side of the trunk.
  [[-13.5, -54], [-13.5, -54], [4.5, -54], [4.5, -54]],
  // Move the service approach to the open north side of the old path line.
  // Bola Leppangeng is approached at its west side from the entrance spine.
  [[0, -13], [7.4, -13]],
  // The loop joins the existing stone-garden walkway at its north-west mouth.
  [[-36, -57], [-36, -57], [-13, -57]],
  // East-bank branch serves Leang Pettae, Leang Pettakere, and Bola Toana.
  [[16.5, -75], [20, -75], [20, -42], [32, -42]],
  [[16.5, -75], [24, -75], [24, -91], [40, -91], [40, -84]],
  [[24, -91], [24, -100], [26.5, -100]],
  // Continue the visitor route from Bola Toana to the existing deep altar.
  [[26.5, -100], [36, -100], [36, -114], [39, -114]],

  [[-14, -56], [-14, -71], [-15, -70], [3, -75]]
];

interface PlankTemplate {
  geometry: THREE.BufferGeometry;
  material: THREE.Material | THREE.Material[];
  length: number;
}

export class VisitorPaths {
  public readonly group = new THREE.Group();
  public readonly walkableMeshes: THREE.Mesh[] = [];
  public readonly ready: Promise<void>;
  private disposed = false;

  constructor(private readonly onReady?: (walkableMeshes: THREE.Mesh[]) => void) {
    this.group.name = 'VisitorPathsNetwork_GLTF';
    this.ready = this.load();
  }

  private async load(): Promise<void> {
    let source: THREE.Group;
    try {
      source = (await new GLTFLoader().loadAsync(MODEL_URL)).scene;
    } catch (error) {
      console.error(`Gagal memuat jalur pengunjung (${MODEL_URL}).`, error);
      return;
    }
    if (this.disposed) {
      this.disposeTree(source);
      return;
    }

    source.updateMatrixWorld(true);
    const templates: PlankTemplate[] = [];
    source.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh || !/^Papan_Utama_\d+/i.test(mesh.name)) return;
      const geometry = mesh.geometry.clone();
      geometry.applyMatrix4(mesh.matrix);
      geometry.computeBoundingBox();
      const box = geometry.boundingBox;
      if (!box) return;
      const length = box.max.z - box.min.z;
      geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const pbr = material as THREE.MeshStandardMaterial;
        if (pbr.map) pbr.map.colorSpace = THREE.SRGBColorSpace;
      }
      templates.push({ geometry, material: mesh.material, length });
    });

    if (templates.length === 0) {
      this.disposeTree(source);
      console.error(`Model jalur tidak memiliki mesh Papan_Utama: ${MODEL_URL}`);
      return;
    }

    let placed = 0;
    const placeSegment = (start: [number, number], end: [number, number]): void => {
      const dx = end[0] - start[0];
      const dz = end[1] - start[1];
      const length = Math.hypot(dx, dz);
      if (length < 0.01) return;
      const count = Math.max(1, Math.ceil(length / 1.68));
      const spacing = length / count;
      const yaw = Math.atan2(dx, dz);
      for (let i = 0; i < count; i++) {
        const distance = (i + 0.5) * spacing;
        const x = start[0] + (dx / length) * distance;
        const z = start[1] + (dz / length) * distance;
        const template = templates[placed % templates.length];
        const plank = new THREE.Mesh(template.geometry, template.material);
        plank.name = `VisitorPath_Plank_${String(++placed).padStart(3, '0')}`;
        plank.position.set(x, getSiteGroundHeight(x, z) + 0.025, z);
        plank.rotation.y = yaw;
        plank.scale.z = spacing / template.length;
        plank.castShadow = true;
        plank.receiveShadow = true;
        plank.userData.walkableSurface = true;
        plank.userData.collisionIgnore = true;
        this.group.add(plank);
        plank.updateWorldMatrix(true, false);
        plank.userData.collisionBounds = new THREE.Box3().setFromObject(plank);
        this.walkableMeshes.push(plank);
      }
    };

    for (const route of ROUTES) {
      for (let i = 0; i < route.length - 1; i++) placeSegment(route[i], route[i + 1]);
    }

    source.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh) mesh.geometry.dispose();
    });
    source.clear();
    if (!this.disposed) this.onReady?.(this.walkableMeshes);
  }

  public dispose(): void {
    this.disposed = true;
    this.group.parent?.remove(this.group);
    this.disposeTree(this.group);
    this.walkableMeshes.length = 0;
  }

  private disposeTree(root: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) textures.add(value as THREE.Texture);
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    root.clear();
  }
}
