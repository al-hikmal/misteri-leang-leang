/**
 * @file Vegetation.ts
 * Phase 3 — Authentic Tropical Vegetation of South Sulawesi
 * Features:
 * - Umbrella-canopied tropical rain trees (Trembesi / Ficus / Beringin)
 * - Tropical palms (Palem / Kelapa)
 * - Tropical bushes, shrubs, and ferns distributed according to the park landscape
 * - Reusable materials and instancing optimizations
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';

const TREE_FREE_ENTRY_ZONES = [
  // Main road from the extended gate approach, including its shoulders.
  { minX: -82, maxX: 82, minZ: 7.3, maxZ: 15.6 },
  // Paved pedestrian spine through the entrance courtyard.
  { minX: -5, maxX: 5, minZ: -10, maxZ: 29 },
  // Forecourt and both sides of the main gate.
  { minX: -18, maxX: 18, minZ: -9, maxZ: 24 },
];

export class Vegetation {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'VegetationNetwork';

    this.buildTropicalRainTrees();
    this.buildTropicalPalms();
    this.buildGroundShrubsAndBushes();
  }

  /**
   * Builds majestic tropical rain trees with wide-spreading leafy canopies
   */
  private buildTropicalRainTrees(): void {
    const treeCoords = [
      // Along western boundary
      { x: -44, z: -25, s: 1.4 },
      { x: -48, z: -45, s: 1.6 },
      { x: -46, z: -68, s: 1.5 },
      { x: -42, z: -92, s: 1.7 },
      { x: -38, z: -115, s: 1.45 },

      // Around Pusat Informasi (B) and Facilities (C)
      { x: -36, z: -22, s: 1.3 },
      { x: -20, z: -38, s: 1.25 },
      { x: -42, z: -58, s: 1.35 },

      // In the park greens between paths
      { x: -8, z: -32, s: 1.5 },
      { x: 8, z: -28, s: 1.6 },
      { x: -2, z: -52, s: 1.4 },

      // Near Bola Toana (E)
      { x: -22, z: -118, s: 1.5 },
      { x: 2, z: -122, s: 1.6 },
      { x: -14, z: -130, s: 1.7 },

      // Along the river corridor
      { x: 6, z: -48, s: 1.4 },
      { x: 8, z: -95, s: 1.5 },
      { x: 18, z: -110, s: 1.3 },
      { x: 28, z: -5, s: 1.5 },

      // Near Bola Leppangeng (A)
      { x: 30, z: -18, s: 1.35 },
      { x: 25, z: -4, s: 1.2 },
    ];

    const trunkMat = this.mats.bark;
    const foliageMatA = this.mats.foliageA;
    const foliageMatB = this.mats.foliageB;

    for (let i = 0; i < treeCoords.length; i++) {
      const tc = treeCoords[i];
      if (!this.isPlacementClear(tc.x, tc.z, tc.s * 2.7)) continue;
      const tree = new THREE.Group();
      tree.position.set(tc.x, 0, tc.z);
      tree.scale.setScalar(tc.s);

      // Curved organic trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.65, 5.5, 8), trunkMat);
      trunk.position.y = 2.75;
      trunk.rotation.z = Math.sin(i * 1.7) * 0.08;
      trunk.castShadow = true;
      tree.add(trunk);
      this.obstacleMeshes.push(trunk);

      // Large multi-layered spreading crown
      const fMat = i % 2 === 0 ? foliageMatA : foliageMatB;
      const canopySpheres = [
        { x: 0, y: 5.8, z: 0, r: 3.2 },
        { x: -1.8, y: 5.2, z: 1.2, r: 2.6 },
        { x: 1.9, y: 5.4, z: -1.0, r: 2.7 },
        { x: 0.8, y: 6.8, z: 0.5, r: 2.2 },
        { x: -1.2, y: 6.4, z: -1.4, r: 2.1 },
      ];

      for (const cs of canopySpheres) {
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(cs.r, 8, 8), fMat);
        sphere.position.set(cs.x, cs.y, cs.z);
        sphere.scale.set(1.15, 0.75, 1.15); // Flattened umbrella shape
        sphere.castShadow = true;
        tree.add(sphere);
      }

      this.group.add(tree);
    }
  }

  /**
   * Builds slender tropical palm trees
   */
  private buildTropicalPalms(): void {
    const palmCoords = [
      { x: -14, z: 12 },
      { x: 14, z: 16 },
      { x: 26, z: -28 },
      { x: 34, z: -55 },
      { x: 18, z: -88 },
      { x: -28, z: -78 },
    ];

    const trunkMat = this.mats.bark;
    const frondMat = this.mats.frond;

    for (const pc of palmCoords) {
      if (!this.isPlacementClear(pc.x, pc.z, 1.8)) continue;
      const palm = new THREE.Group();
      palm.position.set(pc.x, 0, pc.z);

      // Tall slender trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 8.0, 8), trunkMat);
      trunk.position.y = 4.0;
      trunk.rotation.z = 0.06;
      trunk.castShadow = true;
      palm.add(trunk);
      this.obstacleMeshes.push(trunk);

      // Palm frond crown
      const frondCount = 7;
      for (let f = 0; f < frondCount; f++) {
        const angle = (f / frondCount) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.65, 3.2, 5), frondMat);
        frond.position.set(Math.cos(angle) * 1.2, 8.2, Math.sin(angle) * 1.2);
        frond.rotation.set(0.65 * Math.sin(angle), angle, -0.65 * Math.cos(angle));
        frond.castShadow = true;
        palm.add(frond);
      }

      this.group.add(palm);
    }
  }

  /**
   * Ground bushes, ferns, and decorative tropical foliage along path edges
   */
  private buildGroundShrubsAndBushes(): void {
    const bushMat = this.mats.foliageB;
    const bushCoords = [
      [-5, -18], [5, -22], [-12, -42], [-22, -50],
      [12, -62], [22, -42], [-6, -92], [4, -82],
      [-2, 6], [8, 8], [-12, 18],
    ];

    for (const [bx, bz] of bushCoords) {
      if (!this.isPlacementClear(bx, bz, 1.25)) continue;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), bushMat);
      bush.position.set(bx, 0.6, bz);
      bush.scale.set(1.2, 0.8, 1.1);
      bush.castShadow = true;
      this.group.add(bush);
    }
  }

  /** Keeps tree canopies, palm crowns, and shrubs clear of the entrance routes. */
  private isPlacementClear(x: number, z: number, radius: number): boolean {
    return !TREE_FREE_ENTRY_ZONES.some((zone) =>
      x + radius >= zone.minX && x - radius <= zone.maxX &&
      z + radius >= zone.minZ && z - radius <= zone.maxZ,
    );
  }
}
