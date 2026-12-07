/**
 * @file LeangLeangEnvironment.ts
 * Phase 5 — Master Orchestrator for the 3D Reconstruction of Taman Arkeologi Leang-Leang
 * Unifies all modular subsystems into one seamless, fully explorable 3D environment:
 * - Phase 1: MainEntrance (Pillars, gates, Archaeological Park wall, security office, road)
 * - Phase 2: BolaLeppangeng (A), InformationCenter (B), FacilityBuildings (C), BolaToana (E)
 * - Phase 3: StoneGarden (D), RiverAndBridge, VisitorPaths, Vegetation, KarstLandscape
 * - Phase 4: LeangPettae (G), LeangPettaKere (F)
 * - Phase 5: Complete spatial integration, collision system, interactable stations, top-down pins
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import type { InteractionSystem } from '../../systems/Interaction';
import { registerCollisionMeshes, type AABBCollider, type CylinderCollider } from '../../player/Collision';
import { SiteLayout } from './SiteLayout';
import { SiteTerrain, getSiteGroundHeight } from './SiteTerrain';
import { MainEntrance } from './MainEntrance';
import { BolaLeppangengGLB } from './BolaLeppangengGLB';
import { InformationCenter } from './InformationCenter';
import { FacilityBuildings } from './FacilityBuildings';
import { StoneGarden } from './StoneGarden';
import { BolaToana } from './BolaToana';
import { LeangPettae } from './LeangPettae';
import { LeangPettaKere } from './LeangPettaKere';
import { KarstLandscape } from './KarstLandscape';
import { Vegetation } from './Vegetation';
import { VisitorPaths } from './VisitorPaths';
import { RiverAndBridge } from './RiverAndBridge';
import { SITE_FACILITIES, SITE_BOUNDS, TOP_DOWN_CAMERA_CONFIG } from './SiteLayoutConfig';
import {
  disposeVisitorPathContext,
  disposeVisitorStonePath,
  isLegacyVisitorPathName,
  loadVisitorStonePath,
  removeLegacyVisitorPathMeshes,
  type VisitorStonePathResult,
} from './VisitorStonePath';

export class LeangLeangEnvironment {
  public root: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];
  public meshObstacles: THREE.Object3D[] = [];
  public walkableMeshes: THREE.Mesh[] = [];
  public aabbs: AABBCollider[] = [];
  public cylinders: CylinderCollider[] = [];
  private readonly groundRaycaster = new THREE.Raycaster();
  private disposed = false;

  // Modular subsystem references
  public terrain: SiteTerrain;
  public entrance: MainEntrance;
  public bolaLeppangeng: BolaLeppangengGLB;
  public informationCenter: InformationCenter;
  public facilityBuildings: FacilityBuildings;
  public stoneGarden: StoneGarden;
  public bolaToana: BolaToana;
  public leangPettae: LeangPettae;
  public leangPettaKere: LeangPettaKere;
  public riverAndBridge: RiverAndBridge;
  public visitorPaths: VisitorPaths;
  public visitorStonePath: VisitorStonePathResult | null = null;
  public visitorStonePathReady!: Promise<void>;
  public vegetation: Vegetation;
  public karstLandscape: KarstLandscape;

  public inspectionPins: THREE.Group;
  private readonly pettaKereInteractableIds: string[] = [];
  private readonly pettaeInteractableIds: string[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
    private interaction?: InteractionSystem,
  ) {
    this.root = new THREE.Group();
    this.root.name = 'TamanArkeologiLeangLeang_CompleteEnvironment';

    // 1. Terrain & Ground Contours
    this.terrain = new SiteTerrain(textures);
    this.root.add(this.terrain.mesh);

    // 2. Phase 1: Main Entrance Zone
    this.entrance = new MainEntrance(mats, textures, (obstacles, colliders, cylinders) => {
      if (this.disposed) return;
      this.obstacleMeshes.push(...obstacles);
      this.meshObstacles.push(...registerCollisionMeshes(obstacles));
      this.aabbs.push(...colliders);
      this.cylinders.push(...cylinders);
    });
    this.root.add(this.entrance.group);
    this.obstacleMeshes.push(...this.entrance.obstacleMeshes);

    // 3. Phase 2: Architectural Facilities (A, B, C, E)
    const bolaConfig = SITE_FACILITIES.bolaLeppangeng;
    this.bolaLeppangeng = new BolaLeppangengGLB(
      bolaConfig,
      getSiteGroundHeight(bolaConfig.position[0], bolaConfig.position[2]),
      (obstacles, colliders) => {
        if (this.disposed) return;
        this.obstacleMeshes.push(...obstacles);
        this.meshObstacles.push(...registerCollisionMeshes(obstacles, new Set(this.bolaLeppangeng.walkableMeshes)));
        this.walkableMeshes.push(...this.bolaLeppangeng.walkableMeshes);
        this.aabbs.push(...colliders);
      },
    );
    this.root.add(this.bolaLeppangeng.group);
    this.obstacleMeshes.push(...this.bolaLeppangeng.obstacleMeshes);

    const infoConfig = SITE_FACILITIES.informationCenter;
    this.informationCenter = new InformationCenter(
      infoConfig,
      getSiteGroundHeight(infoConfig.position[0], infoConfig.position[2]),
      (obstacles, colliders) => {
        if (this.disposed) return;
        this.obstacleMeshes.push(...obstacles);
        this.meshObstacles.push(...registerCollisionMeshes(obstacles, new Set(this.informationCenter.walkableMeshes)));
        this.walkableMeshes.push(...this.informationCenter.walkableMeshes);
        this.aabbs.push(...colliders);
      },
    );
    this.root.add(this.informationCenter.group);
    this.obstacleMeshes.push(...this.informationCenter.obstacleMeshes);

    this.facilityBuildings = new FacilityBuildings(mats, textures);
    this.root.add(this.facilityBuildings.group);
    this.obstacleMeshes.push(...this.facilityBuildings.obstacleMeshes);

    this.bolaToana = new BolaToana(SITE_FACILITIES.bolaToana, (obstacles, walkableMeshes) => {
      if (this.disposed) return;
      this.obstacleMeshes.push(...obstacles);
      this.walkableMeshes.push(...walkableMeshes);
      this.meshObstacles.push(
        ...registerCollisionMeshes(obstacles, new Set(walkableMeshes)),
      );
    });
    this.root.add(this.bolaToana.group);
    this.obstacleMeshes.push(...this.bolaToana.obstacleMeshes);
    this.walkableMeshes.push(...this.bolaToana.walkableMeshes);

    // 4. Phase 3: Natural Landscape & Circulation
    this.riverAndBridge = new RiverAndBridge(mats, textures);
    this.root.add(this.riverAndBridge.group);
    this.obstacleMeshes.push(...this.riverAndBridge.obstacleMeshes);
    this.walkableMeshes.push(...this.riverAndBridge.walkableMeshes);

    this.stoneGarden = new StoneGarden(mats, textures, (obstacles) => {
      if (this.disposed) return;
      this.obstacleMeshes.push(...obstacles);
      this.meshObstacles.push(...registerCollisionMeshes(obstacles));
    });
    this.root.add(this.stoneGarden.group);
    this.obstacleMeshes.push(...this.stoneGarden.obstacleMeshes);

    this.visitorPaths = new VisitorPaths();
    this.root.add(this.visitorPaths.group);

    this.vegetation = new Vegetation(mats, textures);
    this.root.add(this.vegetation.group);
    this.obstacleMeshes.push(...this.vegetation.obstacleMeshes);

    this.karstLandscape = new KarstLandscape(mats, textures);
    this.root.add(this.karstLandscape.group);
    this.obstacleMeshes.push(...this.karstLandscape.obstacleMeshes);

    // 5. Phase 4: Prehistoric Caves (G, F)
    const pettaeConfig = SITE_FACILITIES.leangPettae;
    this.leangPettae = new LeangPettae(pettaeConfig, (obstacles, walkableMeshes) => {
      if (this.disposed) return;
      this.obstacleMeshes.push(...obstacles);
      this.walkableMeshes.push(...walkableMeshes);
      this.meshObstacles.push(
        ...registerCollisionMeshes(obstacles, new Set(walkableMeshes)),
      );
    });
    this.root.add(this.leangPettae.group);
    this.obstacleMeshes.push(...this.leangPettae.obstacleMeshes);
    void this.leangPettae.ready.then(() => this.registerPettaeInteractables());

    const pettaKereConfig = SITE_FACILITIES.leangPettaKere;
    this.leangPettaKere = new LeangPettaKere(
      pettaKereConfig,
      (obstacles, colliders, meshObstacles) => {
        if (this.disposed) return;
        this.obstacleMeshes.push(...obstacles);
        this.meshObstacles.push(...meshObstacles);
        this.walkableMeshes.push(...this.leangPettaKere.walkableMeshes);
        this.aabbs.push(...colliders);
      },
    );
    this.root.add(this.leangPettaKere.group);
    this.obstacleMeshes.push(...this.leangPettaKere.obstacleMeshes);
    void this.leangPettaKere.ready.then(() => this.registerPettaKereInteractables());

    // 6. Top-down map inspection pins
    this.inspectionPins = SiteLayout.createLayoutInspectionPins();
    this.root.add(this.inspectionPins);

    // Procedural environment subsystems expose selected solid roots for
    // collision/camera use. Flatten them into mesh-level triangle colliders
    // only after all scene transforms have been applied.
    this.root.updateMatrixWorld(true);
    const walkableMeshes = new Set<THREE.Object3D>([
      ...this.bolaLeppangeng.walkableMeshes,
      ...this.informationCenter.walkableMeshes,
      ...this.leangPettaKere.walkableMeshes,
    ]);
    this.meshObstacles.push(...registerCollisionMeshes(this.obstacleMeshes, walkableMeshes));

    // Build facility bounding colliders
    this.setupColliders();

    // Register interactive discovery triggers
    if (this.interaction) {
      this.registerInteractableSites();
    }

    this.visitorStonePathReady = this.loadVisitorStonePath();
  }

  /** Loads the visitor-path GLB, replaces its boards before render, and keeps only the stones. */
  private async loadVisitorStonePath(): Promise<void> {
    await Promise.all([
      this.entrance.ready,
      this.bolaLeppangeng.ready,
      this.informationCenter.ready,
      this.bolaToana.ready,
      this.stoneGarden.ready,
      this.leangPettae.ready,
      this.leangPettaKere.ready,
    ]);
    if (this.disposed) return;

    // Also purge any legacy path node already present in the rendered environment
    // and its live collision/raycast lists before the replacement is attached.
    removeLegacyVisitorPathMeshes(this.root);
    this.removeLegacyPathReferences(this.obstacleMeshes);
    this.removeLegacyPathReferences(this.meshObstacles);
    this.removeLegacyPathReferences(this.walkableMeshes);
    this.aabbs.splice(0, this.aabbs.length, ...this.aabbs.filter((collider) =>
      !/papan_utama|papan_cabang|visitor[_\s-]?path|boardwalk/i.test(collider.id),
    ));
    this.cylinders.splice(0, this.cylinders.length, ...this.cylinders.filter((collider) =>
      !/papan_utama|papan_cabang|visitor[_\s-]?path|boardwalk/i.test(collider.id),
    ));

    let loaded: Awaited<ReturnType<typeof loadVisitorStonePath>>;
    try {
      this.root.updateMatrixWorld(true);
      loaded = await loadVisitorStonePath(undefined, {
        collisionRoots: this.obstacleMeshes,
        groundY: 0.02,
        safetyClearance: 0.12,
      });
    } catch (error) {
      console.error('Gagal memuat VisitorPath.glb untuk mengganti jalur papan.', error);
      return;
    }

    const { scene, path } = loaded;
    scene.remove(path.group);
    disposeVisitorPathContext(scene);
    if (this.disposed) {
      disposeVisitorStonePath(path);
      return;
    }

    this.root.add(path.group);
    path.group.updateWorldMatrix(true, true);
    for (const mesh of path.walkableMeshes) {
      mesh.updateWorldMatrix(true, false);
      mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);
    }
    this.walkableMeshes.push(...path.walkableMeshes);
    this.visitorStonePath = path;
  }

  private removeLegacyPathReferences<T extends THREE.Object3D>(items: T[]): void {
    const remaining = items.filter((object) => !isLegacyVisitorPathName(object.name));
    items.splice(0, items.length, ...remaining);
  }

  private setupColliders(): void {
    // Generate facility bounding boxes
    this.aabbs.push(...SiteLayout.generateFacilityColliders());

  }

  /**
   * Registers rich interactive discovery points for each facility in the park
   */
  private registerInteractableSites(): void {
    if (!this.interaction) return;

    for (const fac of Object.values(SITE_FACILITIES)) {
      if (fac.id === 'leang_pettae') continue;
      const hitGeo = new THREE.BoxGeometry(2.5, 2.0, 2.5);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.position.set(fac.position[0], fac.position[1] + 1.2, fac.position[2]);
      this.root.add(hitMesh);

      this.interaction.register({
        id: `site_${fac.id}`,
        hitMesh,
        anchorWorldPos: new THREE.Vector3(...fac.position),
        inspectCamPos: new THREE.Vector3(fac.position[0], fac.position[1] + 2.5, fac.position[2] + 4.5),
        inspectLookAt: new THREE.Vector3(...fac.position),
        maxDistance: 4.8,
        payload: {
          id: `site_${fac.id}`,
          title: `${fac.code}. ${fac.name}`,
          category: 'Papan Informasi',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: fac.description,
          detail: `Lokasi: Taman Arkeologi Leang-Leang, Maros, Sulawesi Selatan.\nKategori: ${fac.category.toUpperCase()}.\n${fac.description}`,
          visualType: 'karst_info',
          actionLabel: 'Pelajari Cagar Budaya',
        },
      });
    }
  }

  private registerPettaeInteractables(): void {
    if (!this.interaction || this.disposed) return;

    const outward = new THREE.Vector3(0, 0, 1).applyQuaternion(
      this.leangPettae.group.getWorldQuaternion(new THREE.Quaternion()),
    );
    const gateHitbox = this.leangPettae.gateInteractionHitbox;
    const gatePosition = this.leangPettae.getMarkerWorldPosition('Marker_Pintu_Masuk');
    if (gateHitbox && gatePosition) {
      this.interaction.register({
        id: 'leang_pettae_gate',
        hitMesh: gateHitbox,
        anchorWorldPos: gatePosition,
        inspectCamPos: gatePosition.clone().addScaledVector(outward, 3.2).add(new THREE.Vector3(0, 1.25, 0)),
        inspectLookAt: gatePosition.clone().add(new THREE.Vector3(0, 1.35, 0)),
        maxDistance: 4.8,
        payload: {
          id: 'leang_pettae_gate',
          title: 'Gerbang Pelindung Leang Pettae',
          category: 'Gerbang',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: 'Gerbang besi melindungi ruang lukisan prasejarah di dalam gua.',
          detail:
            'Gerbang ini menjaga lukisan babi rusa serta stensil tangan pada dinding dan langit gua. Gunakan aksi untuk membuka atau menutup kedua daun gerbang.',
          visualType: 'gate',
          actionLabel: 'Buka / Tutup Gerbang',
        },
        onTrigger: () => this.leangPettae.toggleGate(),
      });
      this.pettaeInteractableIds.push('leang_pettae_gate');
    }

    const artworkHitbox = this.leangPettae.artworkInteractionHitbox;
    const artworkPosition = this.leangPettae.getMarkerWorldPosition('Marker_Info_Lukisan');
    if (artworkHitbox && artworkPosition) {
      this.interaction.register({
        id: 'leang_pettae_artwork',
        hitMesh: artworkHitbox,
        anchorWorldPos: artworkPosition,
        inspectCamPos: artworkPosition
          .clone()
          .addScaledVector(outward, 2.8)
          .add(new THREE.Vector3(0, 0.4, 0)),
        inspectLookAt: artworkPosition.clone(),
        maxDistance: 5.5,
        payload: {
          id: 'leang_pettae_artwork',
          title: 'Lukisan Babi Rusa dan Stensil Tangan',
          category: 'Papan Informasi',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: 'Pigmen pada dinding gua merekam figur babi rusa dan cap tangan manusia.',
          detail:
            'Leang Pettae menyimpan lukisan babi rusa serta stensil tangan pada dinding dan langit gua. Stensil dibuat dengan menempatkan tangan pada batu lalu menyemprotkan pigmen di sekelilingnya. Marker informasi pada model menempatkan kamera inspeksi dekat panel lukisan.',
          visualType: 'hand_stencil',
          actionLabel: 'Catat Pengamatan Lukisan',
        },
      });
      this.pettaeInteractableIds.push('leang_pettae_artwork');
    }
  }

  private registerPettaKereInteractables(): void {
    if (!this.interaction || this.disposed) return;
    const descriptions = [
      {
        id: 'petta_kere_rock_art_babirusa',
        title: 'Lukisan prasejarah: babirusa',
        summary: 'Panel lukisan babirusa di dalam Leang Petta Kere.',
        detail:
          'Leang Petta Kere merupakan bagian dari kawasan karst Maros-Pangkep yang menyimpan seni cadas prasejarah. Panel ini menampilkan babirusa; amati bentuk dan pigmen pada permukaan batu tanpa menyentuh dinding gua.',
        visualType: 'photo' as const,
      },
      {
        id: 'petta_kere_hand_stencils',
        title: 'Cap tangan prasejarah',
        summary: 'Panel cap tangan pada dinding gua.',
        detail:
          'Cap tangan dibuat dengan pigmen pada permukaan gua. Perbedaan ukuran dan bentuk cap memberi petunjuk tentang praktik seni manusia masa lampau; permukaan aslinya perlu dijaga dari sentuhan dan kelembapan.',
        visualType: 'hand_stencil' as const,
      },
      {
        id: 'petta_kere_site_sign',
        title: 'Papan nama Leang Pettakere',
        summary: 'Penanda lokasi gua Leang Pettakere.',
        detail:
          'Papan nama menandai akses menuju Leang Pettakere. Tangga besi dan platform membantu pengunjung mencapai mulut gua dengan aman.',
        visualType: 'karst_info' as const,
      },
    ];

    this.leangPettaKere.interactiveObjects.forEach((mesh, index) => {
      const description = descriptions[index];
      if (!description) return;
      mesh.updateWorldMatrix(true, false);
      const bounds = new THREE.Box3().setFromObject(mesh);
      if (bounds.isEmpty()) return;
      const anchor = bounds.getCenter(new THREE.Vector3());
      const normal = mesh.getWorldDirection(new THREE.Vector3()).normalize();
      const inspectCamPos = anchor.clone().addScaledVector(normal, 2.2);
      inspectCamPos.y += 0.65;
      this.interaction?.register({
        id: description.id,
        hitMesh: mesh,
        anchorWorldPos: anchor,
        inspectCamPos,
        inspectLookAt: anchor.clone(),
        maxDistance: 7.5,
        payload: {
          id: description.id,
          title: description.title,
          category: 'Papan Informasi',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: description.summary,
          detail: description.detail,
          visualType: description.visualType,
          actionLabel: 'Pelajari situs',
        },
      });
      this.pettaKereInteractableIds.push(description.id);
    });
  }

  public setInspectionPinsVisible(visible: boolean): void {
    this.inspectionPins.visible = visible;
  }

  public getGroundHeight(
    x: number,
    z: number,
    currentY?: number,
    fallbackGroundY = getSiteGroundHeight(x, z),
  ): number {
    const terrainY = fallbackGroundY;
    if (this.walkableMeshes.length === 0) return terrainY;

    this.groundRaycaster.set(
      new THREE.Vector3(x, Math.max(30, (currentY ?? terrainY) + 10), z),
      new THREE.Vector3(0, -1, 0),
    );
    this.groundRaycaster.far = 45;
    const current = currentY ?? terrainY;
    const surfaces = this.groundRaycaster.intersectObjects(this.walkableMeshes, false);
    const caveFloorHit = surfaces.find((hit) => hit.object.userData.caveFloor === true);
    if (caveFloorHit) return caveFloorHit.point.y;

    const reachable = surfaces
      .filter((hit) => hit.point.y <= current + 0.72 && hit.point.y >= current - 0.65)
      .sort((a, b) => Math.abs(a.point.y - current) - Math.abs(b.point.y - current));

    return reachable[0]?.point.y ?? terrainY;
  }

  public dispose(): void {
    this.disposed = true;
    for (const id of this.pettaKereInteractableIds) this.interaction?.unregister(id);
    for (const id of this.pettaeInteractableIds) this.interaction?.unregister(id);
    this.entrance.dispose();
    this.bolaLeppangeng.dispose();
    this.informationCenter.dispose();
    this.bolaToana.dispose();
    if (this.visitorStonePath) disposeVisitorStonePath(this.visitorStonePath);
    this.leangPettaKere.dispose();
    this.stoneGarden.dispose();
  }
}
