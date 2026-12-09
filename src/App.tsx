/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useRef, useState } from 'react';
import { Game, type HudSnapshot } from './core/Game';
import { createInitialGameState, type DeviceMode, type DifficultyId } from './core/GameState';
import { SaveManager } from './systems/SaveManager';
import { DialogueBox } from './ui/DialogueBox';
import { GameHUD } from './ui/GameHUD';
import { InspectionModal } from './ui/InspectionModal';
import { InventoryUI } from './ui/InventoryUI';
import { JournalUI } from './ui/JournalUI';
import { LevelTransition } from './ui/LevelTransition';
import { LoadingScreen } from './ui/LoadingScreen';
import { MainMenu } from './ui/MainMenu';
import { MapUI } from './ui/MapUI';
import { PauseMenu } from './ui/PauseMenu';
import { PuzzleModal } from './ui/PuzzleModal';
import { StoryEndingModal } from './ui/StoryEndingModal';
import { EndingCutscenePlayer } from './ui/EndingCutscenePlayer';
import { StoryPuzzleModal } from './ui/StoryPuzzleModal';
import { StoryVisionModal } from './ui/StoryVisionModal';
import { ALTAR_SCENE_SCALE, ALTAR_WORLD_POSITION } from './environment/leang-leang/SiteLayoutConfig';

