/** Loads the authored Bola Toana model and exposes its walkable and solid meshes. */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FacilityConfig } from './SiteLayoutConfig';

const MODEL_URL = '/models/BolaToana.glb';
const WALKABLE_NODE_NAMES = new Set([
  'Lantai_Utama',
  'Lantai_Serambi',
  'Tangga_Kayu_Utama',
]);

export class BolaToana {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly walkableMeshes: THREE.Mesh[] = [];
  public readonly ready: Promise<void>;

  private disposed = false;
  private loadedScene: THREE.Group | null = null;

  constructor(
    config: FacilityConfig,
    onModelReady: (obstacles: THREE.Object3D[], walkableMeshes: THREE.Mesh[]) => void,
  ) {
    this.group.name = 'BolaToana_FacilityE_GLTF';
    // Keep the same world transform as the former procedural facility.
    this.group.position.set(config.position[0], config.position[1], config.position[2]);
    this.group.rotation.set(config.rotation[0], config.rotation[1], config.rotation[2]);
    this.group.scale.set(config.scale[0], config.scale[1], config.scale[2]);
    this.ready = this.load(onModelReady);
  }

  private async load(
    onModelReady: (obstacles: THREE.Object3D[], walkableMeshes: THREE.Mesh[]) => void,
  ): Promise<void> {
    let model: THREE.Group;
    try {
      model = (await new GLTFLoader().loadAsync(MODEL_URL)).scene;
    } catch (error) {
      console.error(`Gagal memuat model Bola Toana (${MODEL_URL}).`, error);
      return;
    }

    if (this.disposed) {
      this.disposeSceneResources(model);
      return;
    }

    model.name = 'BolaToana_GLTF_Root';
    this.group.add(model);
    this.loadedScene = model;
    this.group.updateMatrixWorld(true);

    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;

      mesh.castShadow = true;
      mesh.receiveShadow = true;
      // GLTFLoader already creates the authored PBR materials; leave their
      // base colors, roughness, and material assignments untouched.
      const name = mesh.name.replace(/\.\d{3}$/, '');
      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);

      if (WALKABLE_NODE_NAMES.has(name)) {
        mesh.userData.walkableSurface = true;
        this.walkableMeshes.push(mesh);
      } else {
        this.obstacleMeshes.push(mesh);
      }
    });

    onModelReady(this.obstacleMeshes, this.walkableMeshes);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.loadedScene) this.disposeSceneResources(this.loadedScene);
    this.loadedScene = null;
  }

  private disposeSceneResources(scene: THREE.Object3D): void {
    const disposedMaterials = new Set<THREE.Material>();
    const disposedTextures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;

      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (disposedMaterials.has(material)) continue;
        disposedMaterials.add(material);

        const pbr = material as THREE.MeshStandardMaterial;
        for (const texture of [
          pbr.map,
          pbr.emissiveMap,
          pbr.normalMap,
          pbr.roughnessMap,
          pbr.metalnessMap,
          pbr.aoMap,
          pbr.lightMap,
          pbr.bumpMap,
          pbr.displacementMap,
          pbr.alphaMap,
          pbr.envMap,
        ]) {
          if (texture && !disposedTextures.has(texture)) {
            disposedTextures.add(texture);
            texture.dispose();
          }
        }
        material.dispose();
      }

      mesh.geometry.dispose();
    });
  }
}
