import * as THREE from 'three';
import type { GameStateData } from '../core/GameState';
import type { EnvironmentMaterials } from '../engine/Environment';
import type { MaterialTextureSet } from '../graphics/TextureManager';
import type { InteractionSystem } from '../systems/Interaction';
import { buildLevel00 } from './Level00';
import { buildLevel01 } from './Level01';
import { buildLevel02 } from './Level02';
import { buildLevel03 } from './Level03';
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

    let built: BuiltLevel;
    if (levelId === 0) {
      built = buildLevel00(ctx);
    } else if (levelId === 2) {
      built = buildLevel02(ctx);
    } else if (levelId === 3) {
      built = buildLevel03(ctx);
    } else {
      built = buildLevel01(ctx);
    }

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
