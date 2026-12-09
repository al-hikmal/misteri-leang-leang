import * as THREE from 'three';
import type { GameStateData } from '../core/GameState';
import type { EnvironmentMaterials } from '../engine/Environment';
import type { MaterialTextureSet } from '../graphics/TextureManager';
import type { InteractionSystem } from '../systems/Interaction';
import { BUILDING_CONFIG, BUILDING_WORLD_ORIGIN } from '../environment/leang-leang/BuildingConfig';
import { ALTAR_SCENE_SCALE, ALTAR_WORLD_POSITION, ALTAR_WORLD_YAW } from '../environment/leang-leang/SiteLayoutConfig';
import { buildLevel00 } from './Level00';
import { buildLevel01 } from './Level01';
import { buildAltarLevel } from './LevelAltar';
import type { BuiltLevel, LevelBuildContext } from './LevelTypes';

export class LevelManager {
  public current: BuiltLevel | null = null;

  constructor(
    private scene: THREE.Scene,
    private materials: EnvironmentMaterials,
    private textures: MaterialTextureSet,
    private interaction: InteractionSystem,
    private callbacks: {
      onTriggerTransition: (targetLevel: number, title: string, subtitle: string) => void;
      onRequestInspect: (entryId: string) => void;
      getState: () => GameStateData;
    },
  ) {}

