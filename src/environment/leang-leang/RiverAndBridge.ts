/**
 * @file RiverAndBridge.ts
 * Phase 3 — River Corridor and Wooden Footbridge
 * Features:
 * - Natural meandering river channel following the official site map spline
 * - Water surface with realistic river material (subtle transparency, water reflections)
 * - River stone boulders lining the banks
 * - Arched wooden footbridge with timber deck planks, arch beams, and timber railings
 * - Bounding colliders along the bridge so the player walks across smoothly
 */

import * as THREE from 'three';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { RIVER_SPLINE_POINTS, SITE_FACILITIES } from './SiteLayoutConfig';

export class RiverAndBridge {
  public group: THREE.Group;
  public obstacleMeshes: THREE.Object3D[] = [];
  public walkableMeshes: THREE.Mesh[] = [];

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
  ) {
    this.group = new THREE.Group();
    this.group.name = 'RiverAndBridgeZone';

    this.buildRiverWaterSurface();
    this.buildRiverbankStones();
    this.buildWoodenFootbridge();
  }

  /**
   * Generates a continuous ribbon mesh for the river water surface
   */
  private buildRiverWaterSurface(): void {
    const splinePoints = RIVER_SPLINE_POINTS.map((p) => new THREE.Vector3(p[0], -1.18, p[2]));
    const riverCurve = new THREE.CatmullRomCurve3(splinePoints);
    const numSteps = 60;
    const points = riverCurve.getPoints(numSteps);
    const riverWidth = 7.5;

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

      const left = p.clone().addScaledVector(normal, -riverWidth / 2);
      const right = p.clone().addScaledVector(normal, riverWidth / 2);

      vertices.push(left.x, left.y, left.z);
      vertices.push(right.x, right.y, right.z);

      const v = i / (points.length - 1);
      uvs.push(0, v * 15);
      uvs.push(1, v * 15);

      if (i < points.length - 1) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const waterGeo = new THREE.BufferGeometry();
    waterGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    waterGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    waterGeo.setIndex(indices);
    waterGeo.computeVertexNormals();

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x527f78,
      roughness: 0.28,
      metalness: 0.02,
      transmission: 0.08,
      transparent: true,
      opacity: 0.9,
      reflectivity: 0.32,
      side: THREE.DoubleSide,
    });

    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.name = 'RiverWater';
    waterMesh.receiveShadow = true;
    this.group.add(waterMesh);

    // Dark, shallow-looking stony bed gives the narrow river corridor a visible bank edge.
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x565b50, roughness: 1 });
    const bedGeo = waterGeo.clone();
    const bedPositions = bedGeo.attributes.position;
    for (let i = 0; i < bedPositions.count; i++) bedPositions.setY(i, bedPositions.getY(i) - 0.32);
    bedPositions.needsUpdate = true;
    bedGeo.computeVertexNormals();
    const bed = new THREE.Mesh(bedGeo, bedMat);
    bed.name = 'ShallowRockyRiverBed';
    bed.receiveShadow = true;
    this.group.add(bed);
  }

  /**
   * Natural river stones and gravel lining the riverbanks
   */
  private buildRiverbankStones(): void {
    const stoneGeo = new THREE.DodecahedronGeometry(0.8, 1);
    const stoneMat = this.mats.karstDark;

    for (let i = 0; i < RIVER_SPLINE_POINTS.length; i += 2) {
      const pt = RIVER_SPLINE_POINTS[i];
      // Place stones on left bank and right bank
      const leftStone = new THREE.Mesh(stoneGeo, stoneMat);
      leftStone.position.set(pt[0] - 4.2, -0.6, pt[2] + (i % 3));
      leftStone.scale.set(0.9, 0.6, 1.2);
      leftStone.castShadow = true;
      leftStone.receiveShadow = true;

      const rightStone = new THREE.Mesh(stoneGeo, stoneMat);
      rightStone.position.set(pt[0] + 4.2, -0.6, pt[2] - (i % 2));
      rightStone.scale.set(1.1, 0.7, 0.8);
      rightStone.castShadow = true;
      rightStone.receiveShadow = true;

      this.group.add(leftStone, rightStone);
    }
  }

  /**
   * Arched wooden footbridge crossing the river
   */
  private buildWoodenFootbridge(): void {
    const bridgeGroup = new THREE.Group();
    const cfg = SITE_FACILITIES.riverBridge;
    bridgeGroup.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    bridgeGroup.rotation.y = cfg.rotation[1];

    const darkWood = this.mats.woodDark;
    const wood = this.mats.wood;
    const length = 12.0;
    const width = 3.2;
    const archRise = 0.8;

    // 1. Dual longitudinal arched supporting stringer beams
    const beamSegments = 16;
    for (const sideX of [-width / 2 + 0.15, width / 2 - 0.15]) {
      const archPoints: THREE.Vector3[] = [];
      for (let s = 0; s <= beamSegments; s++) {
        const u = s / beamSegments;
        const z = -length / 2 + u * length;
        const y = Math.sin(u * Math.PI) * archRise;
        archPoints.push(new THREE.Vector3(sideX, y, z));
      }
      const archCurve = new THREE.CatmullRomCurve3(archPoints);
      const tubeGeo = new THREE.TubeGeometry(archCurve, 20, 0.14, 8, false);
      const archBeam = new THREE.Mesh(tubeGeo, darkWood);
      archBeam.castShadow = true;
      bridgeGroup.add(archBeam);
    }

    // 2. Transverse wooden deck planks
    const plankCount = 36;
    for (let p = 0; p < plankCount; p++) {
      const u = p / (plankCount - 1);
      const z = -length / 2 + u * length;
      const y = Math.sin(u * Math.PI) * archRise + 0.08;

      const plank = new THREE.Mesh(new THREE.BoxGeometry(width, 0.09, length / plankCount - 0.04), wood);
      plank.position.set(0, y, z);
      // Align tilt with arch slope
      const slope = Math.cos(u * Math.PI) * archRise * (Math.PI / length);
      plank.rotation.x = -slope;
      plank.castShadow = true;
      plank.receiveShadow = true;
      plank.userData.walkableSurface = true;
      this.walkableMeshes.push(plank);
      bridgeGroup.add(plank);
    }

    // 3. Wooden handrails and baluster posts
    const postCount = 8;
    for (const sideX of [-width / 2 + 0.08, width / 2 - 0.08]) {
      const railPoints: THREE.Vector3[] = [];
      for (let i = 0; i < postCount; i++) {
        const u = i / (postCount - 1);
        const z = -length / 2 + u * length;
        const baseY = Math.sin(u * Math.PI) * archRise;

        // Vertical post
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 6), darkWood);
        post.position.set(sideX, baseY + 0.58, z);
        post.castShadow = true;
        bridgeGroup.add(post);

        railPoints.push(new THREE.Vector3(sideX, baseY + 1.05, z));
      }

      // Smooth top handrail tube
      const railCurve = new THREE.CatmullRomCurve3(railPoints);
      const handrail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 24, 0.06, 8, false), darkWood);
      handrail.castShadow = true;
      bridgeGroup.add(handrail);
    }

    // 4. Bridge approach abutment stone ramps
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const leftAbutment = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.6, 2.0), rampMat);
    leftAbutment.position.set(0, -0.1, -length / 2 - 0.8);
    leftAbutment.receiveShadow = true;
    leftAbutment.userData.walkableSurface = true;
    this.walkableMeshes.push(leftAbutment);

    const rightAbutment = new THREE.Mesh(new THREE.BoxGeometry(width + 0.4, 0.6, 2.0), rampMat);
    rightAbutment.position.set(0, -0.1, length / 2 + 0.8);
    rightAbutment.receiveShadow = true;
    rightAbutment.userData.walkableSurface = true;
    this.walkableMeshes.push(rightAbutment);

    bridgeGroup.add(leftAbutment, rightAbutment);

    this.group.add(bridgeGroup);
    this.obstacleMeshes.push(bridgeGroup);
  }
}
