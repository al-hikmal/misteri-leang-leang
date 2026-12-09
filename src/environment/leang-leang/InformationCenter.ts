import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AABBCollider } from '../../player/Collision';
import type { FacilityConfig } from './SiteLayoutConfig';

const MODEL_URL = '/models/PusatInformasiLeang-Leang.glb';
const WALKABLE_NODE_PATTERNS = [/^SM_Dek_Panggung$/i, /^SM_Tangga_Anak$/i];

/** Loads the Pusat Informasi model and exposes its walkable and blocking meshes. */
export class InformationCenter {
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
    this.group.name = 'InformationCenter_FacilityB_GLTF';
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

      model.name = 'InformationCenter_GLTF_Root';
      this.group.add(model);
      this.group.updateMatrixWorld(true);
      this.loadedScene = model;

      const colliders: AABBCollider[] = [];
      const removedMeshes: THREE.Mesh[] = [];
      model.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;

        const meshName = mesh.name.replace(/\.\d{3}$/, '');
        // These two authored meshes occupy the marked Gambar 7 area: the
        // curved low planter/basin and its broad connecting footpath. The
        // replacement approach is routed with the shared VisitorPath GLB.
        if (meshName === 'SM_Planter_Melengkung' || meshName === 'SM_Jalan_Setapak') {
          mesh.userData.collisionIgnore = true;
          mesh.userData.playerCollision = false;
          removedMeshes.push(mesh);
          return;
        }
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.disposeMaterial = true;
        this.setPbrColorSpace(mesh.material);
        mesh.updateWorldMatrix(true, false);
        mesh.geometry.computeBoundingBox();
        mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);

        const isWalkable = WALKABLE_NODE_PATTERNS.some((pattern) => pattern.test(meshName));
        if (isWalkable) {
          this.walkableMeshes.push(mesh);
          mesh.userData.walkableSurface = true;
        } else {
          this.obstacleMeshes.push(mesh);
        }
        if (!isWalkable) {
          const bounds = new THREE.Box3().setFromObject(mesh);
          if (!bounds.isEmpty()) {
            colliders.push({
              id: `col_information_center_${mesh.name}`,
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

      // Detach after traversal so Three.js can finish visiting the stable child list.
      for (const mesh of removedMeshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }

      onModelReady(this.obstacleMeshes, colliders);
    } catch (error) {
      console.error(`Gagal memuat model Pusat Informasi dari ${MODEL_URL}.`, error);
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
    const disposedTextures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const pbr = material as THREE.MeshStandardMaterial;
        for (const texture of [pbr.map, pbr.emissiveMap, pbr.normalMap, pbr.roughnessMap, pbr.metalnessMap]) {
          if (texture && !disposedTextures.has(texture)) {
            disposedTextures.add(texture);
            texture.dispose();
          }
        }
        if (disposeMaterials) material.dispose();
      }
      mesh.geometry.dispose();
    });
  }
}
