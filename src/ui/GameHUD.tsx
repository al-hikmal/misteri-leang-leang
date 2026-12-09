import React from 'react';
import {
  Backpack,
  Compass,
  FileText,
  LayoutDashboard,
  Lightbulb,
  MapPinned,
  Pause,
  RotateCcw,
  Sun,
  Waypoints,
} from 'lucide-react';
import type { HudSnapshot } from '../core/Game';
import { DIFFICULTY_CONFIGS, LEVEL_METADATA } from '../core/GameState';
import { TouchControls } from './TouchControls';

interface GameHUDProps {
  hud: HudSnapshot;
  touchControlsEnabled: boolean;
  onOpenInventory: () => void;
  onOpenJournal: () => void;
  onOpenMap: () => void;
  onUseHint: () => void;
  onToggleNavigation: () => void;
  onToggleCamera: () => void;
  onToggleTopDown?: () => void;
  onToggleFlashlight: () => void;
  onRechargeFlashlight: () => void;
  onPause: () => void;
  onInteractClick: () => void;
  onTouchMove: (x: number, forward: number) => void;
  onTouchLook: (deltaX: number, deltaY: number) => void;
}

interface HudActionButtonProps {
  action: () => void;
  icon: React.ReactNode;
  label: string;
  detail?: string;
  title: string;
  active?: boolean;
  disabled?: boolean;
  compact?: boolean;
  releasePointerLock?: boolean;
}

interface HudMenuAction {
  label: string;
  detail: string;
  icon: React.ReactNode;
  action: () => void;
  release?: boolean;
  active?: boolean;
  disabled?: boolean;
}

const buttonBase = 'group pointer-events-auto flex items-center gap-2.5 rounded-lg border border-[#d3bc8e]/35 bg-[rgba(16,22,34,0.76)] text-[#f8f1df] shadow-[0_8px_24px_rgba(0,0,0,0.3)] backdrop-blur-md transition hover:border-[#e6cf9c]/75 hover:bg-[rgba(39,43,53,0.92)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e6cf9c] disabled:cursor-not-allowed disabled:opacity-45';

const stopPointer = (event: React.PointerEvent<HTMLElement>) => event.stopPropagation();

const HudActionButton: React.FC<HudActionButtonProps> = ({
  action,
  icon,
  label,
  detail,
  title,
  active = false,
  disabled = false,
  compact = false,
  releasePointerLock = false,
}) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    disabled={disabled}
    onPointerDown={stopPointer}
    onClick={(event) => {
      event.preventDefault();
      event.stopPropagation();
      if (releasePointerLock && typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      event.currentTarget.closest('details')?.removeAttribute('open');
      action();
    }}
    className={`${buttonBase} ${compact ? 'px-2.5 py-2' : 'w-full px-3 py-2'} ${active ? 'border-[#ead09a]/80 bg-[rgba(116,86,42,0.56)] text-[#ffe3a5]' : ''}`}
  >
    <span className={`flex shrink-0 items-center justify-center rounded-full border border-[#d3bc8e]/65 bg-[#171b24]/90 text-[#e4c98f] ${compact ? 'h-9 w-9' : 'h-9 w-9'}`}>
      {icon}
    </span>
    <span className="min-w-0 flex-1 text-left">
      <span className="block truncate text-xs font-semibold tracking-wide">{label}</span>
      {detail && <span className="mt-0.5 block truncate text-[10px] text-[#c8c1b2]/75">{detail}</span>}
    </span>
  </button>
);

