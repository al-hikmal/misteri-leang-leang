/** Loads and manages the authored Leang Pettae cave, artwork, sign, and gates. */

import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FacilityConfig } from './SiteLayoutConfig';

const CAVE_MODEL_URL = '/models/LeangPettae.glb';
const WALKABLE_NAMES = new Set(['Lantai_Dalam_Gua']);
const DECAL_NAMES = new Set([
  'Lukisan_Babi_Rusa',
  'Stensil_Tangan_Dinding',
  'Stensil_Tangan_Langit',
]);
const GATE_NAMES = ['Gerbang_Kanan', 'Gerbang_Kiri'] as const;
const CLOSED_GATE_COLLISION_NAMES = new Set<string>(GATE_NAMES);

interface GatePivot {
  pivot: THREE.Group;
  closedY: number;
  swingDirection: number;
}

/** Loads Leang Pettae and exposes its model-derived interactions and colliders. */
export class LeangPettae {
  public readonly group = new THREE.Group();
  public readonly obstacleMeshes: THREE.Object3D[] = [];
  public readonly walkableMeshes: THREE.Mesh[] = [];
  public readonly ready: Promise<void>;
  public gateInteractionHitbox: THREE.Mesh | null = null;
  public artworkInteractionHitbox: THREE.Mesh | null = null;

  private readonly gatePivots = new Map<string, GatePivot>();
  private loadedScene: THREE.Group | null = null;
  private disposed = false;
  private gateOpenAlpha = 0;
  private gateTargetOpen = false;

  constructor(
    config: FacilityConfig,
    private readonly onModelReady: (
      obstacles: THREE.Object3D[],
      walkableMeshes: THREE.Mesh[],
    ) => void,
  ) {
    this.group.name = 'LeangPettae_FacilityG_GLTF';
    // Keep the former facility's configured world transform unchanged.
    this.group.position.set(config.position[0], config.position[1], config.position[2]);
    this.group.rotation.set(config.rotation[0], config.rotation[1], config.rotation[2]);
    this.group.scale.set(config.scale[0], config.scale[1], config.scale[2]);
    this.ready = this.loadModel();
  }

