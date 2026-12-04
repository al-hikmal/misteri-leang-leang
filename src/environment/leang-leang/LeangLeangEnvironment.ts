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
import type { AABBCollider, CylinderCollider } from '../../player/Collision';
import { SiteLayout } from './SiteLayout';
import { SiteTerrain, getSiteGroundHeight } from './SiteTerrain';
import { MainEntrance } from './MainEntrance';
import { BolaLeppangeng } from './BolaLeppangeng';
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

export class LeangLeangEnvironment {
  public root: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];
  public aabbs: AABBCollider[] = [];
  public cylinders: CylinderCollider[] = [];

  // Modular subsystem references
  public terrain: SiteTerrain;
  public entrance: MainEntrance;
  public bolaLeppangeng: BolaLeppangeng;
  public informationCenter: InformationCenter;
  public facilityBuildings: FacilityBuildings;
  public stoneGarden: StoneGarden;
  public bolaToana: BolaToana;
  public leangPettae: LeangPettae;
  public leangPettaKere: LeangPettaKere;
  public riverAndBridge: RiverAndBridge;
  public visitorPaths: VisitorPaths;
  public vegetation: Vegetation;
  public karstLandscape: KarstLandscape;

  public inspectionPins: THREE.Group;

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
    this.entrance = new MainEntrance(mats, textures);
    this.root.add(this.entrance.group);
    this.obstacleMeshes.push(...this.entrance.obstacleMeshes);

    // 3. Phase 2: Architectural Facilities (A, B, C, E)
    this.bolaLeppangeng = new BolaLeppangeng(mats, textures);
    this.root.add(this.bolaLeppangeng.group);
    this.obstacleMeshes.push(...this.bolaLeppangeng.obstacleMeshes);

    this.informationCenter = new InformationCenter(mats, textures);
    this.root.add(this.informationCenter.group);
    this.obstacleMeshes.push(...this.informationCenter.obstacleMeshes);

    this.facilityBuildings = new FacilityBuildings(mats, textures);
    this.root.add(this.facilityBuildings.group);
    this.obstacleMeshes.push(...this.facilityBuildings.obstacleMeshes);

    this.bolaToana = new BolaToana(mats, textures);
    this.root.add(this.bolaToana.group);
    this.obstacleMeshes.push(...this.bolaToana.obstacleMeshes);

    // 4. Phase 3: Natural Landscape & Circulation
    this.riverAndBridge = new RiverAndBridge(mats, textures);
    this.root.add(this.riverAndBridge.group);
    this.obstacleMeshes.push(...this.riverAndBridge.obstacleMeshes);

    this.stoneGarden = new StoneGarden(mats, textures);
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
    this.leangPettae = new LeangPettae(mats, textures);
    this.root.add(this.leangPettae.group);
    this.obstacleMeshes.push(...this.leangPettae.obstacleMeshes);

    this.leangPettaKere = new LeangPettaKere(mats, textures);
    this.root.add(this.leangPettaKere.group);
    this.obstacleMeshes.push(...this.leangPettaKere.obstacleMeshes);

    // 6. Top-down map inspection pins
    this.inspectionPins = SiteLayout.createLayoutInspectionPins();
    this.root.add(this.inspectionPins);

    // Build facility bounding colliders
    this.setupColliders();

    // Register interactive discovery triggers
    if (this.interaction) {
      this.registerInteractableSites();
    }
  }

  private setupColliders(): void {
    // Generate facility bounding boxes
    this.aabbs.push(...SiteLayout.generateFacilityColliders());

    // Entrance gate pillars
    this.cylinders.push(
      { id: 'gate_pillar_left', x: -3.5, z: 0, radius: 1.4, maxY: 5.5 },
      { id: 'gate_pillar_right', x: 3.5, z: 0, radius: 1.4, maxY: 5.5 },
    );

    // Leang Pettae side rocks
    this.aabbs.push({
      id: 'col_pettae_rock_left',
      minX: 30,
      maxX: 34,
      minZ: -37,
      maxZ: -31,
    });
  }

  /**
   * Registers rich interactive discovery points for each facility in the park
   */
  private registerInteractableSites(): void {
    if (!this.interaction) return;

    for (const fac of Object.values(SITE_FACILITIES)) {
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

  public setInspectionPinsVisible(visible: boolean): void {
    this.inspectionPins.visible = visible;
  }

  public getGroundHeight(x: number, z: number): number {
    return getSiteGroundHeight(x, z);
  }

  public dispose(): void {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else if (obj.material) {
          obj.material.dispose();
        }
      }
    });
  }
}
