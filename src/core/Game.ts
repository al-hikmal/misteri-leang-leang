import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { CameraManager } from '../engine/CameraManager';
import {
  createEnvironmentMaterials,
  disposeEnvironmentMaterials,
  type EnvironmentMaterials,
} from '../engine/Environment';
import { LightingRig } from '../engine/Lighting';
import { RendererManager } from '../engine/Renderer';
import { CaveDustParticles } from '../graphics/CaveDustParticles';
import { TextureManager } from '../graphics/TextureManager';
import { LevelManager } from '../levels/LevelManager';
import { PlayerController } from '../player/PlayerController';
import {
  evaluateAndApplyArtifactAnalysis,
  getArtifactByInteractableId,
  type AnalyzeArtifactResult,
  type ArtifactClassification,
} from '../systems/ArtifactSystem';
import { computeExpeditionEvaluation } from '../systems/EvaluationSystem';
import { consumeContextHint, type HintResponse } from '../systems/HintSystem';
import { InteractionSystem, type InteractablePayload } from '../systems/Interaction';
import { getActiveMissionGuidance, getContextualMissionHint, getObjectivesForInteraction, type MissionGuidance } from '../systems/MissionGuidance';
import { NavigationTrailSystem } from '../systems/NavigationTrail';
import { addInventoryItem } from '../systems/Inventory';
import { addJournalEntry } from '../systems/Journal';
import { getPrimaryObjectiveLabel, validateObjectivePrerequisites } from '../systems/QuestManager';
import { completeStoryObjective, setStoryEnding, STORY_OBJECTIVES } from '../systems/StoryProgression';
import { isStoryPuzzleSolution } from '../systems/StoryPuzzles';
import { getGateQuiz } from '../data/gateQuizzes';
import type { FinalDecision } from './GameState';
import { createNpcDialogue, type NpcDialogue, type NpcId } from '../systems/DialogueSystem';
import {
  evaluateAndApplySampleAnalysis,
  getSampleByInteractableId,
  type AnalyzeSampleResult,
} from '../systems/ResearchSystem';
import { SaveManager } from '../systems/SaveManager';
import { GameLoop } from './GameLoop';
import {
  calculateScoreAward,
  canUnlockLevel1Gate,
  computeCompassHeadingDegrees,
  createInitialGameState,
  getCardinalLabel,
  getDifficultyConfig,
  LEVEL_METADATA,
  type AudioSettings,
  type CameraMode,
  type DifficultyId,
  type GamePhase,
  type GameStateData,
  type GraphicsSettings,
  type DeviceMode,
} from './GameState';

export interface HudSnapshot {
  phase: GamePhase;
  state: GameStateData;
  activePrompt: InteractablePayload | null;
  inspectedObject: InteractablePayload | null;
  activePuzzleId: string | null;
  compassDegrees: number;
  cardinalLabel: string;
  objectiveText: string;
  toastMessage: string | null;
  fps: number;
  isPointerLocked: boolean;
  transitionInfo: {
    targetLevel: number;
    title: string;
    subtitle: string;
  } | null;
  activeDialogue: NpcDialogue | null;
  activeStoryVision: boolean;
  missionGuidance: MissionGuidance | null;
  navigationDistance: number;
  navigationBearing: number;
}

export interface StartRunOptions {
  variantIndex?: number;
  archaeologistChallenge?: boolean;
  isReplay?: boolean;
}

const _camForward = new THREE.Vector3();

export class Game {
  public phase: GamePhase = 'title';
  public state: GameStateData;

  private readonly rendererManager: RendererManager;
  private readonly textureManager: TextureManager;
  private readonly materials: EnvironmentMaterials;
  private readonly lighting: LightingRig;
  private readonly dustParticles: CaveDustParticles;
  private readonly cameraManager: CameraManager;
  private readonly audio: AudioManager;
  private readonly interaction: InteractionSystem;
  private readonly player: PlayerController;
  private readonly levelManager: LevelManager;
  private readonly loop: GameLoop;
  private readonly navigationTrail: NavigationTrailSystem;

  private inspectedPayload: InteractablePayload | null = null;
  private activePuzzleId: string | null = null;
  private restorePerspective: 'firstPerson' | 'thirdPerson' = 'firstPerson';
  private transitionInfo: HudSnapshot['transitionInfo'] = null;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private hudSyncTimer = 0;
  private saveTimer = 0;
  private auxiliaryModalOpen = false;
  private activeDialogue: NpcDialogue | null = null;
  private activeStoryVision = false;
  private acousticInput: string[] = [];
  private locationScanTimer = 0;

  constructor(
    container: HTMLElement,
    private onHudUpdate: (snapshot: HudSnapshot) => void,
    private onOpenModal: (modal: 'inventory' | 'journal' | 'map' | 'none') => void,
    initialSavedState?: GameStateData | null,
  ) {
    this.state = initialSavedState ? { ...initialSavedState, navigationEnabled: initialSavedState.navigationEnabled ?? true } : createInitialGameState('explorer', 0);

    this.rendererManager = new RendererManager(container, this.state.graphicsSettings);
    this.textureManager = new TextureManager(this.rendererManager.effectiveConfig.maxAnisotropyCap);
    this.materials = createEnvironmentMaterials(this.textureManager.set);
    this.lighting = new LightingRig(this.rendererManager.scene);
    this.dustParticles = new CaveDustParticles();
    this.rendererManager.scene.add(this.dustParticles.points);
    this.cameraManager = new CameraManager(this.rendererManager.camera);
    this.audio = new AudioManager(this.state.audioSettings);
    this.cameraManager.camera.add(this.audio.listener);

    this.interaction = new InteractionSystem();
    this.interaction.attachPointer(this.rendererManager.renderer.domElement, (entry) => {
      if (this.phase === 'playing') this.inspectById(entry.id);
    });
    this.player = new PlayerController(this.rendererManager.renderer.domElement, {
      onInteract: () => this.triggerInteraction(),
      onToggleFlashlight: () => this.toggleFlashlight(),
      onRechargeFlashlight: () => this.useBatteryCell(),
      onUseHint: () => this.useHint(0),
      onToggleNavigation: () => this.toggleNavigation(),
      onToggleInventory: () => this.handleShortcutModal('inventory'),
      onToggleJournal: () => this.handleShortcutModal('journal'),
      onToggleMap: () => this.handleShortcutModal('map'),
      onToggleCamera: () => this.toggleCameraPerspective(),
      onToggleTopDown: () => this.toggleTopDownView(),
      onTogglePause: () => this.handleEscape(),
      onFootstep: () =>
        this.audio.playFootstep(this.state.currentLevel === 0 ? 'wood' : 'gravel'),
    });
    this.rendererManager.scene.add(this.player.avatar.root);

    this.levelManager = new LevelManager(
      this.rendererManager.scene,
      this.materials,
      this.textureManager.set,
      this.interaction,
      {
        onTriggerTransition: (targetLevel, title, subtitle) =>
          this.beginLevelTransition(targetLevel, title, subtitle),
        onRequestInspect: (entryId) => this.inspectById(entryId),
        getState: () => this.state,
      },
    );

    this.loadLevelScene(this.state.currentLevel, false);
    this.navigationTrail = new NavigationTrailSystem(this.rendererManager.scene);
    this.rendererManager.prewarmShaders();
    this.rendererManager.onAfterResize = () => {
      if (this.levelManager.current) {
        this.rendererManager.render();
      }
    };

    this.loop = new GameLoop(
      this.rendererManager.renderer,
      this.rendererManager.isSoftwareGl,
      (dt, elapsed) => this.update(dt, elapsed),
    );
    this.setPhase('title');
    this.loop.start();
  }

  private setPhase(next: GamePhase): void {
    this.phase = next;
    if (typeof document !== 'undefined') {
      document.body.dataset.state =
        next === 'inspecting' || next === 'transition' || next === 'puzzle' ? 'playing' : next;
    }
    this.player.inputActive = next === 'playing';
    if (next !== 'playing') {
      this.player.clearInputs();
      if (
        next === 'paused' ||
        next === 'title' ||
        next === 'inspecting' ||
        next === 'puzzle' ||
        next === 'transition' ||
        next === 'gameover'
      ) {
        this.player.exitPointerLock();
      }
    }
    this.emitHud();
  }