  public loadLevel(levelId: number): BuiltLevel {
    this.unloadCurrent();

    const ctx: LevelBuildContext = {
      materials: this.materials,
      textures: this.textures,
      interaction: this.interaction,
      onTriggerTransition: this.callbacks.onTriggerTransition,
      onRequestInspect: this.callbacks.onRequestInspect,
      getState: this.callbacks.getState,
    };

    // One persistent park world: the tent, site and deep altar are streamed into
    // the same scene graph and share a single collision boundary.
    const site = buildLevel01(ctx);
    const camp = buildLevel00(ctx);
    const altar = buildAltarLevel(ctx, 3);
    // The GLB origin is at the foot of its raised structure; keep its floor,
    // support posts, and entry stairs above the park terrain.
    const campOffset = BUILDING_WORLD_ORIGIN.clone();
    const altarOffset = new THREE.Vector3(...ALTAR_WORLD_POSITION);
    altarOffset.y = site.collisionWorld.getGroundHeight(altarOffset.x, altarOffset.z);
    camp.root.position.copy(campOffset);
    altar.root.position.copy(altarOffset);
    camp.root.updateMatrixWorld(true);
    altar.root.updateMatrixWorld(true);
    this.interaction.translateEntries(
      ['npc_dr_ratna', 'l0_journal', 'l0_photo_map', 'l0_cipher_box', 'l0_depart_door', 'l0_compass', 'l0_uv_flashlight', 'l0_red_hand_note'],
      campOffset,
    );
    this.interaction.scaleEntries(
      ['npc_dr_ratna', 'l0_journal', 'l0_photo_map', 'l0_cipher_box', 'l0_depart_door', 'l0_compass', 'l0_uv_flashlight', 'l0_red_hand_note'],
      campOffset,
      BUILDING_CONFIG.scale,
    );
    this.interaction.rotateEntries(
      ['npc_dr_ratna', 'l0_journal', 'l0_photo_map', 'l0_cipher_box', 'l0_depart_door', 'l0_compass', 'l0_uv_flashlight', 'l0_red_hand_note'],
      campOffset,
      BUILDING_CONFIG.rotationY,
    );
    this.interaction.translateEntries(
      ['l3_distraction', 'npc_kalingga', 'l3_professor_hadi', 'l3_altar_puzzle'],
      altarOffset,
    );
    this.interaction.rotateEntries(
      ['l3_distraction', 'npc_kalingga', 'l3_professor_hadi', 'l3_altar_puzzle'],
      altarOffset,
      ALTAR_WORLD_YAW,
    );
    this.interaction.rotateEntries(
      ['l3_distraction', 'npc_kalingga', 'l3_professor_hadi', 'l3_altar_puzzle'],
      altarOffset,
      ALTAR_WORLD_YAW,
    );
    const root = new THREE.Group();
    root.name = 'LeangLeangOpenWorld';
    root.add(site.root, camp.root, altar.root);
    root.updateMatrixWorld(true);
    const meshObstacleSources = [site.collisionWorld.meshObstacles ?? [], camp.collisionWorld.meshObstacles ?? [], altar.collisionWorld.meshObstacles ?? []];
    const walkableMeshSources = [site.collisionWorld.walkableMeshes ?? [], camp.collisionWorld.walkableMeshes ?? [], altar.collisionWorld.walkableMeshes ?? []];
    const cameraMeshSources = [site.cameraObstacleMeshes, camp.cameraObstacleMeshes, altar.cameraObstacleMeshes];
    const meshObstacles: THREE.Object3D[] = [];
    const walkableMeshes: THREE.Object3D[] = [];
    const cameraObstacleMeshes: THREE.Object3D[] = [];
    const meshCursors = new Map<THREE.Object3D[], number>();
    const walkableCursors = new Map<THREE.Object3D[], number>();
    const cameraCursors = new Map<THREE.Object3D[], number>();
    const mergeAppended = (
      sources: THREE.Object3D[][],
      destination: THREE.Object3D[],
      cursors: Map<THREE.Object3D[], number>,
    ) => {
      for (const source of sources) {
        const start = cursors.get(source) ?? 0;
        for (let index = start; index < source.length; index++) destination.push(source[index]);
        cursors.set(source, source.length);
      }
    };
    const syncLoadedMeshes = () => {
      mergeAppended(meshObstacleSources, meshObstacles, meshCursors);
      mergeAppended(walkableMeshSources, walkableMeshes, walkableCursors);
      mergeAppended(cameraMeshSources, cameraObstacleMeshes, cameraCursors);
    };
    syncLoadedMeshes();
    const built: BuiltLevel = {
      levelId: 1,
      root,
      collisionWorld: {
        ...site.collisionWorld,
        aabbs: [
          ...site.collisionWorld.aabbs,
          ...camp.collisionWorld.aabbs.map((box) => ({
            ...box,
            minX: box.minX + campOffset.x,
            maxX: box.maxX + campOffset.x,
            minZ: box.minZ + campOffset.z,
            maxZ: box.maxZ + campOffset.z,
          })),
        ],
        meshObstacles,
        walkableMeshes,
        getGroundHeight: (x: number, z: number, currentY?: number) => {
          if (x >= campOffset.x - 9 && x <= campOffset.x + 8 && z >= campOffset.z - 9.5 && z <= campOffset.z + 10) return 0;
          if (Math.hypot(x - altarOffset.x, z - altarOffset.z) <= 24 * ALTAR_SCENE_SCALE) return altarOffset.y;
          return site.collisionWorld.getGroundHeight(x, z, currentY);
        },
      },
      cameraObstacleMeshes,
      caveZones: [...site.caveZones, ...altar.caveZones.map((zone) => ({ ...zone, x: zone.x + altarOffset.x, z: zone.z + altarOffset.z }))],
      titleFocusCenter: site.titleFocusCenter,
      update: (dt, elapsed, playerPos, state) => {
        syncLoadedMeshes();
        site.update(dt, elapsed, playerPos, state);
        camp.update(dt, elapsed, playerPos, state);
        altar.update(dt, elapsed, playerPos.clone().sub(altarOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), -ALTAR_WORLD_YAW), state);
      },
      dispose: () => { site.dispose(); camp.dispose(); altar.dispose(); },
    };

    this.current = built;
    this.scene.add(built.root);
    return built;
  }

  public unloadCurrent(): void {
    if (this.current) {
      this.scene.remove(this.current.root);
      this.current.dispose();
      this.current = null;
    }
    this.interaction.clear();
  }
}