function getActiveGoal(state: HudSnapshot['state']): { x: number; z: number } {
  if (state.currentAct === 1) return { x: -28, z: 23 };
  if (state.currentAct === 2) return { x: 38.5, z: -40 };
  if (state.currentAct === 3) return { x: 41, z: -84 };
  return { x: 39, z: -114 };
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  touchControlsEnabled,
  onOpenInventory,
  onOpenJournal,
  onOpenMap,
  onUseHint,
  onToggleNavigation,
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
  const levelMeta = LEVEL_METADATA.find((level) => level.id === state.currentLevel) ?? LEVEL_METADATA[1];
  const difficulty = DIFFICULTY_CONFIGS[state.currentDifficulty];
  const batteryPct = Math.max(0, Math.min(100, Math.round(state.flashlightBattery)));
  const goal = getActiveGoal(state);
  const player = state.playerPosition;
  const dx = goal.x - player.x;
  const dz = goal.z - player.z;
  const goalLength = Math.hypot(dx, dz) || 1;
  const goalX = 50 + (dx / goalLength) * Math.min(33, Math.hypot(dx, dz) * 1.45);
  const goalY = 50 + (dz / goalLength) * Math.min(33, Math.hypot(dx, dz) * 1.45);
  const objectiveLabel = hud.missionGuidance?.title || objectiveText || 'Jelajahi kawasan dan ikuti arahan ekspedisi.';
  const locationTitle = Math.hypot(player.x + 28, player.z - 23) < 12
    ? 'TENDA PENELITIAN · POS DAENG BACO'
    : Math.hypot(player.x - 38.5, player.z + 40) < 18
      ? 'LEANG PETTAE'
      : Math.hypot(player.x - 41, player.z + 84) < 22
        ? 'LEANG PETTAKERE · SUNGAI BAWAH TANAH'
        : Math.hypot(player.x - 39, player.z + 114) < 20
          ? 'RUANG ALTAR'
          : 'TAMAN PRASEJARAH LEANG-LEANG';
  const compassTicks = Array.from({ length: 25 }, (_, index) => index - 12);
  const compassShift = (compassDegrees % 15) * 1.5;
  const compassLabels = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const labelAtTick = (tick: number) => {
    const heading = ((compassDegrees + tick * 15) % 360 + 360) % 360;
    return compassLabels[Math.round(heading / 45) % compassLabels.length];
  };
  const batteryColor = batteryPct <= difficulty.flashlightFlickerThreshold ? 'bg-[#e66d55]' : batteryPct < 35 ? 'bg-[#e3a94f]' : 'bg-[#a9d57c]';

  const openModal = (callback: () => void) => callback();
  const actions: HudMenuAction[] = [
    { label: 'Peta', detail: 'M', icon: <MapPinned size={18} />, action: () => openModal(onOpenMap), release: true },
    { label: 'Jurnal', detail: 'J', icon: <FileText size={18} />, action: () => openModal(onOpenJournal), release: true },
    { label: 'Tas', detail: 'I', icon: <Backpack size={18} />, action: () => openModal(onOpenInventory), release: true },
    { label: 'Denah', detail: 'T', icon: <LayoutDashboard size={18} />, action: () => onToggleTopDown?.(), active: state.cameraMode === 'topDown' },
    { label: 'Petunjuk', detail: difficulty.hintsAvailable <= 0 ? 'Nonaktif' : `H · ${state.hintsRemaining}`, icon: <Lightbulb size={18} />, action: onUseHint, disabled: difficulty.hintsAvailable <= 0 || state.hintsRemaining <= 0 },
    { label: state.navigationEnabled ? 'Jalur 3D' : 'Jalur 3D mati', detail: 'N', icon: <Waypoints size={18} />, action: onToggleNavigation, active: state.navigationEnabled },
    { label: 'Jeda', detail: 'Esc', icon: <Pause size={18} />, action: onPause, release: true },
  ];
  const mobileActions: HudMenuAction[] = [
    ...actions,
    { label: `Senter ${state.flashlightOn ? 'ON' : 'OFF'}`, detail: 'F', icon: <Sun size={18} />, action: onToggleFlashlight, active: state.flashlightOn },
    { label: 'Isi Daya', detail: `R · ${state.batteryCells}`, icon: <RotateCcw size={18} />, action: onRechargeFlashlight, disabled: state.batteryCells <= 0 },
    { label: state.cameraMode === 'thirdPerson' ? 'Kamera TPV' : 'Kamera FPV', detail: 'C', icon: <Compass size={18} />, action: onToggleCamera },
  ];

  const actionButton = (item: HudMenuAction, compact = false) => (
    <HudActionButton
      key={item.label}
      action={item.action}
      icon={item.icon}
      label={item.label}
      detail={compact ? item.detail : item.detail}
      title={`${item.label}${item.detail ? ` (${item.detail})` : ''}`}
      active={item.active}
      disabled={item.disabled}
      releasePointerLock={item.release}
      compact={compact}
    />
  );

  return (
    <div className="fixed inset-0 z-30 pointer-events-none select-none text-shadow-hud">
      {/* Minimap, region name, and primary objective */}
      <div className="fixed left-3 top-3 flex max-w-[min(40rem,calc(100vw-1.5rem))] items-start gap-3 sm:left-5 sm:top-5">
        <button
          type="button"
          onPointerDown={stopPointer}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (document.pointerLockElement) document.exitPointerLock?.();
            onOpenMap();
          }}
          aria-label="Buka peta kawasan"
          className="pointer-events-auto relative h-[clamp(6.8rem,16vw,11.5rem)] w-[clamp(6.8rem,16vw,11.5rem)] shrink-0 overflow-hidden rounded-full border-2 border-[#d3bc8e]/85 bg-[radial-gradient(circle_at_35%_30%,rgba(92,123,108,.92),rgba(30,48,48,.96)_58%,rgba(15,22,31,.98))] shadow-[0_0_0_4px_rgba(20,23,29,.72),0_8px_32px_rgba(0,0,0,.45)]"
        >
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
            <defs><clipPath id="hud-map-clip"><circle cx="50" cy="50" r="47" /></clipPath></defs>
            <g clipPath="url(#hud-map-clip)">
              <path d="M-4 75 Q18 51 32 68 T65 59 T108 24" fill="none" stroke="rgba(214,197,155,.58)" strokeWidth="5" />
              <path d="M8 2 Q28 20 24 37 T49 61 T42 104" fill="none" stroke="rgba(91,160,181,.55)" strokeWidth="5" />
              <path d="M5 84 L28 61 L40 57 L56 36 L86 20" fill="none" stroke="rgba(231,221,195,.63)" strokeWidth="2" strokeDasharray="3 2" />
              <path d="M12 34 Q28 20 44 31 T77 28 T100 49" fill="none" stroke="rgba(124,155,116,.35)" strokeWidth="9" />
              <circle cx="50" cy="50" r="34" fill="none" stroke="rgba(211,188,142,.22)" strokeWidth=".7" />
              <g transform={`translate(${goalX} ${goalY})`}>
                <path d="M0 -5 C-5 -5 -5 1 0 7 C5 1 5 -5 0 -5Z" fill="#efbd66" stroke="#fff0c8" strokeWidth="1" />
                <circle cy="-1.7" r="1.4" fill="#463316" />
              </g>
              <g transform={`rotate(${-player.yaw * 180 / Math.PI} 50 50)`}>
                <path d="M50 39 L44.5 56 L50 53.5 L55.5 56Z" fill="#71dbef" stroke="#e9fbff" strokeWidth="1.4" />
              </g>
            </g>
            <circle cx="50" cy="50" r="47" fill="none" stroke="rgba(235,215,173,.78)" strokeWidth="1" />
            <path d="M50 4 L47 11 L50 9 L53 11Z" fill="#f5dfaa" />
          </svg>
          <span className="absolute left-1/2 top-[5%] -translate-x-1/2 text-[9px] font-bold text-[#fff1c6]">U</span>
          <span className="absolute bottom-[5%] left-1/2 -translate-x-1/2 rounded-full bg-[#101620]/75 px-1 text-[8px] text-[#f4e6c5]">M</span>
        </button>

        <div className="min-w-0 pt-1 sm:pt-2">
          <div className="max-w-[min(34rem,calc(100vw-9rem))] rounded-xl border border-[#d3bc8e]/40 bg-[rgba(16,22,34,0.58)] px-3 py-2 shadow-lg backdrop-blur-md sm:px-4">
            <div className="text-[10px] font-semibold tracking-[0.14em] text-[#f4e5bf] sm:text-xs">{locationTitle}</div>
            <div className="mt-1 text-[9px] tracking-[0.12em] text-[#e4c98f] sm:text-[11px]">DUNIA TERBUKA · {difficulty.label.toUpperCase()}</div>
            <div className="mt-1 hidden text-[10px] text-[#e8e1d4]/75 sm:block">{locationTitle}</div>
          </div>
          <div className="mt-2 flex gap-1.5">
            <span title="Tujuan aktif" className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d3bc8e]/45 bg-[rgba(16,22,34,0.72)] text-[#edc775]"><MapPinned size={14} /></span>
            <span title="Ekspedisi lapangan" className="flex h-7 w-7 items-center justify-center rounded-full border border-[#d3bc8e]/45 bg-[rgba(16,22,34,0.72)] text-[#edc775]"><Waypoints size={14} /></span>
          </div>
        </div>
      </div>

      <section className="pointer-events-none fixed left-3 top-[8.8rem] w-[min(31rem,calc(100vw-1.5rem))] sm:left-5 sm:top-[13rem]" aria-label="Objektif ekspedisi">
        <div className="hud-quest-panel pointer-events-auto rounded-r-xl border-y border-r border-[#d3bc8e]/50 bg-[linear-gradient(90deg,rgba(16,22,34,.88),rgba(16,22,34,.66)_78%,rgba(16,22,34,.18))] px-3 py-2.5 shadow-lg backdrop-blur-md sm:px-4 sm:py-3">
          <div className="mb-1 text-[9px] font-semibold tracking-[.16em] text-[#d9bd7d]">OBJEKTIF EKSPEDISI</div>
          <div className="flex items-start gap-2 text-xs font-bold leading-snug text-[#f5cf74] sm:text-base">
            <span aria-hidden="true" className="mt-px text-[#f5cf74]">✦</span>
            <span data-testid="hud-objective">{objectiveLabel}</span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-[9px] text-[#e8e0d0]/75 sm:text-[10px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e7be6c] shadow-[0_0_8px_rgba(231,190,108,.8)]" />
            <span>{locationTitle}</span>
            <span className="ml-auto whitespace-nowrap text-[#e7c987]">BABAK {state.currentAct}</span>
          </div>
          {hud.missionGuidance && <div className="mt-1 text-[9px] font-semibold text-[#8cebe1] sm:text-[10px]">TARGET: {hud.missionGuidance.location} · {Math.max(0, Math.round(hud.navigationDistance))} m · {Math.round(hud.navigationBearing)}°</div>}
          {hud.missionGuidance && <div className="mt-1 text-[9px] text-[#e8e0d0]/85 sm:text-[10px]">PETUNJUK: {hud.missionGuidance.actionKey === 'F' ? (!state.flashlightOn ? 'Tekan [F] untuk menyalakan senter UV, lalu [E] untuk memindai.' : 'Tekan [E] untuk memindai cap tangan.') : `Tekan [${hud.missionGuidance.actionKey}] ${hud.missionGuidance.action.toLowerCase()}.`}</div>}
          {state.navigationEnabled && hud.missionGuidance && <div className="mt-1 text-[9px] text-[#8cebe1]">Jalur bercahaya menuntun ke tujuan · [N] matikan</div>}
        </div>
      </section>

      {state.currentAct === 4 && <div className="pointer-events-none fixed left-1/2 top-24 -translate-x-1/2 rounded-full border border-[#d3bc8e]/35 bg-[rgba(16,22,34,.72)] px-4 py-1.5 text-xs font-semibold text-[#f0d99e]">{state.stealthAlert > 60 ? 'TERDETEKSI · CARI PERLINDUNGAN' : state.stealthAlert > 20 ? 'PENJAGA WASPADA' : 'TETAP DALAM BAYANGAN'}</div>}

      {/* Sliding heading tape */}
      <section className="pointer-events-none fixed left-1/2 top-3 hidden w-[min(33rem,36vw)] -translate-x-1/2 sm:block" aria-label={`Kompas ${cardinalLabel} ${Math.round(compassDegrees)} derajat`}>
        <div className="relative h-[5.8rem] overflow-hidden rounded-b-[50%] border-x border-b border-[#d3bc8e]/35 bg-[linear-gradient(180deg,rgba(16,22,34,.72),rgba(16,22,34,.28))] px-6 pt-3 shadow-lg backdrop-blur-sm">
          <div className="absolute left-1/2 top-0 h-3 w-3 -translate-x-1/2 rotate-45 border border-[#f1d798] bg-[#e6c67f]" />
          <div className="absolute left-1/2 top-[0.75rem] h-2 w-2 -translate-x-1/2 rotate-45 bg-[#ead8ad]" />
          <div className="absolute left-1/2 top-3 h-7 w-px bg-[#ead8ad]/90" />
          <div className="flex h-8 items-end justify-center gap-3 transition-transform duration-200" style={{ transform: `translateX(${-compassShift}px)` }}>
            {compassTicks.map((tick) => <div key={tick} className="flex h-full w-4 shrink-0 flex-col items-center justify-end">
              <span className={`mb-1 text-[9px] ${tick % 3 === 0 ? 'text-[#f2d79c]' : 'text-[#e9dfc9]/65'}`}>{tick % 3 === 0 ? labelAtTick(tick) : ''}</span>
              <span className={`w-px ${tick % 3 === 0 ? 'h-3 bg-[#edd8a5]' : 'h-1.5 bg-[#eee1c2]/60'}`} />
            </div>)}
          </div>
          <div className="absolute inset-x-0 bottom-1 text-center font-display text-lg font-semibold tracking-widest text-[#f2d79c] drop-shadow">{cardinalLabel} {Math.round(compassDegrees).toString().padStart(3, '0')}°</div>
        </div>
      </section>

      {/* Score/field telemetry */}
      <section className="pointer-events-none fixed right-3 top-3 w-[min(19rem,48vw)] sm:right-5 sm:top-5 sm:w-[19rem]">
        <div className="hud-glass rounded-xl border border-[#d3bc8e]/55 px-3 py-2 shadow-xl backdrop-blur-md sm:px-4">
          <div className="grid grid-cols-3 divide-x divide-[#d3bc8e]/25 text-center">
            <div className="px-1.5"><div className="text-[8px] tracking-[.15em] text-[#d9c99f] sm:text-[10px]">SKOR</div><div className="mt-0.5 font-mono-tabular text-sm font-bold text-white sm:text-lg">{Math.round(state.score)}</div></div>
            <div className="px-1.5"><div className="text-[8px] tracking-[.15em] text-[#d9c99f] sm:text-[10px]">FRAGMEN</div><div className="mt-0.5 font-mono-tabular text-sm font-bold text-white sm:text-lg">{state.collectedHistoryFragments.length}/3</div></div>
            <div className="px-1.5"><div className="text-[8px] tracking-[.15em] text-[#d9c99f] sm:text-[10px]">SENTER {state.flashlightOn ? 'ON' : 'OFF'} · SEL {state.batteryCells}</div><div className="mt-1 flex items-center justify-center gap-1.5"><div className="h-2 w-[3.4rem] overflow-hidden rounded-full border border-[#d3bc8e]/70 bg-[#141922]"><div className={`h-full transition-[width] duration-300 ${batteryColor}`} style={{ width: `${batteryPct}%` }} /></div><span className="font-mono-tabular text-[10px] font-bold text-white">{batteryPct}%</span></div></div>
          </div>
        </div>
        {!touchControlsEnabled && <div className="mt-2 hidden flex-col gap-1.5 md:flex">{actions.map((item) => actionButton(item))}</div>}
        <details className={`pointer-events-auto relative z-30 mt-1.5 ${touchControlsEnabled ? '' : 'md:hidden'}`}>
          <summary onPointerDown={stopPointer} onClick={(event) => event.stopPropagation()} className="ml-auto flex w-fit cursor-pointer list-none items-center gap-2 rounded-lg border border-[#d3bc8e]/55 bg-[rgba(16,22,34,.86)] px-3 py-2 text-xs font-semibold text-[#f4e5bf] shadow-lg backdrop-blur-md">MENU <span aria-hidden="true">⌄</span></summary>
          <div className="absolute right-0 top-full mt-1 flex max-h-[52vh] w-52 flex-col gap-1.5 overflow-y-auto rounded-xl border border-[#d3bc8e]/45 bg-[rgba(12,17,26,.94)] p-2 shadow-xl backdrop-blur-lg">{mobileActions.map((item) => actionButton(item, true))}</div>
        </details>
      </section>

      {state.currentAct >= 2 && <div className="pointer-events-none fixed right-3 top-[6.9rem] rounded-full border border-[#d3bc8e]/35 bg-[rgba(16,22,34,.7)] px-2.5 py-1 text-[8px] tracking-wide text-[#f0dba8] backdrop-blur-md sm:right-5 sm:top-[6.1rem] sm:text-[9px]">KONSERVASI · JANGAN SENTUH SENI CADAS</div>}

      {/* Crosshair and current raycast target */}
      <div className="pointer-events-none fixed left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3">
        <div className={`h-2.5 w-2.5 rounded-full border transition-transform ${activePrompt ? 'scale-125 border-[#17130d] bg-[#e3b967]' : 'border-[#17130d]/80 bg-[#f3ece0]/70'}`} />
        {activePrompt && !touchControlsEnabled && <div data-testid="interaction-prompt" className="pointer-events-none mt-2 rounded-lg border border-[#d3bc8e]/65 bg-[rgba(16,22,34,.88)] px-4 py-2 text-center shadow-xl backdrop-blur-md">
          <div className="text-[10px] font-bold tracking-[.13em] text-[#edcf89]">{activePrompt.requiresFlashlight && !state.flashlightOn ? 'NYALAKAN SENTER [F], LALU PERIKSA' : 'OBJEK DALAM JANGKAUAN'}</div>
          <div className="mt-0.5 text-xs text-[#f3ece0]">[E] {activePrompt.actionLabel ?? 'Periksa'} · {activePrompt.title}</div>
          {activePrompt.lockedReason && <div className="mt-1 text-[10px] text-[#e7b783]">{activePrompt.lockedReason}</div>}
        </div>}
      </div>

      {/* Field action cluster: TouchControls already supplies interaction on mobile. */}
      {!touchControlsEnabled && <div className="pointer-events-none fixed bottom-8 right-2 flex h-40 w-40 items-center justify-center sm:right-7 sm:h-48 sm:w-48">
        <div className="absolute inset-3 rounded-full border border-[#d3bc8e]/15" />
        <button type="button" onPointerDown={stopPointer} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onToggleFlashlight(); }} aria-label="Senter (F)" className={`pointer-events-auto absolute left-2 top-7 flex h-14 w-14 flex-col items-center justify-center rounded-full border border-[#d3bc8e]/70 bg-[rgba(16,22,34,.82)] text-[#f3e3b8] shadow-lg backdrop-blur-md hover:bg-[#6b5432]/80 ${state.flashlightOn ? 'ring-2 ring-[#e7c778]/70' : ''}`}><Sun size={18} /><span className="text-[9px] font-bold">F</span></button>
        <button type="button" onPointerDown={stopPointer} onClick={(event) => { event.preventDefault(); event.stopPropagation(); if (state.batteryCells > 0) onRechargeFlashlight(); }} disabled={state.batteryCells <= 0} aria-label={`Isi daya (R), ${state.batteryCells} sel tersisa`} className="pointer-events-auto absolute bottom-3 left-7 flex h-14 w-14 flex-col items-center justify-center rounded-full border border-[#d3bc8e]/70 bg-[rgba(16,22,34,.82)] text-[#f3e3b8] shadow-lg backdrop-blur-md hover:bg-[#6b5432]/80 disabled:opacity-40"><RotateCcw size={17} /><span className="text-[9px] font-bold">R · {state.batteryCells}</span></button>
        <button type="button" onPointerDown={stopPointer} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onToggleCamera(); }} aria-label="Ganti kamera FPV/TPV (C)" className="pointer-events-auto absolute right-2 top-7 flex h-14 w-14 flex-col items-center justify-center rounded-full border border-[#d3bc8e]/70 bg-[rgba(16,22,34,.82)] text-[#f3e3b8] shadow-lg backdrop-blur-md hover:bg-[#6b5432]/80"><Compass size={18} /><span className="text-[9px] font-bold">{state.cameraMode === 'thirdPerson' ? 'TPV' : 'FPV'} · C</span></button>
        <button type="button" onPointerDown={stopPointer} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onInteractClick(); }} aria-label={activePrompt ? `Interaksi: ${activePrompt.title} (E)` : 'Interaksi (E)'} className={`pointer-events-auto flex h-[5.2rem] w-[5.2rem] flex-col items-center justify-center rounded-full border-2 shadow-xl backdrop-blur-md transition ${activePrompt ? 'border-[#f4d28a] bg-[rgba(176,132,61,.92)] text-[#17130d] ring-4 ring-[#e6c67f]/20' : 'border-[#d3bc8e]/65 bg-[rgba(16,22,34,.84)] text-[#f4e6c2] hover:border-[#ead09a]'}`}><span className="font-display text-2xl font-bold leading-none">E</span><span className="mt-1 text-[8px] font-bold tracking-wider">INTERAKSI</span></button>
      </div>}

      {/* Coordinate readout */}
      <div className={`pointer-events-none fixed right-3 rounded-full border border-[#d3bc8e]/45 bg-[rgba(16,22,34,.8)] px-3 py-1.5 font-mono-tabular text-[10px] text-[#f4e6c2] shadow-lg backdrop-blur-md sm:right-5 sm:text-xs ${touchControlsEnabled ? 'bottom-[6.3rem]' : 'bottom-3'}`}>⌖ Posisi ({Math.round(player.x)}, {Math.round(player.z)})</div>

      {/* Expedition toast banner */}
      {toastMessage && <div data-testid="hud-toast" className="pointer-events-none fixed bottom-[4.7rem] left-1/2 w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 rounded-xl border border-[#d3bc8e]/80 bg-[linear-gradient(90deg,rgba(16,22,34,.88),rgba(42,35,25,.91),rgba(16,22,34,.88))] px-5 py-2.5 text-center text-xs font-semibold text-[#f6e9ca] shadow-[0_8px_30px_rgba(0,0,0,.45)] backdrop-blur-md sm:bottom-6 sm:w-auto sm:px-10 sm:text-sm"><span className="mr-2 text-[#e7c778]">✧</span>{toastMessage}<span className="ml-2 text-[#e7c778]">✧</span></div>}

      <TouchControls enabled={touchControlsEnabled} canInteract={activePrompt !== null} interactionLabel={activePrompt ? `${activePrompt.actionLabel ?? 'Periksa'} · ${activePrompt.title}` : undefined} onMove={onTouchMove} onLook={onTouchLook} onInteract={onInteractClick} onUseHint={onUseHint} onToggleFlashlight={onToggleFlashlight} onToggleNavigation={onToggleNavigation} navigationEnabled={state.navigationEnabled} />

      {!touchControlsEnabled && <div className="pointer-events-none fixed bottom-3 left-3 hidden max-w-[calc(100vw-20rem)] rounded-lg border border-[#d3bc8e]/30 bg-[rgba(16,22,34,.75)] px-3 py-1.5 text-[10px] text-[#f4ead6] shadow-md backdrop-blur-md sm:block sm:left-5 sm:text-xs">{hud.isPointerLocked ? 'Mouse terkunci · Esc melepas kursor · WASD Gerak · E Interaksi · F Senter · H Petunjuk · N Jalur · J Jurnal' : 'Klik 3D untuk pandangan · WASD Gerak · E Interaksi · F Senter · H Petunjuk · N Jalur · J Jurnal'}</div>}
    </div>
  );
};