type ActiveOverlayModal = 'none' | 'inventory' | 'journal' | 'map';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);

  const [ready, setReady] = useState(false);
  const [hasCoarsePointer, setHasCoarsePointer] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  );
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    phase: 'title',
    state: createInitialGameState('explorer', 0),
    activePrompt: null,
    inspectedObject: null,
    activePuzzleId: null,
    compassDegrees: 0,
    cardinalLabel: 'U',
    objectiveText: '',
    toastMessage: null,
    fps: 60,
    isPointerLocked: false,
    transitionInfo: null,
    activeDialogue: null,
    activeStoryVision: false,
    missionGuidance: null,
    navigationDistance: 0,
    navigationBearing: 0,
  }));

  const [activeModal, setActiveModal] = useState<ActiveOverlayModal>('none');
  const [pauseSettingsOpen, setPauseSettingsOpen] = useState(false);
  const [savedMeta, setSavedMeta] = useState(() => SaveManager.load());

  const modalHandlerRef = useRef((modal: ActiveOverlayModal) => {
    setActiveModal((prev) => (prev === modal ? 'none' : modal));
  });

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialSaved = SaveManager.load();
    setSavedMeta(initialSaved);

    const game = new Game(
      mount,
      (snapshot) => setHud(snapshot),
      (modal) => modalHandlerRef.current(modal),
      initialSaved?.state ?? null,
    );
    gameRef.current = game;
    setReady(true);

    // Support ?autostart=1[&level=0..4][&difficulty=explorer|hard|nightmare|hardcore]
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const levelParam = Number(params.get('level') ?? '0');
      const levelId = [0, 1, 2, 3, 4].includes(levelParam) ? levelParam : 0;
      const diffParam = params.get('difficulty') as DifficultyId | null;
      const validDiffs: DifficultyId[] = ['explorer', 'hard', 'nightmare', 'hardcore'];
      const diff = diffParam && validDiffs.includes(diffParam) ? diffParam : game.state.currentDifficulty;
      game.startNewGame(diff, levelId);
    }

    return () => {
      game.dispose();
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse)');
    const sync = () => setHasCoarsePointer(query.matches || navigator.maxTouchPoints > 0);
    sync();
    query.addEventListener?.('change', sync);
    return () => query.removeEventListener?.('change', sync);
  }, []);

  const touchControlsEnabled =
    hud.state.deviceMode === 'mobile' || (hud.state.deviceMode === 'auto' && hasCoarsePointer);

  // Pause simulation input while an auxiliary modal is open
  useEffect(() => {
    gameRef.current?.setModalOpen(activeModal !== 'none' || hud.activeDialogue !== null || hud.activeStoryVision);
  }, [activeModal, hud.activeDialogue, hud.activeStoryVision]);

  // Keyboard shortcuts for active overlays and inspection confirmation
  useEffect(() => {
    if (!ready) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isFormField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (hud.activeDialogue && e.key === 'Escape') {
        e.preventDefault();
        gameRef.current?.closeDialogue();
        return;
      }

      if (hud.phase === 'playing' && activeModal !== 'none') {
        if (isFormField && e.key !== 'Escape') return;
        const closeByToggle =
          (activeModal === 'journal' && e.code === 'KeyJ') ||
          (activeModal === 'inventory' && e.code === 'KeyI') ||
          (activeModal === 'map' && e.code === 'KeyM');
        if (e.key === 'Escape' || closeByToggle) {
          e.preventDefault();
          setActiveModal('none');
        }
        return;
      }

      if (hud.phase === 'inspecting' && !isFormField && !e.repeat && e.code === 'KeyE') {
        e.preventDefault();
        gameRef.current?.confirmInspectedAction();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [ready, activeModal, hud.phase, hud.activeDialogue]);

  // Refresh saved checkpoint info whenever returning to title
  useEffect(() => {
    if (hud.phase === 'title') {
      setSavedMeta(SaveManager.load());
      setActiveModal('none');
      setPauseSettingsOpen(false);
    }
  }, [hud.phase]);

  const game = gameRef.current;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#12110e]">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        data-testid="webgl-viewport"
        className="absolute inset-0 w-full h-full"
      />

      {!ready && <LoadingScreen />}

      {ready && hud.phase === 'title' && game && (
        <MainMenu
          hasSave={savedMeta !== null}
          savedLevel={savedMeta?.state.currentLevel ?? 0}
          currentDifficulty={hud.state.currentDifficulty}
          unlockedLevel={hud.state.highestUnlockedLevel}
          replayVariants={hud.state.replayVariants}
          levelClearStats={hud.state.levelClearStats}
          archaeologistChallengeCompleted={hud.state.archaeologistChallengeCompleted}
          graphicsSettings={hud.state.graphicsSettings}
          audioSettings={hud.state.audioSettings}
          cameraMode={hud.state.cameraMode}
          deviceMode={hud.state.deviceMode}
          onStartNewGame={(diff, levelId, options) => game.startNewGame(diff, levelId, options)}
          onContinueGame={() => game.continueGame()}
          onSelectDifficulty={(diff) => game.setDifficulty(diff)}
          onUpdateGraphics={(g) => game.updateGraphicsSettings(g)}
          onUpdateAudio={(a) => game.updateAudioSettings(a)}
          onUpdateDeviceMode={(mode: DeviceMode) => game.updateDeviceMode(mode)}
          onChangeCameraMode={(m) => game.setCameraPerspective(m)}
        />
      )}

      {ready && hud.phase === 'playing' && game && (
        <GameHUD
          hud={hud}
          touchControlsEnabled={touchControlsEnabled}
          onOpenInventory={() => setActiveModal((m) => (m === 'inventory' ? 'none' : 'inventory'))}
          onOpenJournal={() => setActiveModal((m) => (m === 'journal' ? 'none' : 'journal'))}
          onOpenMap={() => setActiveModal((m) => (m === 'map' ? 'none' : 'map'))}
          onUseHint={() => game.useHint(0)}
          onToggleNavigation={() => game.toggleNavigation()}
          onToggleCamera={() => game.toggleCameraPerspective()}
          onToggleTopDown={() => game.toggleTopDownView()}
          onToggleFlashlight={() => game.toggleFlashlight()}
          onRechargeFlashlight={() => game.useBatteryCell()}
          onPause={() => game.pause()}
          onInteractClick={() => game.triggerInteraction()}
          onTouchMove={(x, forward) => game.setTouchMovement(x, forward)}
          onTouchLook={(dx, dy) => game.applyTouchLook(dx, dy)}
        />
      )}

      {ready && hud.phase === 'playing' && hud.activeDialogue && game && (
        <DialogueBox
          dialogue={hud.activeDialogue}
          onChoose={(optionId) => game.chooseDialogueOption(optionId)}
          onClose={() => game.closeDialogue()}
        />
      )}

      {ready && hud.phase === 'playing' && hud.activeStoryVision && game && (
        <StoryVisionModal onContinue={() => game.closeStoryVision()} />
      )}

      {ready && hud.phase === 'inspecting' && hud.inspectedObject && game && (
        <InspectionModal
          item={hud.inspectedObject}
          onConfirm={() => game.confirmInspectedAction()}
          onClose={() => game.closeInspection(true)}
        />
      )}

      {ready && hud.phase === 'puzzle' && hud.activePuzzleId && game && (
        hud.activePuzzleId.startsWith('story_') ? <StoryPuzzleModal
          puzzleId={hud.activePuzzleId as 'story_symbol_sequence' | 'story_acoustic_sequence' | 'story_altar_sequence'}
          onSubmit={(sequence) => game.submitStoryPuzzle(hud.activePuzzleId as 'story_symbol_sequence' | 'story_acoustic_sequence' | 'story_altar_sequence', sequence)}
          onClose={() => game.closePuzzle(true)}
          onTimeout={() => game.failAltarPuzzleTimer()}
        /> : <PuzzleModal
          puzzleId={hud.activePuzzleId}
          state={hud.state}
          onUseHint={(stageIdx) => game.useHint(stageIdx)}
          onRecordMistake={() => game.recordPuzzleMistake()}
          onComplete={(puzzleId, mistakesInRun) => game.completePuzzle(puzzleId, mistakesInRun)}
          onClose={() => game.closePuzzle(true)}
        />
      )}

      {ready && hud.phase === 'paused' && game && (
        <PauseMenu
          showSettings={pauseSettingsOpen}
          onToggleSettings={setPauseSettingsOpen}
          graphicsSettings={hud.state.graphicsSettings}
          audioSettings={hud.state.audioSettings}
          cameraMode={hud.state.cameraMode === 'thirdPerson' ? 'thirdPerson' : 'firstPerson'}
          deviceMode={hud.state.deviceMode}
          onUpdateGraphics={(g) => game.updateGraphicsSettings(g)}
          onUpdateAudio={(a) => game.updateAudioSettings(a)}
          onUpdateDeviceMode={(mode: DeviceMode) => game.updateDeviceMode(mode)}
          onChangeCameraMode={(m) => game.setCameraPerspective(m)}
          onResume={() => {
            setPauseSettingsOpen(false);
            game.resume();
          }}
          onRestart={() => {
            setPauseSettingsOpen(false);
            game.restartLevel();
          }}
          onReturnTitle={() => {
            setPauseSettingsOpen(false);
            game.returnToTitle();
          }}
        />
      )}

      {ready && hud.phase === 'transition' && hud.transitionInfo && game && (
        <LevelTransition
          title={hud.transitionInfo.title}
          subtitle={hud.transitionInfo.subtitle}
          targetLevel={hud.transitionInfo.targetLevel}
          score={hud.state.score}
          researchCount={hud.state.collectedResearchItems.length}
          onContinue={() => game.completeLevelTransition()}
        />
      )}

      {ready && hud.state.endingType && game && <EndingCutscenePlayer ending={hud.state.endingType} state={hud.state} onOther={() => game.startNewGame(hud.state.currentDifficulty, 3)} onMenu={() => game.returnToTitle()} />}

      {ready && !hud.state.endingType && hud.state.currentAct === 5 && Math.hypot(hud.state.playerPosition.x - ALTAR_WORLD_POSITION[0], hud.state.playerPosition.z - ALTAR_WORLD_POSITION[2]) < 24 * ALTAR_SCENE_SCALE && (hud.phase === 'playing' || hud.phase === 'gameover') && game && (
        <StoryEndingModal
          state={hud.state}
          onChoose={(decision) => game.chooseFinalDecision(decision)}
          onReplay={() => game.startNewGame(hud.state.currentDifficulty, 0)}
          onMenu={() => game.returnToTitle()}
        />
      )}

      {/* Auxiliary Modals during Gameplay */}
      {ready && hud.phase === 'playing' && activeModal === 'journal' && (
        <JournalUI state={hud.state} onClose={() => setActiveModal('none')} />
      )}
      {ready && hud.phase === 'playing' && activeModal === 'inventory' && (
        <InventoryUI state={hud.state} onClose={() => setActiveModal('none')} />
      )}
      {ready && hud.phase === 'playing' && activeModal === 'map' && (
        <MapUI state={hud.state} onClose={() => setActiveModal('none')} />
      )}
    </div>
  );
}
