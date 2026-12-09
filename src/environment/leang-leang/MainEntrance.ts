/** Loads the authored entrance gate, road and reception structures. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AABBCollider, CylinderCollider } from '../../player/Collision';
import { getSiteGroundHeight } from './SiteTerrain';

const MODEL_URL = '/models/GerbangLeang-Leang.glb';
// The asset's two towers are centered around local X=-2.35 and Z=-6.45698.
// This root offset places their archway at the game's existing origin.
const MODEL_OFFSET = new THREE.Vector3(2.35, 0, 6.45698);
const ROAD_MESH_NAMES = new Set(['Jalan_Aspal_Utama', 'Marka_Jalan_Memanjang', 'Zebra_Cross_Kiri']);

export class MainEntrance {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly aabbs: AABBCollider[] = [];
  public readonly cylinders: CylinderCollider[] = [];
  public readonly ready: Promise<void>;

  private disposed = false;
  private loadedScene: THREE.Group | null = null;
  private readonly gatePivots: THREE.Group[] = [];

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
        // Keep the supplied road geometry at its authored dimensions and
        // align the entrance crossing to the existing game origin.
        mesh.userData.collisionIgnore = true;
        mesh.position.x = -MODEL_OFFSET.x;
        mesh.position.y += 0.02;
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
      } else if (cleanName === 'Pagar_Gerbang_Tengah') {
        mesh.userData.collisionIgnore = true;
        this.createOpenDoubleGate(model, mesh);
      } else if (mesh.name.startsWith('Gerbang_Daun_')) {
        mesh.userData.collisionIgnore = false;
      } else {
        this.obstacleMeshes.push(mesh);
      }
    });

    // Remove only the broad ground slab; road, markings and crossing remain.
    for (const mesh of groundMeshes) {
      mesh.visible = false;
      mesh.removeFromParent();
    }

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

  private createOpenDoubleGate(assetRoot: THREE.Object3D, panel: THREE.Mesh): void {
    const geometry = panel.geometry;
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    if (!bounds) return;
    panel.updateMatrix();
    const midX = (bounds.min.x + bounds.max.x) / 2;
    const centerZ = (bounds.min.z + bounds.max.z) / 2;
    const halves = [
      { name: 'Gerbang_Daun_Kiri', min: bounds.min.x, max: midX, openAngle: 0.95 },
      { name: 'Gerbang_Daun_Kanan', min: midX, max: bounds.max.x, openAngle: -0.95 },
    ];

    for (const half of halves) {
      const leafGeometry = this.copyGateHalf(geometry, half.min, half.max, midX);
      if (!leafGeometry) continue;
      const hingeLocal = new THREE.Vector3(
        half.name.endsWith('Kiri') ? bounds.min.x : bounds.max.x,
        bounds.min.y,
        centerZ,
      );
      const hingeInAsset = hingeLocal.clone().applyMatrix4(panel.matrix);
      const toHinge = new THREE.Matrix4().makeTranslation(-hingeInAsset.x, -hingeInAsset.y, -hingeInAsset.z);
      leafGeometry.applyMatrix4(toHinge.multiply(panel.matrix));
      leafGeometry.computeBoundingBox();
      leafGeometry.computeBoundingSphere();

      const pivot = new THREE.Group();
      pivot.name = `${half.name}_Engsel`;
      pivot.position.copy(hingeInAsset);
      const leaf = new THREE.Mesh(leafGeometry, panel.material);
      leaf.name = half.name;
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      leaf.userData.collisionIgnore = false;
      leaf.userData.disposeGeometry = true;
      pivot.add(leaf);
      assetRoot.add(pivot);
      this.obstacleMeshes.push(leaf);
      this.gatePivots.push(pivot);
      pivot.rotation.y = half.openAngle;
    }

    panel.removeFromParent();
    panel.geometry.dispose();
  }

  private copyGateHalf(source: THREE.BufferGeometry, minX: number, maxX: number, splitX: number): THREE.BufferGeometry | null {
    const position = source.getAttribute('position');
    const index = source.getIndex();
    if (!position) return null;
    const sourceIndex = index ? Array.from(index.array) : Array.from({ length: position.count }, (_, i) => i);
    const chosen: number[] = [];
    for (let i = 0; i + 2 < sourceIndex.length; i += 3) {
      const a = sourceIndex[i]; const b = sourceIndex[i + 1]; const c = sourceIndex[i + 2];
      const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
      if (x >= minX && x <= maxX && (maxX <= splitX ? x <= splitX : x >= splitX)) chosen.push(a, b, c);
    }
    if (chosen.length === 0) return null;
    const result = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(source.attributes)) {
      const values: number[] = [];
      for (const vertex of chosen) {
        for (let component = 0; component < attribute.itemSize; component++) {
          values.push(attribute.getComponent(vertex, component));
        }
      }
      result.setAttribute(name, new THREE.Float32BufferAttribute(values, attribute.itemSize, attribute.normalized));
    }
    return result;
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

  /** Keeps both gate leaves swung inward, clear of the central walk-through. */
  public setGateOpenAlpha(_alpha: number, _unlocked: boolean): void {
    for (const [index, pivot] of this.gatePivots.entries()) {
      pivot.rotation.y = index === 0 ? 0.95 : -0.95;
      pivot.updateMatrixWorld(true);
    }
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
