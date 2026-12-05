import React, { useEffect, useState } from 'react';
import {
  ALL_ACHIEVEMENTS,
  DIFFICULTY_CONFIGS,
  LEVEL_METADATA,
  type AudioSettings,
  type CameraMode,
  type DifficultyId,
  type GraphicsSettings,
  type DeviceMode,
  type LevelClearRecord,
} from '../core/GameState';
import { BUILTIN_CONTENT_PACKS } from '../dlc/ContentRegistry';
import { ARTIFACTS_CATALOG } from '../systems/ArtifactSystem';
import { SettingsMenu } from './SettingsMenu';

type SubPanel = 'none' | 'levels' | 'difficulty' | 'settings' | 'achievements' | 'credits';

interface MainMenuProps {
  suspended?: boolean;
  hasSave: boolean;
  savedLevel: number;
  currentDifficulty: DifficultyId;
  unlockedLevel: number;
  unlockedAchievements: string[];
  unlockedMuseumIds: string[];
  replayVariants: Record<number, number>;
  levelClearStats: Record<number, LevelClearRecord>;
  archaeologistChallengeCompleted: boolean;
  graphicsSettings: GraphicsSettings;
  audioSettings: AudioSettings;
  cameraMode: CameraMode;
  deviceMode: DeviceMode;
  onStartNewGame: (
    difficulty: DifficultyId,
    levelId: number,
    options?: { variantIndex?: number; archaeologistChallenge?: boolean; isReplay?: boolean },
  ) => void;
  onContinueGame: () => void;
  onOpenMuseum: () => void;
  onSelectDifficulty: (d: DifficultyId) => void;
  onUpdateGraphics: (g: GraphicsSettings) => void;
  onUpdateAudio: (a: AudioSettings) => void;
  onUpdateDeviceMode: (mode: DeviceMode) => void;
  onChangeCameraMode: (m: 'firstPerson' | 'thirdPerson') => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  suspended = false,
  hasSave,
  savedLevel,
  currentDifficulty,
  unlockedLevel,
  unlockedAchievements,
  unlockedMuseumIds,
  replayVariants,
  levelClearStats,
  archaeologistChallengeCompleted,
  graphicsSettings,
  audioSettings,
  cameraMode,
  deviceMode,
  onStartNewGame,
  onContinueGame,
  onOpenMuseum,
  onSelectDifficulty,
  onUpdateGraphics,
  onUpdateAudio,
  onUpdateDeviceMode,
  onChangeCameraMode,
}) => {
  const [subPanel, setSubPanel] = useState<SubPanel>('none');
  const [challengeMode, setChallengeMode] = useState(false);
  const [chosenVariants, setChosenVariants] = useState<Record<number, number>>(() => ({
    0: replayVariants[0] ?? 0,
    1: replayVariants[1] ?? 0,
    2: replayVariants[2] ?? 0,
    3: replayVariants[3] ?? 0,
  }));

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (suspended || e.ctrlKey || e.metaKey || e.altKey) return;
      if (subPanel !== 'none') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setSubPanel('none');
        }
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLButtonElement ||
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartNewGame(currentDifficulty, 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [suspended, subPanel, currentDifficulty, onStartNewGame]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 md:p-10 overflow-y-auto archaeo-scroll bg-gradient-to-r from-[#0e0c09]/92 via-[#0e0c09]/55 to-transparent">
      {/* Top Safe Region: Emblem + Title Lockup + Primary Menu */}
      <div className="pointer-events-auto max-w-2xl my-auto flex flex-col gap-4 sm:gap-6">
        {/* Bespoke Inline SVG Archaeological Crest */}
        <div className="flex items-center gap-3 sm:gap-4">
          <svg viewBox="0 0 64 64" className="w-11 h-11 sm:w-14 sm:h-14 shrink-0" aria-hidden="true">
            <circle cx="32" cy="32" r="30" fill="#1b1711" stroke="#c89b4b" strokeWidth="2" />
            <path
              d="M10 46 L20 24 L28 34 L36 16 L46 32 L54 46 Z"
              fill="#352d22"
              stroke="#a88243"
              strokeWidth="1.5"
            />
            <circle cx="44" cy="20" r="5" fill="#d9a54c" opacity="0.85" />
            <path
              d="M29 45 V37 M32 45 V34 M35 45 V36 M26 44 L24 39 M38 44 L40 39"
              stroke="#b84a32"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <p className="text-xs tracking-[0.22em] text-[#d6b16a] font-medium">
              TAMAN PRASEJARAH MAROS · SULAWESI SELATAN
            </p>
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] sm:whitespace-nowrap font-bold tracking-wide text-[#f6efe2] leading-tight">
              MISTERI LEANG-LEANG
            </h1>
            <p className="text-xs sm:text-sm text-[#c7bca7] tracking-wider mt-0.5">
              THE LOST MESSAGE OF ANCIENT CIVILIZATION
            </p>
          </div>
        </div>

        {/* Menu Navigation Stack */}
        <nav className="flex flex-col gap-2.5 max-w-md w-full" aria-label="Menu Utama">
          <button
            type="button"
            data-start="true"
            onClick={() => onStartNewGame(currentDifficulty, 1)}
            className="w-full text-left px-4 sm:px-5 py-3 sm:py-3.5 bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold tracking-wide rounded-md transition-colors flex items-center justify-between whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#f3ece0]"
          >
            <span>Mulai Ekspedisi (Level 1)</span>
            <span className="text-xs font-mono-tabular opacity-80">ENTER</span>
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinueGame}
              className="w-full text-left px-4 sm:px-5 py-3 bg-[#242018]/95 hover:bg-[#312b20] text-[#f3ece0] border border-[#c89b4b]/45 rounded-md transition-colors flex items-center justify-between whitespace-nowrap cursor-pointer"
            >
              <span>Lanjutkan Checkpoint</span>
              <span className="text-xs text-[#d6b16a] font-mono-tabular">LEVEL {savedLevel}</span>
            </button>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setSubPanel('levels')}
              className="px-4 py-2.5 bg-[#1a1712]/90 hover:bg-[#27221a] text-[#e7decb] border border-[#8e7446]/35 rounded-md text-sm text-left transition-colors whitespace-nowrap cursor-pointer"
            >
              Pilih Level & Replay
            </button>
            <button
              type="button"
              onClick={() => setSubPanel('difficulty')}
              className="px-4 py-2.5 bg-[#1a1712]/90 hover:bg-[#27221a] text-[#e7decb] border border-[#8e7446]/35 rounded-md text-sm text-left transition-colors whitespace-nowrap cursor-pointer"
            >
              Kesulitan: {DIFFICULTY_CONFIGS[currentDifficulty].label}
            </button>
            <button
              type="button"
              onClick={onOpenMuseum}
              className="px-4 py-2.5 bg-[#231e15]/95 hover:bg-[#30281c] text-[#e3b967] border border-[#c89b4b]/45 rounded-md text-sm text-left transition-colors whitespace-nowrap cursor-pointer"
            >
              Museum Digital ({unlockedMuseumIds.length}/{ARTIFACTS_CATALOG.length})
            </button>
            <button
              type="button"
              onClick={() => setSubPanel('achievements')}
              className="px-4 py-2.5 bg-[#1a1712]/90 hover:bg-[#27221a] text-[#e7decb] border border-[#8e7446]/35 rounded-md text-sm text-left transition-colors whitespace-nowrap cursor-pointer"
            >
              Pencapaian ({unlockedAchievements.length}/{ALL_ACHIEVEMENTS.length})
            </button>
            <button
              type="button"
              onClick={() => setSubPanel('settings')}
              className="px-4 py-2.5 bg-[#1a1712]/90 hover:bg-[#27221a] text-[#e7decb] border border-[#8e7446]/35 rounded-md text-sm text-left transition-colors whitespace-nowrap cursor-pointer"
            >
              Pengaturan
            </button>
            <button
              type="button"
              onClick={() => setSubPanel('credits')}
              className="px-4 py-2.5 bg-[#1a1712]/90 hover:bg-[#27221a] text-[#e7decb] border border-[#8e7446]/35 rounded-md text-sm text-left transition-colors whitespace-nowrap cursor-pointer"
            >
              Tentang Situs
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom Safe Margin: Flat Borderless Control Hint Line */}
      <div className="text-xs text-[#c7bca7]/90 tracking-wide">
        {deviceMode === 'mobile'
          ? 'Joystick Gerak · Geser Kamera · E Interaksi · F Senter · N Riset · M Peta'
          : deviceMode === 'computer'
            ? 'WASD Gerak · Mouse Pandangan · Shift Lari · E Interaksi · F Senter · N Riset · M Peta · Esc Jeda'
            : 'Komputer: WASD + Mouse · HP/Tablet: Joystick + Geser Kamera · E Interaksi · F Senter · N Riset'}
      </div>

      {/* Sub-Panels Modal Layer */}
      {subPanel === 'levels' && (
        <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/82 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#191611] border border-[#c89b4b]/40 rounded-lg p-6 max-h-[88vh] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
              <div>
                <h2 className="font-display text-xl text-[#f3ece0]">Pilih Bab & Replay Variasi</h2>
                <p className="text-xs text-[#b5aa94]">
                  Pilih variasi susunan puzzle (#1–#3) untuk replay atau aktifkan Mode Tantangan Arkeolog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="px-3 py-1.5 text-xs bg-[#2a241b] hover:bg-[#383024] text-[#f3ece0] rounded cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {/* Archaeologist Challenge Mode Toggle */}
            <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#231e15] border border-[#c89b4b]/40 cursor-pointer">
              <div>
                <div className="text-xs font-semibold text-[#e3b967]">
                  Mode Tantangan Arkeolog {archaeologistChallengeCompleted ? '· Gelar Diraih' : ''}
                </div>
                <div className="text-[11px] text-[#c7bca7]">
                  Menonaktifkan petunjuk, mempercepat konsumsi baterai 25%, dan menuntut ketelitian riset lebih ketat.
                </div>
              </div>
              <input
                type="checkbox"
                checked={challengeMode}
                onChange={(e) => setChallengeMode(e.target.checked)}
                className="w-4 h-4 accent-[#c89b4b] cursor-pointer"
              />
            </label>

            <div className="overflow-y-auto archaeo-scroll flex flex-col gap-2.5 pr-1">
              {LEVEL_METADATA.map((lvl) => {
                const canPlay = lvl.playableInCurrentBuild && lvl.id <= Math.max(1, unlockedLevel);
                const clearStat = levelClearStats?.[lvl.id];
                const variantIdx = chosenVariants[lvl.id] ?? 0;

                return (
                  <div
                    key={lvl.id}
                    className="p-3.5 bg-[#211d16] border border-[#8e7446]/25 rounded-md flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-xs text-[#d6b16a] font-mono-tabular">
                          {lvl.code} · {lvl.locationLabel} {lvl.isFictional ? '· Fiksi Game' : ''}
                        </div>
                        <div className="text-sm font-semibold text-[#f3ece0] mt-0.5">{lvl.title}</div>
                        <div className="text-xs text-[#b5aa94]">{lvl.subtitle}</div>
                      </div>

                      {clearStat && (
                        <div className="text-right shrink-0">
                          <div className="text-xs font-mono-tabular font-semibold text-[#e3b967]">
                            Peringkat {clearStat.bestRank} · {clearStat.bestScore} pts
                          </div>
                          <div className="text-[11px] text-[#a89d86] font-mono-tabular">
                            Teliti {clearStat.precision}% · Lengkap {clearStat.completeness}%
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#8e7446]/20">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] text-[#b5aa94]">Variasi Puzzle:</span>
                        {[0, 1, 2].map((v) => (
                          <button
                            key={v}
                            type="button"
                            disabled={!canPlay}
                            onClick={() =>
                              setChosenVariants((prev) => ({ ...prev, [lvl.id]: v }))
                            }
                            className={`px-2 py-0.5 rounded text-[11px] font-mono-tabular cursor-pointer ${
                              variantIdx === v
                                ? 'bg-[#c89b4b] text-[#17130d] font-semibold'
                                : 'bg-[#17140f] text-[#b8ac95] border border-[#8e7446]/25'
                            }`}
                          >
                            #{v + 1}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={!canPlay}
                        onClick={() =>
                          onStartNewGame(currentDifficulty, lvl.id, {
                            variantIndex: variantIdx,
                            archaeologistChallenge: challengeMode,
                            isReplay: Boolean(clearStat || variantIdx > 0),
                          })
                        }
                        className={`px-4 py-1.5 rounded text-xs font-semibold whitespace-nowrap shrink-0 ${
                          canPlay
                            ? 'bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] cursor-pointer'
                            : 'bg-[#2a251d] text-[#7a7162] cursor-not-allowed'
                        }`}
                      >
                        {canPlay
                          ? clearStat
                            ? `Replay Varian #${variantIdx + 1}`
                            : 'Masuk Level'
                          : 'Terkunci'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subPanel === 'difficulty' && (
        <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/82 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-[#191611] border border-[#c89b4b]/40 rounded-lg p-6 max-h-[88vh] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
              <h2 className="font-display text-xl text-[#f3ece0]">Tingkat Kesulitan Ekspedisi</h2>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="px-3 py-1.5 text-xs bg-[#2a241b] hover:bg-[#383024] text-[#f3ece0] rounded cursor-pointer"
              >
                Selesai
              </button>
            </div>
            <div className="overflow-y-auto archaeo-scroll flex flex-col gap-2.5 pr-1">
              {(Object.keys(DIFFICULTY_CONFIGS) as DifficultyId[]).map((diffId) => {
                const cfg = DIFFICULTY_CONFIGS[diffId];
                const active = currentDifficulty === diffId;
                return (
                  <button
                    key={diffId}
                    type="button"
                    onClick={() => onSelectDifficulty(diffId)}
                    className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2c2519] border-[#d6b16a]'
                        : 'bg-[#201c15] border-[#8e7446]/25 hover:border-[#8e7446]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#f3ece0]">{cfg.label}</span>
                      <span className="text-xs text-[#d6b16a] font-mono-tabular">
                        Skor {cfg.scoreMultiplier}x · {cfg.puzzleComplexity}
                      </span>
                    </div>
                    <p className="text-xs text-[#b8ac95] mt-1">{cfg.subtitle}</p>
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mt-2 pt-2 border-t border-[#8e7446]/20 text-[11px] font-mono-tabular text-[#d6cbb6]">
                      <span className="whitespace-nowrap">
                        Petunjuk: {cfg.hintsAvailable === 0 ? '0 (Terkunci)' : cfg.hintsAvailable}
                      </span>
                      <span className="whitespace-nowrap">
                        Baterai: {cfg.batteryDrainMultiplier}x · Sel {cfg.startingBatteryCells}
                      </span>
                      <span className="whitespace-nowrap">
                        Batas Salah: {cfg.maxPuzzleMistakes >= 90 ? 'Toleran' : `${cfg.maxPuzzleMistakes}x`}
                      </span>
                      <span className="whitespace-nowrap">
                        Penanda: {cfg.showObjectiveMarkers ? 'Penuh' : 'Kabur'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subPanel === 'settings' && (
        <SettingsMenu
          graphicsSettings={graphicsSettings}
          audioSettings={audioSettings}
          cameraMode={cameraMode === 'thirdPerson' ? 'thirdPerson' : 'firstPerson'}
          deviceMode={deviceMode}
          onUpdateGraphics={onUpdateGraphics}
          onUpdateAudio={onUpdateAudio}
          onChangeDeviceMode={onUpdateDeviceMode}
          onChangeCameraMode={onChangeCameraMode}
          onClose={() => setSubPanel('none')}
        />
      )}

      {subPanel === 'achievements' && (
        <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/82 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#191611] border border-[#c89b4b]/40 rounded-lg p-6 max-h-[85vh] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
              <h2 className="font-display text-xl text-[#f3ece0]">
                Pencapaian ({unlockedAchievements.length}/{ALL_ACHIEVEMENTS.length})
              </h2>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="px-3 py-1.5 text-xs bg-[#2a241b] hover:bg-[#383024] text-[#f3ece0] rounded cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="overflow-y-auto archaeo-scroll flex flex-col gap-2.5 pr-1">
              {ALL_ACHIEVEMENTS.map((ach) => {
                const isUnlocked = unlockedAchievements.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-md border ${
                      isUnlocked
                        ? 'bg-[#232117] border-[#c89b4b]/50'
                        : 'bg-[#171510] border-[#66583e]/25 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-[#f3ece0]">{ach.title}</span>
                      <span className="text-xs text-[#d6b16a]">
                        {isUnlocked ? 'Terbuka' : 'Terkunci'}
                      </span>
                    </div>
                    <p className="text-xs text-[#b5aa94] mt-1">{ach.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subPanel === 'credits' && (
        <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/82 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#191611] border border-[#c89b4b]/40 rounded-lg p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
              <h2 className="font-display text-xl text-[#f3ece0]">Tentang & Kredit</h2>
              <button
                type="button"
                onClick={() => setSubPanel('none')}
                className="px-3 py-1.5 text-xs bg-[#2a241b] hover:bg-[#383024] text-[#f3ece0] rounded cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="text-sm text-[#d6cbb6] leading-relaxed flex flex-col gap-3">
              <p>
                <strong className="text-[#f3ece0]">Misteri Leang-Leang</strong> terinspirasi oleh warisan cagar budaya
                nyata di Taman Prasejarah Leang-Leang, Kabupaten Maros, Sulawesi Selatan.
              </p>
              <p>
                Game ini memisahkan secara tegas <strong className="text-[#e3b967]">Fakta Arkeologi Terverifikasi</strong>{' '}
                (bentang karst Maros-Pangkep, lukisan cap tangan oker merah, alat Toalean, penanggalan speleothem) dari{' '}
                <strong className="text-[#e3b967]">Narasi Ekspedisi Fiktif</strong> (jurnal lama, kepingan simbol, dan
                ruang Sanctum The Lost Archive).
              </p>
              <div className="pt-2 border-t border-[#8e7446]/25 text-xs text-[#a89d86]">
                Arsitektur Konten Terdaftar: {BUILTIN_CONTENT_PACKS.map((p) => p.name).join(' · ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
