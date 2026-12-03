import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud, NearestTarget } from './components/GameHud';
import {
  DialogData,
  DialogModal,
  EndingModal,
  IntroOverlay,
  JournalModal,
  PauseModal,
  QuizModal,
} from './components/Modals';
import { TitleOverlay } from './components/TitleOverlay';
import {
  FINAL_PUZZLE,
  GUARDIAN_DIALOGS,
  KNOWLEDGE_CARDS,
  ZONE_QUIZZES,
} from './data/content.js';
import { ZONES } from './environment/leang-leang/SiteLayoutConfig.js';
import {
  canEnterFinalPortal,
  canStartZoneQuiz,
  clearProgressStorage,
  collectKnowledge,
  completeFinalPuzzle,
  completeZoneQuiz,
  createInitialProgress,
  hasZoneSerpihan,
  loadProgressFromStorage,
  PlayerProgressState,
  saveProgressToStorage,
} from './game/gameState';
import { ThreeGameEngine } from './game/ThreeGameEngine.js';

type ScreenMode =
  | 'title'
  | 'intro'
  | 'playing'
  | 'dialog'
  | 'quiz'
  | 'journal'
  | 'final_puzzle'
  | 'paused'
  | 'ending';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ThreeGameEngine | null>(null);

  const [savedExists, setSavedExists] = useState<boolean>(() => loadProgressFromStorage() !== null);
  const [progress, setProgress] = useState<PlayerProgressState>(() => {
    return loadProgressFromStorage() ?? createInitialProgress();
  });

  const [screen, setScreen] = useState<ScreenMode>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1' ? 'playing' : 'title';
  });

  const [currentZoneId, setCurrentZoneId] = useState<string>('zona_1');
  const [nearestTarget, setNearestTarget] = useState<NearestTarget | null>(null);
  const [barrierNotice, setBarrierNotice] = useState<string | null>(null);
  const [activeDialog, setActiveDialog] = useState<DialogData | null>(null);
  const [activeQuizZoneId, setActiveQuizZoneId] = useState<string | null>(null);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const screenRef = useRef(screen);
  screenRef.current = screen;

  const updateProgress = useCallback(
    (updater: (prev: PlayerProgressState) => PlayerProgressState, teleport = false) => {
      setProgress((prev) => {
        const next = updater(prev);
        progressRef.current = next;
        saveProgressToStorage(next);
        engineRef.current?.syncProgress(next, teleport);
        setSavedExists(true);
        return next;
      });
    },
    [],
  );

  // Sinkronkan body.dataset.state & mode mesin 3D
  useEffect(() => {
    const bodyState =
      screen === 'title'
        ? 'title'
        : screen === 'paused'
          ? 'paused'
          : screen === 'ending'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = bodyState;
    document.body.dataset.screen = screen;

    if (engineRef.current) {
      if (screen === 'title') engineRef.current.setMode('title');
      else if (screen === 'playing') engineRef.current.setMode('playing');
      else engineRef.current.setMode('modal');
    }
  }, [screen]);

  // Penanganan interaksi objek pengetahuan, NPC penjaga, dan portal akhir
  const handleInteract = useCallback(
    (target: NearestTarget) => {
      const currentProg = progressRef.current;

      if (target.type === 'knowledge') {
        const cards = KNOWLEDGE_CARDS as Record<
          string,
          { id: string; zoneId: string; title: string; summary: string }
        >;
        const card = cards[target.id];
        if (!card) return;
        const already = currentProg.discoveredKnowledge.includes(target.id);
        if (!already) {
          updateProgress((prev) => collectKnowledge(prev, target.id));
        }
        const zoneName = ZONES.find((z) => z.id === card.zoneId)?.name ?? '';
        setActiveDialog({
          kind: 'fact',
          title: card.title,
          subtitle: `Kartu Fakta · ${zoneName}`,
          body: card.summary,
          badge: already ? 'Sudah Tercatat di Jurnal' : 'Baru Tercatat di Jurnal [J]',
        });
        setScreen('dialog');
        return;
      }

      if (target.type === 'npc') {
        const dialogs = GUARDIAN_DIALOGS as Record<
          string,
          { npcName: string; incompleteText: string; readyText: string }
        >;
        const npcDialog = dialogs[target.zoneId];
        const zoneObj = ZONES.find((z) => z.id === target.zoneId);
        if (!npcDialog || !zoneObj) return;

        if (hasZoneSerpihan(currentProg, target.zoneId)) {
          setActiveDialog({
            kind: 'npc',
            title: npcDialog.npcName,
            subtitle: zoneObj.name,
            body: `Kamu telah memperoleh ${zoneObj.serpihanName}. Teruslah melangkah ke bagian taman berikutnya!`,
            badge: 'Serpihan Zona Ini Sudah Terkumpul',
          });
          setScreen('dialog');
          return;
        }

        if (!canStartZoneQuiz(currentProg, target.zoneId)) {
          setActiveDialog({
            kind: 'npc',
            title: npcDialog.npcName,
            subtitle: zoneObj.name,
            body: npcDialog.incompleteText,
          });
          setScreen('dialog');
          return;
        }

        setActiveDialog({
          kind: 'npc',
          title: npcDialog.npcName,
          subtitle: zoneObj.name,
          body: npcDialog.readyText,
          ctaLabel: 'Mulai Kuis (4 Soal)',
          onCta: () => {
            setActiveDialog(null);
            setActiveQuizZoneId(target.zoneId);
            setScreen('quiz');
          },
        });
        setScreen('dialog');
        return;
      }

      if (target.type === 'portal') {
        if (!canEnterFinalPortal(currentProg)) {
          const count = currentProg.serpihanCollected.length;
          setActiveDialog({
            kind: 'portal',
            title: 'Portal Cahaya Gua Akhir Belum Aktif',
            subtitle: 'Lapisan Dunia Kedua · Leang Pettakere',
            body: `Portal cahaya ini hanya dapat dibangkitkan setelah seluruh 4 Serpihan Pesan terkumpul (saat ini ${count} / 4). Selesaikan kuis di tiap zona terlebih dahulu.`,
          });
          setScreen('dialog');
          return;
        }

        setActiveDialog({
          kind: 'portal',
          title: 'Portal Cahaya Terbuka',
          subtitle: 'Ruang Dalam Leang Pettakere',
          body: 'Keempat Serpihan Pesan bersinar selaras dengan bayangan leluhur di dinding gua. Masuklah ke teka-teki penyusunan pesan akhir.',
          ctaLabel: 'Susun Pesan Kuno',
          onCta: () => {
            setActiveDialog(null);
            setScreen('final_puzzle');
          },
        });
        setScreen('dialog');
      }
    },
    [updateProgress],
  );

  const handleInteractRef = useRef(handleInteract);
  handleInteractRef.current = handleInteract;

  // Inisialisasi Three.js engine tepat sekali saat mount
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new ThreeGameEngine(mount, {
      onNearestChange: (target: NearestTarget | null) => setNearestTarget(target),
      onZoneChange: (zone: (typeof ZONES)[number]) => setCurrentZoneId(zone.id),
      onBarrierBump: (lockedZoneNum: number) => {
        setBarrierNotice(
          `Penghalang menuju Zona ${lockedZoneNum} masih tertutup. Selesaikan misi Zona ${lockedZoneNum - 1} terlebih dahulu.`,
        );
        window.setTimeout(() => setBarrierNotice(null), 2600);
      },
      onInteract: (target: NearestTarget) => handleInteractRef.current(target),
      onPositionSave: (pos: { x: number; y: number; z: number }) => {
        setProgress((prev) => {
          const next = { ...prev, playerPos: pos };
          progressRef.current = next;
          saveProgressToStorage(next);
          return next;
        });
      },
    });

    engineRef.current = engine;
    engine.syncProgress(progressRef.current, true);
    engine.setMode(screenRef.current === 'title' ? 'title' : screenRef.current === 'playing' ? 'playing' : 'modal');

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Pintasan keyboard global: Enter/Space di Menu Utama, J untuk Jurnal, Esc untuk Jeda
  const handleStartNew = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    clearProgressStorage();
    const fresh = createInitialProgress();
    progressRef.current = fresh;
    setProgress(fresh);
    setSavedExists(false);
    setCurrentZoneId('zona_1');
    setNearestTarget(null);
    engineRef.current?.syncProgress(fresh, true);
    setScreen('intro');
  }, []);

  const handleContinue = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const saved = loadProgressFromStorage();
    if (saved) {
      progressRef.current = saved;
      setProgress(saved);
      engineRef.current?.syncProgress(saved, true);
    }
    setScreen('playing');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const cur = screenRef.current;

      if (cur === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        // Jangan ganggu jika sedang membaca dialog Cara Bermain
        if (!document.querySelector('[role="dialog"]')) {
          e.preventDefault();
          handleStartNew();
        }
        return;
      }

      if (e.code === 'KeyJ' && !e.repeat) {
        if (cur === 'playing') {
          e.preventDefault();
          setScreen('journal');
        } else if (cur === 'journal') {
          e.preventDefault();
          setScreen('playing');
        }
        return;
      }

      if (e.code === 'Escape' && !e.repeat) {
        if (cur === 'playing') {
          e.preventDefault();
          setScreen('paused');
        } else if (cur === 'paused') {
          e.preventDefault();
          setScreen('playing');
        } else if (cur === 'journal' || cur === 'dialog' || cur === 'quiz' || cur === 'final_puzzle') {
          e.preventDefault();
          setActiveDialog(null);
          setActiveQuizZoneId(null);
          setScreen('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStartNew]);

  const quizzes = ZONE_QUIZZES as Record<
    string,
    { title: string; questions: { question: string; options: string[]; correctIndex: number }[] }
  >;
  const activeQuizData = activeQuizZoneId ? quizzes[activeQuizZoneId] : null;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Kontainer WebGL terisolasi agar update HUD tidak merender ulang canvas */}
      <div ref={canvasMountRef} className="fixed inset-0 z-0" />

      {screen === 'title' && (
        <TitleOverlay
          hasSave={savedExists}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
        />
      )}

      {screen === 'intro' && (
        <IntroOverlay
          onFinish={() => {
            saveProgressToStorage(progressRef.current);
            setSavedExists(true);
            setScreen('playing');
          }}
        />
      )}

      {screen !== 'title' && screen !== 'intro' && screen !== 'ending' && (
        <GameHud
          progress={progress}
          currentZoneId={currentZoneId}
          nearestTarget={screen === 'playing' ? nearestTarget : null}
          barrierNotice={barrierNotice}
          onInteractClick={() => {
            if (nearestTarget) handleInteract(nearestTarget);
          }}
          onOpenJournal={() => setScreen('journal')}
          onPause={() => setScreen('paused')}
        />
      )}

      {screen === 'dialog' && activeDialog && (
        <DialogModal
          dialog={activeDialog}
          onClose={() => {
            setActiveDialog(null);
            setScreen('playing');
          }}
        />
      )}

      {screen === 'quiz' && activeQuizData && activeQuizZoneId && (
        <QuizModal
          title={activeQuizData.title}
          questions={activeQuizData.questions}
          onComplete={(score) => {
            updateProgress((prev) => completeZoneQuiz(prev, activeQuizZoneId, score).nextState);
          }}
          onClose={() => {
            setActiveQuizZoneId(null);
            setScreen('playing');
          }}
        />
      )}

      {screen === 'journal' && (
        <JournalModal
          progress={progress}
          onClose={() => setScreen('playing')}
        />
      )}

      {screen === 'final_puzzle' && (
        <QuizModal
          title={FINAL_PUZZLE.title}
          intro={FINAL_PUZZLE.intro}
          questions={FINAL_PUZZLE.questions}
          isFinalPuzzle
          onComplete={(score) => {
            updateProgress((prev) => completeFinalPuzzle(prev, score));
            setScreen('ending');
          }}
          onClose={() => setScreen('playing')}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          onResume={() => setScreen('playing')}
          onRestart={() => {
            clearProgressStorage();
            const fresh = createInitialProgress();
            progressRef.current = fresh;
            setProgress(fresh);
            setSavedExists(false);
            setCurrentZoneId('zona_1');
            engineRef.current?.syncProgress(fresh, true);
            setScreen('playing');
          }}
          onBackToMenu={() => setScreen('title')}
        />
      )}

      {screen === 'ending' && (
        <EndingModal
          progress={progress}
          onPlayAgain={handleStartNew}
          onBackToMenu={() => setScreen('title')}
        />
      )}
    </div>
  );
}
