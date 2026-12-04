/**
 * @file FacilityBuildings.ts
 * Phase 2 — Object C: Ruang Rapat, Musala, dan Toilet
 * Simple, authentic heritage facility buildings cluster matching the official denah:
 * - Ruang Rapat (Meeting/Briefing Hall)
 * - Musala with traditional limasan hipped roof and ablution area
 * - Public Restrooms (Toilet)
 * - Connecting covered colonnade walkway
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class FacilityBuildings {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'FacilityBuildings_FacilityC';

    const cfg = SITE_FACILITIES.facilityBuildings;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    this.group.rotation.y = cfg.rotation[1];

    this.buildRuangRapat();
    this.buildMusala();
    this.buildToiletFacility();
    this.buildCoveredVeranda();
    this.buildSignboard();
  }

  /**
   * 1. Ruang Rapat (Meeting & Presentation Hall)
   */
  private buildRuangRapat(): void {
    const hallGroup = new THREE.Group();
    hallGroup.position.set(-5.5, 0, 0);

    // Wall box (width 7.0m, height 3.2m, depth 6.0m)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xede8df, roughness: 0.88 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(7.0, 3.2, 6.0), wallMat);
    walls.position.y = 1.6;
    walls.castShadow = true;
    walls.receiveShadow = true;
    hallGroup.add(walls);
    this.obstacleMeshes.push(walls);

    // Hipped roof
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 }); // Red tile
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 1.8, 4), roofMat);
    roof.position.y = 4.1;
    roof.scale.set(1.4, 1.0, 1.15);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    hallGroup.add(roof);

    // Front door & windows
    const woodMat = this.mats.woodDark;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.08), woodMat);
    door.position.set(0, 1.1, 3.02);
    hallGroup.add(door);

    const winMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 });
    const winL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 0.08), winMat);
    winL.position.set(-2.2, 1.6, 3.02);
    const winR = winL.clone();
    winR.position.x = 2.2;
    hallGroup.add(winL, winR);

    this.group.add(hallGroup);
  }

  /**
   * 2. Musala (Prayer Room) with limasan roof and crescent finial
   */
  private buildMusala(): void {
    const musalaGroup = new THREE.Group();
    musalaGroup.position.set(2.5, 0, 0);

    // Walls (width 5.2m, height 3.2m, depth 5.2m)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 5.2), wallMat);
    walls.position.y = 1.6;
    walls.castShadow = true;
    walls.receiveShadow = true;
    musalaGroup.add(walls);
    this.obstacleMeshes.push(walls);

    // Tiered limasan / pyramid roof
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.7 }); // Islamic green roof tile
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.0, 4), roofMat);
    roof.position.y = 4.2;
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    musalaGroup.add(roof);

    // Finial (mustaka)
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.9, 8), this.mats.bronze);
    finial.position.y = 5.4;
    musalaGroup.add(finial);

    // Ablution area (tempat wudhu) on side
    const wudhuMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 });
    const wudhuWall = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 2.4), wudhuMat);
    wudhuWall.position.set(3.0, 0.6, 0);
    musalaGroup.add(wudhuWall);

    this.group.add(musalaGroup);
  }

  /**
   * 3. Public Restrooms (Toilet)
   */
  private buildToiletFacility(): void {
    const toiletGroup = new THREE.Group();
    toiletGroup.position.set(8.5, 0, -1.0);

    // Wall box (width 4.0m, height 2.8m, depth 4.0m)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.8, 4.0), wallMat);
    walls.position.y = 1.4;
    walls.castShadow = true;
    walls.receiveShadow = true;
    toiletGroup.add(walls);
    this.obstacleMeshes.push(walls);

    // Flat concrete overhang roof
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 4.4), roofMat);
    roof.position.y = 2.9;
    toiletGroup.add(roof);

    // Toilet doors
    const doorMat = this.mats.woodDark;
    const doorP = new THREE.Mesh(new THREE.BoxGeometry(0.85, 2.0, 0.06), doorMat);
    doorP.position.set(-0.9, 1.0, 2.02);
    const doorW = doorP.clone();
    doorW.position.x = 0.9;
    toiletGroup.add(doorP, doorW);

    this.group.add(toiletGroup);
  }

  /**
   * 4. Covered veranda / colonnade walkway in front of all three facilities
   */
  private buildCoveredVeranda(): void {
    const verandaGroup = new THREE.Group();
    verandaGroup.position.set(1.0, 0, 3.8);

    // Paved walkway slab
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(20.0, 0.12, 2.4), floorMat);
    floor.position.y = 0.06;
    floor.receiveShadow = true;
    verandaGroup.add(floor);

    // Colonnade pillars
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7 });
    for (let x = -8.0; x <= 8.0; x += 3.2) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8, 12), pillarMat);
      col.position.set(x, 1.4, 1.0);
      col.castShadow = true;
      verandaGroup.add(col);
      this.obstacleMeshes.push(col);
    }

    // Canopy roof over walkway
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(20.2, 0.1, 2.6), canopyMat);
    canopy.position.set(0, 2.85, 0.1);
    canopy.castShadow = true;
    verandaGroup.add(canopy);

    this.group.add(verandaGroup);
  }

  /**
   * Signboard for Object C
   */
  private buildSignboard(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(-9.5, 0, 4.5);
    signGroup.rotation.y = Math.PI / 8;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), this.mats.woodDark);
    post.position.y = 0.7;
    signGroup.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('C. FASILITAS PENGUNJUNG', 256, 65);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '22px sans-serif';
    ctx.fillText('Ruang Rapat & Pertemuan', 256, 115);
    ctx.fillText('Musala Kawasan Cagar Budaya', 256, 155);
    ctx.fillText('Toilet Umum & Sanitasi', 256, 195);

    const boardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.06), boardMat);
    board.position.set(0, 1.35, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }
}
