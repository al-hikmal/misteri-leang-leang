import React, { useState } from 'react';
import type { GameStateData } from '../core/GameState';
import { getActiveLevelQuests } from '../systems/QuestManager';

interface JournalUIProps {
  state: GameStateData;
  onClose: () => void;
}

export const JournalUI: React.FC<JournalUIProps> = ({ state, onClose }) => {
  const [filter, setFilter] = useState<'all' | 'verified' | 'fictional'>('all');
  const quests = getActiveLevelQuests(state);

  const filteredEntries = state.journalEntries.filter((e) => {
    if (filter === 'verified') return e.classification === 'Fakta Arkeologi Terverifikasi';
    if (filter === 'fictional') return e.classification === 'Catatan Ekspedisi (Fiksi)';
    return true;
  });

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/82 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#191611] border border-[#c89b4b]/45 rounded-lg p-6 max-h-[85vh] flex flex-col gap-4">
        <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
          <div>
            <h2 className="font-display text-xl text-[#f3ece0]">Jurnal Penelitian Arkeolog</h2>
            <p className="text-xs text-[#b5aa94]">
              Catatan lapangan memisahkan temuan fakta situs Leang-Leang dan narasi fiksi ekspedisi.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup [J]
          </button>
        </div>

        {/* Active Level Quests */}
        <div className="bg-[#211d16] border border-[#8e7446]/30 rounded-md p-3.5">
          <div className="text-xs font-semibold tracking-wider text-[#d6b16a] mb-2">
            DAFTAR OBJEKTIF LEVEL {state.currentLevel}
          </div>
          <ul className="flex flex-col gap-1.5 text-xs">
            {quests.map((q) => (
              <li
                key={q.id}
                className={q.completed ? 'text-[#87b589] line-through' : 'text-[#e7decb]'}
              >
                {q.completed ? '[Selesai] ' : '[Aktif] '}
                {q.title}
              </li>
            ))}
          </ul>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-[#14120e] p-1 rounded-md w-fit">
          {(
            [
              ['all', 'Semua Catatan'],
              ['verified', 'Fakta Terverifikasi'],
              ['fictional', 'Narasi Ekspedisi'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 text-xs rounded transition-colors cursor-pointer ${
                filter === id ? 'bg-[#c89b4b] text-[#17130d] font-semibold' : 'text-[#c7bca7]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Entries List */}
        <div className="overflow-y-auto archaeo-scroll flex flex-col gap-3 pr-1">
          {filteredEntries.length === 0 ? (
            <p className="text-sm text-[#a89d86] py-6 text-center">
              Belum ada catatan penelitian pada kategori ini.
            </p>
          ) : (
            filteredEntries.map((entry) => (
              <article
                key={entry.id}
                className="p-4 bg-[#201c15] border border-[#8e7446]/25 rounded-md flex flex-col gap-1.5"
              >
                <div className="text-xs text-[#d6b16a]">
                  {entry.classification} · {entry.discoveredAt}
                </div>
                <h3 className="text-sm font-semibold text-[#f3ece0]">{entry.title}</h3>
                <p className="text-xs text-[#d6cbb6] leading-relaxed">{entry.detail}</p>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
