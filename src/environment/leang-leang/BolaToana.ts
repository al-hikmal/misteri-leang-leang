/**
 * @file BolaToana.ts
 * Phase 2 — Object E: Bola Toana
 * Traditional wooden pavilion and guest house located at the northern sector
 * of the park beyond the stone garden.
 * Features:
 * - Traditional timber post stilt architecture
 * - Open breezy wooden pavilion deck with perimeter balustrades
 * - Bugis hipped gable roof structure with carved rafters
 * - Entrance staircase and official site information sign
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class BolaToana {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'BolaToana_FacilityE';

    const cfg = SITE_FACILITIES.bolaToana;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    this.group.rotation.y = cfg.rotation[1];

    this.buildStiltsAndDeck();
    this.buildPavilionStructure();
    this.buildTraditionalRoof();
    this.buildStairs();
    this.buildSignboard();
  }

  private buildStiltsAndDeck(): void {
    const woodDark = this.mats.woodDark;
    const wood = this.mats.wood;
    const floorY = 1.8;

    // 4x4 Grid of wooden stilts
    for (let x = -3.6; x <= 3.6; x += 2.4) {
      for (let z = -2.8; z <= 2.8; z += 1.85) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, floorY, 8), woodDark);
        post.position.set(x, floorY / 2, z);
        post.castShadow = true;
        this.group.add(post);
        this.obstacleMeshes.push(post);

        const footing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.48), this.mats.stonePedestal);
        footing.position.set(x, 0.1, z);
        this.group.add(footing);
      }
    }

    // Elevated timber floor deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.16, 7.6), wood);
    deck.position.set(0, floorY + 0.08, 0);
    deck.castShadow = true;
    deck.receiveShadow = true;
    this.group.add(deck);
    this.obstacleMeshes.push(deck);
  }

  private buildPavilionStructure(): void {
    const floorY = 1.88;
    const darkWood = this.mats.woodDark;

    // Perimeter wooden balustrades & columns
    const perimeterColumns = [
      [-4.2, -3.2], [4.2, -3.2],
      [-4.2, 3.2], [4.2, 3.2],
      [-4.2, 0], [4.2, 0],
    ];

    for (const [cx, cz] of perimeterColumns) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), darkWood);
      col.position.set(cx, floorY + 1.3, cz);
      col.castShadow = true;
      this.group.add(col);
    }

    // Traditional wooden railing along the deck
    const railMat = darkWood;
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 7.2), railMat);
    leftRail.position.set(-4.4, floorY + 0.45, 0);
    const rightRail = leftRail.clone();
    rightRail.position.x = 4.4;
    const backRail = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.85, 0.08), railMat);
    backRail.position.set(0, floorY + 0.45, -3.5);
    this.group.add(leftRail, rightRail, backRail);

    // Enclosed interior rear room
    const room = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 2.5, 3.0),
      new THREE.MeshStandardMaterial({ color: 0x5a3825, roughness: 0.8 }),
    );
    room.position.set(0, floorY + 1.25, -1.8);
    room.castShadow = true;
    this.group.add(room);
    this.obstacleMeshes.push(room);
  }

  private buildTraditionalRoof(): void {
    const roofY = 4.5;
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0x3d2817, // Traditional dark timber shingles
      roughness: 0.85,
    });

    const roofGeo = new THREE.ConeGeometry(7.2, 2.4, 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, roofY + 1.2, 0);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.4, 1.0, 1.15);
    roof.castShadow = true;
    this.group.add(roof);

    // Decorative ridge crest
    const crest = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.15, 0.15), this.mats.woodDark);
    crest.position.set(0, roofY + 2.45, 0);
    this.group.add(crest);
  }

  private buildStairs(): void {
    const stairGroup = new THREE.Group();
    stairGroup.position.set(0, 0, 3.8);
    const steps = 6;
    const totalH = 1.88;
    const totalD = 2.0;

    for (let s = 0; s < steps; s++) {
      const progress = (s + 0.5) / steps;
      // The upper tread meets the deck; each tread descends toward the path at +Z.
      const sy = totalH * (1 - progress);
      const sz = progress * totalD;
      const stepMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.12, totalD / steps + 0.06),
        this.mats.woodDark,
      );
      stepMesh.position.set(0, sy, sz);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      stairGroup.add(stepMesh);
    }

    const railMat = new THREE.MeshStandardMaterial({ color: 0x49301f, roughness: 0.82 });
    const railLength = Math.hypot(totalH, totalD);
    for (const sideX of [-0.92, 0.92]) {
      const rail = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, railLength, 8),
        railMat,
      );
      rail.position.set(sideX, totalH / 2 + 0.82, totalD / 2);
      // Slope upward toward the deck at -Z, matching the corrected tread direction.
      rail.rotation.x = -Math.atan2(totalH, totalD);
      rail.castShadow = true;
      stairGroup.add(rail);
    }

    this.group.add(stairGroup);
    this.obstacleMeshes.push(stairGroup);
  }

  private buildSignboard(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(2.6, 0, 5.2);
    signGroup.rotation.y = -Math.PI / 10;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), this.mats.woodDark);
    post.position.y = 0.75;
    signGroup.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('E. BOLA TOANA', 256, 65);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '22px sans-serif';
    ctx.fillText('Paviliun Tradisional Taman Karst', 256, 120);
    ctx.fillText('Area Istirahat & Edukasi Budaya', 256, 165);

    const boardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.06), boardMat);
    board.position.set(0, 1.4, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }
}
