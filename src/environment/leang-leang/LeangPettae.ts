/**
 * @file LeangPettae.ts
 * Phase 4 — Object G: Leang Pettae (Lower Cave at Foot of Karst Hill)
 * Faithful 3D reconstruction matching archaeological photos (megalithmaniac / site photos):
 * - Positioned at ground level near the foot of the eastern karst cliff
 * - Large natural limestone rock shelter & overhang
 * - Realistic stalactites hanging from the ceiling and stalagmites on the floor
 * - Official white signboard with blue lettering "LEANG PETTAE"
 * - Stone steps and paved rocky entrance terrace
 * - Protective black iron gate guarding the inner archaeological chamber
 * - Dim, atmospheric interior lighting
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class LeangPettae {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'LeangPettae_FacilityG';

    const cfg = SITE_FACILITIES.leangPettae;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    this.group.rotation.y = cfg.rotation[1];

    this.buildCaveRockShelter();
    this.buildStalactitesAndStalagmites();
    this.buildProtectiveGateAndStairs();
    this.buildSignboard();
    this.buildAtmosphericCaveLighting();
  }

  /**
   * Natural limestone cavern opening & overhang carved into the cliff base
   */
  private buildCaveRockShelter(): void {
    const karstMat = this.mats.karstDark;

    // 1. Massive arched limestone cavern overhang
    const archGeo = new THREE.TorusGeometry(5.2, 2.2, 12, 16, Math.PI);
    const archMesh = new THREE.Mesh(archGeo, karstMat);
    archMesh.position.set(0, 2.2, 0);
    archMesh.rotation.x = Math.PI / 2;
    archMesh.scale.set(1.2, 1.0, 1.4);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    this.group.add(archMesh);
    this.obstacleMeshes.push(archMesh);

    // 2. Interior cave walls and recessed cavern chamber (depth 10m)
    const chamberGeo = new THREE.SphereGeometry(6.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const chamberMat = new THREE.MeshStandardMaterial({
      color: 0x47433c,
      map: this.textures.karstColor,
      roughness: 0.98,
      side: THREE.BackSide,
    });
    const chamber = new THREE.Mesh(chamberGeo, chamberMat);
    chamber.position.set(0, 0, -4.5);
    chamber.scale.set(1.4, 1.1, 1.6);
    this.group.add(chamber);
    this.obstacleMeshes.push(chamber);

    // 3. Flanking limestone boulders
    for (const sideX of [-5.5, 5.5]) {
      const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), karstMat);
      boulder.position.set(sideX, 1.8, 1.0);
      boulder.scale.set(1.2, 1.5, 1.1);
      boulder.castShadow = true;
      this.group.add(boulder);
      this.obstacleMeshes.push(boulder);
    }
  }

  /**
   * Stalactites hanging from cavern ceiling and stalagmites rising from ground
   */
  private buildStalactitesAndStalagmites(): void {
    const stoneMat = this.mats.karst;

    // Stalactites (ceiling down)
    const stalactiteCoords = [
      { x: -1.8, y: 5.2, z: -1.5, len: 1.8, r: 0.28 },
      { x: 0.2, y: 5.6, z: -2.8, len: 2.4, r: 0.35 },
      { x: 1.9, y: 5.0, z: -1.2, len: 1.6, r: 0.25 },
      { x: -2.6, y: 4.6, z: -3.5, len: 1.4, r: 0.22 },
      { x: 2.2, y: 4.8, z: -3.2, len: 1.9, r: 0.3 },
    ];

    for (const sc of stalactiteCoords) {
      const stalactite = new THREE.Mesh(new THREE.ConeGeometry(sc.r, sc.len, 7), stoneMat);
      stalactite.position.set(sc.x, sc.y - sc.len / 2, sc.z);
      stalactite.rotation.x = Math.PI; // Pointing downward
      stalactite.castShadow = true;
      this.group.add(stalactite);
    }

    // Stalagmites (ground up)
    const stalagmiteCoords = [
      { x: -2.8, z: -2.2, len: 1.4, r: 0.32 },
      { x: 2.6, z: -2.4, len: 1.6, r: 0.36 },
      { x: 0.8, z: -4.8, len: 1.9, r: 0.4 },
    ];

    for (const sm of stalagmiteCoords) {
      const stalagmite = new THREE.Mesh(new THREE.ConeGeometry(sm.r, sm.len, 7), stoneMat);
      stalagmite.position.set(sm.x, sm.len / 2, sm.z);
      stalagmite.castShadow = true;
      this.group.add(stalagmite);
    }
  }

  /**
   * Front stone steps, rocky terrace, and protective iron grille gate
   */
  private buildProtectiveGateAndStairs(): void {
    // 1. Stone terrace platform in front of cave
    const terraceGeo = new THREE.BoxGeometry(8.5, 0.45, 5.0);
    const terrace = new THREE.Mesh(terraceGeo, this.mats.stonePedestal);
    terrace.position.set(0, 0.22, 2.5);
    terrace.receiveShadow = true;
    this.group.add(terrace);

    // Front stone steps
    for (let s = 0; s < 3; s++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(4.5, 0.16, 0.6),
        this.mats.stonePedestal,
      );
      step.position.set(0, 0.08 + s * 0.12, 4.8 + s * 0.55);
      step.receiveShadow = true;
      this.group.add(step);
    }

    // 2. Protective iron fence & gate across inner cave entrance (at Z = -1.2)
    const ironMat = new THREE.MeshStandardMaterial({
      color: 0x1c1917,
      metalness: 0.85,
      roughness: 0.4,
    });

    const fenceFrame = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.2, 0.08), ironMat);
    fenceFrame.position.set(0, 1.1, -1.2);
    // Wire grille look
    const gridBarCount = 14;
    for (let b = 0; b < gridBarCount; b++) {
      const bx = -2.5 + (b + 0.5) * (5.0 / gridBarCount);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.1, 6), ironMat);
      bar.position.set(bx, 1.1, -1.2);
      this.group.add(bar);
    }

    this.group.add(fenceFrame);
    this.obstacleMeshes.push(fenceFrame);
  }

  /**
   * Famous official signboard "LEANG PETTAE" on metal pipe frame
   */
  private buildSignboard(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(-3.6, 0, 4.2);
    signGroup.rotation.y = Math.PI / 6;

    // Metal pipe posts
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8 });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 8), pipeMat);
    postL.position.set(-0.75, 0.9, 0);
    const postR = postL.clone();
    postR.position.x = 0.75;
    signGroup.add(postL, postR);

    // Canvas texture for white sign with blue letters "LEANG PETTAE"
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f8fafc'; // White board
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#0284c7'; // Blue border
    ctx.lineWidth = 12;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = '#0369a1'; // Blue text
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LEANG', 256, 85);
    ctx.fillText('PETTAE', 256, 145);

    // Wave ornamental pattern under name as seen in original sign
    ctx.beginPath();
    ctx.moveTo(120, 185);
    ctx.bezierCurveTo(170, 205, 210, 165, 256, 185);
    ctx.bezierCurveTo(300, 205, 340, 165, 392, 185);
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = 6;
    ctx.stroke();

    const signBoardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.95, 0.04), signBoardMat);
    board.position.set(0, 1.35, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }

  /**
   * Atmospheric cave interior lighting
   */
  private buildAtmosphericCaveLighting(): void {
    const caveLight = new THREE.PointLight(0xfef08a, 0.8, 8.0);
    caveLight.position.set(0, 2.5, -3.5);
    caveLight.castShadow = false;
    this.group.add(caveLight);
  }
}
