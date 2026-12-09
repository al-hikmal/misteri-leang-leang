import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export type PlayerAnimationState = 'idle' | 'walking' | 'running' | 'stairs';
export type PlayerAnimationMap = Readonly<Record<PlayerAnimationState, string>>;

const MODEL_URL = '/models/PlayerCharacter.glb';

/** Loads and animates the player rig while keeping its feet at the world origin. */
export class PlayerAvatar {
  public readonly root = new THREE.Group();
  public readonly ready: Promise<void>;

  private readonly facingOffset = new THREE.Group();
  private disposed = false;
  private model: THREE.Group | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private readonly actions = new Map<PlayerAnimationState, THREE.AnimationAction>();
  private activeState: PlayerAnimationState | null = null;

  constructor(private readonly animationMap: PlayerAnimationMap) {
    this.root.name = 'PlayerCharacterRoot';
    this.root.visible = false;
    // The supplied rig is already 1.90 m tall with its feet at Y ~= 0.
    this.root.scale.setScalar(1);
    this.facingOffset.name = 'PlayerCharacterFacingOffset';
    this.facingOffset.rotation.y = Math.PI;
    this.root.add(this.facingOffset);
    this.ready = this.load();
  }

  private async load(): Promise<void> {
    try {
      const gltf = await new GLTFLoader().loadAsync(MODEL_URL);
      if (this.disposed) {
        this.disposeScene(gltf.scene);
        return;
      }

      const model = gltf.scene;
      model.name = 'PlayerCharacter_Mixamo';
      model.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.userData.disposeMaterial = true;
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          const pbr = material as THREE.MeshStandardMaterial;
          if (pbr.map) pbr.map.colorSpace = THREE.SRGBColorSpace;
          if (pbr.emissiveMap) pbr.emissiveMap.colorSpace = THREE.SRGBColorSpace;
          material.needsUpdate = true;
        }
      });

      this.model = model;
      this.facingOffset.add(model);
      this.mixer = new THREE.AnimationMixer(model);

      for (const state of Object.keys(this.animationMap) as PlayerAnimationState[]) {
        const clipName = this.animationMap[state];
        const clip = gltf.animations.find((candidate) => candidate.name === clipName);
        if (!clip) {
          console.warn(`Animasi pemain "${clipName}" tidak ditemukan pada ${MODEL_URL}.`);
          continue;
        }
        const action = this.mixer.clipAction(clip);
        action.enabled = true;
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.clampWhenFinished = false;
        this.actions.set(state, action);
      }

      this.play('idle');
    } catch (error) {
      console.error(`Gagal memuat model pemain (${MODEL_URL}).`, error);
    }
  }

  public update(dt: number, state: PlayerAnimationState): void {
    if (!this.mixer || this.disposed) return;
    if (state !== this.activeState) this.play(state);
    this.mixer.update(dt);
  }

  private play(state: PlayerAnimationState): void {
    const next = this.actions.get(state) ?? this.actions.get('idle');
    if (!next || this.activeState === state) return;
    const previous = this.activeState ? this.actions.get(this.activeState) : undefined;
    next.reset();
    next.enabled = true;
    next.fadeIn(0.18);
    next.play();
    previous?.fadeOut(0.18);
    this.activeState = state;
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.mixer?.stopAllAction();
    this.mixer?.uncacheRoot(this.model ?? this.root);
    this.disposeScene(this.root);
    this.model = null;
    this.mixer = null;
    this.actions.clear();
    this.activeState = null;
  }

  private disposeScene(scene: THREE.Object3D): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) {
        (mesh as THREE.SkinnedMesh).skeleton.dispose();
      }
      geometries.add(mesh.geometry);
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        materials.add(material);
        for (const value of Object.values(material)) {
          if (value && typeof value === 'object' && (value as THREE.Texture).isTexture) {
            textures.add(value as THREE.Texture);
          }
        }
      }
    });
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    textures.forEach((texture) => texture.dispose());
    scene.clear();
  }
}