  public startNewGame(
    difficulty: DifficultyId,
    levelId = 0,
    options: StartRunOptions = {},
  ): void {
    this.audio.unlock();
    const previousState = this.state;
    levelId = 1;
    const fresh = createInitialGameState(difficulty, 0);
    this.state = {
      ...fresh,
      graphicsSettings: { ...previousState.graphicsSettings },
      audioSettings: { ...previousState.audioSettings },
      deviceMode: previousState.deviceMode,
      ...(previousState.gameCompleted ? {
        replayVariants: { ...previousState.replayVariants },
        levelClearStats: { ...previousState.levelClearStats },
      } : {}),
    };

    if (typeof options.variantIndex === 'number') {
      this.state.replayVariants = {
        ...this.state.replayVariants,
        [levelId]: ((options.variantIndex % 3) + 3) % 3,
      };
    }
    this.state.archaeologistChallengeActive = Boolean(options.archaeologistChallenge);

    if (options.isReplay && (this.state.replayVariants[levelId] ?? 0) > 0) {
      if (!this.state.unlockedAchievements.includes('replay_scholar')) {
        this.state.unlockedAchievements = [...this.state.unlockedAchievements, 'replay_scholar'];
      }
    }

    if (this.state.archaeologistChallengeActive) {
      this.state.hintsRemaining = 0;
    }

    this.inspectedPayload = null;
    this.activePuzzleId = null;
    this.activeDialogue = null;
    this.activeStoryVision = false;
    this.restorePerspective = 'firstPerson';
    this.cameraManager.setMode('firstPerson');
    this.loadLevelScene(levelId, true);
    SaveManager.save(this.state);
    this.setPhase('playing');

    const variantNum = (this.state.replayVariants[levelId] ?? 0) + 1;
    const challengeSuffix = this.state.archaeologistChallengeActive ? ' · Mode Tantangan Arkeolog' : '';

    this.showToast('Ekspedisi dimulai. Jelajahi kawasan, tenda, pos penjagaan, dan gua secara bebas.');
  }

  public replayLevel(
    levelId: number,
    variantIndex?: number,
    archaeologistChallenge = false,
  ): void {
    if (!this.state.gameCompleted) return;
    const nextVariant =
      typeof variantIndex === 'number'
        ? variantIndex
        : ((this.state.replayVariants?.[levelId] ?? 0) + 1) % 3;
    this.startNewGame(this.state.currentDifficulty, levelId, {
      variantIndex: nextVariant,
      archaeologistChallenge,
      isReplay: true,
    });
  }

  public continueGame(): void {
    const saved = SaveManager.load();
    this.audio.unlock();
    if (saved) {
      this.state = { ...saved.state, currentLevel: 1, highestUnlockedLevel: 1, navigationEnabled: saved.state.navigationEnabled ?? true };
      this.rendererManager.applyGraphicsSettings(this.state.graphicsSettings);
      this.audio.applySettings(this.state.audioSettings);
      this.loadLevelScene(this.state.currentLevel, false);
      this.player.setSpawn(
        this.state.playerPosition.x,
        this.state.playerPosition.y,
        this.state.playerPosition.z,
        this.state.playerPosition.yaw,
      );
      this.cameraManager.setMode(
        this.state.cameraMode === 'thirdPerson' ? 'thirdPerson' : 'firstPerson',
      );
      this.cameraManager.snapToPlayer(this.player.position, this.player.yaw, this.player.pitch);
    }
    this.setPhase('playing');
  }

  public jumpToLevel(levelId: number, difficulty?: DifficultyId): void {
    // Kept for legacy menu callers: choosing a chapter never changes map or spawn.
    this.audio.unlock();
    if (difficulty) {
      this.state.currentDifficulty = difficulty;
    }
    this.state.currentLevel = 1;
    this.loadLevelScene(1, false);
    SaveManager.save(this.state);
    this.setPhase('playing');
  }

  private loadLevelScene(levelId: number, resetToSpawn: boolean, previewForTitle = false): void {
    levelId = 1;
    const built = this.levelManager.loadLevel(levelId);
    if (!previewForTitle) {
      this.state.currentLevel = levelId;
    }
    this.lighting.configureForLevel(
      levelId,
      this.rendererManager.effectiveConfig.shadowMapSize,
      this.rendererManager.effectiveConfig.shadowsEnabled,
      this.rendererManager.effectiveConfig.fogMultiplier,
      this.rendererManager.effectiveConfig.ambientOcclusion,
    );
    this.dustParticles.configureForLevel({
      levelId,
      bounds: built.collisionWorld.bounds,
      caveAnchors: built.caveZones.map((z) => ({ x: z.x, z: z.z })),
      isSoftwareGl: this.rendererManager.isSoftwareGl,
    });
    this.audio.setEnvironmentMode('outdoor');

    const meta = LEVEL_METADATA.find((m) => m.id === levelId) ?? LEVEL_METADATA[1];
    if (resetToSpawn) {
      this.player.setSpawn(
        meta.spawnPosition.x,
        meta.spawnPosition.y,
        meta.spawnPosition.z,
        meta.spawnPosition.yaw,
      );
      if (!previewForTitle) {
        this.state.playerPosition = { ...meta.spawnPosition };
      }
    } else {
      this.player.setSpawn(
        this.state.playerPosition.x,
        this.state.playerPosition.y,
        this.state.playerPosition.z,
        this.state.playerPosition.yaw,
      );
    }

    this.cameraManager.snapToPlayer(this.player.position, this.player.yaw, this.player.pitch);
    if (previewForTitle || this.phase === 'title') {
      this.cameraManager.updateTitleOrbit(0.016, built.titleFocusCenter);
    }
  }

  public pause(): void {
    if (this.phase === 'playing' || this.phase === 'inspecting' || this.phase === 'puzzle') {
      if (this.phase === 'inspecting') {
        this.closeInspection(false);
      }
      if (this.phase === 'puzzle') {
        this.activePuzzleId = null;
      }
      this.onOpenModal('none');
      this.setPhase('paused');
    }
  }

  public resume(): void {
    this.audio.unlock();
    this.onOpenModal('none');
    if (this.phase === 'paused' || this.phase === 'inspecting' || this.phase === 'puzzle') {
      this.setPhase('playing');
    }
  }

  public continueExploringAfterVictory(): void {
    this.audio.unlock();
    this.onOpenModal('none');
    this.activePuzzleId = null;
    this.setPhase('playing');
  }

  public returnToTitle(): void {
    SaveManager.save(this.state);
    this.auxiliaryModalOpen = false;
    this.onOpenModal('none');
    this.inspectedPayload = null;
    this.activePuzzleId = null;
    this.transitionInfo = null;
    this.loadLevelScene(1, true, true);
    this.setPhase('title');
  }

  public restartLevel(): void {
    this.startNewGame(this.state.currentDifficulty, this.state.currentLevel, {
      variantIndex: this.state.replayVariants?.[this.state.currentLevel] ?? 0,
      archaeologistChallenge: this.state.archaeologistChallengeActive,
    });
  }

  public setDifficulty(difficulty: DifficultyId): void {
    this.state.currentDifficulty = difficulty;
    SaveManager.save(this.state);
    this.emitHud();
  }

  public updateGraphicsSettings(next: GraphicsSettings): void {
    this.state.graphicsSettings = { ...next };
    this.rendererManager.applyGraphicsSettings(next);
    this.textureManager.setAnisotropy(this.rendererManager.effectiveConfig.maxAnisotropyCap);
    this.lighting.configureForLevel(
      this.state.currentLevel,
      this.rendererManager.effectiveConfig.shadowMapSize,
      this.rendererManager.effectiveConfig.shadowsEnabled,
      this.rendererManager.effectiveConfig.fogMultiplier,
      this.rendererManager.effectiveConfig.ambientOcclusion,
    );
    SaveManager.save(this.state);
    this.emitHud();
  }

