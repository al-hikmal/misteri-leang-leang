/**
 * @file MainEntrance.ts
 * Phase 1: Realistic 3D Reconstruction of the Main Entrance of Taman Arkeologi Leang-Leang
 * Faithfully matches Google Street View & onsite photographs:
 * - Two massive gate pillars: natural stone guardhouse base with small square window + side canopy wing + outer round column + smooth cream cylindrical tower
 * - Animated hinged black wrought-iron double gate & see-through iron bar perimeter fences
 * - Paved interlocking-block entrance road, side parking apron & reception plaza
 * - Stone/gabion wall featuring bold blue lettering "ARCHAELOGICAL PARK"
 * - Small red-roof ticket & security building on the left with open front counter porch
 * - Authentic tropical rain trees flanking the gate
 */

import * as THREE from 'three';
import { createTropicalTree, type EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import type { AABBCollider, CylinderCollider } from '../../player/Collision';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class MainEntrance {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];
  public aabbs: AABBCollider[] = [];
  public cylinders: CylinderCollider[] = [];

  private leftGatePivot!: THREE.Group;
  private rightGatePivot!: THREE.Group;
  private statusLampMat!: THREE.MeshStandardMaterial;

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'MainEntranceZone';

    this.buildEntrancePillars();
    this.buildIronGatesAndFences();
    this.buildPavedRoadAndPlaza();
    this.buildArchaeologicalParkSignWall();
    this.buildLeftSecurityBuilding();
    this.buildEntranceTrees();
  }

  private markLocalDispose(mesh: THREE.Object3D): void {
    mesh.userData.disposeMaterial = true;
  }

  /**
   * Builds the iconic two entrance pillars + side concrete canopy wings seen in Street View
   */
  private buildEntrancePillars(): void {
    const pillarConfigs = [
      { x: -3.4, side: -1, name: 'LeftGatePillar' },
      { x: 3.4, side: 1, name: 'RightGatePillar' },
    ];

    const stoneBaseMat = new THREE.MeshStandardMaterial({
      color: 0xc2b294,
      map: this.textures.karstColor,
      normalMap: this.textures.karstNormal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: this.textures.karstRoughness,
      roughness: 0.94,
      metalness: 0.02,
    });

    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xe3dac2,
      roughness: 0.72,
      metalness: 0.03,
    });

    const concreteTrimMat = new THREE.MeshStandardMaterial({
      color: 0xd0c8b6,
      roughness: 0.84,
    });

    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x2a1e17,
      roughness: 0.45,
      metalness: 0.3,
    });

    this.statusLampMat = new THREE.MeshStandardMaterial({
      color: 0xb94a38,
      emissive: 0x6e2318,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });

    for (const cfg of pillarConfigs) {
      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(cfg.x, 0, 0);
      pillarGroup.name = cfg.name;

      // 1. Lower Stone Base Structure (octagonal-round masonry, radius 1.25m, height 2.35m)
      const baseMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.24, 1.3, 2.35, 16),
        stoneBaseMat,
      );
      baseMesh.position.y = 1.175;
      baseMesh.castShadow = true;
      baseMesh.receiveShadow = true;
      this.markLocalDispose(baseMesh);
      pillarGroup.add(baseMesh);
      this.obstacleMeshes.push(baseMesh);

      // 2. Small square observation window on front (facing Z+) + rear door trim
      const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.1), windowMat);
      windowFrame.position.set(0, 1.48, 1.24);
      this.markLocalDispose(windowFrame);

      const glassPane = new THREE.Mesh(
        new THREE.PlaneGeometry(0.48, 0.56),
        new THREE.MeshStandardMaterial({
          color: 0x162230,
          roughness: 0.15,
          metalness: 0.7,
        }),
      );
      glassPane.position.set(0, 1.48, 1.3);
      this.markLocalDispose(glassPane);
      pillarGroup.add(windowFrame, glassPane);

      // Blue ticket info notice on left pillar (as seen in Street View)
      if (cfg.side === -1) {
        const notice = new THREE.Mesh(
          new THREE.PlaneGeometry(0.36, 0.44),
          new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }),
        );
        notice.position.set(0, 1.48, 1.31);
        this.markLocalDispose(notice);
        pillarGroup.add(notice);
      }

      // 3. Concrete intermediate cantilever collar / flat brim
      const collarMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.5, 1.5, 0.18, 24),
        concreteTrimMat,
      );
      collarMesh.position.y = 2.42;
      collarMesh.castShadow = true;
      collarMesh.receiveShadow = true;
      this.markLocalDispose(collarMesh);
      pillarGroup.add(collarMesh);

      // 4. Side concrete awning wing extending outward + outer cream column (matches Street View)
      const wingLen = 3.2;
      const wingSlab = new THREE.Mesh(
        new THREE.BoxGeometry(wingLen, 0.16, 1.6),
        concreteTrimMat,
      );
      wingSlab.position.set(cfg.side * (1.2 + wingLen * 0.5), 2.42, 0);
      wingSlab.castShadow = true;
      wingSlab.receiveShadow = true;
      this.markLocalDispose(wingSlab);
      pillarGroup.add(wingSlab);

      const outerCol = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.22, 2.38, 12),
        creamMat,
      );
      outerCol.position.set(cfg.side * 3.9, 1.19, 0);
      outerCol.castShadow = true;
      outerCol.receiveShadow = true;
      this.markLocalDispose(outerCol);
      pillarGroup.add(outerCol);
      this.cylinders.push({
        id: `gate_outer_col_${cfg.side}`,
        x: cfg.x + cfg.side * 3.9,
        z: 0,
        radius: 0.35,
        maxY: 2.6,
      });

      // 5. Upper Smooth Cream Cylindrical Tower (radius 0.96m, height 2.55m)
      const topCylMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.96, 0.96, 2.55, 24),
        creamMat,
      );
      topCylMesh.position.y = 3.78;
      topCylMesh.castShadow = true;
      topCylMesh.receiveShadow = true;
      this.markLocalDispose(topCylMesh);
      pillarGroup.add(topCylMesh);

      // 6. Subtle top rim cap
      const capMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.04, 1.04, 0.1, 24),
        concreteTrimMat,
      );
      capMesh.position.y = 5.08;
      capMesh.castShadow = true;
      this.markLocalDispose(capMesh);
      pillarGroup.add(capMesh);

      // 7. Gate status beacon lamp on inner pillar side
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), this.statusLampMat);
      lamp.position.set(-cfg.side * 1.25, 2.22, 0.42);
      this.markLocalDispose(lamp);
      pillarGroup.add(lamp);

      this.group.add(pillarGroup);
    }
  }

  /**
   * Builds hinged animated black wrought-iron double entrance gate and see-through perimeter fences
   */
  private buildIronGatesAndFences(): void {
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      metalness: 0.82,
      roughness: 0.36,
    });
    const pierMat = new THREE.MeshStandardMaterial({
      color: 0xd6cdb9,
      roughness: 0.85,
    });

    const gateGroup = new THREE.Group();
    gateGroup.name = 'EntranceGates';

    const buildGateLeaf = (hingeX: number, dirToCenter: number): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(hingeX, 0, 0);

      const leafW = 2.1;
      const leafH = 1.65;
      const midX = dirToCenter * (leafW * 0.5);

      const topBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.05, 0.05), ironMat);
      topBar.position.set(midX, leafH, 0);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.04, 0.04), ironMat);
      midBar.position.set(midX, leafH * 0.52, 0);
      const botBar = new THREE.Mesh(new THREE.BoxGeometry(leafW, 0.05, 0.05), ironMat);
      botBar.position.set(midX, 0.14, 0);
      [topBar, midBar, botBar].forEach((m) => this.markLocalDispose(m));
      pivot.add(topBar, midBar, botBar);

      const barCount = 10;
      for (let b = 0; b < barCount; b++) {
        const bx = dirToCenter * ((b + 0.5) * (leafW / barCount));
        const barMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(0.016, 0.016, leafH - 0.12, 6),
          ironMat,
        );
        barMesh.position.set(bx, leafH * 0.5 + 0.06, 0);
        barMesh.castShadow = true;
        this.markLocalDispose(barMesh);
        pivot.add(barMesh);

        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 6), ironMat);
        tip.position.set(bx, leafH + 0.05, 0);
        this.markLocalDispose(tip);
        pivot.add(tip);
      }

      return pivot;
    };

    this.leftGatePivot = buildGateLeaf(-2.15, 1);
    this.rightGatePivot = buildGateLeaf(2.15, -1);
    gateGroup.add(this.leftGatePivot, this.rightGatePivot);
    this.obstacleMeshes.push(this.leftGatePivot, this.rightGatePivot);

    // See-through black iron bar perimeter fences extending left & right
    const fenceSpans = [
      { startX: -7.5, endX: -27.5 },
      { startX: 7.5, endX: 27.5 },
    ];

    for (const span of fenceSpans) {
      const minX = Math.min(span.startX, span.endX);
      const maxX = Math.max(span.startX, span.endX);
      const spanLen = maxX - minX;
      const midX = (minX + maxX) * 0.5;
      const fenceH = 1.45;

      // Low masonry curb wall under iron fence
      const curb = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.35, 0.22), pierMat);
      curb.position.set(midX, 0.175, 0);
      curb.receiveShadow = true;
      this.markLocalDispose(curb);
      gateGroup.add(curb);

      // Top & bottom iron rails
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.05, 0.05), ironMat);
      topRail.position.set(midX, fenceH, 0);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.04, 0.04), ironMat);
      midRail.position.set(midX, 0.9, 0);
      [topRail, midRail].forEach((m) => this.markLocalDispose(m));
      gateGroup.add(topRail, midRail);

      // Vertical fence bars every 0.35m (instanced for high FPS)
      const barCount = Math.floor(spanLen / 0.35);
      const barGeo = new THREE.CylinderGeometry(0.015, 0.015, fenceH - 0.35, 6);
      const instBars = new THREE.InstancedMesh(barGeo, ironMat, barCount);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < barCount; i++) {
        dummy.position.set(minX + (i + 0.5) * (spanLen / barCount), 0.35 + (fenceH - 0.35) * 0.5, 0);
        dummy.updateMatrix();
        instBars.setMatrixAt(i, dummy.matrix);
      }
      instBars.castShadow = true;
      this.markLocalDispose(instBars);
      gateGroup.add(instBars);

      // Masonry fence piers every 5m
      for (let px = minX; px <= maxX + 0.1; px += 5.0) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.62, 0.32), pierMat);
        pier.position.set(px, 0.81, 0);
        pier.castShadow = true;
        this.markLocalDispose(pier);
        gateGroup.add(pier);
      }
    }

    // Perimeter dense tropical hedge & boundary colliders across full site width (prevents bypassing gate)
    for (const [bx1, bx2, id] of [
      [-65, -4.6, 'fence_west_boundary'],
      [4.6, 65, 'fence_east_boundary'],
    ] as Array<[number, number, string]>) {
      this.aabbs.push({ id, minX: bx1, maxX: bx2, minZ: -0.45, maxZ: 0.45 });
    }

    // Dense natural hedgerow beyond iron fence wings
    for (const [hx1, hx2] of [
      [-65, -27.5],
      [27.5, 65],
    ]) {
      const len = hx2 - hx1;
      const hedge = new THREE.Mesh(
        new THREE.BoxGeometry(len, 1.9, 1.1),
        this.mats.foliageA,
      );
      hedge.position.set((hx1 + hx2) * 0.5, 0.95, 0);
      hedge.castShadow = true;
      hedge.receiveShadow = true;
      gateGroup.add(hedge);
    }

    this.group.add(gateGroup);
  }

  /**
   * Paved roadway leading up to the gate, outside parking bays, and arrival plaza inside
   */
  private buildPavedRoadAndPlaza(): void {
    const paverTexture = this.createPaverTexture();
    const paverMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: paverTexture,
      roughness: 0.92,
      metalness: 0.02,
    });

    // 1. Outside approach roadway (Z: 0 to 34, width 12m)
    const roadGeo = new THREE.PlaneGeometry(12, 34);
    roadGeo.rotateX(-Math.PI / 2);
    this.scalePaverUVs(roadGeo, 3, 8.5);
    const roadMesh = new THREE.Mesh(roadGeo, paverMat);
    roadMesh.position.set(0, 0.03, 17);
    roadMesh.receiveShadow = true;
    this.markLocalDispose(roadMesh);
    this.group.add(roadMesh);

    // 2. Side parking apron (left & right outside gate as seen in Street View)
    const parkingGeo = new THREE.PlaneGeometry(24, 18);
    parkingGeo.rotateX(-Math.PI / 2);
    this.scalePaverUVs(parkingGeo, 6, 4.5);
    const parkingMesh = new THREE.Mesh(parkingGeo, paverMat);
    parkingMesh.position.set(0, 0.025, 11);
    parkingMesh.receiveShadow = true;
    this.markLocalDispose(parkingMesh);
    this.group.add(parkingMesh);

    // 3. Concrete curbs lining outer approach road
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x7c786e, roughness: 0.9 });
    const leftCurb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 14), curbMat);
    leftCurb.position.set(-6.1, 0.07, 27);
    const rightCurb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 14), curbMat);
    rightCurb.position.set(6.1, 0.07, 27);
    [leftCurb, rightCurb].forEach((m) => this.markLocalDispose(m));
    this.group.add(leftCurb, rightCurb);

    // 4. Inside welcoming courtyard / reception plaza (Z: 0 to -16, width 20m)
    const plazaGeo = new THREE.PlaneGeometry(20, 16);
    plazaGeo.rotateX(-Math.PI / 2);
    this.scalePaverUVs(plazaGeo, 5, 4);
    const plazaMesh = new THREE.Mesh(plazaGeo, paverMat);
    plazaMesh.position.set(0, 0.03, -8);
    plazaMesh.receiveShadow = true;
    this.markLocalDispose(plazaMesh);
    this.group.add(plazaMesh);
  }

  private createPaverTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#77766f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const colors = ['#99958b', '#a29d92', '#918d83', '#aaa498', '#87857d'];
    const tileW = 64;
    const tileH = 32;
    for (let row = 0; row < canvas.height / tileH; row++) {
      const offset = row % 2 ? tileW / 2 : 0;
      for (let col = -1; col <= canvas.width / tileW; col++) {
        const x = col * tileW + offset + 2;
        const y = row * tileH + 2;
        ctx.fillStyle = colors[(row * 7 + col * 3 + 20) % colors.length];
        ctx.fillRect(x, y, tileW - 4, tileH - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.fillRect(x + 2, y + 2, tileW - 8, 2);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = 8;
    return texture;
  }

  private scalePaverUVs(geometry: THREE.BufferGeometry, repeatX: number, repeatY: number): void {
    const uv = geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeatX, uv.getY(i) * repeatY);
    }
    uv.needsUpdate = true;
  }

  /**
   * Builds the natural stone gabion wall with bold blue "ARCHAELOGICAL PARK" letters
   */
  private buildArchaeologicalParkSignWall(): void {
    const wallGroup = new THREE.Group();
    const cfg = SITE_FACILITIES.gabionSignWall;
    wallGroup.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    wallGroup.rotation.y = cfg.rotation[1];

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x8d867a,
      map: this.textures.karstColor,
      normalMap: this.textures.karstNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughness: 0.95,
      metalness: 0.02,
    });
    const stoneWall = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.75, 0.85), wallMat);
    stoneWall.position.y = 0.875;
    stoneWall.castShadow = true;
    stoneWall.receiveShadow = true;
    this.markLocalDispose(stoneWall);
    wallGroup.add(stoneWall);
    this.obstacleMeshes.push(stoneWall);

    this.aabbs.push({
      id: 'col_gabion_sign_wall',
      minX: cfg.position[0] - 3.6,
      maxX: cfg.position[0] + 3.6,
      minZ: cfg.position[2] - 0.8,
      maxZ: cfg.position[2] + 0.8,
      maxY: 2.0,
    });

    const coping = new THREE.Mesh(
      new THREE.BoxGeometry(7.4, 0.14, 1.0),
      new THREE.MeshStandardMaterial({ color: 0xa29b8d, roughness: 0.8 }),
    );
    coping.position.y = 1.82;
    coping.castShadow = true;
    this.markLocalDispose(coping);
    wallGroup.add(coping);

    // High-res Canvas lettering "ARCHAELOGICAL PARK" in royal blue (matching onsite spelling)
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 1024;
    signCanvas.height = 256;
    const sctx = signCanvas.getContext('2d')!;
    sctx.clearRect(0, 0, 1024, 256);

    sctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
    sctx.font = '900 66px "Arial Black", sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.fillText('ARCHAELOGICAL PARK', 515, 132);

    sctx.fillStyle = '#1d4ed8';
    sctx.fillText('ARCHAELOGICAL PARK', 512, 128);
    sctx.strokeStyle = '#93c5fd';
    sctx.lineWidth = 2.5;
    sctx.strokeText('ARCHAELOGICAL PARK', 512, 128);

    const signTexture = new THREE.CanvasTexture(signCanvas);
    signTexture.colorSpace = THREE.SRGBColorSpace;
    signTexture.anisotropy = 8;
    const signPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(6.6, 1.4),
      new THREE.MeshBasicMaterial({
        map: signTexture,
        transparent: true,
        side: THREE.DoubleSide,
      }),
    );
    signPlane.position.set(0, 0.92, 0.45);
    this.markLocalDispose(signPlane);
    wallGroup.add(signPlane);

    this.group.add(wallGroup);
  }

  /**
   * Small red-roof security / ticket building on the left side of entrance,
   * including an open front counter porch where the Map & Battery Cell are placed.
   */
  private buildLeftSecurityBuilding(): void {
    const secGroup = new THREE.Group();
    const cfg = SITE_FACILITIES.entranceSecurityBuilding;
    secGroup.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xe2dcd0,
      roughness: 0.88,
    });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.75, 4.4), wallMat);
    walls.position.y = 1.375;
    walls.castShadow = true;
    walls.receiveShadow = true;
    this.markLocalDispose(walls);
    secGroup.add(walls);
    this.obstacleMeshes.push(walls);

    // Red clay-tile hipped roof matching Street View
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xb91c1c,
      roughness: 0.72,
      metalness: 0.05,
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.45, 4), roofMat);
    roof.position.y = 3.45;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1.0, 1.15);
    roof.castShadow = true;
    this.markLocalDispose(roof);
    secGroup.add(roof);

    // Front ticket counter window & door facing +Z
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.0, 0.06), this.mats.woodDark);
    door.position.set(1.0, 1.0, 2.22);
    const windowGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 1.05, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 }),
    );
    windowGlass.position.set(-0.65, 1.45, 2.22);
    this.markLocalDispose(windowGlass);
    secGroup.add(door, windowGlass);

    // Front porch canopy & wooden reception desk counter at Z = +2.7 (world Z = 5.2)
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.1, 1.6), roofMat);
    porchRoof.position.set(0, 2.45, 2.85);
    porchRoof.rotation.x = 0.14;
    porchRoof.castShadow = true;
    this.markLocalDispose(porchRoof);
    secGroup.add(porchRoof);

    // Porch posts
    for (const px of [-1.95, 1.95]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 8), this.mats.woodDark);
      post.position.set(px, 1.2, 3.45);
      post.castShadow = true;
      secGroup.add(post);
    }

    // Open wooden ticket/research counter table right in front of window (world [-10.8, 0, 5.2])
    const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.9), this.mats.woodDark);
    counterBase.position.set(0.4, 0.425, 2.75);
    counterBase.castShadow = true;
    counterBase.receiveShadow = true;
    const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.08, 1.05), this.mats.wood);
    counterTop.position.set(0.4, 0.89, 2.75);
    counterTop.castShadow = true;
    counterTop.receiveShadow = true;
    secGroup.add(counterBase, counterTop);

    // Warm desk lantern beside counter
    const lanternGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.24, 8),
      new THREE.MeshStandardMaterial({
        color: 0xffd584,
        emissive: 0xffa73b,
        emissiveIntensity: 1.5,
      }),
    );
    lanternGlass.position.set(-0.6, 1.06, 2.75);
    this.markLocalDispose(lanternGlass);
    secGroup.add(lanternGlass);

    this.aabbs.push({
      id: 'col_ticket_counter',
      minX: cfg.position[0] - 0.9,
      maxX: cfg.position[0] + 1.7,
      minZ: cfg.position[2] + 2.2,
      maxZ: cfg.position[2] + 3.25,
      maxY: 1.5,
    });

    this.group.add(secGroup);
  }

  /**
   * Realistic large tropical shade trees around the entrance
   */
  private buildEntranceTrees(): void {
    const treePositions = [
      { x: -8.2, z: -4.8, s: 1.35, seed: 11 },
      { x: 8.6, z: -4.2, s: 1.4, seed: 22 },
      { x: -16.0, z: 7.5, s: 1.25, seed: 33 },
      { x: 11.5, z: 12.0, s: 1.25, seed: 44 },
      { x: -12.0, z: 22.0, s: 1.3, seed: 55 },
      { x: 12.0, z: 23.0, s: 1.3, seed: 66 },
    ];

    for (const tp of treePositions) {
      const tree = createTropicalTree(this.mats, tp.s, tp.seed);
      tree.position.set(tp.x, 0, tp.z);
      this.group.add(tree);
      this.obstacleMeshes.push(tree);
      this.cylinders.push({
        id: `entrance_tree_${tp.seed}`,
        x: tp.x,
        z: tp.z,
        radius: 0.55 * tp.s,
      });
    }
  }

  /**
   * Animates the black wrought-iron double gate swinging open when unlocked
   */
  public setGateOpenAlpha(alpha: number, unlocked: boolean): void {
    const clamped = Math.max(0, Math.min(1, alpha));
    // Swing inward toward the reception courtyard
    this.leftGatePivot.rotation.y = clamped * 1.45;
    this.rightGatePivot.rotation.y = -clamped * 1.45;

    if (unlocked) {
      this.statusLampMat.color.setHex(0x4ade80);
      this.statusLampMat.emissive.setHex(0x22c55e);
    } else {
      this.statusLampMat.color.setHex(0xb94a38);
      this.statusLampMat.emissive.setHex(0x6e2318);
    }
  }
}
