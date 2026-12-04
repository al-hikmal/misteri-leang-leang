/**
 * @file BolaLeppangeng.ts
 * Phase 2 — Object A: Bola Leppangeng
 * Authentic traditional Bugis/Makassar wooden stilt house reconstruction.
 * Features:
 * - Elevated wooden timber stilt structure on wooden column posts (aliri)
 * - Wooden plank flooring with front veranda & balustrades
 * - Traditional front access timber staircase
 * - Multi-tiered saddle gable roof featuring Bugis timpa-laja ornament
 * - Integration with visitor footpaths and informational plaque
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class BolaLeppangeng {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'BolaLeppangeng_FacilityA';

    const cfg = SITE_FACILITIES.bolaLeppangeng;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    this.group.rotation.y = cfg.rotation[1];

    this.buildStiltFoundation();
    this.buildHouseBody();
    this.buildTraditionalBugisRoof();
    this.buildAccessStaircase();
    this.buildInformationalSign();
  }

  /**
   * Stilt foundation: 4x5 grid of wooden columns (aliri) supporting the elevated floor
   */
  private buildStiltFoundation(): void {
    const woodMat = this.mats.woodDark;
    const postHeight = 2.2;
    const rows = 4;
    const cols = 5;
    const spacingX = 2.5;
    const spacingZ = 2.0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = (c - (cols - 1) / 2) * spacingX;
        const pz = (r - (rows - 1) / 2) * spacingZ;

        // Timber post
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, postHeight, 8), woodMat);
        post.position.set(px, postHeight / 2, pz);
        post.castShadow = true;
        this.group.add(post);
        this.obstacleMeshes.push(post);

        // Stone pillar footings (umpak)
        const footing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 0.55), this.mats.stonePedestal);
        footing.position.set(px, 0.12, pz);
        footing.receiveShadow = true;
        this.group.add(footing);
      }
    }

    // Horizontal timber beams connecting the stilts
    const floorBeamX = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.2, 0.25), woodMat);
    floorBeamX.position.set(0, postHeight - 0.1, 0);
    this.group.add(floorBeamX);
  }

  /**
   * House body: elevated wooden deck, plank walls, windows, and front veranda
   */
  private buildHouseBody(): void {
    const woodMat = this.mats.wood;
    const darkWoodMat = this.mats.woodDark;
    const floorY = 2.2;

    // 1. Elevated wooden floor deck (width 11.2m, depth 7.8m)
    const floorGeo = new THREE.BoxGeometry(11.2, 0.18, 7.8);
    const floorMesh = new THREE.Mesh(floorGeo, woodMat);
    floorMesh.position.set(0, floorY + 0.09, 0);
    floorMesh.receiveShadow = true;
    floorMesh.castShadow = true;
    this.group.add(floorMesh);

    // 2. Main house walls (width 9.0m, height 2.8m, depth 6.2m)
    const wallGeo = new THREE.BoxGeometry(9.0, 2.8, 6.2);
    const wallMesh = new THREE.Mesh(wallGeo, woodMat);
    wallMesh.position.set(0, floorY + 1.49, -0.4);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.group.add(wallMesh);
    this.obstacleMeshes.push(wallMesh);

    // 3. Front Veranda / Lobe Porch (Z: 2.7m to 3.8m)
    // Wooden railings
    const railingMat = darkWoodMat;
    const frontRailL = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 0.08), railingMat);
    frontRailL.position.set(-2.6, floorY + 0.5, 3.7);
    const frontRailR = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.85, 0.08), railingMat);
    frontRailR.position.set(2.6, floorY + 0.5, 3.7);
    this.group.add(frontRailL, frontRailR);

    // Veranda balusters
    for (let i = -4.2; i <= 4.2; i += 0.4) {
      if (Math.abs(i) > 0.9) {
        const baluster = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6), railingMat);
        baluster.position.set(i, floorY + 0.45, 3.7);
        this.group.add(baluster);
      }
    }

    // Carved wooden entrance door on front wall
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 0.08), darkWoodMat);
    door.position.set(0, floorY + 1.15, 2.72);
    this.group.add(door);
  }

  /**
   * Multi-tiered saddle gable roof with authentic Bugis timpa-laja ornament
   */
  private buildTraditionalBugisRoof(): void {
    const roofY = 5.1;
    const thatchMat = new THREE.MeshStandardMaterial({
      color: 0x422a18, // Weathered dark wood shingle / ijuk
      roughness: 0.9,
    });
    const darkWood = this.mats.woodDark;

    // 1. Lower pitched roof tier
    const lowerRoofGeo = new THREE.ConeGeometry(7.8, 2.6, 4);
    const lowerRoof = new THREE.Mesh(lowerRoofGeo, thatchMat);
    lowerRoof.position.set(0, roofY + 1.2, -0.4);
    lowerRoof.rotation.y = Math.PI / 4;
    lowerRoof.scale.set(1.4, 1.0, 1.0);
    lowerRoof.castShadow = true;
    this.group.add(lowerRoof);

    // 2. Upper ridge gable & timpa-laja (stepped triangular gable ornament symbolizing status)
    const upperGableGeo = new THREE.ConeGeometry(5.2, 1.8, 4);
    const upperGable = new THREE.Mesh(upperGableGeo, thatchMat);
    upperGable.position.set(0, roofY + 2.5, -0.4);
    upperGable.rotation.y = Math.PI / 4;
    upperGable.scale.set(1.2, 1.0, 0.85);
    upperGable.castShadow = true;
    this.group.add(upperGable);

    // Bugis ridge crest finials (anjong) on both ridge ends
    const crestFront = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.2, 6), darkWood);
    crestFront.position.set(0, roofY + 3.2, 2.8);
    crestFront.rotation.x = 0.25;
    const crestBack = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.2, 6), darkWood);
    crestBack.position.set(0, roofY + 3.2, -3.6);
    crestBack.rotation.x = -0.25;
    this.group.add(crestFront, crestBack);
  }

  /**
   * Front wooden staircase connecting ground to elevated veranda
   */
  private buildAccessStaircase(): void {
    const stepCount = 9;
    const stairW = 1.6;
    const totalH = 2.2;
    const totalD = 2.8;
    const darkWood = this.mats.woodDark;

    const stairGroup = new THREE.Group();
    stairGroup.position.set(0, 0, 3.8);

    for (let s = 0; s < stepCount; s++) {
      // Highest tread meets the veranda; the lower treads descend toward +Z.
      const progress = (s + 0.5) / stepCount;
      const stepY = totalH * (1 - progress);
      const stepZ = progress * totalD;
      const tread = new THREE.Mesh(new THREE.BoxGeometry(stairW, 0.12, totalD / stepCount + 0.05), darkWood);
      tread.position.set(0, stepY, stepZ);
      tread.castShadow = true;
      tread.receiveShadow = true;
      stairGroup.add(tread);
    }

    // Stair handrails
    const railL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, totalD * 1.3, 8), darkWood);
    railL.position.set(-stairW / 2 - 0.05, totalH * 0.55 + 0.45, totalD / 2);
    railL.rotation.x = -Math.atan2(totalH, totalD);
    const railR = railL.clone();
    railR.position.x = stairW / 2 + 0.05;
    stairGroup.add(railL, railR);

    this.group.add(stairGroup);
    this.obstacleMeshes.push(stairGroup);
  }

  /**
   * Historical / Informational signboard in front of Bola Leppangeng
   */
  private buildInformationalSign(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(3.2, 0, 6.0);
    signGroup.rotation.y = -Math.PI / 8;

    // Wooden post
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.12), this.mats.woodDark);
    post.position.y = 0.8;
    signGroup.add(post);

    // Canvas board
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 36px serif';
    ctx.textAlign = 'center';
    ctx.fillText('A. BOLA LEPPANGENG', 256, 60);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '22px sans-serif';
    ctx.fillText('Rumah Adat Kayu Tradisional Bugis', 256, 110);
    ctx.fillText('Balai Pelestarian Cagar Budaya', 256, 155);
    ctx.fillText('Taman Arkeologi Leang-Leang', 256, 200);

    const signBoardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.06), signBoardMat);
    board.position.set(0, 1.45, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }
}
