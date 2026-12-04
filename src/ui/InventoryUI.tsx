import React from 'react';
import type { GameStateData } from '../core/GameState';

interface InventoryUIProps {
  state: GameStateData;
  onClose: () => void;
}

const FRAGMENTS = [
  { id: 'JEJAK', title: 'Kepingan 01 — JEJAK', hint: 'Diperoleh di Lembah Karst Leang-Leang (Level 2)' },
  { id: 'KEHIDUPAN', title: 'Kepingan 02 — KEHIDUPAN', hint: 'Diperoleh di Ruang Bawah Karst: The Lost Archive (Level 3)' },
  { id: 'KETERAMPILAN', title: 'Kepingan 03 — KETERAMPILAN', hint: 'Diperoleh di Ruang Bawah Karst: The Lost Archive (Level 3)' },
  { id: 'AMANAH', title: 'Kepingan 04 — AMANAH', hint: 'Diperoleh di Altar Utama The Lost Archive (Level 3)' },
];

export const InventoryUI: React.FC<InventoryUIProps> = ({ state, onClose }) => {
  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/82 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#191611] border border-[#c89b4b]/45 rounded-lg p-6 max-h-[85vh] flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
          <div>
            <h2 className="font-display text-xl text-[#f3ece0]">Perlengkapan & Kepingan Pengetahuan</h2>
            <p className="text-xs text-[#b5aa94]">
              Barang ekspedisi dan artefak pengetahuan yang telah Anda kumpulkan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            Tutup [I]
          </button>
        </div>

        <div className="overflow-y-auto archaeo-scroll flex flex-col gap-5 pr-1">
          {/* Knowledge Fragments Row */}
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#d6b16a] mb-2">
              EMPAT KEPINGAN PENGETAHUAN ({state.collectedFragments.length}/4)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FRAGMENTS.map((frag) => {
                const owned = state.collectedFragments.includes(frag.id);
                return (
                  <div
                    key={frag.id}
                    className={`p-3 rounded border ${
                      owned
                        ? 'bg-[#2a2316] border-[#d6b16a]'
                        : 'bg-[#15130f] border-[#66583e]/25 opacity-65'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#f3ece0]">{frag.title}</div>
                    <div className="text-[11px] text-[#b5aa94] mt-0.5">
                      {owned ? 'Telah ditemukan' : frag.hint}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Field Inventory Items */}
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#d6b16a] mb-2">
              TAS EKSPEDISI ({state.inventory.length})
            </div>
            <div className="flex flex-col gap-2">
              {state.inventory.map((item) => (
                <div
                  key={item.id}
                  className="p-3.5 bg-[#201c15] border border-[#8e7446]/30 rounded flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#f3ece0]">{item.name}</span>
                    <span className="text-[11px] text-[#d6b16a] uppercase">{item.category}</span>
                  </div>
                  <p className="text-xs text-[#cbbba0]">{item.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
