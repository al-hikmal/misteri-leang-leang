import React, { useState } from 'react';
import {
  ENDING_CONTENT,
  INTRO_SCREENS,
  KNOWLEDGE_CARDS,
} from '../data/content.js';
import { KNOWLEDGE_OBJECTS, ZONES } from '../environment/leang-leang/SiteLayoutConfig.js';
import {
  PlayerProgressState,
  QuizQuestion,
  ZONE_QUIZ_PASS_THRESHOLD,
} from '../game/gameState';

/* ================= INTRO 3 LAYAR ================= */
interface IntroOverlayProps {
  onFinish: () => void;
}

export const IntroOverlay: React.FC<IntroOverlayProps> = ({ onFinish }) => {
  const [step, setStep] = useState(0);
  const current = INTRO_SCREENS[step];
  const isLast = step >= INTRO_SCREENS.length - 1;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-6"
      style={{ backgroundColor: 'rgba(14, 17, 28, 0.88)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-xl bg-stone-900 border border-amber-700/60 p-7 shadow-2xl">
        <div className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2 tabular-nums">
          Prolog &middot; {step + 1} / {INTRO_SCREENS.length}
        </div>
        <h2 className="text-2xl font-bold text-amber-50 mb-4">{current.title}</h2>
        <p className="text-base text-stone-200 leading-relaxed">{current.body}</p>

        <div className="mt-8 flex items-center justify-between">
          <button
            type="button"
            onClick={onFinish}
            className="text-sm text-stone-400 hover:text-stone-200 cursor-pointer"
          >
            Lewati Intro
          </button>
          <button
            type="button"
            onClick={() => {
              if (isLast) onFinish();
              else setStep((s) => s + 1);
            }}
            className="px-6 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
          >
            {isLast ? 'Masuk ke Taman' : 'Lanjut'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= DIALOG / KARTU FAKTA ================= */
export interface DialogData {
  kind: 'fact' | 'npc' | 'portal' | 'info';
  title: string;
  subtitle?: string;
  body: string;
  badge?: string;
  ctaLabel?: string;
  onCta?: () => void;
}

interface DialogModalProps {
  dialog: DialogData;
  onClose: () => void;
}

export const DialogModal: React.FC<DialogModalProps> = ({ dialog, onClose }) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 20, 0.78)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl bg-stone-900 border border-amber-600/70 p-6 shadow-2xl">
        {dialog.subtitle && (
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-1">
            {dialog.subtitle}
          </div>
        )}
        <h2 className="text-xl font-bold text-amber-50">{dialog.title}</h2>
        <p className="mt-3 text-sm md:text-base text-stone-200 leading-relaxed">
          {dialog.body}
        </p>

        {dialog.badge && (
          <div className="mt-4 inline-block px-3 py-1 rounded bg-emerald-950 border border-emerald-600/60 text-emerald-200 text-xs font-semibold">
            {dialog.badge}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-semibold cursor-pointer"
          >
            Tutup
          </button>
          {dialog.ctaLabel && dialog.onCta && (
            <button
              type="button"
              onClick={dialog.onCta}
              className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 text-sm font-bold cursor-pointer"
            >
              {dialog.ctaLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* ================= KUIS ZONA & TEKA-TEKI AKHIR ================= */
interface QuizModalProps {
  title: string;
  intro?: string;
  questions: QuizQuestion[];
  isFinalPuzzle?: boolean;
  passThreshold?: number;
  onComplete: (score: number) => void;
  onClose: () => void;
}

export const QuizModal: React.FC<QuizModalProps> = ({
  title,
  intro,
  questions,
  isFinalPuzzle = false,
  passThreshold = ZONE_QUIZ_PASS_THRESHOLD,
  onComplete,
  onClose,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selected, setSelected] = useState<number[]>(Array(questions.length).fill(-1));
  const [submittedScore, setSubmittedScore] = useState<number | null>(null);

  const q = questions[currentIdx];
  const allAnswered = selected.every((v) => v !== -1);

  const handleSelect = (optIdx: number) => {
    setSelected((prev) => {
      const next = [...prev];
      next[currentIdx] = optIdx;
      return next;
    });
  };

  const handleSubmit = () => {
    let score = 0;
    for (let i = 0; i < questions.length; i += 1) {
      if (selected[i] === questions[i].correctIndex) score += 1;
    }
    if (isFinalPuzzle) {
      onComplete(score);
    } else {
      setSubmittedScore(score);
      onComplete(score);
    }
  };

  if (submittedScore !== null && !isFinalPuzzle) {
    const passed = submittedScore >= passThreshold;
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(10, 12, 20, 0.84)' }}
        role="dialog"
        aria-modal="true"
      >
        <div className="w-full max-w-md rounded-xl bg-stone-900 border border-amber-600/70 p-6 shadow-2xl">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
            Hasil Ujian Zona
          </div>
          <h2 className="text-2xl font-bold text-amber-50 mt-1">
            {passed ? 'Serpihan Pesan Diterima!' : 'Belum Mencapai Batas Minimal'}
          </h2>
          <p className="mt-3 text-base text-stone-200 tabular-nums">
            Skor kamu: <span className="font-bold text-amber-300">{submittedScore}</span> dari{' '}
            {questions.length} (minimal {passThreshold} benar).
          </p>
          <p className="mt-2 text-sm text-stone-300 leading-relaxed">
            {passed
              ? 'Penghalang menuju tahap berikutnya telah terbuka. Lanjutkan penjelajahanmu!'
              : 'Kamu bisa membaca kembali kartu fakta di Jurnal [J] lalu mencoba mengulang kuis ini.'}
          </p>
          <div className="mt-6 flex justify-end gap-3">
            {!passed && (
              <button
                type="button"
                onClick={() => {
                  setSubmittedScore(null);
                  setCurrentIdx(0);
                  setSelected(Array(questions.length).fill(-1));
                }}
                className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
              >
                Ulangi Kuis
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-100 font-semibold text-sm cursor-pointer"
            >
              {passed ? 'Lanjut Menjelajah' : 'Tutup & Baca Jurnal'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 20, 0.85)' }}
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-xl rounded-xl bg-stone-900 border border-amber-600/70 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
            {title}
          </span>
          <span className="text-xs font-bold text-stone-400 tabular-nums">
            Soal {currentIdx + 1} / {questions.length}
          </span>
        </div>

        {intro && currentIdx === 0 && (
          <p className="mt-2 text-xs text-cyan-200/90 bg-cyan-950/60 border border-cyan-700/50 rounded p-2.5">
            {intro}
          </p>
        )}

        <h3 className="mt-4 text-lg font-bold text-stone-50 leading-snug">{q.question}</h3>

        <div className="mt-4 space-y-2.5">
          {q.options.map((opt, idx) => {
            const isSelected = selected[currentIdx] === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-amber-600/25 border-amber-400 text-amber-100'
                    : 'bg-stone-800/90 border-stone-700 text-stone-200 hover:bg-stone-800'
                }`}
              >
                <span className="font-bold mr-2 text-amber-400">
                  {String.fromCharCode(65 + idx)}.
                </span>
                {opt}
              </button>
            );
          })}
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="text-sm text-stone-400 hover:text-stone-200 cursor-pointer"
          >
            Batal
          </button>

          <div className="flex gap-2">
            {currentIdx > 0 && (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => i - 1)}
                className="px-4 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-semibold cursor-pointer"
              >
                Sebelumnya
              </button>
            )}
            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                disabled={selected[currentIdx] === -1}
                onClick={() => setCurrentIdx((i) => i + 1)}
                className="px-5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-stone-950 text-sm font-bold cursor-pointer"
              >
                Berikutnya
              </button>
            ) : (
              <button
                type="button"
                disabled={!allAnswered}
                onClick={handleSubmit}
                className="px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-stone-950 text-sm font-bold cursor-pointer"
              >
                {isFinalPuzzle ? 'Susun Pesan Akhir' : 'Kirim Jawaban'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ================= JURNAL PENGETAHUAN [J] ================= */
interface JournalModalProps {
  progress: PlayerProgressState;
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({ progress, onClose }) => {
  const [activeZoneId, setActiveZoneId] = useState<string>('zona_1');
  const discoveredSet = new Set(progress.discoveredKnowledge);
  const zoneObjects = KNOWLEDGE_OBJECTS.filter((k) => k.zoneId === activeZoneId);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 20, 0.85)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="journal-heading"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-xl bg-stone-900 border border-amber-700/70 p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-stone-800">
          <div>
            <h2 id="journal-heading" className="text-xl font-bold text-amber-100">
              Jurnal Arkeologi Leang-Leang
            </h2>
            <p className="text-xs text-stone-400 mt-0.5 tabular-nums">
              Tercatat {progress.discoveredKnowledge.length} dari 12 kartu fakta
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-sm font-semibold cursor-pointer"
          >
            Tutup [J]
          </button>
        </div>

        {/* Tab Zona */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
          {ZONES.map((z) => {
            const active = z.id === activeZoneId;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => setActiveZoneId(z.id)}
                className={`px-2.5 py-2 rounded-lg text-xs font-bold cursor-pointer border text-center truncate ${
                  active
                    ? 'bg-amber-600 text-stone-950 border-amber-500'
                    : 'bg-stone-800 text-stone-300 border-stone-700 hover:bg-stone-700'
                }`}
                title={`Zona ${z.number}: ${z.name}`}
              >
                Zona {z.number}: {z.name}
              </button>
            );
          })}
        </div>

        {/* Daftar Kartu Fakta Zona */}
        <div className="mt-4 space-y-3 overflow-y-auto pr-1">
          {zoneObjects.map((obj) => {
            const found = discoveredSet.has(obj.id);
            const cards = KNOWLEDGE_CARDS as Record<
              string,
              { id: string; zoneId: string; title: string; summary: string }
            >;
            const card = cards[obj.id];
            return (
              <div
                key={obj.id}
                className={`rounded-lg p-4 border ${
                  found
                    ? 'bg-stone-800/80 border-amber-700/50'
                    : 'bg-stone-950/60 border-stone-800 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-200">
                    {found ? card.title : 'Catatan Belum Ditemukan'}
                  </h3>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      found
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700/50'
                        : 'bg-stone-800 text-stone-400'
                    }`}
                  >
                    {found ? 'Tercatat' : 'Terkunci'}
                  </span>
                </div>
                <p className="mt-2 text-sm text-stone-300 leading-relaxed">
                  {found
                    ? card.summary
                    : `Jelajahi zona ini dan periksa "${obj.label}" untuk mencatat faktanya.`}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ================= MODAL JEDA [ESC] ================= */
interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onBackToMenu: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onBackToMenu,
}) => {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 20, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-heading"
    >
      <div className="w-full max-w-sm rounded-xl bg-stone-900 border border-stone-700 p-6 shadow-2xl text-center">
        <h2 id="pause-heading" className="text-2xl font-bold text-amber-100">
          Permainan Dijeda
        </h2>
        <p className="mt-1 text-xs text-stone-400">
          Progress penjelajahan tersimpan otomatis di browser.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
          >
            Lanjutkan Bermain
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-amber-200 border border-stone-600 font-semibold text-sm cursor-pointer"
          >
            Ulangi dari Awal
          </button>
          <button
            type="button"
            onClick={onBackToMenu}
            className="w-full py-2.5 rounded-lg bg-stone-950 hover:bg-stone-800 text-stone-300 border border-stone-700 font-semibold text-sm cursor-pointer"
          >
            Kembali ke Menu Utama
          </button>
        </div>
      </div>
    </div>
  );
};

/* ================= LAYAR ENDING & PELESTARIAN ================= */
interface EndingModalProps {
  progress: PlayerProgressState;
  onPlayAgain: () => void;
  onBackToMenu: () => void;
}

export const EndingModal: React.FC<EndingModalProps> = ({
  progress,
  onPlayAgain,
  onBackToMenu,
}) => {
  const zoneTotal = Object.values(progress.zoneScores).reduce((sum, v) => sum + v, 0);
  const finalScore = progress.finalPuzzleScore ?? 0;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 overflow-y-auto"
      style={{ backgroundColor: 'rgba(12, 15, 24, 0.92)' }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="ending-heading"
    >
      <div className="w-full max-w-2xl rounded-xl bg-stone-900 border border-amber-500/70 p-6 md:p-8 shadow-2xl my-auto">
        <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
          Misi Juru Arsip Selesai
        </div>
        <h2 id="ending-heading" className="mt-1 text-2xl md:text-3xl font-extrabold text-amber-50">
          {ENDING_CONTENT.title}
        </h2>

        <blockquote className="mt-4 p-4 rounded-lg bg-stone-950 border-l-4 border-amber-500 text-sm md:text-base italic text-amber-100 leading-relaxed">
          {ENDING_CONTENT.reconstructedMessage}
        </blockquote>

        {/* Ringkasan Skor & Fakta */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <div className="rounded-lg bg-stone-800 p-3 border border-stone-700">
            <div className="text-[11px] uppercase text-stone-400 font-semibold">Skor Kuis Zona</div>
            <div className="text-xl font-extrabold text-amber-200 tabular-nums mt-0.5">
              {zoneTotal} / 16
            </div>
          </div>
          <div className="rounded-lg bg-stone-800 p-3 border border-stone-700">
            <div className="text-[11px] uppercase text-stone-400 font-semibold">Teka-Teki Akhir</div>
            <div className="text-xl font-extrabold text-cyan-200 tabular-nums mt-0.5">
              {finalScore} / 5
            </div>
          </div>
          <div className="rounded-lg bg-stone-800 p-3 border border-stone-700">
            <div className="text-[11px] uppercase text-stone-400 font-semibold">Fakta Dipelajari</div>
            <div className="text-xl font-extrabold text-emerald-200 tabular-nums mt-0.5">
              {progress.discoveredKnowledge.length} / 12
            </div>
          </div>
        </div>

        {/* Pesan Pelestarian */}
        <div className="mt-5 rounded-lg bg-amber-950/40 border border-amber-700/50 p-4">
          <h3 className="text-sm font-bold text-amber-300 uppercase tracking-wide">
            {ENDING_CONTENT.preservationTitle}
          </h3>
          <ul className="mt-2 space-y-1.5 text-xs md:text-sm text-stone-200 list-disc pl-5 leading-relaxed">
            {ENDING_CONTENT.preservationPoints.map((pt, idx) => (
              <li key={idx}>{pt}</li>
            ))}
          </ul>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            className="px-5 py-2.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-sm cursor-pointer"
          >
            Menu Utama
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="px-6 py-2.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-sm cursor-pointer"
          >
            Main Lagi
          </button>
        </div>
      </div>
    </div>
  );
};
