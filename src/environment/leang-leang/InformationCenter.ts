/**
 * @file InformationCenter.ts
 * Phase 2 — Object B: Pusat Informasi Gambar Prasejarah
 * Faithful 3D architectural reconstruction of the iconic A-frame triangular building
 * shown in photographic documentation (sulsel.idntimes.com / site photos):
 * - Distinctive steep triangular A-frame roof and timber/steel structural trusses
 * - Floor-to-ceiling multi-pane triangular glass facade
 * - Raised foundation platform with entrance deck & front steps
 * - Surrounding karst foundation boulders & tropical trees
 * - Informational signboard for Object B
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class InformationCenter {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'InformationCenter_FacilityB';

    const cfg = SITE_FACILITIES.informationCenter;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    this.group.rotation.y = cfg.rotation[1];

    this.buildBaseFoundation();
    this.buildAFrameStructure();
    this.buildGlassFacade();
    this.buildEntranceTerraceAndStairs();
    this.buildSurroundingKarstBoulders();
    this.buildSignboard();
  }

  /**
   * Raised dark stone / concrete foundation plinth
   */
  private buildBaseFoundation(): void {
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x334155, // Dark slate concrete
      roughness: 0.85,
    });

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.8, 14.4), plinthMat);
    plinth.position.y = 0.4;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    this.group.add(plinth);
    this.obstacleMeshes.push(plinth);
  }

  /**
   * Steep triangular A-frame rafters and roof structure
   */
  private buildAFrameStructure(): void {
    const width = 10.8;
    const height = 9.8;
    const depth = 13.8;
    const frameWoodMat = this.mats.woodDark;
    const roofPanelMat = new THREE.MeshStandardMaterial({
      color: 0x27272a, // Dark charcoal standing seam metal / shingles
      roughness: 0.65,
      metalness: 0.25,
      side: THREE.DoubleSide,
    });

    // 1. Triangular A-frame side rafters (angled beams on left and right)
    const rafterLen = Math.hypot(width / 2, height);
    const rafterAngle = Math.atan2(height, width / 2);

    const rafterGeo = new THREE.BoxGeometry(0.24, rafterLen, 0.28);

    // Front arch rafters
    const leftRafterFront = new THREE.Mesh(rafterGeo, frameWoodMat);
    leftRafterFront.position.set(-width / 4, 0.8 + height / 2, depth / 2);
    leftRafterFront.rotation.z = rafterAngle - Math.PI / 2;
    leftRafterFront.castShadow = true;

    const rightRafterFront = new THREE.Mesh(rafterGeo, frameWoodMat);
    rightRafterFront.position.set(width / 4, 0.8 + height / 2, depth / 2);
    rightRafterFront.rotation.z = Math.PI / 2 - rafterAngle;
    rightRafterFront.castShadow = true;

    this.group.add(leftRafterFront, rightRafterFront);

    // Back arch rafters
    const leftRafterBack = leftRafterFront.clone();
    leftRafterBack.position.z = -depth / 2;
    const rightRafterBack = rightRafterFront.clone();
    rightRafterBack.position.z = -depth / 2;
    this.group.add(leftRafterBack, rightRafterBack);

    // 2. Sloped Roof Panels (Left slope and Right slope)
    const slopeWidth = rafterLen;
    const leftRoofGeo = new THREE.PlaneGeometry(slopeWidth, depth);
    leftRoofGeo.rotateY(Math.PI / 2);
    leftRoofGeo.rotateZ(rafterAngle - Math.PI / 2);
    const leftRoof = new THREE.Mesh(leftRoofGeo, roofPanelMat);
    leftRoof.position.set(-width / 4, 0.8 + height / 2, 0);
    leftRoof.castShadow = true;
    leftRoof.receiveShadow = true;

    const rightRoofGeo = new THREE.PlaneGeometry(slopeWidth, depth);
    rightRoofGeo.rotateY(-Math.PI / 2);
    rightRoofGeo.rotateZ(Math.PI / 2 - rafterAngle);
    const rightRoof = new THREE.Mesh(rightRoofGeo, roofPanelMat);
    rightRoof.position.set(width / 4, 0.8 + height / 2, 0);
    rightRoof.castShadow = true;
    rightRoof.receiveShadow = true;

    this.group.add(leftRoof, rightRoof);
    this.obstacleMeshes.push(leftRoof, rightRoof);

    // Ridge beam along peak
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, depth + 0.4), frameWoodMat);
    ridgeBeam.position.set(0, 0.8 + height, 0);
    ridgeBeam.castShadow = true;
    this.group.add(ridgeBeam);
  }

  /**
   * Iconic floor-to-ceiling multi-pane triangular glass facade on the front
   */
  private buildGlassFacade(): void {
    const facadeGroup = new THREE.Group();
    facadeGroup.position.set(0, 0.8, 6.75); // front edge

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9, // Crisp white/light frame as seen in photos
      roughness: 0.3,
      metalness: 0.4,
    });

    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.75,
      transparent: true,
      opacity: 0.88,
    });

    // Horizontal muntins/transoms
    const tierHeights = [2.2, 4.4, 6.6, 8.2];
    for (const th of tierHeights) {
      const tierWidth = (1 - th / 9.8) * 10.0;
      if (tierWidth > 0.8) {
        const hBar = new THREE.Mesh(new THREE.BoxGeometry(tierWidth, 0.08, 0.08), frameMat);
        hBar.position.y = th;
        facadeGroup.add(hBar);
      }
    }

    // Vertical mullions
    const verticalX = [-3.0, -1.5, 0, 1.5, 3.0];
    for (const vx of verticalX) {
      const vHeight = (1 - Math.abs(vx) / 5.2) * 9.4;
      if (vHeight > 1.2) {
        const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, vHeight, 0.08), frameMat);
        vBar.position.set(vx, vHeight / 2, 0);
        facadeGroup.add(vBar);
      }
    }

    // Glass panel sheets
    const glassPane = new THREE.Mesh(new THREE.BufferGeometry(), glassMat);
    // Custom triangle geometry for the facade glass
    const vertices = new Float32Array([
      -5.0, 0.0, -0.02,
       5.0, 0.0, -0.02,
       0.0, 9.4, -0.02,
    ]);
    glassPane.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    glassPane.geometry.computeVertexNormals();
    facadeGroup.add(glassPane);

    // Double glass entrance door in center
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.2, 0.1), frameMat);
    doorFrame.position.set(0, 1.1, 0.04);
    facadeGroup.add(doorFrame);

    this.group.add(facadeGroup);
  }

  /**
   * Raised entrance porch terrace with steps and steel tube handrails
   */
  private buildEntranceTerraceAndStairs(): void {
    const terraceGroup = new THREE.Group();
    terraceGroup.position.set(0, 0, 7.6);

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const deckMat = this.mats.wood;

    // 1. Porch Deck (width 4.5m, depth 2.4m, height 0.75m)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.75, 2.4), deckMat);
    deck.position.set(0, 0.375, 1.2);
    deck.receiveShadow = true;
    deck.castShadow = true;
    terraceGroup.add(deck);

    // 2. Steps leading down to ground
    const stepCount = 4;
    for (let s = 0; s < stepCount; s++) {
      const sy = (s + 0.5) * (0.75 / stepCount);
      const sz = 2.4 + (stepCount - 1 - s) * 0.45;
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.5), deckMat);
      stepMesh.position.set(0, sy, sz);
      stepMesh.receiveShadow = true;
      stepMesh.castShadow = true;
      terraceGroup.add(stepMesh);
    }

    // 3. Modern steel railings on porch
    const railMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.3 });
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 2.4), railMat);
    leftRail.position.set(-2.25, 1.15, 1.2);
    const rightRail = leftRail.clone();
    rightRail.position.x = 2.25;
    terraceGroup.add(leftRail, rightRail);

    this.group.add(terraceGroup);
    this.obstacleMeshes.push(deck);
  }

  /**
   * Karst foundation boulders framing the building
   */
  private buildSurroundingKarstBoulders(): void {
    const boulderPositions = [
      { x: -5.8, z: 4.8, s: 1.4 },
      { x: -6.2, z: 2.2, s: 1.8 },
      { x: 5.6, z: 3.5, s: 1.5 },
      { x: 6.4, z: 0.5, s: 1.6 },
    ];

    for (const bp of boulderPositions) {
      const boulder = new THREE.Mesh(
        new THREE.DodecahedronGeometry(bp.s, 1),
        this.mats.karstDark,
      );
      boulder.position.set(bp.x, bp.s * 0.65, bp.z);
      boulder.scale.set(1.0, 1.3, 0.9);
      boulder.rotation.set(0.2, bp.x, -0.15);
      boulder.castShadow = true;
      boulder.receiveShadow = true;
      this.group.add(boulder);
      this.obstacleMeshes.push(boulder);
    }
  }

  /**
   * Informational sign for Object B
   */
  private buildSignboard(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(-3.2, 0, 10.5);
    signGroup.rotation.y = Math.PI / 10;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), this.mats.woodDark);
    post.position.y = 0.75;
    signGroup.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 32px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('B. PUSAT INFORMASI', 256, 58);
    ctx.fillText('GAMBAR PRASEJARAH', 256, 102);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '22px sans-serif';
    ctx.fillText('Galeri Edukasi Arkeologi Maros', 256, 155);
    ctx.fillText('Arsitektur Khas Segitiga A-Frame', 256, 198);

    const boardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.06), boardMat);
    board.position.set(0, 1.4, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }
}