  public updateAudioSettings(next: AudioSettings): void {
    this.state.audioSettings = { ...next };
    this.audio.applySettings(next);
    SaveManager.save(this.state);
    this.emitHud();
  }

  public updateDeviceMode(mode: DeviceMode): void {
    this.state.deviceMode = mode;
    SaveManager.save(this.state);
    this.emitHud();
  }

  public setTouchMovement(x: number, forward: number): void {
    this.player.setTouchMovement(x, forward);
  }

  public applyTouchLook(deltaX: number, deltaY: number): void {
    this.player.applyTouchLook(deltaX, deltaY);
  }

  public setCameraPerspective(mode: 'firstPerson' | 'thirdPerson'): void {
    this.restorePerspective = mode;
    this.state.cameraMode = mode;
    this.cameraManager.setMode(mode);
    this.emitHud();
  }

  public toggleCameraPerspective(): void {
    if (this.phase !== 'playing') return;
    const next = this.cameraManager.togglePerspective();
    if (next === 'firstPerson' || next === 'thirdPerson') {
      this.restorePerspective = next;
      this.state.cameraMode = next;
    }
    this.showToast(
      next === 'firstPerson' ? 'Kamera: Orang Pertama (FPV)' : 'Kamera: Orang Ketiga (TPV)',
    );
    this.emitHud();
  }

  public toggleTopDownView(): void {
    if (this.phase !== 'playing') return;
    const isTopDown = this.cameraManager.mode === 'topDown';
    if (isTopDown) {
      this.cameraManager.setMode(this.restorePerspective);
      this.state.cameraMode = this.restorePerspective;
      this.showToast('Mode Kamera: Karakter [FPV/TPV]');
    } else {
      if (this.cameraManager.mode === 'firstPerson' || this.cameraManager.mode === 'thirdPerson') {
        this.restorePerspective = this.cameraManager.mode;
      }
      this.cameraManager.setMode('topDown');
      this.state.cameraMode = 'topDown';
      this.showToast("Mode Kamera: Denah Top-Down [T] (Bird's-Eye View)");
    }
    this.emitHud();
  }

  public toggleFlashlight(): void {
    if (this.phase !== 'playing') return;
    if (!this.state.flashlightOn && this.state.flashlightBattery <= 0) {
      this.showToast('Baterai senter habis!');
      return;
    }
    this.state.flashlightOn = !this.state.flashlightOn;
    this.audio.playFlashlightClick();
    this.emitHud();
  }

  private handleShortcutModal(modal: 'inventory' | 'journal' | 'map'): void {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    this.player.exitPointerLock();
    this.player.clearInputs();
    this.onOpenModal(modal);
  }

  public setModalOpen(open: boolean): void {
    this.auxiliaryModalOpen = open;
    if (this.phase === 'playing' || this.phase === 'inspecting' || this.phase === 'puzzle') {
      this.player.inputActive = !open && this.phase === 'playing';
      if (open) {
        this.player.clearInputs();
        this.player.exitPointerLock();
      }
    }
  }

  public chooseDialogueOption(optionId: string): void {
    if (!this.activeDialogue) return;
    const option = this.activeDialogue.options.find((candidate) => candidate.id === optionId);
    if (option?.questId && !this.state.completedQuests.includes(option.questId)) {
      this.state.completedQuests = [...this.state.completedQuests, option.questId];
      if (option.rewardBattery) {
        this.state.batteryCells += 1;
        this.showToast('Ardi memberi 1 sel baterai cadangan.');
      }
      SaveManager.save(this.state);
    }
    if (this.state.currentAct === 1 && this.activeDialogue?.npcId === 'dr_ratna') {
      if (this.completeObjectiveAndAdvance('camp_baco_permit')) {
        this.state.hasResearchPermit = true;
        SaveManager.save(this.state);
        this.showToast('Daeng Baco mengizinkan Tari memasuki area penelitian Pettae.');
      } else this.showToast('Periksa jurnal, kompas, peta, senter UV, dan catatan merah sebelum meminta izin.');
    }
    if (this.activeDialogue?.npcId === 'kalingga' && optionId === 'observe_kalingga' && !this.state.discoveredClues.includes('kalingga_plan')) {
      this.state.discoveredClues.push('kalingga_plan');
      this.state.collectedHistoryFragments = [...new Set([...this.state.collectedHistoryFragments, 'kalingga_plan'])];
      SaveManager.save(this.state);
    }
    if (this.activeDialogue?.npcId === 'kalingga' && optionId === 'taunt_kalingga') {
      this.state.stealthAlert = 100;
      this.showToast('Kalingga mendengar Tari! Gunakan tumpukan batu untuk memancing penjaga menjauh.');
    }
    this.closeDialogue();
    if (option?.puzzleId) this.openPuzzle(option.puzzleId);
  }

  public closeDialogue(): void {
    this.activeDialogue = null;
    this.setModalOpen(false);
    this.emitHud();
  }

  private handleEscape(): void {
    if (this.auxiliaryModalOpen) {
      this.onOpenModal('none');
      return;
    }
    if (this.phase === 'inspecting') {
      this.closeInspection(true);
      return;
    }
    if (this.phase === 'puzzle') {
      this.closePuzzle(true);
      return;
    }
    if (this.phase === 'playing') {
      this.pause();
      return;
    }
    if (this.phase === 'paused') {
      this.resume();
    }
  }

  public useHint(puzzleStageIndex = 0): HintResponse {
    if (this.state.archaeologistChallengeActive) {
      this.audio.playFlashlightClick();
      const locked: HintResponse = {
        used: false,
        hintsRemaining: 0,
        message: 'Mode Tantangan Arkeolog menonaktifkan petunjuk — andalkan ketelitian analisis Anda.',
      };
      if (this.phase !== 'puzzle') this.showToast(locked.message);
      return locked;
    }
    const response = this.activePuzzleId
      ? consumeContextHint(this.state, this.activePuzzleId, puzzleStageIndex)
      : this.consumeMissionHint();
    if (response.used) {
      this.audio.playInteractChime();
      SaveManager.save(this.state);
    } else {
      this.audio.playFlashlightClick();
    }
    if (this.phase !== 'puzzle') {
      this.showToast(response.message);
    } else {
      this.emitHud();
    }
    return response;
  }

  private consumeMissionHint(): HintResponse {
    const config = getDifficultyConfig(this.state.currentDifficulty);
    if (config.hintsAvailable <= 0 || this.state.hintsRemaining <= 0) {
      return { used: false, hintsRemaining: this.state.hintsRemaining, message: config.hintsAvailable <= 0 ? 'Mode Hardcore menonaktifkan petunjuk.' : 'Jatah petunjuk ekspedisi habis.' };
    }
    this.state.hintsRemaining = Math.max(0, this.state.hintsRemaining - 1);
    this.state.hintsUsed += 1;
    return { used: true, hintsRemaining: this.state.hintsRemaining, message: getContextualMissionHint(this.state) };
  }

  public toggleNavigation(): void {
    this.state.navigationEnabled = !this.state.navigationEnabled;
    SaveManager.save(this.state);
    this.showToast(this.state.navigationEnabled ? 'Petunjuk jalur 3D diaktifkan.' : 'Petunjuk jalur 3D disembunyikan.');
  }

  public useBatteryCell(): void {
    if (this.phase !== 'playing' && this.phase !== 'puzzle' && this.phase !== 'inspecting') return;
    if (this.state.batteryCells <= 0) {
      this.audio.playFlashlightClick();
      this.showToast('Tidak ada sel baterai cadangan tersisa!');
      return;
    }
    if (this.state.flashlightBattery >= 99) {
      this.showToast('Daya senter masih penuh.');
      return;
    }
    const chargeAmt = getDifficultyConfig(this.state.currentDifficulty).batteryCellChargeAmount;
    this.state.batteryCells -= 1;
    this.state.flashlightBattery = Math.min(100, this.state.flashlightBattery + chargeAmt);
    this.audio.playInteractChime();
    SaveManager.save(this.state);
    this.showToast(
      `Senter diisi ulang (${Math.round(this.state.flashlightBattery)}%) · ${this.state.batteryCells} sel tersisa.`,
    );
  }

