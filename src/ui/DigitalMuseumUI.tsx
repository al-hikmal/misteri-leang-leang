import React, { useState } from 'react';
import { ARTIFACTS_CATALOG, type ArtifactDef, type ArtifactMotif } from '../systems/ArtifactSystem';

interface DigitalMuseumUIProps {
  unlockedMuseumIds: string[];
  discoveredHiddenRoutes: string[];
  onClose: () => void;
}

type MuseumFilter = 'all' | 'fact' | 'fiction';

const ArtifactArtwork: React.FC<{ motif: ArtifactMotif; unlocked: boolean }> = ({
  motif,
  unlocked,
}) => {
  const strokeMain = unlocked ? '#e3b967' : '#5e5546';
  const accent = unlocked ? '#c2543a' : '#4a4337';
  const calcite = unlocked ? '#dfd5c3' : '#574f42';

  return (
    <svg
      viewBox="0 0 120 84"
      className="w-full h-28 rounded border border-[#8e7446]/25 bg-[#12100c]"
      aria-hidden="true"
    >
      <line x1="12" y1="72" x2="108" y2="72" stroke="#3a3123" strokeWidth="1" />
      {motif === 'mortar' && (
        <g>
          <path
            d="M36 44 Q60 66 84 44 L80 68 L40 68 Z"
            fill="#2b251c"
            stroke={strokeMain}
            strokeWidth="1.8"
          />
          <ellipse cx="60" cy="44" rx="24" ry="7" fill="#1d1812" stroke={strokeMain} strokeWidth="1.5" />
          <ellipse cx="60" cy="44" rx="14" ry="4" fill={accent} opacity={unlocked ? 0.9 : 0.3} />
          <line x1="66" y1="44" x2="88" y2="20" stroke={calcite} strokeWidth="5" strokeLinecap="round" />
        </g>
      )}
      {motif === 'maros_point' && (
        <g>
          <polygon
            points="60,14 40,64 52,58 60,66 68,58 80,64"
            fill="#322d26"
            stroke={strokeMain}
            strokeWidth="1.8"
          />
          <path d="M48 42 L42 46 M46 50 L40 54 M72 42 L78 46 M74 50 L80 54" stroke={calcite} strokeWidth="1.4" />
        </g>
      )}
      {motif === 'fauna_relief' && (
        <g>
          <rect x="24" y="16" width="72" height="50" rx="4" fill="#282219" stroke={strokeMain} strokeWidth="1.6" />
          <path
            d="M42 48 Q56 32 74 42 Q80 46 78 54 M44 48 L40 58 M52 50 L50 58 M68 48 L66 58 M76 48 L78 58 M76 38 Q84 28 76 26"
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>
      )}
      {motif === 'speleothem' && (
        <g>
          <rect x="46" y="16" width="28" height="52" rx="4" fill="#2c271f" stroke={calcite} strokeWidth="1.7" />
          <line x1="46" y1="28" x2="74" y2="28" stroke={strokeMain} strokeWidth="1" opacity="0.7" />
          <line x1="46" y1="40" x2="74" y2="40" stroke={strokeMain} strokeWidth="1" opacity="0.7" />
          <line x1="46" y1="52" x2="74" y2="52" stroke={accent} strokeWidth="1.4" opacity="0.85" />
        </g>
      )}
      {motif === 'prism_seal' && (
        <g>
          <circle cx="60" cy="42" r="24" fill="none" stroke={strokeMain} strokeWidth="2" />
          <polygon
            points="60,22 76,42 60,62 44,42"
            fill={unlocked ? '#254a52' : '#25221c'}
            stroke={unlocked ? '#87dce8' : '#635949'}
            strokeWidth="1.8"
          />
        </g>
      )}
      {motif === 'archive_codex' && (
        <g>
          <circle cx="60" cy="42" r="24" fill="none" stroke={strokeMain} strokeWidth="1.8" />
          <circle cx="60" cy="42" r="15" fill="none" stroke={strokeMain} strokeWidth="1.4" strokeDasharray="4 3" />
          <polygon points="60,29 70,42 60,55 50,42" fill={unlocked ? '#d6a449' : '#4f4638'} />
        </g>
      )}
    </svg>
  );
};

