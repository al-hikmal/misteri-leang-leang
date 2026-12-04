/**
 * @file LeangPettaKere.ts
 * Phase 4 — Object F: Leang Petta Kere (High Cliffside Cave at ~15m Elevation)
 * Faithful 3D reconstruction matching archaeological photos:
 * - Positioned high up on the vertical limestone cliff face (~15 meters elevation)
 * - Cliffside staircase system hugging the rock wall with timber steps and safety railings
 * - Narrow cliffside viewing platform / terrace at the mouth of the cave
 * - Natural limestone rock niche / alcove with rough eroded limestone surfaces
 * - Ancient rock art: prehistoric hand stencils (cap tangan) and babirusa paintings
 * - Bounding colliders along the stairs and terrace so the player ascends realistically
 * - Official site informational signboard
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { PETTA_KERE_STAIR_PATH, SITE_FACILITIES } from './SiteLayoutConfig';

export class LeangPettaKere {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'LeangPettaKere_FacilityF';

    const cfg = SITE_FACILITIES.leangPettaKere;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    // The cave mouth faces the lower terrace; keeping this group unrotated also
    // aligns its stair geometry with the shared walkable-height profile.
    this.group.rotation.y = 0;

    this.buildCliffCavernNiche();
    this.buildPrehistoricRockArtPaintings();
    this.buildCliffTerracePlatform();
    this.buildAscendingCliffStairs();
    this.buildSignboard();
  }

  /**
   * Natural limestone cavern niche / alcove perched ~15m on the cliff wall
   */
  private buildCliffCavernNiche(): void {
    const karstMat = this.mats.karstDark;

    // Overhanging cliff brow above the cave mouth
    const browGeo = new THREE.SphereGeometry(6.2, 16, 12, 0, Math.PI, 0, Math.PI / 2);
    const brow = new THREE.Mesh(browGeo, karstMat);
    brow.position.set(0, 1.2, -1.0);
    brow.rotation.x = Math.PI / 2;
    brow.scale.set(1.3, 1.2, 0.9);
    brow.castShadow = true;
    brow.receiveShadow = true;
    this.group.add(brow);
    this.obstacleMeshes.push(brow);

    // Cavern rear wall & floor
    const rearWall = new THREE.Mesh(
      new THREE.BoxGeometry(8.5, 5.0, 0.8),
      this.mats.karst,
    );
    rearWall.position.set(0, 2.5, -4.2);
    this.group.add(rearWall);
    this.obstacleMeshes.push(rearWall);

    // Natural stone floor of the grotto
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.6, 6.0),
      this.mats.stonePedestal,
    );
    floor.position.set(0, -0.3, -2.0);
    floor.receiveShadow = true;
    this.group.add(floor);
  }

  /**
   * World-famous prehistoric hand stencils and wild boar (babirusa) rock paintings
   */
  private buildPrehistoricRockArtPaintings(): void {
    // 1. Hand stencils (cap tangan oker merah) on cave wall
    const artPlaneGeo = new THREE.PlaneGeometry(3.6, 2.2);
    const artMat = new THREE.MeshStandardMaterial({
      map: this.textures.handStencilArt,
      roughness: 0.9,
      transparent: true,
      opacity: 0.92,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const artMesh = new THREE.Mesh(artPlaneGeo, artMat);
    artMesh.position.set(-0.8, 2.6, -3.75);
    artMesh.receiveShadow = true;
    this.group.add(artMesh);

    // 2. Babirusa painting canvas representation
    const babirusaCanvas = document.createElement('canvas');
    babirusaCanvas.width = 512;
    babirusaCanvas.height = 256;
    const bctx = babirusaCanvas.getContext('2d')!;
    bctx.fillStyle = 'rgba(0,0,0,0)';
    bctx.fillRect(0, 0, 512, 256);

    // Draw stylized red-ochre silhouette of the famous Leang-Leang babirusa
    bctx.fillStyle = '#991b1b'; // Red ochre
    bctx.beginPath();
    // Body ellipse
    bctx.ellipse(256, 128, 140, 70, -0.05, 0, Math.PI * 2);
    bctx.fill();
    // Head & snout
    bctx.beginPath();
    bctx.moveTo(380, 110);
    bctx.lineTo(470, 130);
    bctx.lineTo(440, 160);
    bctx.lineTo(370, 150);
    bctx.fill();
    // Curved tusks
    bctx.strokeStyle = '#7f1d1d';
    bctx.lineWidth = 8;
    bctx.beginPath();
    bctx.arc(430, 115, 30, Math.PI * 0.8, Math.PI * 1.8);
    bctx.stroke();
    // Four legs
    const legs = [170, 220, 310, 360];
    for (const lx of legs) {
      bctx.fillRect(lx, 180, 22, 60);
    }

    const babirusaTex = new THREE.CanvasTexture(babirusaCanvas);
    const babirusaMat = new THREE.MeshStandardMaterial({
      map: babirusaTex,
      transparent: true,
      opacity: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const babirusaMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.4), babirusaMat);
    babirusaMesh.position.set(1.4, 2.3, -3.75);
    this.group.add(babirusaMesh);
  }

  /**
   * Narrow cliff terrace platform perched outside the cave mouth
   */
  private buildCliffTerracePlatform(): void {
    const terraceGroup = new THREE.Group();
    terraceGroup.position.set(0, 0, 1.2);

    const steel = new THREE.MeshStandardMaterial({ color: 0x444d50, metalness: 0.68, roughness: 0.52 });

    // Small metal landing at the cave mouth, matching the steel stair structure.
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.18, 2.6), steel);
    deck.position.set(0, -0.09, 0);
    deck.receiveShadow = true;
    terraceGroup.add(deck);

    // Supporting cantilever timber struts underneath hugging the cliff
    for (let x = -2.4; x <= 2.4; x += 1.6) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8), steel);
      strut.position.set(x, -1.2, 0.6);
      strut.rotation.x = -0.55;
      terraceGroup.add(strut);
    }

    // Safety perimeter railing on terrace (front and sides)
    const railMat = steel;
    const frontRail = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.05, 0.06), railMat);
    frontRail.position.set(0, 0.52, 1.25);
    const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 2.5), railMat);
    leftRail.position.set(-3.1, 0.52, 0);
    terraceGroup.add(frontRail, leftRail);
    this.obstacleMeshes.push(frontRail, leftRail);

    this.group.add(terraceGroup);
  }

  /**
   * Steep cliffside staircase ascending ~15 meters from ground to cave platform
   */
  private buildAscendingCliffStairs(): void {
    const stairGroup = new THREE.Group();
    const steel = new THREE.MeshStandardMaterial({ color: 0x515b5d, metalness: 0.72, roughness: 0.48 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x30383a, metalness: 0.66, roughness: 0.56 });
    const stairWidth = 2.3;
    const railOffset = stairWidth / 2 + 0.10;
    const site = SITE_FACILITIES.leangPettaKere.position;
    const points = PETTA_KERE_STAIR_PATH.map(
      ([x, y, z]) => new THREE.Vector3(x - site[0], y - site[1], z - site[2]),
    );

    const addTube = (a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3([a, b]);
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, radius, 8, false), material);
      mesh.castShadow = true;
      stairGroup.add(mesh);
    };

    for (let segment = 0; segment < points.length - 1; segment++) {
      const start = points[segment];
      const end = points[segment + 1];
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const horizontalLength = Math.hypot(dx, dz);
      if (horizontalLength < 0.001) continue;

      // Same-height crosswise segments are the metal turn landings between flights.
      if (Math.abs(end.y - start.y) < 0.001) {
        const landing = new THREE.Mesh(
          new THREE.BoxGeometry(stairWidth + 0.2, 0.16, horizontalLength + 0.08),
          steel,
        );
        landing.position.set(start.x, start.y - 0.08, (start.z + end.z) / 2);
        landing.castShadow = true;
        landing.receiveShadow = true;
        stairGroup.add(landing);

        for (const sideX of [-railOffset, railOffset]) {
          const railStart = new THREE.Vector3(start.x + sideX, start.y + 0.98, start.z);
          const railEnd = new THREE.Vector3(end.x + sideX, end.y + 0.98, end.z);
          const midStart = railStart.clone().add(new THREE.Vector3(0, -0.42, 0));
          const midEnd = railEnd.clone().add(new THREE.Vector3(0, -0.42, 0));
          addTube(railStart, railEnd, 0.052, steel);
          addTube(midStart, midEnd, 0.038, steel);
          for (const p of [railStart, railEnd]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.98, 8), darkSteel);
            post.position.set(p.x, start.y + 0.49, p.z);
            stairGroup.add(post);
          }
        }
        continue;
      }

      const stepCount = Math.max(2, Math.ceil(horizontalLength / 0.42));
      const treadDepth = horizontalLength / stepCount;
      const flightRails: Array<{ side: number; top: THREE.Vector3[]; mid: THREE.Vector3[] }> = [];
      for (const side of [-1, 1]) flightRails.push({ side, top: [], mid: [] });

      for (let step = 0; step < stepCount; step++) {
        const u = (step + 1) / stepCount;
        const centerU = (step + 0.5) / stepCount;
        const x = THREE.MathUtils.lerp(start.x, end.x, centerU);
        const z = THREE.MathUtils.lerp(start.z, end.z, centerU);
        const topY = THREE.MathUtils.lerp(start.y, end.y, u);
        const tread = new THREE.Mesh(
          new THREE.BoxGeometry(treadDepth + 0.045, 0.13, stairWidth),
          steel,
        );
        tread.position.set(x, topY - 0.065, z);
        tread.castShadow = true;
        tread.receiveShadow = true;
        stairGroup.add(tread);

        // Three anti-slip bars on each grated tread echo the open steel nosing in the photo.
        for (const offset of [-0.12, 0, 0.12]) {
          const grip = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, stairWidth - 0.12), darkSteel);
          grip.position.set(x + offset, topY + 0.008, z);
          stairGroup.add(grip);
        }
      }

      const postCount = Math.max(1, Math.ceil(horizontalLength / 1.15));
      for (let postIndex = 0; postIndex <= postCount; postIndex++) {
        const u = postIndex / postCount;
        const x = THREE.MathUtils.lerp(start.x, end.x, u);
        const y = THREE.MathUtils.lerp(start.y, end.y, u);
        const z = THREE.MathUtils.lerp(start.z, end.z, u);
        for (const rail of flightRails) {
          const railZ = z + rail.side * railOffset;
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.98, 8), darkSteel);
          post.position.set(x, y + 0.49, railZ);
          post.castShadow = true;
          stairGroup.add(post);
          rail.top.push(new THREE.Vector3(x, y + 0.98, railZ));
          rail.mid.push(new THREE.Vector3(x, y + 0.55, railZ));
        }
      }

      for (const rail of flightRails) {
        const topCurve = new THREE.CatmullRomCurve3(rail.top);
        const midCurve = new THREE.CatmullRomCurve3(rail.mid);
        stairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(topCurve, 32, 0.055, 8, false), steel));
        stairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(midCurve, 32, 0.04, 8, false), steel));

        // Structural stringer below each outer edge of the flight.
        const stringerStart = new THREE.Vector3(start.x, start.y - 0.16, start.z + rail.side * (stairWidth / 2 - 0.08));
        const stringerEnd = new THREE.Vector3(end.x, end.y - 0.16, end.z + rail.side * (stairWidth / 2 - 0.08));
        addTube(stringerStart, stringerEnd, 0.085, darkSteel);
      }
    }

    this.group.add(stairGroup);
  }

  /**
   * Site Informational Board for Leang Petta Kere
   */
  private buildSignboard(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(-1.8, 0, 2.2);

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), this.mats.woodDark);
    post.position.y = 0.7;
    signGroup.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F. LEANG PETTA KERE', 256, 60);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '22px sans-serif';
    ctx.fillText('Gua Tebing Karst (Ketinggian ~15m)', 256, 115);
    ctx.fillText('Lukisan Cap Tangan & Babi Rusa', 256, 155);
    ctx.fillText('Situs Arkeologi Prasejarah Tertua Dunia', 256, 195);

    const boardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.05), boardMat);
    board.position.set(0, 1.35, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }
}