  private async loadModel(): Promise<void> {
    let gltf: GLTF;
    try {
      gltf = await new GLTFLoader().loadAsync(CAVE_MODEL_URL);
    } catch (error) {
      console.error(`Gagal memuat model Leang Pettae (${CAVE_MODEL_URL}).`, error);
      return;
    }

    const model = gltf.scene;
    if (this.disposed) {
      this.disposeSceneResources(model);
      return;
    }

    model.name = 'LeangPettae_GLTF_Root';
    this.group.add(model);
    this.loadedScene = model;
    this.group.updateMatrixWorld(true);

    this.createGatePivots(model);
    await this.applySecondaryVertexColors(gltf, model);

    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;

      const name = this.cleanName(mesh.name);
      mesh.receiveShadow = true;
      mesh.castShadow = !DECAL_NAMES.has(name);

      this.configureVertexColorMaterial(mesh);
      this.configureDecalMaterials(mesh, name);

      if (WALKABLE_NAMES.has(name)) {
        mesh.userData.walkableSurface = true;
        if (name === 'Lantai_Dalam_Gua') mesh.userData.caveFloor = true;
        this.walkableMeshes.push(mesh);
      } else if (!DECAL_NAMES.has(name) && name !== 'Plang_Teks') {
        mesh.userData.playerCollision = true;
        mesh.updateWorldMatrix(true, false);
        mesh.geometry.computeBoundingBox();
        mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);
        if (CLOSED_GATE_COLLISION_NAMES.has(name)) {
          // registerCollisionMeshes reads this flag from the gate's pivot parent.
          mesh.parent!.userData.dynamicCollisionBounds = true;
        }
        this.obstacleMeshes.push(mesh);
      } else {
        mesh.userData.collisionIgnore = true;
      }
    });

    this.gateInteractionHitbox = this.addMarkerHitbox(
      model,
      'Marker_Pintu_Masuk',
      'LeangPettae_GateInteractionHitbox',
      [3.6, 3.2, 3.0],
    );
    this.artworkInteractionHitbox = this.addMarkerHitbox(
      model,
      'Marker_Info_Lukisan',
      'LeangPettae_ArtworkInteractionHitbox',
      [3.2, 2.8, 2.4],
    );
    const artworkMarker = model.getObjectByName('Marker_Info_Lukisan');
    if (artworkMarker) {
      const caveLight = new THREE.PointLight(0xfef08a, 0.8, 8.0);
      caveLight.name = 'LeangPettae_ArtworkFillLight';
      caveLight.position.set(0, 0.7, 0.8);
      caveLight.castShadow = false;
      artworkMarker.add(caveLight);
    }

    this.group.updateMatrixWorld(true);
    for (const object of [...this.walkableMeshes, ...this.obstacleMeshes]) {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) continue;
      mesh.updateWorldMatrix(true, false);
      mesh.geometry.computeBoundingBox();
      mesh.userData.collisionBounds = new THREE.Box3().setFromObject(mesh);
    }

    if (!this.disposed) this.onModelReady(this.obstacleMeshes, this.walkableMeshes);
  }

  /** Keeps each gate mesh's authored closed transform and places its origin on a pivot. */
  private createGatePivots(model: THREE.Group): void {
    for (const [index, name] of GATE_NAMES.entries()) {
      const mesh = this.findMesh(model, name);
      if (!mesh?.parent) continue;

      const originalParent = mesh.parent;
      const pivot = new THREE.Group();
      pivot.name = `${name}_Pivot`;
      pivot.position.copy(mesh.position);
      pivot.quaternion.copy(mesh.quaternion);
      pivot.scale.copy(mesh.scale);
      pivot.userData.dynamicCollisionBounds = true;

      originalParent.add(pivot);
      originalParent.remove(mesh);
      mesh.position.set(0, 0, 0);
      mesh.quaternion.identity();
      mesh.scale.set(1, 1, 1);
      pivot.add(mesh);

      this.gatePivots.set(name, {
        pivot,
        closedY: pivot.rotation.y,
        swingDirection: index === 0 ? 1 : -1,
      });
    }
  }

  /** Three.js maps COLOR_0 to `color`; this adds Blender's additional COLOR_1 layer. */
  private async applySecondaryVertexColors(gltf: GLTF, model: THREE.Group): Promise<void> {
    const meshByAssociation = new Map<THREE.Mesh, { meshIndex: number; primitiveIndex: number }>();
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      const association = gltf.parser.associations.get(mesh);
      if (association?.meshes === undefined || association.primitives === undefined) return;
      meshByAssociation.set(mesh, {
        meshIndex: association.meshes,
        primitiveIndex: association.primitives,
      });
    });

    for (const [mesh, association] of meshByAssociation) {
      const primitive = gltf.parser.json.meshes?.[association.meshIndex]?.primitives?.[
        association.primitiveIndex
      ];
      const color1Accessor = primitive?.attributes?.COLOR_1;
      if (color1Accessor === undefined) continue;

      const color1 = (await gltf.parser.getDependency(
        'accessor',
        color1Accessor,
      )) as THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
      mesh.geometry.setAttribute('color1', color1);

      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const patchedMaterials = materials.map((material) => {
        if (!(material instanceof THREE.MeshStandardMaterial)) return material;
        const pbr = material.clone();
        pbr.vertexColors = mesh.geometry.hasAttribute('color');
        pbr.onBeforeCompile = (shader) => {
          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              '#include <common>\nattribute vec4 color1;\nvarying vec4 vColor1;',
            )
            .replace('#include <color_vertex>', '#include <color_vertex>\nvColor1 = color1;');
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec4 vColor1;')
            .replace(
              '#include <color_fragment>',
              '#include <color_fragment>\ndiffuseColor.rgb *= vColor1.rgb;\ndiffuseColor.a *= vColor1.a;',
            );
        };
        pbr.customProgramCacheKey = () => 'leang-pettae-color1-multiply-v1';
        pbr.needsUpdate = true;
        return pbr;
      });
      mesh.material = Array.isArray(mesh.material) ? patchedMaterials : patchedMaterials[0];
    }
  }

  private configureVertexColorMaterial(mesh: THREE.Mesh): void {
    if (!mesh.geometry.hasAttribute('color')) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      if (material instanceof THREE.MeshStandardMaterial && !material.vertexColors) {
        material.vertexColors = true;
        material.needsUpdate = true;
      }
    }
  }

  private configureDecalMaterials(mesh: THREE.Mesh, nodeName: string): void {
    if (!DECAL_NAMES.has(nodeName)) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      material.transparent = true;
      material.depthWrite = false;
      material.polygonOffset = true;
      material.polygonOffsetFactor = -1;
      material.polygonOffsetUnits = -1;
      material.needsUpdate = true;
    }
    mesh.renderOrder = 2;
  }

  private addMarkerHitbox(
    model: THREE.Group,
    markerName: string,
    hitboxName: string,
    size: [number, number, number],
  ): THREE.Mesh | null {
    const marker = model.getObjectByName(markerName);
    if (!marker) {
      console.warn(`Marker GLB tidak ditemukan: ${markerName}.`);
      return null;
    }

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(...size),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitbox.name = hitboxName;
    hitbox.userData.collisionIgnore = true;
    marker.add(hitbox);
    return hitbox;
  }

  private findMesh(root: THREE.Object3D, name: string): THREE.Mesh | null {
    let found: THREE.Mesh | null = null;
    root.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.isMesh && this.cleanName(mesh.name) === name) found ??= mesh;
    });
    return found;
  }

  private cleanName(name: string): string {
    return name.replace(/\.\d{3}$/, '');
  }

  public getMarkerWorldPosition(name: 'Marker_Pintu_Masuk' | 'Marker_Info_Lukisan'): THREE.Vector3 | null {
    const marker = this.loadedScene?.getObjectByName(name);
    if (!marker) return null;
    this.group.updateMatrixWorld(true);
    return marker.getWorldPosition(new THREE.Vector3());
  }

  public toggleGate(): void {
    this.gateTargetOpen = !this.gateTargetOpen;
  }

  public update(deltaSeconds: number): void {
    this.gateOpenAlpha = THREE.MathUtils.damp(
      this.gateOpenAlpha,
      this.gateTargetOpen ? 1 : 0,
      5,
      deltaSeconds,
    );

    for (const gate of this.gatePivots.values()) {
      gate.pivot.rotation.y = gate.closedY + gate.swingDirection * this.gateOpenAlpha * (Math.PI / 2);
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.loadedScene) this.disposeSceneResources(this.loadedScene);
    this.loadedScene = null;
    this.gatePivots.clear();
    this.obstacleMeshes.length = 0;
    this.walkableMeshes.length = 0;
  }

  private disposeSceneResources(root: THREE.Object3D): void {
    const disposedGeometry = new Set<THREE.BufferGeometry>();
    const disposedMaterials = new Set<THREE.Material>();
    const disposedTextures = new Set<THREE.Texture>();
    root.traverse((object) => {
      const renderable = object as THREE.Mesh;
      if (!renderable.isMesh) return;
      if (!disposedGeometry.has(renderable.geometry)) {
        disposedGeometry.add(renderable.geometry);
        renderable.geometry.dispose();
      }

      const materials = Array.isArray(renderable.material) ? renderable.material : [renderable.material];
      for (const material of materials) {
        if (disposedMaterials.has(material)) continue;
        disposedMaterials.add(material);
        const pbr = material as THREE.MeshStandardMaterial;
        for (const texture of [
          pbr.map,
          pbr.emissiveMap,
          pbr.normalMap,
          pbr.roughnessMap,
          pbr.metalnessMap,
          pbr.aoMap,
          pbr.lightMap,
          pbr.bumpMap,
          pbr.displacementMap,
          pbr.alphaMap,
          pbr.envMap,
        ]) {
          if (!texture || disposedTextures.has(texture)) continue;
          disposedTextures.add(texture);
          texture.dispose();
        }
        material.dispose();
      }
    });
  }
}
