import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AABBCollider } from '../../player/Collision';
import type { FacilityConfig } from './SiteLayoutConfig';

const MODEL_URL = '/models/BolaLeppangeng.glb';
const WALKABLE_NODE_NAMES = new Set(['SM_Lantai', 'SM_Tangga_Bordes']);
export class BolaLeppangengGLB {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly walkableMeshes: THREE.Mesh[] = [];
  public readonly ready: Promise<void>;

  private disposed = false;
  private loadedScene: THREE.Group | null = null;

  constructor(
    config: FacilityConfig,
    groundHeight: number,
    onModelReady: (obstacles: THREE.Object3D[], colliders: AABBCollider[]) => void,
  ) {
    this.group.name = 'BolaLeppangeng_FacilityA_GLTF';
    this.group.position.set(config.position[0], groundHeight, config.position[2]);
    this.group.rotation.set(config.rotation[0], config.rotation[1], config.rotation[2]);
    this.group.scale.set(config.scale[0], config.scale[1], config.scale[2]);
    this.ready = this.load(onModelReady);
  }

  private async load(
    onModelReady: (obstacles: THREE.Object3D[], colliders: AABBCollider[]) => void,
  ): Promise<void> {
    try {
      const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
      const model = gltf.scene;

      if (this.disposed) {
        this.disposeSceneResources(model, true);
        return;
      }

      model.name = 'BolaLeppangeng_GLTF_Root';
      this.group.add(model);
      this.group.updateMatrixWorld(true);
      this.loadedScene = model;

      const colliders: AABBCollider[] = [];
      model.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;

        const meshName = mesh.name.replace(/\.\d{3}$/, '');
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.disposeMaterial = true;
        this.setPbrColorSpace(mesh.material);
        mesh.updateWorldMatrix(true, false);
        mesh.geometry.computeBoundingBox();
        mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);

        if (WALKABLE_NODE_NAMES.has(meshName)) {
          this.walkableMeshes.push(mesh);
          mesh.userData.walkableSurface = true;
        } else {
          // Keep every non-walkable GLB mesh physically solid, including
          // smaller opening frames and unnamed child parts.
          this.obstacleMeshes.push(mesh);
        }

        // Keep collision tied to the actual wall mesh bounds, not the old
        // hand-built building dimensions. Floors and stairs stay walkable.
        if (meshName === 'SM_Dinding_Papan') {
          const bounds = new THREE.Box3().setFromObject(mesh);
          if (!bounds.isEmpty()) {
            colliders.push({
              id: 'col_bola_leppangeng_SM_Dinding_Papan',
              minX: bounds.min.x,
              maxX: bounds.max.x,
              minZ: bounds.min.z,
              maxZ: bounds.max.z,
              minY: bounds.min.y,
              maxY: bounds.max.y,
            });
          }
        }
      });

      onModelReady(this.obstacleMeshes, colliders);
    } catch (error) {
      console.error(`Gagal memuat model Bola Leppangeng dari ${MODEL_URL}.`, error);
    }
  }

  private setPbrColorSpace(materialOrMaterials: THREE.Material | THREE.Material[]): void {
    const materials = Array.isArray(materialOrMaterials) ? materialOrMaterials : [materialOrMaterials];
    for (const material of materials) {
      const pbr = material as THREE.MeshStandardMaterial;
      if (pbr.map) pbr.map.colorSpace = THREE.SRGBColorSpace;
      if (pbr.emissiveMap) pbr.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      material.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.loadedScene) this.disposeSceneResources(this.loadedScene, false);
    this.loadedScene = null;
  }

  private disposeSceneResources(scene: THREE.Object3D, disposeMaterials: boolean): void {
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const pbr = material as THREE.MeshStandardMaterial;
        pbr.map?.dispose();
        pbr.emissiveMap?.dispose();
        pbr.normalMap?.dispose();
        pbr.roughnessMap?.dispose();
        pbr.metalnessMap?.dispose();
        if (disposeMaterials) material.dispose();
      }
      mesh.geometry.dispose();
    });
  }
}
