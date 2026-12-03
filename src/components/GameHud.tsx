import React from 'react';
import { ZONES } from '../environment/leang-leang/SiteLayoutConfig.js';
import { getCurrentObjectiveText, PlayerProgressState } from '../game/gameState';

export interface NearestTarget {
  type: 'knowledge' | 'npc' | 'portal';
  id: string;
  zoneId: string;
  label: string;
}

interface GameHudProps {
  progress: PlayerProgressState;
  currentZoneId: string;
  nearestTarget: NearestTarget | null;
  barrierNotice: string | null;
  onInteractClick: () => void;
  onOpenJournal: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  progress,
  currentZoneId,
  nearestTarget,
  barrierNotice,
  onInteractClick,
  onOpenJournal,
  onPause,
}) => {
  const currentZone = ZONES.find((z) => z.id === currentZoneId) ?? ZONES[0];
  const objectiveText = getCurrentObjectiveText(progress);
  const serpihanCount = progress.serpihanCollected.length;
  const totalKnowledge = progress.discoveredKnowledge.length;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Baris Atas: Kiri (Serpihan + Zona) & Kanan (Objective + Tombol Jurnal/Jeda) */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Kiri Atas: Penghitung Serpihan & Lokasi Zona */}
        <div
          className="rounded-lg px-4 py-2.5 border border-amber-700/50 shadow-lg"
          style={{ backgroundColor: 'rgba(24, 24, 30, 0.86)' }}
        >
          <div className="flex items-center gap-3">
            <svg viewBox="0 0 24 24" className="w-7 h-7 shrink-0" aria-hidden="true">
              <polygon
                points="12,2 20,9 16,21 8,21 4,9"
                fill="#f59e0b"
                stroke="#292524"
                strokeWidth="1.8"
              />
              <polygon points="12,5 16,10 12,18 8,10" fill="#fde68a" />
            </svg>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-amber-300/80 font-semibold">
                Serpihan Pesan
              </div>
              <div
                className="text-xl font-extrabold text-amber-100 tabular-nums leading-none"
                data-testid="serpihan-counter"
              >
                {serpihanCount} / 4
              </div>
            </div>
            <div className="h-8 w-px bg-stone-700 mx-1" />
            <div>
              <div className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                Zona {currentZone.number}
              </div>
              <div className="text-sm font-bold text-stone-100">{currentZone.name}</div>
            </div>
          </div>
        </div>

        {/* Kanan Atas: Objective Quest & Utilitas */}
        <div className="flex flex-col items-end gap-2 max-w-sm">
          <div
            className="rounded-lg px-4 py-2.5 border border-stone-700 shadow-lg text-right"
            style={{ backgroundColor: 'rgba(24, 24, 30, 0.86)' }}
          >
            <div className="text-[11px] uppercase tracking-wider text-cyan-300/85 font-semibold">
              Misi Aktif
            </div>
            <div className="text-xs md:text-sm font-medium text-stone-100 mt-0.5" data-testid="hud-objective">
              {objectiveText}
            </div>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenJournal();
              }}
              className="px-3.5 py-2 rounded-lg bg-stone-900/95 hover:bg-stone-800 border border-amber-600/50 text-amber-100 text-xs font-bold tracking-wide cursor-pointer shadow"
            >
              Jurnal [J] ({totalKnowledge}/12)
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="px-3.5 py-2 rounded-lg bg-stone-900/95 hover:bg-stone-800 border border-stone-600 text-stone-200 text-xs font-bold tracking-wide cursor-pointer shadow"
            >
              Jeda [Esc]
            </button>
          </div>
        </div>
      </div>

      {/* Bawah Tengah: Pemberitahuan Penghalang & Petunjuk Interaksi [E] */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {barrierNotice && (
          <div
            className="px-4 py-2 rounded-lg border border-sky-500/60 text-sky-100 text-sm font-medium shadow-lg"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.92)' }}
          >
            {barrierNotice}
          </div>
        )}

        {nearestTarget && (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onInteractClick();
            }}
            data-testid="interact-prompt"
            className="pointer-events-auto flex items-center gap-2.5 px-5 py-2.5 rounded-lg border border-amber-400/80 text-amber-50 font-semibold text-sm shadow-xl cursor-pointer hover:brightness-110"
            style={{ backgroundColor: 'rgba(28, 25, 23, 0.92)' }}
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-amber-500 text-stone-950 font-extrabold text-xs">
              E
            </span>
            <span>{nearestTarget.label}</span>
          </button>
        )}
      </div>
    </div>
  );
};
