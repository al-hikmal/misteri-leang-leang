import React, { useState } from 'react';
import { GAME_SUBTITLE, GAME_TITLE, HOW_TO_PLAY } from '../data/content.js';

interface TitleOverlayProps {
  hasSave: boolean;
  onStartNew: () => void;
  onContinue: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  hasSave,
  onStartNew,
  onContinue,
}) => {
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-8 md:p-14 pointer-events-none">
      {/* Lapisan gradien halus di sisi kiri agar teks kontras terhadap langit senja tanpa blur */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(20, 23, 36, 0.88) 0%, rgba(20, 23, 36, 0.56) 44%, rgba(20, 23, 36, 0.08) 100%)',
        }}
      />

      <div className="relative z-10 max-w-xl my-auto pointer-events-auto">
        {/* Emblem SVG kustom: siluet tebing karst & motif cap tangan prasejarah */}
        <div className="mb-5">
          <svg
            viewBox="0 0 120 72"
            className="w-28 h-16"
            aria-hidden="true"
          >
            <path
              d="M6 66 L26 22 L42 40 L58 10 L78 38 L94 24 L114 66 Z"
              fill="#3b3632"
              stroke="#d98a5f"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="58" cy="44" r="14" fill="#8f3622" opacity="0.92" />
            <path
              d="M52 50 L52 38 M56 49 L56 34 M60 49 L60 35 M64 50 L64 38 M49 46 L52 44"
              stroke="#f5e6d3"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <h1
          className="text-4xl md:text-5xl font-extrabold tracking-tight text-amber-50 leading-tight"
          style={{ textShadow: '0 3px 16px rgba(0, 0, 0, 0.7)' }}
        >
          {GAME_TITLE}
        </h1>
        <p
          className="mt-2 text-lg md:text-xl font-medium text-amber-200/90"
          style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.7)' }}
        >
          {GAME_SUBTITLE}
        </p>
        <p className="mt-4 text-sm md:text-base text-stone-300 leading-relaxed max-w-md">
          Jelajahi Taman Arkeologi Leang-Leang di Maros, Sulawesi Selatan. Temukan jejak lukisan
          prasejarah dan satukan kembali 4 Serpihan Pesan leluhur.
        </p>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <button
            type="button"
            data-start="true"
            onClick={onStartNew}
            className="px-7 py-3.5 rounded-lg bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-stone-950 font-bold text-base tracking-wide shadow-lg cursor-pointer transition-colors"
          >
            Mulai
          </button>

          {hasSave && (
            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-3.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-100 border border-amber-500/50 font-semibold text-base cursor-pointer transition-colors"
            >
              Lanjutkan
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowHowToPlay(true)}
            className="px-5 py-3.5 rounded-lg bg-stone-900/90 hover:bg-stone-800 text-stone-200 border border-stone-600 font-medium text-base cursor-pointer transition-colors"
          >
            Cara Bermain
          </button>
        </div>
      </div>

      {/* Baris petunjuk kontrol datar di tepi bawah */}
      <div className="relative z-10 text-xs md:text-sm text-stone-300/90 tracking-wide">
        WASD / Panah Gerak &middot; Seret Mouse Kamera &middot; E Interaksi &middot; J Jurnal &middot; Esc Jeda
      </div>

      {/* Modal Cara Bermain */}
      {showHowToPlay && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-auto"
          style={{ backgroundColor: 'rgba(12, 14, 22, 0.82)' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="howto-heading"
        >
          <div className="w-full max-w-lg rounded-xl bg-stone-900 border border-amber-700/60 p-6 shadow-2xl">
            <h2 id="howto-heading" className="text-xl font-bold text-amber-200 mb-4">
              Cara Bermain
            </h2>
            <ul className="space-y-2.5 text-sm text-stone-200 leading-relaxed list-disc pl-5">
              {HOW_TO_PLAY.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHowToPlay(false)}
                className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