  public analyzeSample(sampleId: string, chosenIdx: number): AnalyzeSampleResult {
    const result = evaluateAndApplySampleAnalysis(this.state, sampleId, chosenIdx);
    if (result.success && !result.alreadyAnalyzed) {
      this.audio.playDiscoveryFanfare();
      if (
        this.state.analyzedSampleIds.length >= 5 &&
        !this.state.unlockedAchievements.includes('karst_researcher')
      ) {
        this.state.unlockedAchievements = [...this.state.unlockedAchievements, 'karst_researcher'];
        this.state.score += calculateScoreAward(120, this.state.currentDifficulty);
      }
    } else {
      this.audio.playFlashlightClick();
    }
    SaveManager.save(this.state);
    this.emitHud();
    return result;
  }

  public analyzeArtifact(
    artifactId: string,
    materialIdx: number,
    eraIdx: number,
    chosenClassification: ArtifactClassification,
  ): AnalyzeArtifactResult {
    const result = evaluateAndApplyArtifactAnalysis(
      this.state,
      artifactId,
      materialIdx,
      eraIdx,
      chosenClassification,
    );
    if (result.success && !result.alreadyAnalyzed) {
      this.audio.playDiscoveryFanfare();
    } else {
      this.audio.playFlashlightClick();
    }
    SaveManager.save(this.state);
    this.emitHud();
    return result;
  }

  private discoverHiddenRoute(routeId: string, label: string): void {
    if (!this.state.discoveredHiddenRoutes.includes(routeId)) {
      this.state.discoveredHiddenRoutes = [...this.state.discoveredHiddenRoutes, routeId];
      this.state.score += calculateScoreAward(150, this.state.currentDifficulty);
      if (!this.state.unlockedAchievements.includes('hidden_route_explorer')) {
        this.state.unlockedAchievements = [
          ...this.state.unlockedAchievements,
          'hidden_route_explorer',
        ];
      }
      this.audio.playDiscoveryFanfare();
      this.showToast(`Jalur Rahasia terbuka: ${label}! (+150 skor dasar)`);
    }
  }

  public openPuzzle(puzzleId: string): void {
    if (puzzleId.startsWith('quiz_') || puzzleId.startsWith('puzzle_l')) {
      this.showToast('Teka-teki ekspedisi versi lama sudah ditutup. Ikuti petunjuk cerita aktif.');
      return;
    }
    this.audio.unlock();
    this.inspectedPayload = null;
    this.activePuzzleId = puzzleId;
    this.cameraManager.endInspection(this.restorePerspective);
    this.setPhase('puzzle');
  }

  public submitStoryPuzzle(puzzleId: 'story_symbol_sequence' | 'story_acoustic_sequence' | 'story_altar_sequence', sequence: string[]): boolean {
    if (this.phase !== 'puzzle' || this.activePuzzleId !== puzzleId) return false;
    if (!isStoryPuzzleSolution(puzzleId, sequence)) {
      this.recordPuzzleMistake();
      return false;
    }
    const objective = puzzleId === 'story_symbol_sequence' ? 'pettae_symbols' : puzzleId === 'story_acoustic_sequence' ? 'river_acoustic' : 'altar_final_puzzle';
    if (!this.completeObjectiveAndAdvance(objective)) return false;
    this.state.solvedPuzzleIds = [...new Set([...this.state.solvedPuzzleIds, puzzleId])];
    if (puzzleId === 'story_acoustic_sequence') {
      this.activeStoryVision = true;
      this.setModalOpen(true);
    }
    if (puzzleId === 'story_altar_sequence') this.state.ritualSequenceCorrect = true;
    SaveManager.save(this.state);
    this.closePuzzle(true);
    if (puzzleId === 'story_altar_sequence') this.interaction.getEntry('l3_altar_puzzle')?.onTrigger?.();
    this.showToast('Pola tepat. Mekanisme batu terbuka.');
    return true;
  }

  public failAltarPuzzleTimer(): void {
    if (this.state.currentAct !== 4 || this.state.gameCompleted) return;
    this.state.currentAct = 5;
    setStoryEnding(this.state, 'seal', true);
    this.activePuzzleId = null;
    SaveManager.save(this.state);
    this.setPhase('gameover');
  }

  public closeStoryVision(): void {
    if (!this.activeStoryVision) return;
    this.activeStoryVision = false;
    this.completeObjectiveAndAdvance('toala_vision');
    this.state.collectedHistoryFragments = [...new Set([...this.state.collectedHistoryFragments, 'ritual_toala'])];
    SaveManager.save(this.state);
    this.setModalOpen(false);
    this.showToast('Visi Toala tercatat di jurnal Tari. Jalan menuju ruang altar terbuka.');
  }

  private completeObjectiveAndAdvance(id: string): boolean {
    if (!completeStoryObjective(this.state, id)) return false;
    const actObjectives = [
      ['camp_notebook', 'camp_compass', 'camp_map', 'camp_uv', 'camp_red_hand', 'camp_baco_permit'],
      ['pettae_pig', 'pettae_uv_scan', 'pettae_symbols', 'pettae_camera'],
      ['river_torches', 'river_acoustic', 'toala_vision'],
      ['altar_rescue', 'altar_final_puzzle'],
      ['final_decision'],
    ][this.state.currentAct - 1];
    if (actObjectives?.every((objective) => this.state.completedObjectives.includes(objective))) {
      this.state.currentAct = Math.min(5, this.state.currentAct + 1) as GameStateData['currentAct'];
    }
    return true;
  }

  public closePuzzle(resumePlaying = true): void {
    this.activePuzzleId = null;
    if (resumePlaying) {
      this.setPhase('playing');
    }
  }

  public recordPuzzleMistake(): void {
    this.state.puzzleMistakesTotal += 1;
    if (this.state.currentDifficulty === 'nightmare') {
      this.state.flashlightBattery = Math.max(0, this.state.flashlightBattery - 8);
      if (this.state.flashlightBattery <= 0) {
        this.state.flashlightOn = false;
      }
    } else if (this.state.currentDifficulty === 'hardcore') {
      this.state.score = Math.max(0, this.state.score - 20);
    }
    this.audio.playFlashlightClick();
    SaveManager.save(this.state);
    this.emitHud();
  }

  private recordLevelClearStats(levelId: number): void {
    const evalRes = computeExpeditionEvaluation(this.state);
    const prev = this.state.levelClearStats?.[levelId];
    const rankOrder: Record<string, number> = { S: 4, A: 3, B: 2, C: 1 };
    const bestRank =
      prev && (rankOrder[prev.bestRank] ?? 0) > (rankOrder[evalRes.rank] ?? 0)
        ? prev.bestRank
        : evalRes.rank;
    this.state.levelClearStats = {
      ...this.state.levelClearStats,
      [levelId]: {
        bestScore: Math.max(prev?.bestScore ?? 0, Math.round(this.state.score)),
        bestRank,
        precision: Math.max(prev?.precision ?? 0, evalRes.precisionScore),
        completeness: Math.max(prev?.completeness ?? 0, evalRes.completenessScore),
        clearCount: (prev?.clearCount ?? 0) + 1,
      },
    };
  }

