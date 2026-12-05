import React from 'react';
import type { HudSnapshot } from '../core/Game';
import { DIFFICULTY_CONFIGS, LEVEL_METADATA } from '../core/GameState';
import { TouchControls } from './TouchControls';

interface GameHUDProps {
  hud: HudSnapshot;
  touchControlsEnabled: boolean;
  onOpenResearch: () => void;
  onOpenInventory: () => void;
  onOpenJournal: () => void;
  onOpenMap: () => void;
  onUseHint: () => void;
  onToggleCamera: () => void;
  onToggleTopDown?: () => void;
  onToggleFlashlight: () => void;
  onRechargeFlashlight: () => void;
  onPause: () => void;
  onInteractClick: () => void;
  onTouchMove: (x: number, forward: number) => void;
  onTouchLook: (deltaX: number, deltaY: number) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  touchControlsEnabled,
  onOpenResearch,
  onOpenInventory,
  onOpenJournal,
  onOpenMap,
  onUseHint,
  onToggleCamera,
  onToggleTopDown,
  onToggleFlashlight,
  onRechargeFlashlight,
  onPause,
  onInteractClick,
  onTouchMove,
  onTouchLook,
}) => {
  const { state, activePrompt, compassDegrees, cardinalLabel, objectiveText, toastMessage } = hud;
  const levelMeta = LEVEL_METADATA.find((l) => l.id === state.currentLevel) ?? LEVEL_METADATA[1];
  const diffCfg = DIFFICULTY_CONFIGS[state.currentDifficulty];
  const batteryPct = Math.round(state.flashlightBattery);
  const hintsDisabled = diffCfg.hintsAvailable <= 0 || state.hintsRemaining <= 0;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Top Perimeter Row */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Level, Difficulty & Current Objective */}
        <div className="bg-[#161410]/90 border border-[#a88243]/35 rounded-md px-3 sm:px-4 py-2 sm:py-2.5 w-full sm:w-auto sm:max-w-sm shadow-lg">
          <div className="text-[11px] tracking-[0.14em] text-[#d6b16a] font-mono-tabular">
            {levelMeta.code} · {diffCfg.label.toUpperCase()} · {levelMeta.subtitle}
          </div>
          <div className="text-xs sm:text-sm font-medium text-[#f3ece0] mt-0.5 leading-snug" data-testid="hud-objective">
            {objectiveText}
          </div>
        </div>

        {/* Top-Center: Compass Strip */}
        <div className="hidden lg:flex flex-col items-center bg-[#161410]/88 border border-[#a88243]/35 rounded-md px-5 py-2 shadow-lg">
          <div className="text-[11px] text-[#c7bca7] tracking-widest">KOMPAS</div>
          <div className="flex items-center gap-2 font-mono-tabular text-sm font-semibold text-[#f3ece0]">
            <span className="text-[#d6b16a]">{cardinalLabel}</span>
            <span>{Math.round(compassDegrees).toString().padStart(3, '0')}°</span>
          </div>
        </div>

        {/* Top-Right: Telemetry & Compact Action Buttons */}
        <div className="flex flex-col items-stretch sm:items-end gap-1.5 sm:gap-2">
          <div className="bg-[#161410]/90 border border-[#a88243]/35 rounded-md px-3 sm:px-4 py-1.5 sm:py-2 flex flex-wrap items-center justify-between sm:justify-start gap-2.5 sm:gap-3.5 shadow-lg">
            <div className="text-right">
              <div className="text-[10px] tracking-wider text-[#b5aa94]">SKOR</div>
              <div className="text-sm font-semibold text-[#f3ece0] font-mono-tabular" data-testid="hud-score">
                {Math.round(state.score)}
              </div>
            </div>
            <div className="w-px h-6 bg-[#a88243]/25" />
            <div className="text-right">
              <div className="text-[10px] tracking-wider text-[#b5aa94]">RISET</div>
              <div className="text-sm font-semibold text-[#f3ece0] font-mono-tabular" data-testid="hud-research">
                {state.analyzedSampleIds.length}/{state.collectedSampleIds.length}
              </div>
            </div>
            <div className="w-px h-6 bg-[#a88243]/25" />
            <div className="text-right">
              <div className="text-[10px] tracking-wider text-[#b5aa94]">
                SENTER {state.flashlightOn ? 'ON' : 'OFF'} · SEL {state.batteryCells}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className="w-12 h-1.5 bg-[#2a251c] rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      batteryPct > diffCfg.flashlightFlickerThreshold ? 'bg-[#d6b16a]' : 'bg-[#c2543a]'
                    }`}
                    style={{ width: `${batteryPct}%` }}
                  />
                </div>
                <span className="text-xs font-mono-tabular text-[#f3ece0]">{batteryPct}%</span>
              </div>
            </div>
          </div>

          {/* Interactive Utility Controls */}
          <div className="pointer-events-auto flex flex-wrap justify-start sm:justify-end items-center gap-1.5 w-full sm:max-w-xl">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenResearch();
              }}
              aria-label="Buka Panel Riset (N)"
              className="px-2.5 py-1.5 bg-[#252017]/95 hover:bg-[#332b1e] border border-[#c89b4b]/55 rounded text-xs text-[#e3b967] font-medium whitespace-nowrap cursor-pointer"
            >
              Riset [N] ({state.analyzedSampleIds.length}/{state.collectedSampleIds.length})
            </button>
            <button
              type="button"
              disabled={hintsDisabled}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseHint();
              }}
              aria-label="Gunakan Petunjuk (H)"
              className={`px-2.5 py-1.5 border rounded text-xs whitespace-nowrap ${
                hintsDisabled
                  ? 'bg-[#171410]/85 border-[#5a4e39]/30 text-[#7d725f] cursor-not-allowed'
                  : 'bg-[#191611]/92 hover:bg-[#2a241b] border-[#a88243]/45 text-[#f3ece0] cursor-pointer'
              }`}
            >
              {diffCfg.hintsAvailable <= 0 ? 'Petunjuk: 0' : `Petunjuk [H] (${state.hintsRemaining})`}
            </button>
            <button
              type="button"
              disabled={state.batteryCells <= 0}
              onClick={(e) => {
                e.currentTarget.blur();
                onRechargeFlashlight();
              }}
              aria-label="Isi Ulang Baterai Senter (R)"
              className={`px-2.5 py-1.5 border rounded text-xs whitespace-nowrap ${
                state.batteryCells <= 0
                  ? 'bg-[#171410]/85 border-[#5a4e39]/30 text-[#7d725f] cursor-not-allowed'
                  : 'bg-[#191611]/92 hover:bg-[#2a241b] border-[#a88243]/40 text-[#f3ece0] cursor-pointer'
              }`}
            >
              Isi [R] ({state.batteryCells})
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMap();
              }}
              aria-label="Buka Peta (M)"
              className="px-2.5 py-1.5 bg-[#191611]/92 hover:bg-[#2a241b] border border-[#a88243]/40 rounded text-xs text-[#f3ece0] whitespace-nowrap cursor-pointer"
            >
              Peta [M]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenJournal();
              }}
              aria-label="Buka Jurnal (J)"
              className="px-2.5 py-1.5 bg-[#191611]/92 hover:bg-[#2a241b] border border-[#a88243]/40 rounded text-xs text-[#f3ece0] whitespace-nowrap cursor-pointer"
            >
              Jurnal [J]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenInventory();
              }}
              aria-label="Buka Tas (I)"
              className="px-2.5 py-1.5 bg-[#191611]/92 hover:bg-[#2a241b] border border-[#a88243]/40 rounded text-xs text-[#f3ece0] whitespace-nowrap cursor-pointer"
            >
              Tas [I]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleCamera();
              }}
              aria-label="Ganti Kamera (C)"
              className="px-2.5 py-1.5 bg-[#191611]/92 hover:bg-[#2a241b] border border-[#a88243]/40 rounded text-xs text-[#f3ece0] whitespace-nowrap cursor-pointer"
            >
              {state.cameraMode === 'thirdPerson' ? 'TPV [C]' : 'FPV [C]'}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTopDown?.();
              }}
              aria-label="Tampilan Denah Top-Down (T)"
              className={`px-2.5 py-1.5 border rounded text-xs whitespace-nowrap cursor-pointer ${
                state.cameraMode === 'topDown'
                  ? 'bg-[#0284c7] text-white border-[#38bdf8] font-semibold'
                  : 'bg-[#191611]/92 hover:bg-[#2a241b] text-[#f3ece0] border-[#a88243]/40'
              }`}
            >
              Denah [T]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleFlashlight();
              }}
              aria-label="Senter (F)"
              className={`px-2.5 py-1.5 border rounded text-xs whitespace-nowrap cursor-pointer ${
                state.flashlightOn
                  ? 'bg-[#c89b4b] text-[#17130d] border-[#e3b967] font-semibold'
                  : 'bg-[#191611]/92 hover:bg-[#2a241b] text-[#f3ece0] border-[#a88243]/40'
              }`}
            >
              Senter [F]
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Menu Jeda (Esc)"
              className="px-2.5 py-1.5 bg-[#191611]/92 hover:bg-[#2a241b] border border-[#a88243]/40 rounded text-xs text-[#f3ece0] whitespace-nowrap cursor-pointer"
            >
              Jeda [Esc]
            </button>
          </div>
        </div>
      </div>

      {/* Center Reticle & Raycaster Interaction Prompt */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-3 pointer-events-none">
        <div
          className={`w-2.5 h-2.5 rounded-full border transition-transform ${
            activePrompt
              ? 'scale-125 bg-[#e3b967] border-[#17130d]'
              : 'bg-[#f3ece0]/70 border-[#17130d]/80'
          }`}
        />
        {activePrompt && (
          <button
            type="button"
            onClick={onInteractClick}
            data-testid="interaction-prompt"
            className="pointer-events-auto mt-2 px-4 py-2 bg-[#161410]/94 border border-[#d6b16a] rounded-md text-center shadow-xl cursor-pointer"
          >
            <div className="text-[11px] font-bold tracking-[0.14em] text-[#e3b967]">
              {activePrompt.requiresFlashlight && !state.flashlightOn
                ? 'BUTUH SENTER [F] · TEKAN E'
                : 'TEKAN E UNTUK BERINTERAKSI'}
            </div>
            <div className="text-xs text-[#f3ece0] mt-0.5">
              {activePrompt.category} · {activePrompt.title}
            </div>
          </button>
        )}
      </div>

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          data-testid="hud-toast"
          className="fixed bottom-16 left-1/2 -translate-x-1/2 bg-[#1b1812]/95 border border-[#c89b4b]/60 px-4 sm:px-5 py-2 rounded-md text-xs sm:text-sm text-[#f3ece0] shadow-lg text-center w-[calc(100vw-2rem)] sm:w-auto max-w-lg"
        >
          {toastMessage}
        </div>
      )}

      <TouchControls
        enabled={touchControlsEnabled}
        canInteract={activePrompt !== null}
        onMove={onTouchMove}
        onLook={onTouchLook}
        onInteract={onInteractClick}
      />

      {/* Keep the desktop hint clear of the touch controls at the bottom corners. */}
      {!touchControlsEnabled && (
        <div className="flex items-center justify-between text-xs text-[#e7decb]">
          <span className="bg-[#161410]/85 border border-[#a88243]/25 px-3 py-1 rounded">
            {hud.isPointerLocked
              ? 'Mouse terkunci · Esc melepas kursor · E Interaksi · F Senter · N Riset · H Petunjuk'
              : 'Klik 3D untuk pandangan · WASD Gerak · E Interaksi · F Senter · R Isi Daya · N Riset'}
          </span>
          <span className="font-mono-tabular hidden sm:inline bg-[#161410]/85 border border-[#a88243]/25 px-3 py-1 rounded">
            Posisi ({Math.round(state.playerPosition.x)}, {Math.round(state.playerPosition.z)})
          </span>
        </div>
      )}
    </div>
  );
};
