/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useEffect, useRef, useState } from 'react';
import { Game, type HudSnapshot } from './core/Game';
import { createInitialGameState, type DeviceMode, type DifficultyId } from './core/GameState';
import { SaveManager } from './systems/SaveManager';
import { DigitalMuseumUI } from './ui/DigitalMuseumUI';
import { ExpeditionSummaryModal } from './ui/ExpeditionSummaryModal';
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
import { ResearchUI } from './ui/ResearchUI';

type ActiveOverlayModal = 'none' | 'inventory' | 'journal' | 'map' | 'research';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Game | null>(null);

  const [ready, setReady] = useState(false);
  const [hasCoarsePointer, setHasCoarsePointer] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  );
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    phase: 'title',
    state: createInitialGameState('explorer', 1),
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
  }));

  const [activeModal, setActiveModal] = useState<ActiveOverlayModal>('none');
  const [museumOpen, setMuseumOpen] = useState(false);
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

    // Support ?autostart=1[&level=0|1|2|3][&difficulty=explorer|hard|nightmare|hardcore]
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const levelParam = Number(params.get('level') ?? '1');
      const levelId = [0, 1, 2, 3].includes(levelParam) ? levelParam : 1;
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
    gameRef.current?.setModalOpen(activeModal !== 'none' || museumOpen);
  }, [activeModal, museumOpen]);

  // Keyboard shortcuts for active overlays, museum gallery, and inspection confirmation
  useEffect(() => {
    if (!ready) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const isFormField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if (museumOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setMuseumOpen(false);
        }
        return;
      }

      if (hud.phase === 'playing' && activeModal !== 'none') {
        if (isFormField && e.key !== 'Escape') return;
        const closeByToggle =
          (activeModal === 'journal' && e.code === 'KeyJ') ||
          (activeModal === 'inventory' && e.code === 'KeyI') ||
          (activeModal === 'map' && e.code === 'KeyM') ||
          (activeModal === 'research' && e.code === 'KeyN');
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
  }, [ready, museumOpen, activeModal, hud.phase]);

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
          suspended={museumOpen}
          hasSave={savedMeta !== null}
          savedLevel={savedMeta?.state.currentLevel ?? 1}
          currentDifficulty={hud.state.currentDifficulty}
          unlockedLevel={hud.state.highestUnlockedLevel}
          unlockedAchievements={hud.state.unlockedAchievements}
          unlockedMuseumIds={hud.state.unlockedMuseumIds}
          replayVariants={hud.state.replayVariants}
          levelClearStats={hud.state.levelClearStats}
          archaeologistChallengeCompleted={hud.state.archaeologistChallengeCompleted}
          graphicsSettings={hud.state.graphicsSettings}
          audioSettings={hud.state.audioSettings}
          cameraMode={hud.state.cameraMode}
          deviceMode={hud.state.deviceMode}
          onStartNewGame={(diff, levelId, options) => game.startNewGame(diff, levelId, options)}
          onContinueGame={() => game.continueGame()}
          onOpenMuseum={() => setMuseumOpen(true)}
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
          onOpenResearch={() => setActiveModal((m) => (m === 'research' ? 'none' : 'research'))}
          onOpenInventory={() => setActiveModal((m) => (m === 'inventory' ? 'none' : 'inventory'))}
          onOpenJournal={() => setActiveModal((m) => (m === 'journal' ? 'none' : 'journal'))}
          onOpenMap={() => setActiveModal((m) => (m === 'map' ? 'none' : 'map'))}
          onUseHint={() => game.useHint(0)}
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

      {ready && hud.phase === 'inspecting' && hud.inspectedObject && game && (
        <InspectionModal
          item={hud.inspectedObject}
          onConfirm={() => game.confirmInspectedAction()}
          onClose={() => game.closeInspection(true)}
        />
      )}

      {ready && hud.phase === 'puzzle' && hud.activePuzzleId && game && (
        <PuzzleModal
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
          score={hud.state.score}
          researchCount={hud.state.collectedResearchItems.length}
          onContinue={() => game.completeLevelTransition()}
        />
      )}

      {ready && hud.phase === 'gameover' && game && !museumOpen && (
        <ExpeditionSummaryModal
          state={hud.state}
          onOpenMuseum={() => setMuseumOpen(true)}
          onReplayVaried={() => game.replayLevel(hud.state.currentLevel)}
          onContinueExploring={() => game.continueExploringAfterVictory()}
          onReturnTitle={() => game.returnToTitle()}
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
      {ready && hud.phase === 'playing' && activeModal === 'research' && game && (
        <ResearchUI
          state={hud.state}
          onAnalyzeSample={(sampleId, chosenIdx) => game.analyzeSample(sampleId, chosenIdx)}
          onAnalyzeArtifact={(artifactId, matIdx, eraIdx, cls) =>
            game.analyzeArtifact(artifactId, matIdx, eraIdx, cls)
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Digital Museum Curatorial Gallery (accessible from MainMenu or Endgame Summary) */}
      {ready && museumOpen && (
        <DigitalMuseumUI
          unlockedMuseumIds={hud.state.unlockedMuseumIds}
          discoveredHiddenRoutes={hud.state.discoveredHiddenRoutes}
          onClose={() => setMuseumOpen(false)}
        />
      )}
    </div>
  );
}