  public completePuzzle(puzzleId: string, mistakesInRun: number): void {
    if (!this.state.solvedPuzzleIds.includes(puzzleId)) {
      this.state.solvedPuzzleIds = [...this.state.solvedPuzzleIds, puzzleId];
    }

    const baseAward = Math.max(100, 250 - mistakesInRun * 25);
    this.state.score += calculateScoreAward(baseAward, this.state.currentDifficulty);
    this.audio.playDiscoveryFanfare();

    const gateQuiz = getGateQuiz(puzzleId);
    if (gateQuiz) {
      this.activePuzzleId = null;
      if (puzzleId === 'quiz_gate_lv1') {
        this.state.gateUnlocked = true;
        this.state.completedQuests = [...new Set([...this.state.completedQuests, 'l1_gate_puzzle'])];
        this.state.highestUnlockedLevel = Math.max(this.state.highestUnlockedLevel, 1);
        this.setPhase('playing');
        this.showToast('Kuis lulus. Gerbang utama terbuka dan akses Taman Batu tersedia.');
      } else if (puzzleId === 'quiz_stone_garden' || puzzleId === 'quiz_pettakere') {
        const next = puzzleId === 'quiz_stone_garden' ? 2 : 3;
        this.beginLevelTransition(next, next === 2 ? 'MISI 3 — LEANG PETTAKERE' : 'MISI 4 — LEANG PETTAE', gateQuiz.passMessage);
      } else {
        this.state.expeditionCompleted = true;
        this.state.completedQuests = [...new Set([...this.state.completedQuests, 'l3_solve_archive'])];
        this.state.unlockedAchievements = [...new Set([...this.state.unlockedAchievements, 'lost_archive_guardian'])];
        this.recordLevelClearStats(3);
        SaveManager.save(this.state);
        this.setPhase('gameover');
      }
      SaveManager.save(this.state);
      return;
    }

    if (puzzleId === 'puzzle_l0_desk_cipher') {
      addInventoryItem(this.state, {
        id: 'l0_field_permit',
        name: 'Surat Izin Penelitian & Kunci Lapangan',
        category: 'document',
        description:
          'Dokumen izin resmi dari peti sandi meja penelitian untuk memasuki kawasan karst Maros.',
        acquiredAtLevel: 0,
        iconKey: 'journal',
      });
      if (!this.state.completedQuests.includes('l0_solve_cipher')) {
        this.state.completedQuests = [...this.state.completedQuests, 'l0_solve_cipher'];
      }
      this.recordLevelClearStats(0);
      this.interaction.getEntry('l0_cipher_box')?.onTrigger?.();
      this.activePuzzleId = null;
      SaveManager.save(this.state);
      this.setPhase('playing');
      this.showToast('Peti Sandi terbuka! Surat Izin Lapangan diperoleh — menuju pintu utara.');
      return;
    }

    if (puzzleId === 'puzzle_l1_gate_seal') {
      this.state.gateUnlocked = canUnlockLevel1Gate(this.state);
      if (!this.state.completedQuests.includes('l1_gate_puzzle')) {
        this.state.completedQuests = [...this.state.completedQuests, 'l1_gate_puzzle'];
      }
      this.recordLevelClearStats(1);
      this.activePuzzleId = null;
      SaveManager.save(this.state);
      this.setPhase('playing');
      this.showToast(
        this.state.gateUnlocked
          ? 'Segel Prasasti selaras! Gerbang Leang-Leang kini terbuka.'
          : 'Segel selaras! Ambil Peta di Pos Penjaga untuk membuka gerbang.',
      );
      return;
    }

    if (puzzleId === 'puzzle_l2_karst_synthesis') {
      if (!this.state.collectedFragments.includes('JEJAK')) {
        this.state.collectedFragments = [...this.state.collectedFragments, 'JEJAK'];
      }
      addInventoryItem(this.state, {
        id: 'fragment_jejak',
        name: 'Kepingan Pengetahuan I: JEJAK',
        category: 'fragment',
        description:
          'Fragmen pertama yang merangkum jejak kehadiran manusia prasejarah di kawasan karst Maros-Pangkep.',
        acquiredAtLevel: 2,
        iconKey: 'fragment',
      });
      if (!this.state.completedQuests.includes('l2_solve_monument')) {
        this.state.completedQuests = [...this.state.completedQuests, 'l2_solve_monument'];
      }
      if (!this.state.unlockedAchievements.includes('kepingan_jejak')) {
        this.state.unlockedAchievements = [...this.state.unlockedAchievements, 'kepingan_jejak'];
      }
      this.state.highestUnlockedLevel = Math.max(this.state.highestUnlockedLevel, 3);
      this.recordLevelClearStats(2);
      this.activePuzzleId = null;
      SaveManager.save(this.state);
      this.beginLevelTransition(
        3,
        'LEVEL 3 — THE LOST ARCHIVE',
        'Kepingan JEJAK tersintesis! Pintu Sanctum bawah karst terbuka menuju ruang arsip kuno.',
      );
      return;
    }

    if (puzzleId === 'puzzle_l3_challenge_trial') {
      this.state.archaeologistChallengeCompleted = true;
      if (!this.state.unlockedAchievements.includes('archaeologist_champion')) {
        this.state.unlockedAchievements = [
          ...this.state.unlockedAchievements,
          'archaeologist_champion',
        ];
      }
      this.state.score += calculateScoreAward(350, this.state.currentDifficulty);
      this.activePuzzleId = null;
      SaveManager.save(this.state);
      this.setPhase('playing');
      this.showToast(
        'Tantangan Arkeolog ditaklukkan! (+350 skor dasar) · Lanjutkan ke sintesis akhir ekspedisi.',
      );
      return;
    }

    if (puzzleId === 'puzzle_l3_lost_archive') {
      const allFour = ['JEJAK', 'KEHIDUPAN', 'KETERAMPILAN', 'AMANAH'];
      for (const frag of allFour) {
        if (!this.state.collectedFragments.includes(frag)) {
          this.state.collectedFragments = [...this.state.collectedFragments, frag];
        }
      }
      addInventoryItem(this.state, {
        id: 'fragment_amanah_codex',
        name: 'Empat Kepingan Pengetahuan Lengkap',
        category: 'fragment',
        description:
          'JEJAK, KEHIDUPAN, KETERAMPILAN, dan AMANAH bersatu menyingkap pesan pelestarian warisan budaya.',
        acquiredAtLevel: 3,
        iconKey: 'fragment',
      });
      if (!this.state.completedQuests.includes('l3_solve_archive')) {
        this.state.completedQuests = [...this.state.completedQuests, 'l3_solve_archive'];
      }
      if (!this.state.unlockedAchievements.includes('lost_archive_guardian')) {
        this.state.unlockedAchievements = [
          ...this.state.unlockedAchievements,
          'lost_archive_guardian',
        ];
      }
      if (this.state.archaeologistChallengeActive) {
        this.state.archaeologistChallengeCompleted = true;
        if (!this.state.unlockedAchievements.includes('archaeologist_champion')) {
          this.state.unlockedAchievements = [
            ...this.state.unlockedAchievements,
            'archaeologist_champion',
          ];
        }
      }
      if (
        (this.state.currentDifficulty === 'nightmare' ||
          this.state.currentDifficulty === 'hardcore') &&
        !this.state.unlockedAchievements.includes('hardcore_archaeologist')
      ) {
        this.state.unlockedAchievements = [
          ...this.state.unlockedAchievements,
          'hardcore_archaeologist',
        ];
      }

      const evalSummary = computeExpeditionEvaluation(this.state);
      if (
        (evalSummary.rank === 'S' || evalSummary.rank === 'A') &&
        evalSummary.precisionScore >= 85 &&
        evalSummary.completenessScore >= 80 &&
        !this.state.unlockedAchievements.includes('master_precision')
      ) {
        this.state.unlockedAchievements = [
          ...this.state.unlockedAchievements,
          'master_precision',
        ];
      }

      this.state.expeditionCompleted = true;
      this.recordLevelClearStats(3);
      this.activePuzzleId = null;
      SaveManager.save(this.state);
      this.setPhase('gameover');
      return;
    }

    this.activePuzzleId = null;
    SaveManager.save(this.state);
    this.setPhase('playing');
  }

  public triggerInteraction(): void {
    if (this.phase === 'inspecting') {
      this.confirmInspectedAction();
      return;
    }
    if (this.phase !== 'playing') return;
    const target = this.interaction.currentTarget;
    if (!target) return;
    this.inspectById(target.id);
  }

