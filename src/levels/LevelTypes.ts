import * as THREE from 'three';
import type { GameStateData } from '../core/GameState';
import type { CollisionWorld } from '../player/Collision';
import type { InteractionSystem } from '../systems/Interaction';
import type { CaveZone } from '../engine/CaveLightingMath';
import type { EnvironmentMaterials } from '../engine/Environment';
import type { MaterialTextureSet } from '../graphics/TextureManager';

export interface LevelBuildContext {
  materials: EnvironmentMaterials;
  textures: MaterialTextureSet;
  interaction: InteractionSystem;
  onTriggerTransition: (targetLevel: number, title: string, subtitle: string) => void;
  onRequestInspect: (entryId: string) => void;
  getState: () => GameStateData;
}

export interface BuiltLevel {
  levelId: number;
  root: THREE.Group;
  collisionWorld: CollisionWorld;
  cameraObstacleMeshes: THREE.Object3D[];
  caveZones: CaveZone[];
  titleFocusCenter: THREE.Vector3;
  update: (dt: number, elapsed: number, playerPos: THREE.Vector3, state: GameStateData) => void;
  dispose: () => void;
}

export function createInvisibleHitbox(w: number, h: number, d: number): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshBasicMaterial({ visible: false });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.disposeMaterial = true;
  return mesh;
}

export function disposeObjectTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    const instanced = obj as THREE.InstancedMesh;
    if (instanced.isInstancedMesh) {
      instanced.dispose();
    }
    const renderable = obj as THREE.Mesh | THREE.Points | THREE.Line;
    if ((renderable as THREE.Mesh).isMesh || (renderable as THREE.Points).isPoints || (renderable as THREE.Line).isLine) {
      renderable.geometry?.dispose();
      // Only dispose per-level local materials; shared EnvironmentMaterials are kept or disposed on app teardown
      if (renderable.userData.disposeMaterial) {
        if (Array.isArray(renderable.material)) {
          renderable.material.forEach((m) => m.dispose());
        } else {
          renderable.material?.dispose();
        }
      }
    }
  });
}
