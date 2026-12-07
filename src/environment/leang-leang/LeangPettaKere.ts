import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AABBCollider } from '../../player/Collision';
import { computeLevel1GroundHeight } from '../../player/Collision';
import type { FacilityConfig } from './SiteLayoutConfig';
import { getSiteGroundHeight } from './SiteTerrain';

const CAVE_MODEL_URL = '/models/LeangPettakere.glb';
const WALKABLE_NAME = /^(Anak_Tangga_|Lantai_Platform_|Lantai_Gua_Segmen_|Pelat_Lantai_Mulut_Gua$)/i;
const ROCK_NAME = /^(Dinding_Gua|Langit_Langit|Lantai_Gua|Batu_|Tebing_|Pilar_Karst|Stalaktit)/i;
const WALL_COLLIDER_NAMES = new Set([
  'Dinding_Gua_Kanan_Utama',
  'Dinding_Gua_Kiri',
  'Dinding_Belakang_Gua',
  'Langit_Langit_Gua',
  'Pilar_Karst_Samping',
]);

export interface LeangPettaKereWaypoint {
  id: string;
  position: THREE.Vector3;
}

/** Loads the combined Leang Pettakere cave, iron stairs, platforms, and sign GLB. */
export class LeangPettaKere {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly walkableMeshes: THREE.Mesh[] = [];
  public readonly playerCollisionMeshes: THREE.Mesh[] = [];
  public readonly interactiveObjects: THREE.Mesh[] = [];
  public readonly navigationWaypoints: LeangPettaKereWaypoint[] = [];
  public readonly caveApproachSpawn = {
    position: new THREE.Vector3(),
    lookAt: new THREE.Vector3(),
  };
  public readonly ready: Promise<void>;

  private readonly modelRoot = new THREE.Group();
  private disposed = false;

  constructor(
    config: FacilityConfig,
    onModelReady: (
      obstacles: THREE.Object3D[],
      colliders: AABBCollider[],
      playerCollisionMeshes: THREE.Mesh[],
    ) => void,
  ) {
    this.group.name = 'LeangPettaKere_Combined_GLTF';
    this.modelRoot.name = 'LeangPettaKere_AuthoredModelRoot';
    this.group.position.set(
      config.position[0],
      getSiteGroundHeight(config.position[0], config.position[2]),
      config.position[2],
    );
    this.group.rotation.set(config.rotation[0], config.rotation[1], config.rotation[2]);
    this.group.scale.set(1, 1, 1);
    this.modelRoot.scale.set(1, 1, 1);
    this.group.add(this.modelRoot);
    this.ready = this.loadAsset(onModelReady);
  }

