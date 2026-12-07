/**
 * @file StoneGarden.ts
 * Phase 3 — Object D: Taman Batu (Karst Stone Garden)
 * Iconic Maros-Pangkep jagged limestone karst towers rising directly from lush grass.
 * Features:
 * - Authored, baked karst tower and boulder layout from the supplied GLB
 * - PBR limestone textures with solution fluting, erosion grooves, and jagged summits
 * - Pockets with tropical ferns and moss clinging to fissures
 * - Stone walkway seamlessly weaving between rock clusters
 * - Bounding colliders to prevent clipping through rock formations
 * - Site informational board for Object D
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { EnvironmentMaterials } from '../../engine/Environment';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { SITE_FACILITIES } from './SiteLayoutConfig';

const ROCK_GARDEN_MODEL_URL = '/models/BebatuanTamanBatuLeang-Leang.glb';

export class StoneGarden {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly ready: Promise<void>;

  private disposed = false;
  private loadedScene: THREE.Group | null = null;

  constructor(
    private mats: EnvironmentMaterials,
    private textures: MaterialTextureSet,
    private readonly onModelReady?: (obstacles: THREE.Object3D[]) => void,
  ) {
    this.group.name = 'StoneGarden_FacilityD';

    const cfg = SITE_FACILITIES.stoneGarden;
    this.group.position.set(cfg.position[0], cfg.position[1], cfg.position[2]);
    this.group.rotation.set(cfg.rotation[0], cfg.rotation[1], cfg.rotation[2]);
    this.group.scale.set(1, 1, 1);

    this.ready = this.loadRockGarden();
    this.buildGardenWalkways();
    this.buildRockVegetation();
    this.buildSignboard();
  }

  /** Load the GLB's baked layout at the Stone Garden facility origin. */
  private async loadRockGarden(): Promise<void> {
    let model: THREE.Group;
    try {
      model = (await new GLTFLoader().loadAsync(ROCK_GARDEN_MODEL_URL)).scene;
    } catch (error) {
      console.error(`Gagal memuat bebatuan Taman Batu (${ROCK_GARDEN_MODEL_URL}).`, error);
      return;
    }
    if (this.disposed) {
      this.disposeSceneResources(model);
      return;
    }

    model.name = 'BebatuanTamanBatu_BakedLayout';
    model.position.set(0, 0, 0);
    this.group.add(model);
    this.loadedScene = model;
    this.group.updateMatrixWorld(true);
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.userData.disposeMaterial = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.geometry.computeBoundingBox();
      const name = mesh.name.replace(/\.\d{3}$/, '');
      if (name === 'SM_BatuKecil_14') {
        mesh.visible = false;
        mesh.userData.collisionIgnore = true;
        mesh.userData.playerCollision = false;
        return;
      }
      if (/^SM_BatuKecil_/i.test(name)) {
        mesh.userData.collisionIgnore = true;
        mesh.userData.playerCollision = false;
        return;
      }
      if (/^SM_Karst_|^SM_Kubah_Karst_Kedua$|^SM_Menara_Karst_Utama$/i.test(name)) {
        mesh.userData.playerCollision = true;
        this.obstacleMeshes.push(mesh);
      }
    });

    this.group.updateMatrixWorld(true);
    for (const object of this.obstacleMeshes) {
      const mesh = object as THREE.Mesh;
      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);
    }
    if (!this.disposed) this.onModelReady?.(this.obstacleMeshes);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.loadedScene) this.disposeSceneResources(this.loadedScene);
    this.loadedScene = null;
    this.obstacleMeshes.length = 0;
  }

  private disposeSceneResources(scene: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      geometries.add(mesh.geometry);
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      list.forEach((material) => {
        materials.add(material);
        Object.values(material).forEach((value) => {
          if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
            textures.add(value as THREE.Texture);
          }
        });
      });
    });
    geometries.forEach((geometry) => geometry.dispose());
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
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
    this.obstacleMeshes.push(signGroup);
  }
}
