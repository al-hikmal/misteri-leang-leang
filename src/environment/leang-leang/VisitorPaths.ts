/**
 * @file VisitorPaths.ts
 * Phase 3 — Continuous Visitor Footpath Network
 * Fully interconnects all facilities and attractions according to the official site map:
 * - Entrance Courtyard <-> Bola Leppangeng (A)
 * - Entrance Courtyard <-> Pusat Informasi (B)
 * - Pusat Informasi (B) <-> Facility Buildings (C)
 * - Facility Buildings (C) <-> Stone Garden (D) loop
 * - Stone Garden (D) <-> Bola Toana (E)
 * - Stone Garden (D) <-> River Footbridge
 * - Footbridge <-> Leang Pettae (G)
 * - Footbridge <-> Cliffside Ascent to Leang Petta Kere (F)
 * - Leang Pettae is reached from the west bank only by crossing the river bridge
 */

import * as THREE from 'three';
import { getSiteGroundHeight } from './SiteTerrain';

export class VisitorPaths {
  public group: THREE.Group;

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'VisitorPathsNetwork';

    this.buildAllConnectedPathways();
  }

  private buildAllConnectedPathways(): void {
    const paverMat = new THREE.MeshStandardMaterial({ color: 0x9b9487, roughness: 0.94, metalness: 0.01 });

    const segments: THREE.Vector3[][] = [
      // 1. Entrance to Central Plaza & Courtyard
      [
        new THREE.Vector3(0, 0.04, 26),
        new THREE.Vector3(0, 0.04, 10),
        new THREE.Vector3(0, 0.04, 5.1),
      ],

      // 2. Courtyard east to Bola Leppangeng (A)
      [
        new THREE.Vector3(0, 0.04, -5.8),
        new THREE.Vector3(4, 0.04, -8),
        new THREE.Vector3(8, 0.04, -7),
        new THREE.Vector3(10, 0.04, -7),
      ],

      // 3. Courtyard northwest to Pusat Informasi (B)
      [
        new THREE.Vector3(0, 0.04, -5.8),
        new THREE.Vector3(-8, 0.04, -15),
        new THREE.Vector3(-12, 0.04, -21),
        new THREE.Vector3(-14, 0.04, -26),
      ],

      // 4. East-facing entrance of the museum to the aligned facility row (C)
      [
        new THREE.Vector3(-14, 0.04, -26),
        new THREE.Vector3(-18, 0.04, -32),
        new THREE.Vector3(-18, 0.04, -44),
      ],

      // 5. Facility Buildings (C) to Stone Garden (D)
      [
        new THREE.Vector3(-18, 0.04, -44),
        new THREE.Vector3(-22, 0.04, -56),
        new THREE.Vector3(-18, 0.04, -65),
      ],

      // 6. North-bank trail from the bridge to Bola Toana (E)
      [
        new THREE.Vector3(17, 0.04, -75),
        new THREE.Vector3(19, 0.04, -86),
        new THREE.Vector3(21, 0.04, -97),
        new THREE.Vector3(22.5, 0.04, -104),
      ],

      // 7. Stone Garden east to River Footbridge
      [
        new THREE.Vector3(-18, 0.04, -65),
        new THREE.Vector3(-4, 0.04, -72),
        new THREE.Vector3(5, 0.04, -75),
      ],

      // 8. River Footbridge east to East Bank trail
      [
        new THREE.Vector3(17, 0.04, -75),
        new THREE.Vector3(23, 0.04, -72),
        new THREE.Vector3(27, 0.04, -55),
        new THREE.Vector3(32, 0.04, -38), // In front of Leang Pettae
      ],

      // 9. East bank spur to the foot of Leang Petta Kere's cliff stairs
      [
        new THREE.Vector3(23, 0.04, -72),
        new THREE.Vector3(23, 0.04, -78),
        new THREE.Vector3(23, 0.04, -84),
        new THREE.Vector3(28, 0.04, -85),
        new THREE.Vector3(34, 0.04, -88),
        new THREE.Vector3(40, 0.04, -91),
      ],
    ];

    // Interlocking pavers replace the long brown ribbons: every route uses the
    // same small, staggered blocks with narrow joints, including the main spine.
    const rows = 6;
    const longitudinalSpacing = 0.35;
    const paverGeo = new THREE.BoxGeometry(0.38, 0.075, 0.32);
    const tileMatrices: THREE.Matrix4[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (const seg of segments) {
      const curve = new THREE.CatmullRomCurve3(seg);
      const steps = Math.max(2, Math.ceil(curve.getLength() / longitudinalSpacing));
      for (let i = 0; i <= steps; i++) {
        const distance = Math.min(curve.getLength(), i * longitudinalSpacing);
        const t = curve.getUtoTmapping(0, distance);
        const point = curve.getPointAt(t);
        const tangent = curve.getTangentAt(t).setY(0).normalize();
        const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
        const yaw = Math.atan2(tangent.x, tangent.z);
        const rotation = new THREE.Quaternion().setFromAxisAngle(up, yaw);
        for (let row = 0; row < rows; row++) {
          const stagger = row % 2 ? longitudinalSpacing * 0.5 : 0;
          const tileDistance = Math.min(curve.getLength(), Math.max(0, distance + stagger));
          const tileT = curve.getUtoTmapping(0, tileDistance);
          const tilePoint = curve.getPointAt(tileT);
          const sideOffset = (row - (rows - 1) / 2) * 0.41;
          tilePoint.addScaledVector(side, sideOffset);
          tilePoint.y = getSiteGroundHeight(tilePoint.x, tilePoint.z) + 0.055;
          tileMatrices.push(new THREE.Matrix4().compose(tilePoint, rotation, new THREE.Vector3(1, 1, 1)));
        }
      }
    }
    const pavers = new THREE.InstancedMesh(paverGeo, paverMat, tileMatrices.length);
    pavers.name = 'InterlockingVisitorPathPavers';
    tileMatrices.forEach((matrix, i) => pavers.setMatrixAt(i, matrix));
    pavers.instanceMatrix.needsUpdate = true;
    pavers.castShadow = true;
    pavers.receiveShadow = true;
    this.group.add(pavers);

    // Raised tactile guidance strip along the main approach and facility route.
    // This is an accessibility aid in the simulation, kept low-profile so it does not
    // create a trip hazard or imply a separate road through the archaeological zone.
    const tactileMat = new THREE.MeshStandardMaterial({ color: 0xb5a276, roughness: 0.94 });
    const tactileRoutes = [
      [[0, 26], [0, 10], [0, 5.1]],
      [[0, -5.8], [-8, -15], [-22, -26], [-28, -38], [-31, -48]],
    ] as const;
    for (const tactileRoute of tactileRoutes) {
      for (let i = 0; i < tactileRoute.length - 1; i++) {
        const [x1, z1] = tactileRoute[i];
        const [x2, z2] = tactileRoute[i + 1];
        const dx = x2 - x1;
        const dz = z2 - z1;
        const length = Math.hypot(dx, dz);
        const count = Math.max(1, Math.floor(length / 0.18));
        for (let n = 0; n < count; n++) {
          const t = (n + 0.5) / count;
          const tile = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.055), tactileMat);
          tile.position.set(x1 + dx * t, 0.105, z1 + dz * t);
          tile.rotation.y = Math.atan2(dx, dz);
          this.group.add(tile);
        }
      }
    }
  }
}