  private async loadAsset(
    onModelReady: (
      obstacles: THREE.Object3D[],
      colliders: AABBCollider[],
      playerCollisionMeshes: THREE.Mesh[],
    ) => void,
  ): Promise<void> {
    let model: THREE.Group;
    try {
      model = (await new GLTFLoader().loadAsync(CAVE_MODEL_URL)).scene;
    } catch (error) {
      console.error(`Gagal memuat aset gabungan Leang Petta Kere (${CAVE_MODEL_URL}).`, error);
      return;
    }
    if (this.disposed) {
      this.disposeSceneResources(model, true);
      return;
    }

    model.name = 'LeangPettaKere_CaveStairsAndSign_GLTF';
    this.modelRoot.add(model);
    this.group.updateMatrixWorld(true);
    this.snapStairBaseToTerrain(model);
    this.group.updateMatrixWorld(true);

    const colliders: AABBCollider[] = [];
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const name = this.cleanName(mesh.name);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.disposeMaterial = true;
      this.setPbrColorSpace(mesh.material);
      if (ROCK_NAME.test(name)) this.setRockRoughness(mesh.material);

      if (WALKABLE_NAME.test(name)) {
        mesh.userData.walkableSurface = true;
        this.walkableMeshes.push(mesh);
      } else {
        mesh.userData.playerCollision = true;
        this.obstacleMeshes.push(mesh);
        this.playerCollisionMeshes.push(mesh);
      }

      if (WALL_COLLIDER_NAMES.has(name)) {
        mesh.updateWorldMatrix(true, false);
        const bounds = new THREE.Box3().setFromObject(mesh);
        if (!bounds.isEmpty()) {
          colliders.push({
            id: `col_leang_petta_kere_${mesh.name}`,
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

    this.registerInteractiveNodes(model);
    this.buildNavigationData(model);
    this.addCaveLighting();

    // Cache bounds after the GLB's authored transforms and final ground snap.
    this.group.updateMatrixWorld(true);
    for (const object of [...this.walkableMeshes, ...this.obstacleMeshes]) {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) continue;
      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);
    }

    if (!this.disposed) onModelReady(this.obstacleMeshes, colliders, this.playerCollisionMeshes);
  }

  /** Preserve every authored GLB transform; adjust only the facility's Y origin. */
  private snapStairBaseToTerrain(model: THREE.Group): void {
    const lowerMeshes = [
      this.findMesh(model, 'Anak_Tangga_1'),
      this.findMesh(model, 'Tiang_Utama_M1'),
      this.findMesh(model, 'Tiang_Utama_M2'),
    ].filter((mesh): mesh is THREE.Mesh => mesh !== null);
    if (lowerMeshes.length === 0) return;

    this.group.updateMatrixWorld(true);
    const baseBounds = new THREE.Box3();
    for (const mesh of lowerMeshes) baseBounds.union(new THREE.Box3().setFromObject(mesh));
    const baseCenter = baseBounds.getCenter(new THREE.Vector3());
    const groundY = computeLevel1GroundHeight(baseCenter.x, baseCenter.z);
    this.group.position.y += groundY - baseBounds.min.y;
    this.group.updateMatrixWorld(true);
  }

  private registerInteractiveNodes(model: THREE.Group): void {
    const candidateNames = [
      ['Panel_Utama_Babirusa'],
      ['Panel_Samping_Cap_Tangan'],
      ['Papan_Nama_Plat', 'Panel_Plat_Biru', 'Papan_Nama_Teks'],
    ];
    for (const names of candidateNames) {
      let found: THREE.Mesh | null = null;
      for (const name of names) {
        found = this.findMesh(model, name);
        if (found) break;
      }
      if (!found || this.interactiveObjects.includes(found)) continue;
      found.userData.interactive = true;
      this.interactiveObjects.push(found);
    }
  }

  private buildNavigationData(model: THREE.Group): void {
    this.navigationWaypoints.length = 0;
    const waypointNames = [
      'Pelat_Lantai_Mulut_Gua',
      'Lantai_Platform_1',
      'Lantai_Platform_2',
      'Lantai_Platform_3',
      'Lantai_Gua_Segmen_1',
      'Lantai_Gua_Segmen_2',
    ];
    for (const name of waypointNames) {
      const mesh = this.findMesh(model, name);
      if (!mesh) continue;
      const bounds = new THREE.Box3().setFromObject(mesh);
      if (bounds.isEmpty()) continue;
      const position = bounds.getCenter(new THREE.Vector3());
      position.y = bounds.max.y;
      this.navigationWaypoints.push({ id: name, position });
    }

    const babirusaPanel = this.findMesh(model, 'Panel_Utama_Babirusa');
    if (babirusaPanel) {
      const bounds = new THREE.Box3().setFromObject(babirusaPanel);
      const outward = babirusaPanel.getWorldDirection(new THREE.Vector3()).normalize();
      this.navigationWaypoints.push({
        id: 'Depan_Panel_Utama_Babirusa',
        position: bounds.getCenter(new THREE.Vector3()).addScaledVector(outward, 1.4),
      });
    }
    this.navigationWaypoints.sort((a, b) => a.position.y - b.position.y);

    const firstStep = this.findMesh(model, 'Anak_Tangga_1');
    const upperStep = this.findMesh(model, 'Anak_Tangga_3');
    if (!firstStep || !upperStep) return;
    const firstBounds = new THREE.Box3().setFromObject(firstStep);
    const firstCenter = firstBounds.getCenter(new THREE.Vector3());
    const upperCenter = new THREE.Box3().setFromObject(upperStep).getCenter(new THREE.Vector3());
    const forward = new THREE.Vector3().subVectors(upperCenter, firstCenter);
    forward.y = 0;
    if (forward.lengthSq() < 1e-6) forward.set(1, 0, 0);
    forward.normalize();
    this.caveApproachSpawn.position.copy(firstCenter).addScaledVector(forward, -1.8);
    this.caveApproachSpawn.position.y = computeLevel1GroundHeight(
      this.caveApproachSpawn.position.x,
      this.caveApproachSpawn.position.z,
    );
    this.caveApproachSpawn.lookAt.copy(firstCenter);
    this.caveApproachSpawn.lookAt.y = firstCenter.y + 0.25;
  }

  private addCaveLighting(): void {
    const ambient = new THREE.HemisphereLight(0xe6f2ff, 0x4e4030, 0.55);
    ambient.name = 'LeangPettaKere_AmbientHemisphere';
    ambient.position.set(0, 8, 0);
    this.group.add(ambient);

    const openingLight = new THREE.DirectionalLight(0xffe2b8, 1.35);
    openingLight.name = 'LeangPettaKere_OpeningLight';
    openingLight.position.set(0, 13, 8);
    openingLight.target.position.set(0, 7, -3);
    openingLight.castShadow = true;
    openingLight.shadow.mapSize.set(2048, 2048);
    openingLight.shadow.camera.near = 0.5;
    openingLight.shadow.camera.far = 32;
    openingLight.shadow.camera.left = -11;
    openingLight.shadow.camera.right = 11;
    openingLight.shadow.camera.top = 13;
    openingLight.shadow.camera.bottom = -8;
    openingLight.shadow.bias = -0.0003;
    openingLight.shadow.normalBias = 0.025;
    this.group.add(openingLight, openingLight.target);

    for (const [index, mesh] of this.interactiveObjects.entries()) {
      const bounds = new THREE.Box3().setFromObject(mesh);
      if (bounds.isEmpty()) continue;
      const localPosition = this.group.worldToLocal(bounds.getCenter(new THREE.Vector3()));
      const panelLight = new THREE.PointLight(0xffd29a, 0.8, 7.5, 2);
      panelLight.name = `LeangPettaKere_PanelFill_${index + 1}`;
      panelLight.position.copy(localPosition).add(new THREE.Vector3(0, 0.15, 0));
      this.group.add(panelLight);
    }
  }

  private findMesh(root: THREE.Object3D, name: string): THREE.Mesh | null {
    let found: THREE.Mesh | null = null;
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && this.cleanName(mesh.name) === name) found ??= mesh;
    });
    return found;
  }

  private cleanName(name: string): string {
    return name.replace(/\.\d{3}$/, '');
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

  private setRockRoughness(materialOrMaterials: THREE.Material | THREE.Material[]): void {
    const materials = Array.isArray(materialOrMaterials) ? materialOrMaterials : [materialOrMaterials];
    for (const material of materials) {
      if ('roughness' in material) {
        const pbr = material as THREE.MeshStandardMaterial;
        pbr.roughness = Math.max(pbr.roughness, 0.84);
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.disposeSceneResources(this.modelRoot, true);
  }

  private disposeSceneResources(root: THREE.Object3D, disposeMaterials: boolean): void {
    const disposedTextures = new Set<THREE.Texture>();
    root.traverse((object) => {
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