export const DigitalMuseumUI: React.FC<DigitalMuseumUIProps> = ({
  unlockedMuseumIds,
  discoveredHiddenRoutes,
  onClose,
}) => {
  const [filter, setFilter] = useState<MuseumFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(ARTIFACTS_CATALOG[0].id);

  const visibleCatalog = ARTIFACTS_CATALOG.filter((item) => {
    if (filter === 'fact') return item.classification === 'Fakta Arkeologi Terverifikasi';
    if (filter === 'fiction') return item.classification === 'Catatan Ekspedisi (Fiksi)';
    return true;
  });

  const activeArtifact: ArtifactDef =
    visibleCatalog.find((a) => a.id === selectedId) ?? visibleCatalog[0] ?? ARTIFACTS_CATALOG[0];
  const isUnlocked = unlockedMuseumIds.includes(activeArtifact.id);

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/90 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Museum Digital Arkeologi Leang-Leang"
        className="w-full max-w-4xl bg-[#161410] border border-[#c89b4b]/50 rounded-lg p-6 max-h-[90vh] flex flex-col gap-5 shadow-2xl"
      >
        {/* Curatorial Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#8e7446]/30 pb-4">
          <div>
            <div className="text-[11px] font-mono-tabular tracking-[0.2em] text-[#d6b16a]">
              KOLEKSI KURATORIAL DIGITAL · TAMAN PRASEJARAH LEANG-LEANG
            </div>
            <h2 className="font-display text-2xl text-[#f6efe2] mt-0.5">
              Museum Digital Peradaban Karst Maros
            </h2>
            <p className="text-xs text-[#b8ac95] mt-1">
              Koleksi Terbuka: <strong className="text-[#f3ece0] font-mono-tabular">{unlockedMuseumIds.length}/{ARTIFACTS_CATALOG.length}</strong> · Jalur Rahasia Ditemukan:{' '}
              <strong className="text-[#f3ece0] font-mono-tabular">{discoveredHiddenRoutes.length}/2</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded cursor-pointer whitespace-nowrap"
          >
            Tutup Galeri
          </button>
        </div>

        {/* Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'Semua Koleksi'],
                ['fact', 'Fakta Arkeologi Terverifikasi'],
                ['fiction', 'Narasi Fiksi Ekspedisi'],
              ] as Array<[MuseumFilter, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                  filter === key
                    ? 'bg-[#c89b4b] text-[#17130d] font-semibold'
                    : 'bg-[#221e17] hover:bg-[#2d271e] text-[#d6cbb6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-[#9f937c]">
            Selesaikan Analisis Artefak [N] di lapangan untuk membuka arsip terkunci.
          </span>
        </div>

        {/* Main Curatorial Split View */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto md:overflow-hidden min-h-0 flex-1">
          {/* Accession Grid */}
          <div className="md:col-span-5 max-h-52 md:max-h-none overflow-y-auto archaeo-scroll flex flex-col gap-2 pr-1">
            {visibleCatalog.map((item) => {
              const itemUnlocked = unlockedMuseumIds.includes(item.id);
              const selected = activeArtifact.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`p-3 rounded-md border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#282218] border-[#d6b16a]'
                      : 'bg-[#1c1913] hover:bg-[#242018] border-[#8e7446]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className="text-[#d6b16a]">{item.accessionCode}</span>
                    <span className={itemUnlocked ? 'text-[#89c98c]' : 'text-[#8d826e]'}>
                      {itemUnlocked ? 'Terkurasi' : 'Belum Dianalisis'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#f3ece0] mt-0.5">
                    {itemUnlocked ? item.title : 'Artefak Belum Terverifikasi'}
                  </div>
                  <div className="text-[11px] text-[#a89d86] mt-0.5">
                    Level {item.levelId} · {item.classification}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Curatorial Detail Card */}
          <div className="md:col-span-7 overflow-y-auto archaeo-scroll bg-[#1c1913] border border-[#8e7446]/35 rounded-md p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#8e7446]/25 pb-2.5">
              <span className="text-xs font-mono-tabular text-[#d6b16a]">
                {activeArtifact.accessionCode} · LEVEL {activeArtifact.levelId}
              </span>
              <span className="text-[11px] text-[#c7bca7]">
                {activeArtifact.classification}
              </span>
            </div>

            <ArtifactArtwork motif={activeArtifact.motif} unlocked={isUnlocked} />

            {isUnlocked ? (
              <>
                <div>
                  <h3 className="font-display text-xl text-[#f6efe2]">{activeArtifact.title}</h3>
                  <p className="text-xs text-[#cfc4ae] mt-1 leading-relaxed">
                    {activeArtifact.museumCuratorialNote}
                  </p>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-b border-[#8e7446]/25 py-3 text-xs">
                  <div>
                    <dt className="text-[10px] tracking-wider text-[#9f937c]">PERIODE / ERA</dt>
                    <dd className="text-[#f3ece0] mt-0.5">{activeArtifact.era}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] tracking-wider text-[#9f937c]">MATERIAL UTAMA</dt>
                    <dd className="text-[#f3ece0] mt-0.5">{activeArtifact.material}</dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] tracking-wider text-[#9f937c]">PROVENANS LOKASI</dt>
                    <dd className="text-[#f3ece0] mt-0.5">{activeArtifact.provenance}</dd>
                  </div>
                </dl>

                <div className="text-xs text-[#dfd5c3] leading-relaxed">
                  <strong className="text-[#e3b967]">Konteks Arkeologis:</strong>{' '}
                  {activeArtifact.archaeologicalContext}
                </div>
              </>
            ) : (
              <div className="p-4 rounded bg-[#15120d] border border-[#8e7446]/25 text-xs text-[#b8ac95] leading-relaxed">
                <strong className="text-[#e3b967] block mb-1">Arsip Belum Dibuka</strong>
                Temukan artefak ini pada Level {activeArtifact.levelId} ({activeArtifact.provenance}), catat
                observasinya, lalu selesaikan verifikasi Material, Periode, dan Fakta/Fiksi di Panel Riset [N]
                tab Analisis Artefak.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