  private inspectById(entryId: string): void {
    const entry = this.interaction.getEntry(entryId);
    if (!entry) return;

    if (entryId.startsWith('npc_')) {
      const npcId = entryId.slice(4) as NpcId;
      this.player.clearInputs();
      this.player.exitPointerLock();
      this.activeDialogue = createNpcDialogue(npcId, this.state);
      this.setModalOpen(true);
      this.emitHud();
      return;
    }

    if (
      entry.payload.requiresFlashlight &&
      (!this.state.flashlightOn || this.state.flashlightBattery <= 0)
    ) {
      this.audio.playFlashlightClick();
      this.showToast('Terlalu gelap! Nyalakan Senter [F] untuk menyorot ukiran ini.');
      return;
    }

    this.audio.unlock();
    this.audio.playInteractChime();

    if (this.cameraManager.mode === 'firstPerson' || this.cameraManager.mode === 'thirdPerson') {
      this.restorePerspective = this.cameraManager.mode;
    }
    this.cameraManager.beginInspection({
      position: entry.inspectCamPos.clone(),
      lookAt: entry.inspectLookAt.clone(),
    });
    this.inspectedPayload = { ...entry.payload };
    this.setPhase('inspecting');
  }

  public confirmInspectedAction(): void {
    if (!this.inspectedPayload) return;
    const payload = this.inspectedPayload;
    const id = payload.id;
    const entry = this.interaction.getEntry(id);

    const acousticNotes: Record<string, { note: string; hz: number }> = {
      l2_stalactite_1: { note: 'drop', hz: 261.63 },
      l2_stalactite_2: { note: 'low', hz: 293.66 },
      l2_stalactite_3: { note: 'high', hz: 349.23 },
      l2_stalactite_4: { note: 'low', hz: 293.66 },
    };
    const acousticHit = acousticNotes[id];
    if (acousticHit) {
      this.audio.unlock();
      this.audio.playResonantTone(acousticHit.hz);
      this.acousticInput.push(acousticHit.note);
      if (this.acousticInput.length === 4) {
        if (isStoryPuzzleSolution('story_acoustic_sequence', this.acousticInput)) {
          if (this.completeObjectiveAndAdvance('river_acoustic')) {
            this.state.solvedPuzzleIds = [...new Set([...this.state.solvedPuzzleIds, 'story_acoustic_sequence'])];
            this.activeStoryVision = true;
            this.setModalOpen(true);
            SaveManager.save(this.state);
          } else this.showToast('Pola gema tepat, tetapi obor damar harus dinyalakan lebih dulu.');
        } else {
          this.recordPuzzleMistake();
          this.showToast('Gema pecah. Urutan diulang dari stalaktit pertama.');
        }
        this.acousticInput = [];
      } else this.showToast(`Nada stalaktit tercatat ${this.acousticInput.length}/4.`);
      this.closeInspection(true);
      return;
    }

    const storyObjectivesByInteractable: Record<string, string[]> = {
      l0_journal: ['camp_notebook'],
      l0_compass: ['camp_compass'],
      l0_photo_map: ['camp_map'],
      l0_uv_flashlight: ['camp_uv'],
      l0_red_hand_note: ['camp_red_hand'],
      leang_pettae_artwork: ['pettae_pig'],
      l1_uv_handprint: ['pettae_uv_scan'],
      l1_symbol_mechanism: ['pettae_symbols'],
      l1_hadi_camera: ['pettae_camera'],
      l2_station_1: ['river_torches'],
      l2_torch_1: ['river_torches'],
      l2_monument_puzzle: ['river_acoustic'],
      l2_hidden_relic: ['toala_vision'],
      l3_professor_hadi: ['altar_rescue'],
    };
    const storyObjectives = payload.puzzleId ? [] : [...(storyObjectivesByInteractable[id] ?? [])];
    if (id === 'leang_pettae_artwork' && this.state.completedObjectives.includes('pettae_pig') && this.state.flashlightOn) {
      storyObjectives.push('pettae_uv_scan');
    }
    if (storyObjectives.length) {
      let changed = false;
      for (const objective of storyObjectives) {
        changed = this.completeObjectiveAndAdvance(objective) || changed;
        const historyFragmentByObjective: Record<string, string> = {
          pettae_uv_scan: 'cap_tangan_merah',
          pettae_camera: 'rekaman_hadi',
          toala_vision: 'ritual_toala',
        };
        const fragment = historyFragmentByObjective[objective];
        if (fragment && !this.state.collectedHistoryFragments.includes(fragment)) this.state.collectedHistoryFragments.push(fragment);
        if (objective === 'altar_final_puzzle') this.state.ritualSequenceCorrect = true;
        const storyItem = objective.replace('camp_', '');
        if (id.startsWith('l0_') && !this.state.collectedStoryItems.includes(storyItem)) {
          this.state.collectedStoryItems.push(storyItem);
          const itemNames: Record<string, { name: string; category: 'document' | 'equipment'; iconKey: string }> = {
            notebook: { name: 'Jurnal Profesor Hadi', category: 'document', iconKey: 'journal' },
            compass: { name: 'Kompas Tua', category: 'equipment', iconKey: 'compass' },
            map: { name: 'Peta Topografi Leang-Leang', category: 'document', iconKey: 'map' },
            uv: { name: 'Senter UV', category: 'equipment', iconKey: 'flashlight' },
            red_hand: { name: 'Catatan Cap Tangan Merah', category: 'document', iconKey: 'journal' },
          };
          const item = itemNames[storyItem];
          if (item) addInventoryItem(this.state, { id: `story_${storyItem}`, name: item.name, category: item.category, description: `Perlengkapan penting untuk menelusuri hilangnya Profesor Hadi.`, acquiredAtLevel: 0, iconKey: item.iconKey });
          if (storyItem === 'map') this.state.hasMap = true;
          if (['compass', 'red_hand', 'camera'].includes(storyItem) && !this.state.discoveredClues.includes(storyItem)) this.state.discoveredClues.push(storyItem);
          addJournalEntry(this.state, { id: `story_journal_${storyItem}`, title: item?.name ?? payload.title, classification: 'Catatan Ekspedisi (Fiksi)', levelId: this.state.currentLevel, summary: payload.summary, detail: payload.detail, discoveredAt: `Babak ${this.state.currentAct}` });
          if (storyItem === 'map') this.state.hasMap = true;
          if (['compass', 'red_hand', 'camera'].includes(storyItem) && !this.state.discoveredClues.includes(storyItem)) this.state.discoveredClues.push(storyItem);
          addJournalEntry(this.state, { id: `story_journal_${storyItem}`, title: item?.name ?? payload.title, classification: 'Catatan Ekspedisi (Fiksi)', levelId: this.state.currentLevel, summary: payload.summary, detail: payload.detail, discoveredAt: `Babak ${this.state.currentAct}` });
        }
      }
      if (changed) SaveManager.save(this.state);
      if (id.startsWith('l2_torch_') && !this.state.litTorchIds.includes(id)) this.state.litTorchIds.push(id);
    }

    if (id === 'l0_depart_door' && !this.state.hasResearchPermit) {
      this.closeInspection(true);
      this.showToast('Daeng Baco belum memberi izin masuk. Temui penjaga di pos terlebih dahulu.');
      return;
    }

    // 1. Validate strict prerequisites if this interactable gates a puzzle or transition
    if (payload.validationTarget) {
      const check = validateObjectivePrerequisites(this.state, payload.validationTarget);
      if (!check.valid) {
        this.audio.playFlashlightClick();
        this.closeInspection(true);
        this.showToast(`Belum siap: ${check.missingReasons[0]}`);
        return;
      }
    }

    if (id === 'leang_pettae_gate') {
      this.audio.playInteractChime();
      this.closeInspection(true);
      entry?.onTrigger?.();
      this.showToast('Gerbang pelindung Leang Pettae digerakkan.');
      return;
    }

    // 2. Open progressive multi-stage puzzle if assigned
    if (payload.puzzleId) {
      this.openPuzzle(payload.puzzleId);
      return;
    }

    if (storyObjectives.length > 0 || ['l0_depart_door', 'l2_pettakere_checkpoint', 'l3_professor_hadi', 'l3_altar_puzzle', 'l3_distraction', 'l4_relic_decision'].includes(id)) {
      SaveManager.save(this.state);
      this.closeInspection(true);
      entry?.onTrigger?.();
      return;
    }

    // 3. Handle spare flashlight battery cell pickup
    if (id === 'l1_battery_1' || id === 'l2_battery_1' || id === 'l3_battery_1') {
      if (!this.state.collectedResearchItems.includes(id)) {
        this.state.collectedResearchItems = [...this.state.collectedResearchItems, id];
        this.state.batteryCells += 1;
        this.state.score += calculateScoreAward(35, this.state.currentDifficulty);
      }
      this.audio.playInteractChime();
      SaveManager.save(this.state);
      this.closeInspection(true);
      this.showToast(
        `+1 Sel Baterai Cadangan diperoleh (${this.state.batteryCells} tersedia). Tekan R untuk mengisi ulang.`,
      );
      entry?.onTrigger?.();
      return;
    }

    // 4. Hidden Route triggers
    if (id === 'l2_hidden_relic') {
      this.discoverHiddenRoute('route_l2_spring_fissure', 'Celah Mata Air Barat Lembah');
    } else if (id === 'l3_hidden_gate' || id === 'l3_station_hidden') {
      this.discoverHiddenRoute('route_l3_lost_sanctum', 'Galeri Tersembunyi The Lost Archive');
    }

    // 5. Research Map pickup in Level 1
    if (id === 'l1_research_map' && !this.state.hasMap) {
      this.state.hasMap = true;
      this.state.gateUnlocked = canUnlockLevel1Gate(this.state);
      addInventoryItem(this.state, {
        id: 'maros_research_map',
        name: 'Peta Penelitian Karst Maros-Pangkep',
        category: 'document',
        description:
          'Peta kawasan Taman Prasejarah Leang-Leang hingga Leang Pettae dan The Lost Archive.',
        acquiredAtLevel: 1,
        iconKey: 'map',
      });
      if (!this.state.completedQuests.includes('l1_collect_map')) {
        this.state.completedQuests = [...this.state.completedQuests, 'l1_collect_map'];
      }
      if (!this.state.unlockedAchievements.includes('cartographer')) {
        this.state.unlockedAchievements = [...this.state.unlockedAchievements, 'cartographer'];
      }
      this.state.score += calculateScoreAward(150, this.state.currentDifficulty);
      this.audio.playDiscoveryFanfare();
      this.showToast('Peta Penelitian diambil! Verifikasi riset [N] & buka Segel Gerbang.');
    }

    // 6. Track research item, journal discovery & linked research sample / artifact
    if (!this.state.collectedResearchItems.includes(id)) {
      this.state.collectedResearchItems = [...this.state.collectedResearchItems, id];
      this.state.inspectedCount += 1;
      this.state.score += calculateScoreAward(50, this.state.currentDifficulty);

      addJournalEntry(this.state, {
        id: `journal_${id}`,
        title: payload.title,
        classification: payload.classification,
        levelId: this.state.currentLevel,
        summary: payload.summary,
        detail: payload.detail,
        discoveredAt: `Level ${this.state.currentLevel}`,
      });
    }

    const linkedSample = getSampleByInteractableId(id);
    if (linkedSample && !this.state.collectedSampleIds.includes(linkedSample.id)) {
      this.state.collectedSampleIds = [...this.state.collectedSampleIds, linkedSample.id];
      this.showToast(`Sampel "${linkedSample.title}" tercatat! Buka Panel Riset [N].`);
    }

    const linkedArtifact = getArtifactByInteractableId(id);
    if (linkedArtifact && !this.state.collectedArtifactIds.includes(linkedArtifact.id)) {
      this.state.collectedArtifactIds = [...this.state.collectedArtifactIds, linkedArtifact.id];
      addInventoryItem(this.state, {
        id: linkedArtifact.id,
        name: linkedArtifact.title,
        category: 'artifact',
        description: linkedArtifact.fieldObservation,
        acquiredAtLevel: this.state.currentLevel,
        iconKey: 'artifact',
      });
      this.showToast(
        `Artefak "${linkedArtifact.title}" dicatat! Buka tab Analisis Artefak di Panel Riset [N].`,
      );
    }

    if (id.startsWith('l1_board_') && !this.state.completedQuests.includes('l1_read_board')) {
      this.state.completedQuests = [...this.state.completedQuests, 'l1_read_board'];
    }
    if (id === 'l0_journal' && !this.state.completedQuests.includes('l0_inspect_journal')) {
      this.state.completedQuests = [...this.state.completedQuests, 'l0_inspect_journal'];
    }
    if (id === 'l0_photo_map' && !this.state.completedQuests.includes('l0_inspect_photo')) {
      this.state.completedQuests = [...this.state.completedQuests, 'l0_inspect_photo'];
    }
    if (id === 'l0_depart_door' && !this.state.completedQuests.includes('l0_depart')) {
      this.state.completedQuests = [...this.state.completedQuests, 'l0_depart'];
    }
    if (id.startsWith('l2_station_') && !this.state.completedQuests.includes('l2_scan_karst')) {
      this.state.completedQuests = [...this.state.completedQuests, 'l2_scan_karst'];
    }
    if (id.startsWith('l3_station_') && !this.state.completedQuests.includes('l3_scan_stations')) {
      this.state.completedQuests = [...this.state.completedQuests, 'l3_scan_stations'];
    }

    const boardsRead = true; // Welcome and roadside information signs were removed from the environment.
    if (boardsRead && !this.state.unlockedAchievements.includes('field_scholar')) {
      this.state.unlockedAchievements = [...this.state.unlockedAchievements, 'field_scholar'];
      this.state.score += calculateScoreAward(100, this.state.currentDifficulty);
    }

    SaveManager.save(this.state);
    this.closeInspection(true);

    if (entry?.onTrigger) {
      entry.onTrigger();
    }
  }

