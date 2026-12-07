/**
 * @file KarstLandscape.ts
 * Phase 3 — Monumental Maros-Pangkep Karst Mountain Landscape
 * Recreates the UNESCO Global Geopark tower karst mountains framing the site:
 * - Colossal sheer vertical limestone massifs (35m to 70m high) flanking the East and North
 * - Fluted limestone rock walls, vertical crevices, solution ravines, and jagged peaks
 * - Ledges with tropical jungle foliage clinging to rock shelves
 * - Foothills transitioning smoothly into the park terrain
 * - Collision barriers along the cliff base to prevent player penetration
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';

export class KarstLandscape {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'KarstLandscapeMountains';

    this.buildEasternKarstCliffMassif();
    this.buildNorthernKarstRidge();
    this.buildDistantKarstPeaks();
  }

  /**
   * Eastern Karst Cliff Massif (behind caves Leang Pettae G and Leang Petta Kere F)
   */
  private buildEasternKarstCliffMassif(): void {
    const cliffMat = this.mats.karst;
    const darkCliffMat = this.mats.karstDark;
    const foliageMat = this.mats.foliageA;

    // Interlocking limestone towers form one continuous backdrop behind both
    // cave sites. Their eastern bases overlap the cave backs while the
    // entrances and Pettakere stair approach stay on the open western side.
    const buttressConfigs = [
      { x: 67, z: -24, w: 21, d: 24, h: 45, rot: -0.15 },
      { x: 72, z: -46, w: 22, d: 24, h: 56, rot: 0.1 },
      { x: 65, z: -68, w: 22, d: 24, h: 64, rot: 0.2 },
      { x: 58, z: -90, w: 24, d: 26, h: 62, rot: -0.12 },
      { x: 62, z: -112, w: 24, d: 26, h: 66, rot: 0.18 },
      { x: 65, z: -134, w: 24, d: 26, h: 64, rot: -0.08 },
      { x: 58, z: 6, w: 20, d: 24, h: 38, rot: -0.25 },
      { x: 56, z: 30, w: 21, d: 24, h: 34, rot: 0.05 },
    ];

    for (let i = 0; i < buttressConfigs.length; i++) {
      const cfg = buttressConfigs[i];
      const buttress = new THREE.Group();
      buttress.position.set(cfg.x, 0, cfg.z);
      buttress.rotation.y = cfg.rot;

      // Vertical fluted tower geometry
      const geo = new THREE.CylinderGeometry(cfg.w * 0.42, cfg.w * 0.55, cfg.h, 14, 16);
      const pos = geo.attributes.position;

      for (let j = 0; j < pos.count; j++) {
        const vx = pos.getX(j);
        const vy = pos.getY(j);
        const vz = pos.getZ(j);

        const angle = Math.atan2(vz, vx);
        const normY = (vy + cfg.h / 2) / cfg.h;

        // Karst solution fluting & vertical fissures
        const flute = Math.sin(angle * 9 + i * 2) * (cfg.w * 0.08);
        const crevice = Math.cos(angle * 4 + vy * 0.15) * (cfg.w * 0.06);
        const crag = Math.sin(vx * 0.8 + vz * 0.9) * 0.6;

        // Jagged mountain peaks
        let peakSpire = 0;
        if (normY > 0.8) {
          peakSpire = Math.sin(angle * 5) * (cfg.h * 0.12);
        }

        const r = Math.hypot(vx, vz);
        const newR = Math.max(0.5, r + flute + crevice + crag);

        pos.setX(j, Math.cos(angle) * newR);
        pos.setY(j, vy + peakSpire);
        pos.setZ(j, Math.sin(angle) * newR);
      }

      geo.computeVertexNormals();

      const mat = i % 2 === 0 ? cliffMat : darkCliffMat;
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = cfg.h / 2;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      buttress.add(mesh);
      this.obstacleMeshes.push(mesh);

      // Green jungle vegetation cresting top shelves
      const crestCount = 3;
      for (let c = 0; c < crestCount; c++) {
        const crown = new THREE.Mesh(
          new THREE.DodecahedronGeometry(cfg.w * 0.28, 1),
          foliageMat,
        );
        crown.position.set(
          (Math.sin(c * 2) * cfg.w) / 4,
          cfg.h - 1.5 + c * 0.5,
          (Math.cos(c * 2) * cfg.d) / 4,
        );
        crown.scale.set(1.4, 0.7, 1.3);
        crown.castShadow = true;
        buttress.add(crown);
      }

      this.group.add(buttress);
    }
  }

  /**
   * Northern Karst Ridge (behind Bola Toana)
   */
  private buildNorthernKarstRidge(): void {
    const ridgeConfigs = [
      { x: -35, z: -145, w: 26, d: 24, h: 58 },
      { x: -10, z: -150, w: 30, d: 26, h: 68 },
      { x: 18, z: -148, w: 28, d: 24, h: 64 },
    ];

    for (let r = 0; r < ridgeConfigs.length; r++) {
      const cfg = ridgeConfigs[r];
      const geo = new THREE.ConeGeometry(cfg.w * 0.6, cfg.h, 12, 12);
      const pos = geo.attributes.position;

      for (let i = 0; i < pos.count; i++) {
        const vx = pos.getX(i);
        const vy = pos.getY(i);
        const vz = pos.getZ(i);
        const angle = Math.atan2(vz, vx);
        const flutes = Math.sin(angle * 7 + r) * 1.5;
        const curR = Math.hypot(vx, vz);
        pos.setX(i, Math.cos(angle) * (curR + flutes));
        pos.setZ(i, Math.sin(angle) * (curR + flutes));
      }

      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, this.mats.karst);
      mesh.position.set(cfg.x, cfg.h / 2, cfg.z);
      mesh.scale.set(1.15, 1.0, 1.35);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.obstacleMeshes.push(mesh);
    }
  }

  /**
   * Distant background Karst silhouette spires on the horizon
   */
  private buildDistantKarstPeaks(): void {
    const distantConfigs = [
      { x: -80, z: -180, h: 90, r: 24 },
      { x: 60, z: -190, h: 105, r: 28 },
      { x: 110, z: -120, h: 85, r: 22 },
      { x: 95, z: 20, h: 75, r: 20 },
    ];

    const distantMat = new THREE.MeshStandardMaterial({
      color: 0x64748b, // Atmospheric haze tint
      roughness: 0.95,
      metalness: 0.0,
    });

    for (const dc of distantConfigs) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(dc.r, dc.h, 8), distantMat);
      spire.position.set(dc.x, dc.h / 2 - 5, dc.z);
      spire.castShadow = false;
      this.group.add(spire);
    }
  }
}
