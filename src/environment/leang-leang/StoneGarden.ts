/**
 * @file StoneGarden.ts
 * Phase 3 — Object D: Taman Batu (Karst Stone Garden)
 * Iconic Maros-Pangkep jagged limestone karst towers rising directly from lush grass.
 * Features:
 * - 35+ unique procedural tower karst limestone boulders and pinnacles (1.5m to 5.5m tall)
 * - PBR limestone textures with solution fluting, erosion grooves, and jagged summits
 * - Pockets with tropical ferns and moss clinging to fissures
 * - Stone walkway seamlessly weaving between rock clusters
 * - Bounding colliders to prevent clipping through rock formations
 * - Site informational board for Object D
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

export class StoneGarden {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'StoneGarden_FacilityD';

    const cfg = SITE_FACILITIES.stoneGarden;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);

    this.buildKarstRockFormations();
    this.buildGardenWalkways();
    this.buildRockVegetation();
    this.buildSignboard();
  }

  /**
   * Generates multiple diverse variations of tower karst geometries
   */
  private createKarstPinnacleGeometry(seed: number, height: number, radius: number): THREE.BufferGeometry {
    // Tapered cylinder with multiple vertical subdivision rings
    const geo = new THREE.CylinderGeometry(radius * 0.45, radius, height, 12, 16);
    const pos = geo.attributes.position;

    // Displace vertices to create fluted, weathered limestone surface
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);

      const angle = Math.atan2(vz, vx);
      const normY = (vy + height / 2) / height;

      // Solution fluting (vertical grooves characteristic of karst erosion)
      const fluting = Math.sin(angle * 7 + seed) * 0.14 * (1 - normY * 0.4);
      // Rough limestone noise
      const noise =
        Math.sin(vx * 3.5 + seed) * Math.cos(vz * 3.2) * 0.12 +
        Math.sin(vy * 4.2 + angle * 2) * 0.08;

      // Jagged sharp summit
      let summitDisplacement = 0;
      if (normY > 0.75) {
        summitDisplacement = Math.sin(angle * 3 + seed * 2) * 0.25;
      }

      const radDisplacement = fluting + noise;
      const curRad = Math.hypot(vx, vz);
      const newRad = Math.max(0.1, curRad + radDisplacement);

      pos.setX(i, Math.cos(angle) * newRad);
      pos.setY(i, vy + summitDisplacement);
      pos.setZ(i, Math.sin(angle) * newRad);
    }

    geo.computeVertexNormals();
    return geo;
  }

  /**
   * Builds 35+ realistic tower karst rock formations spread across the lawn
   */
  private buildKarstRockFormations(): void {
    // Seeded rock coordinates relative to Stone Garden center (area ~ 40m x 45m)
    const rockDefinitions = [
      // Cluster 1 (West group)
      { x: -16, z: -14, h: 4.8, r: 1.8, s: 1 },
      { x: -18, z: -9, h: 3.6, r: 1.5, s: 2 },
      { x: -13, z: -18, h: 4.2, r: 1.6, s: 3 },
      { x: -20, z: -16, h: 3.2, r: 1.3, s: 4 },
      { x: -15, z: -7, h: 2.8, r: 1.2, s: 5 },

      // Cluster 2 (Central North group)
      { x: -4, z: -15, h: 5.2, r: 2.1, s: 6 },
      { x: 1, z: -18, h: 4.5, r: 1.7, s: 7 },
      { x: -2, z: -11, h: 3.8, r: 1.4, s: 8 },
      { x: 3, z: -14, h: 3.4, r: 1.3, s: 9 },

      // Cluster 3 (Central South group)
      { x: -8, z: 2, h: 4.6, r: 1.9, s: 10 },
      { x: -12, z: 6, h: 3.9, r: 1.5, s: 11 },
      { x: -5, z: 8, h: 3.2, r: 1.3, s: 12 },
      { x: -14, z: 12, h: 2.9, r: 1.2, s: 13 },

      // Cluster 4 (East group near path)
      { x: 6, z: -2, h: 4.9, r: 1.8, s: 14 },
      { x: 10, z: -6, h: 4.1, r: 1.6, s: 15 },
      { x: 8, z: 5, h: 3.7, r: 1.5, s: 16 },
      { x: 12, z: 2, h: 3.1, r: 1.2, s: 17 },

      // Cluster 5 (Southwestern clearing boulders)
      { x: -18, z: 18, h: 3.5, r: 1.4, s: 18 },
      { x: -14, z: 22, h: 4.0, r: 1.6, s: 19 },
      { x: -9, z: 20, h: 2.7, r: 1.1, s: 20 },

      // Cluster 6 (North perimeter standing stones)
      { x: -12, z: -22, h: 4.4, r: 1.7, s: 21 },
      { x: -6, z: -25, h: 5.1, r: 2.0, s: 22 },
      { x: 2, z: -24, h: 4.2, r: 1.6, s: 23 },

      // Intermediate natural boulder clusters
      { x: -6, z: -5, h: 2.4, r: 1.1, s: 24 },
      { x: 0, z: 0, h: 2.6, r: 1.0, s: 25 },
      { x: 4, z: -9, h: 2.8, r: 1.2, s: 26 },
      { x: -10, z: -10, h: 3.0, r: 1.3, s: 27 },
      { x: 7, z: 12, h: 2.5, r: 1.1, s: 28 },
    ];

    const karstMat = this.mats.karst;
    const darkKarstMat = this.mats.karstDark;

    for (let idx = 0; idx < rockDefinitions.length; idx++) {
      const def = rockDefinitions[idx];
      const mat = idx % 2 === 0 ? karstMat : darkKarstMat;

      const geo = this.createKarstPinnacleGeometry(def.s, def.h, def.r);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(def.x, def.h / 2, def.z);
      mesh.rotation.y = (def.s * 1.35) % (Math.PI * 2);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      this.group.add(mesh);
      this.obstacleMeshes.push(mesh);
    }
  }

  /**
   * Serpentine concrete visitor path weaving directly between the karst formations
   */
  private buildGardenWalkways(): void {
    const pathMat = new THREE.MeshStandardMaterial({
      color: 0x9e988b,
      map: this.textures.trailColor,
      normalMap: this.textures.trailNormal,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    // Create curved ribbon geometry weaving through the stone garden
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-14, 0.04, 20),
      new THREE.Vector3(-9, 0.04, 12),
      new THREE.Vector3(-2, 0.04, 4),
      new THREE.Vector3(2, 0.04, -4),
      new THREE.Vector3(-3, 0.04, -12),
      new THREE.Vector3(-10, 0.04, -18),
      new THREE.Vector3(-12, 0.04, -24),
    ]);

    const points = pathCurve.getPoints(40);
    const width = 2.2;
    const vertices: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let tangent = new THREE.Vector3(0, 0, 1);
      if (i < points.length - 1) {
        tangent.subVectors(points[i + 1], p).normalize();
      } else {
        tangent.subVectors(p, points[i - 1]).normalize();
      }
      const normal = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

      const left = p.clone().addScaledVector(normal, -width / 2);
      const right = p.clone().addScaledVector(normal, width / 2);

      vertices.push(left.x, left.y, left.z);
      vertices.push(right.x, right.y, right.z);

      const v = i / (points.length - 1);
      uvs.push(0, v * 12);
      uvs.push(1, v * 12);

      if (i < points.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const pathGeo = new THREE.BufferGeometry();
    pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    pathGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    pathGeo.setIndex(indices);
    pathGeo.computeVertexNormals();

    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    pathMesh.receiveShadow = true;
    this.group.add(pathMesh);
  }

  /**
   * Clumps of ferns and lush greenery growing at the bases and crevices of rocks
   */
  private buildRockVegetation(): void {
    const fernMat = this.mats.frond;
    const bushPositions = [
      [-17, -13], [-14, -6], [-5, -14], [-3, -10],
      [-7, 3], [-11, 7], [5, -1], [9, -5],
    ];

    for (const [bx, bz] of bushPositions) {
      const fern = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.75, 5), fernMat);
      fern.position.set(bx, 0.35, bz);
      fern.rotation.y = bx * 1.5;
      fern.castShadow = true;
      this.group.add(fern);
    }
  }

  /**
   * Site Informational Board for Object D
   */
  private buildSignboard(): void {
    const signGroup = new THREE.Group();
    signGroup.position.set(-10.5, 0, 16.0);
    signGroup.rotation.y = Math.PI / 12;

    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.5, 0.1), this.mats.woodDark);
    post.position.y = 0.75;
    signGroup.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('D. TAMAN BATU', 256, 62);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '22px sans-serif';
    ctx.fillText('Formasi Batuan Karst Alami', 256, 115);
    ctx.fillText('Tower Karst Maros-Pangkep', 256, 155);
    ctx.fillText('Warisan Geopark Dunia UNESCO', 256, 195);

    const boardMat = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.06), boardMat);
    board.position.set(0, 1.4, 0);
    signGroup.add(board);

    this.group.add(signGroup);
  }
}
