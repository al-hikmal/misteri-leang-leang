/** Loads the authored entrance gate, road and reception structures. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AABBCollider, CylinderCollider } from '../../player/Collision';
import { getSiteGroundHeight } from './SiteTerrain';

const MODEL_URL = '/models/GerbangLeang-Leang.glb';
// The asset's two towers are centered around local X=-2.35 and Z=-6.45698.
// This root offset places their archway at the game's existing origin.
const MODEL_OFFSET = new THREE.Vector3(2.35, 0, 6.45698);
const ROAD_LENGTH_METERS = 160;
const AUTHORED_ROAD_LENGTH_METERS = 60;
const ROAD_MESH_NAMES = new Set(['Jalan_Aspal_Utama', 'Marka_Jalan_Memanjang', 'Zebra_Cross_Kiri']);

export class MainEntrance {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly aabbs: AABBCollider[] = [];
  public readonly cylinders: CylinderCollider[] = [];
  public readonly ready: Promise<void>;

  private disposed = false;
  private loadedScene: THREE.Group | null = null;
  private gatePivot: THREE.Group | null = null;

  constructor(
    _mats: unknown,
    _textures: unknown,
    private readonly onModelReady?: (
      obstacles: THREE.Object3D[], colliders: AABBCollider[], cylinders: CylinderCollider[],
    ) => void,
  ) {
    this.group.name = 'MainEntranceZone_GLTF';
    this.group.position.copy(MODEL_OFFSET);
    this.group.position.y = getSiteGroundHeight(0, 0);
    this.group.scale.set(1, 1, 1);
    this.ready = this.load();
  }

  private async load(): Promise<void> {
    let model: THREE.Group;
    try {
      model = (await new GLTFLoader().loadAsync(MODEL_URL)).scene;
    } catch (error) {
      console.error(`Gagal memuat gerbang taman (${MODEL_URL}).`, error);
      return;
    }
    if (this.disposed) {
      this.disposeResources(model);
      return;
    }

    model.name = 'GerbangLeangLeang_AuthoredGLB';
    this.group.add(model);
    this.loadedScene = model;
    this.group.updateMatrixWorld(true);

    const pillars = new Set(['Menara_Gerbang_Kiri', 'Menara_Gerbang_Kanan']);
    const colliders: AABBCollider[] = [];
    const groundMeshes: THREE.Mesh[] = [];
    let centerGate: THREE.Mesh | null = null;
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.disposeMaterial = true;
      this.setColorSpace(mesh.material);
      const cleanName = mesh.name.replace(/\.\d{3}$/, '');

      if (cleanName === 'Ground_Base') {
        // The site terrain replaces only this broad ground slab.
        mesh.userData.collisionIgnore = true;
        groundMeshes.push(mesh);
      } else if (ROAD_MESH_NAMES.has(cleanName)) {
        // Retain the authored asphalt, longitudinal marking, and crossing.
        // Stretch the road/marking to the previously requested 160 m and
        // align them to the centered game entrance. The GLB's upper asphalt
        // surface is at +0.02 m; a further +0.02 m clears the terrain surface.
        mesh.userData.collisionIgnore = true;
        mesh.position.x = -MODEL_OFFSET.x;
        mesh.position.y += 0.02;
        if (cleanName !== 'Zebra_Cross_Kiri') {
          mesh.scale.x = ROAD_LENGTH_METERS / AUTHORED_ROAD_LENGTH_METERS;
        }
      } else if (pillars.has(cleanName)) {
        // Keep the central arch open: only the two outer tower meshes block.
        mesh.userData.collisionIgnore = true;
        mesh.updateWorldMatrix(true, false);
        const bounds = new THREE.Box3().setFromObject(mesh);
        if (!bounds.isEmpty()) {
          colliders.push({
            id: `col_gerbang_${cleanName.toLowerCase()}`,
            minX: bounds.min.x, maxX: bounds.max.x,
            minZ: bounds.min.z, maxZ: bounds.max.z,
            minY: bounds.min.y, maxY: bounds.max.y,
          });
        }
      } else {
        this.obstacleMeshes.push(mesh);
      }

      if (cleanName === 'Pagar_Gerbang_Tengah') centerGate = mesh;
    });

    // Remove only the broad ground slab; road, markings and crossing remain.
    for (const mesh of groundMeshes) {
      mesh.visible = false;
      mesh.removeFromParent();
    }

    if (centerGate) this.makeGateHinge(centerGate);
    this.group.updateMatrixWorld(true);
    for (const object of this.obstacleMeshes) {
      const mesh = object as THREE.Mesh;
      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);
    }

    this.aabbs.push(...colliders);
    if (!this.disposed) this.onModelReady?.(this.obstacleMeshes, this.aabbs, this.cylinders);
  }

  private makeGateHinge(gate: THREE.Mesh): void {
    // The center gate panel's local left edge sits at world X≈-2.95 after
    // MODEL_OFFSET. Attach preserves its imported world transform and PBRs.
    this.group.updateMatrixWorld(true);
    const hinge = new THREE.Group();
    hinge.name = 'GerbangTengah_Hinge';
    hinge.userData.dynamicCollisionBounds = true;
    hinge.position.set(-2.95, 0, 0);
    this.group.add(hinge);
    this.group.updateMatrixWorld(true);
    hinge.attach(gate);
    this.gatePivot = hinge;
    // Imported gate mesh moves with the hinge; dynamic bounds are refreshed
    // by CollisionWorld when the player approaches it.
    gate.userData.dynamicCollisionBounds = true;
  }

  private setColorSpace(materialOrMaterials: THREE.Material | THREE.Material[]): void {
    const materials = Array.isArray(materialOrMaterials) ? materialOrMaterials : [materialOrMaterials];
    for (const material of materials) {
      const pbr = material as THREE.MeshStandardMaterial;
      if (pbr.map) pbr.map.colorSpace = THREE.SRGBColorSpace;
      if (pbr.emissiveMap) pbr.emissiveMap.colorSpace = THREE.SRGBColorSpace;
      material.needsUpdate = true;
    }
  }

  /** Opens the centered gate as the existing game objective is completed. */
  public setGateOpenAlpha(alpha: number, _unlocked: boolean): void {
    if (!this.gatePivot) return;
    this.gatePivot.rotation.y = THREE.MathUtils.clamp(alpha, 0, 1) * 1.45;
    this.gatePivot.updateMatrixWorld(true);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.loadedScene) this.disposeResources(this.loadedScene);
    this.loadedScene = null;
    this.obstacleMeshes.length = 0;
    this.aabbs.length = 0;
    this.cylinders.length = 0;
  }

  private disposeResources(scene: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      list.forEach((material) => {
        materials.add(material);
        Object.values(material).forEach((value) => {
          if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
            textures.add(value as THREE.Texture);
          }
        });
      });
    });
    geometries.forEach((geometry) => geometry.dispose());
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
  }
}