  public closeInspection(resumePlaying: boolean): void {
    this.inspectedPayload = null;
    this.cameraManager.endInspection(this.restorePerspective);
    if (resumePlaying) {
      this.setPhase('playing');
    }
  }

  private beginLevelTransition(targetLevel: number, title: string, subtitle: string): void {
    void targetLevel;
    this.audio.playDiscoveryFanfare();
    SaveManager.save(this.state);
    this.showToast(`Tempat baru terbuka untuk dijelajahi. ${title} · ${subtitle}`);
  }

  public completeLevelTransition(): void {
    this.transitionInfo = null;
    SaveManager.save(this.state);
    if (this.phase === 'transition') this.setPhase('playing');
  }
  public chooseFinalDecision(decision: Exclude<FinalDecision, null>): void {
    if (this.state.currentAct !== 5 || this.state.endingType) return;
    const ending = setStoryEnding(this.state, decision);
    if (!ending) return;
    this.state.completedObjectives = [...new Set([...this.state.completedObjectives, 'final_decision'])];
    SaveManager.save(this.state);
    this.audio.playDiscoveryFanfare();
    this.setPhase('gameover');
  }

  public showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 4.0;
    this.emitHud();
  }

  private update(dt: number, elapsed: number): void {
    const level = this.levelManager.current;
    if (!level) return;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toastMessage = null;
        this.emitHud();
      }
    }

    if (this.phase === 'title') {
      this.player.avatar.root.visible = false;
      this.cameraManager.updateTitleOrbit(dt, level.titleFocusCenter);
      level.update(dt, elapsed, this.player.position, this.state);
      this.lighting.updateAtmosphere(
        level.levelId,
        this.cameraManager.camera.position,
        level.caveZones,
        this.rendererManager.effectiveConfig.fogMultiplier,
        this.rendererManager.effectiveConfig.ambientOcclusion,
        this.rendererManager.effectiveConfig.shadowsEnabled,
        this.state.graphicsSettings.shadowQuality,
        this.rendererManager.isSoftwareGl,
        dt,
      );
      this.lighting.updateFlashlightOff();
      this.cameraManager.camera.getWorldDirection(_camForward);
      this.dustParticles.update(
        elapsed,
        this.cameraManager.camera.position,
        _camForward,
        false,
        this.lighting.flashlight.angle,
        this.lighting.currentCaveFactor,
        this.lighting.currentFogColorHex,
        this.lighting.currentFogDensity,
      );
      this.rendererManager.render();
      return;
    }

    if (this.phase === 'paused' || this.phase === 'transition' || this.phase === 'gameover') {
      this.rendererManager.render();
      return;
    }

    // Active Gameplay, Inspection, or Puzzle
    const levelMeta =
      LEVEL_METADATA.find((m) => m.id === this.state.currentLevel) ?? LEVEL_METADATA[1];
    const showAvatar = this.cameraManager.mode === 'thirdPerson';
    const { headBobY } = this.player.update(
      dt,
      levelMeta.sprintAllowed,
      level.collisionWorld,
      showAvatar,
    );

    this.state.playTime += dt;
    this.state.playerPosition = {
      x: this.player.position.x,
      y: this.player.position.y,
      z: this.player.position.z,
      yaw: this.player.yaw,
    };

    if (this.phase === 'playing') {
      this.locationScanTimer -= dt;
      if (this.locationScanTimer <= 0) {
        this.locationScanTimer = 1.1;
        const p = this.player.position;
        const discoveries: Array<{ id: string; x: number; z: number; radius: number; title: string }> = [
          { id: 'discovery_research_tent', x: -28, z: 23, radius: 11, title: 'Tenda penelitian Profesor Hadi ditemukan.' },
          { id: 'discovery_leang_pettae', x: 38.5, z: -40, radius: 16, title: 'Leang Pettae ditandai pada peta.' },
          { id: 'discovery_leang_pettakere', x: 41, z: -84, radius: 19, title: 'Leang Pettakere dan jalur sungainya ditemukan.' },
          { id: 'discovery_altar', x: 39, z: -114, radius: 17, title: 'Ruang terdalam karst ditemukan.' },
        ];
        const found = discoveries.find((item) => !this.state.discoveredClues.includes(item.id) && Math.hypot(p.x - item.x, p.z - item.z) <= item.radius);
        if (found) {
          this.state.discoveredClues.push(found.id);
          SaveManager.save(this.state);
          this.showToast(found.title);
        }
      }
    }

    // Flashlight battery drain
    const diffCfg = getDifficultyConfig(this.state.currentDifficulty);
    if (this.state.flashlightOn && this.phase === 'playing') {
      const challengeDrain = this.state.archaeologistChallengeActive ? 1.25 : 1.0;
      this.state.flashlightBattery = Math.max(
        0,
        this.state.flashlightBattery - 1.8 * diffCfg.batteryDrainMultiplier * challengeDrain * dt,
      );
      if (this.state.flashlightBattery <= 0) {
        this.state.flashlightOn = false;
        this.showToast(
          this.state.batteryCells > 0
            ? 'Baterai senter habis! Tekan R untuk mengisi ulang sel baterai.'
            : 'Baterai senter habis!',
        );
      }
    }

    this.cameraManager.updateGameplay(
      dt,
      this.player.position,
      this.player.yaw,
      this.player.pitch,
      headBobY,
      level.cameraObstacleMeshes,
    );

    this.lighting.updateAtmosphere(
      this.state.currentLevel,
      this.player.position,
      level.caveZones,
      this.rendererManager.effectiveConfig.fogMultiplier,
      this.rendererManager.effectiveConfig.ambientOcclusion,
      this.rendererManager.effectiveConfig.shadowsEnabled,
      this.state.graphicsSettings.shadowQuality,
      this.rendererManager.isSoftwareGl,
      dt,
    );
    this.lighting.updateFlashlightFromCamera(
      this.state.flashlightOn,
      this.state.flashlightBattery,
      this.cameraManager.camera,
      elapsed,
      diffCfg.flashlightFlickerThreshold,
      this.cameraManager.mode === 'firstPerson',
      this.state.currentLevel,
    );
    this.dustParticles.update(
      elapsed,
      this.lighting.currentFlashOrigin,
      this.lighting.currentFlashDir,
      this.lighting.currentFlashActive,
      this.lighting.flashlight.angle,
      this.lighting.currentCaveFactor,
      this.lighting.currentFogColorHex,
      this.lighting.currentFogDensity,
    );

    if (this.phase === 'playing') {
      this.interaction.update(this.cameraManager.camera, this.player.position);
      level.update(dt, elapsed, this.player.position, this.state);
    }
    this.navigationTrail.update(
      dt,
      elapsed,
      this.player.position,
      this.getMissionGuidance(),
      level.collisionWorld,
      this.state.navigationEnabled && this.phase === 'playing',
    );

    // Periodic autosave every 6 seconds during gameplay
    this.saveTimer += dt;
    if (this.saveTimer >= 6.0) {
      this.saveTimer = 0;
      SaveManager.save(this.state);
    }

    // Throttled HUD sync (~8 Hz)
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.125) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }

    this.rendererManager.render();
  }

  private emitHud(): void {
    const deg = computeCompassHeadingDegrees(this.player.yaw);
    const missionGuidance = this.getMissionGuidance();
    const entry = this.interaction.currentTarget;
    const targetId = entry?.id;
    const mappedObjectives = targetId ? getObjectivesForInteraction(targetId) : [];
    const shouldHideCompleted = Boolean(targetId && (
      this.state.collectedResearchItems.includes(targetId) ||
      (mappedObjectives.length > 0 && mappedObjectives.every((id) => this.state.completedObjectives.includes(id)))
    ));
    const activePrompt = entry && !shouldHideCompleted ? {
      ...entry.payload,
      lockedReason: this.getInteractionLockReason(entry.id),
    } : null;
    this.onHudUpdate({
      phase: this.phase,
      state: { ...this.state },
      activePrompt: this.phase === 'playing' ? activePrompt : null,
      inspectedObject: this.phase === 'inspecting' ? this.inspectedPayload : null,
      activePuzzleId: this.phase === 'puzzle' ? this.activePuzzleId : null,
      compassDegrees: deg,
      cardinalLabel: getCardinalLabel(deg),
      objectiveText: getPrimaryObjectiveLabel(this.state),
      toastMessage: this.toastMessage,
      fps: this.loop.currentFps,
      isPointerLocked: this.player.isPointerLocked,
      transitionInfo: this.transitionInfo,
      activeDialogue: this.activeDialogue,
      activeStoryVision: this.activeStoryVision,
      missionGuidance,
      navigationDistance: this.navigationTrail.distanceMeters || (missionGuidance ? this.player.position.distanceTo(missionGuidance.target) : 0),
      navigationBearing: this.navigationTrail.bearingDegrees,
    });
  }

  private getInteractionLockReason(interactionId: string): string | undefined {
    const objectiveIds = getObjectivesForInteraction(interactionId);
    const objectives = STORY_OBJECTIVES.filter((objective) => objectiveIds.includes(objective.id));
    const next = objectives.find((objective) => !this.state.completedObjectives.includes(objective.id));
    if (!next) return undefined;
    const unmet = next.requires.find((id) => !this.state.completedObjectives.includes(id));
    if (unmet) return `Petunjuk ini terbuka setelah: ${STORY_OBJECTIVES.find((objective) => objective.id === unmet)?.title ?? 'objektif sebelumnya'}.`;
    if (next.act > this.state.currentAct) return `Lanjutkan cerita hingga Babak ${next.act} untuk mengaktifkan interaksi ini.`;
    return undefined;
  }

  private getMissionGuidance(): MissionGuidance | null {
    const guidance = getActiveMissionGuidance(this.state);
    if (!guidance?.interactionId) return guidance;
    const entry = this.interaction.getEntry(guidance.interactionId);
    return entry ? { ...guidance, target: entry.anchorWorldPos.clone() } : guidance;
  }

  public dispose(): void {
    this.loop.stop();
    this.navigationTrail.dispose();
    this.levelManager.unloadCurrent();
    this.rendererManager.scene.remove(this.dustParticles.points);
    this.rendererManager.scene.remove(this.player.avatar.root);
    this.dustParticles.dispose();
    this.lighting.dispose();
    this.player.dispose();
    this.interaction.detachPointer();
    disposeEnvironmentMaterials(this.materials);
    this.audio.dispose();
    this.textureManager.dispose();
    this.rendererManager.dispose();
  }
}
