import React from 'react';
import { DIFFICULTY_CONFIGS, type GameStateData } from '../core/GameState';
import { computeExpeditionEvaluation } from '../systems/EvaluationSystem';

interface ExpeditionSummaryModalProps {
  state: GameStateData;
  onOpenMuseum: () => void;
  onReplayVaried: () => void;
  onContinueExploring: () => void;
  onReturnTitle: () => void;
}

export const ExpeditionSummaryModal: React.FC<ExpeditionSummaryModalProps> = ({
  state,
  onOpenMuseum,
  onReplayVaried,
  onContinueExploring,
  onReturnTitle,
}) => {
  const diffCfg = DIFFICULTY_CONFIGS[state.currentDifficulty];
  const evaluation = computeExpeditionEvaluation(state);
  const mins = Math.floor(state.playTime / 60);
  const secs = Math.floor(state.playTime % 60);

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/88 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Evaluasi Akhir The Lost Archive"
        className="w-full max-w-2xl bg-[#191611] border border-[#c89b4b]/60 rounded-lg p-6 sm:p-7 max-h-[92vh] overflow-y-auto archaeo-scroll flex flex-col gap-5 shadow-2xl"
      >
        {/* Header with Evaluation Rank Crest */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#8e7446]/30 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-md bg-[#262015] border-2 border-[#e3b967] flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] tracking-widest text-[#c7bca7]">PERINGKAT</span>
              <span className="font-display text-3xl font-bold text-[#e3b967] leading-none mt-0.5">
                {evaluation.rank}
              </span>
            </div>
            <div>
              <div className="text-xs font-mono-tabular tracking-[0.16em] text-[#e3b967]">
                THE LOST ARCHIVE SELESAI · {evaluation.rankTitle.toUpperCase()}
              </div>
              <h2 className="font-display text-2xl text-[#f6efe2] mt-0.5">
                Amanah Warisan Budaya Terungkap
              </h2>
              <p className="text-xs text-[#c7bca7] mt-0.5">
                Diselesaikan pada tingkat <strong className="text-[#f3ece0]">{diffCfg.label}</strong>
                {state.archaeologistChallengeActive ? ' · Mode Tantangan Arkeolog' : ''} · Durasi{' '}
                {mins}:{secs.toString().padStart(2, '0')}
              </p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[10px] tracking-wider text-[#b5aa94]">SKOR AKHIR</div>
            <div className="text-2xl font-bold font-mono-tabular text-[#e3b967]">
              {Math.round(state.score)}
            </div>
          </div>
        </div>

        {/* True Ending Narrative Twist */}
        <p className="text-sm text-[#e3d9c6] leading-relaxed">
          Keempat Kepingan Pengetahuan—<strong className="text-[#f3ece0]">JEJAK</strong>,{' '}
          <strong className="text-[#f3ece0]">KEHIDUPAN</strong>,{' '}
          <strong className="text-[#f3ece0]">KETERAMPILAN</strong>, dan{' '}
          <strong className="text-[#f3ece0]">AMANAH</strong>—bersatu di Sanctum. Pesan sejati yang dicari
          bukanlah harta benda, melainkan panggilan menjaga warisan sejarah prasejarah Sulawesi agar tetap
          lestari bagi generasi mendatang.
        </p>

        {/* Precision & Completeness Evaluation Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 bg-[#211d16] border border-[#8e7446]/35 rounded-md flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#c7bca7]">Ketelitian Penelitian</span>
              <span className="font-mono-tabular font-semibold text-[#e3b967]">
                {evaluation.precisionScore}%
              </span>
            </div>
            <div className="w-full h-2 bg-[#14110c] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#e3b967]"
                style={{ width: `${evaluation.precisionScore}%` }}
              />
            </div>
            <span className="text-[11px] text-[#a89d86]">
              Kesalahan: {evaluation.mistakesTotal} · Petunjuk terpakai: {evaluation.hintsUsed}
            </span>
          </div>

          <div className="p-3.5 bg-[#211d16] border border-[#8e7446]/35 rounded-md flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#c7bca7]">Kelengkapan Ekspedisi</span>
              <span className="font-mono-tabular font-semibold text-[#89c98c]">
                {evaluation.completenessScore}%
              </span>
            </div>
            <div className="w-full h-2 bg-[#14110c] rounded-sm overflow-hidden">
              <div
                className="h-full bg-[#69b86c]"
                style={{ width: `${evaluation.completenessScore}%` }}
              />
            </div>
            <span className="text-[11px] text-[#a89d86]">
              Sampel: {evaluation.samplesAnalyzed}/{evaluation.samplesTotal} · Artefak:{' '}
              {evaluation.artifactsAnalyzed}/{evaluation.artifactsTotal}
            </span>
          </div>
        </div>

        {/* Detailed Endgame Checkpoints */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="p-2.5 bg-[#1d1912] border border-[#8e7446]/25 rounded">
            <div className="text-[10px] text-[#b5aa94]">KEPINGAN</div>
            <div className="text-base font-semibold font-mono-tabular text-[#e3b967] mt-0.5">
              {evaluation.fragmentsCollected}/4
            </div>
          </div>
          <div className="p-2.5 bg-[#1d1912] border border-[#8e7446]/25 rounded">
            <div className="text-[10px] text-[#b5aa94]">JALUR RAHASIA</div>
            <div className="text-base font-semibold font-mono-tabular text-[#f3ece0] mt-0.5">
              {evaluation.hiddenRoutesFound}/2
            </div>
          </div>
          <div className="p-2.5 bg-[#1d1912] border border-[#8e7446]/25 rounded">
            <div className="text-[10px] text-[#b5aa94]">MUSEUM DIGITAL</div>
            <div className="text-base font-semibold font-mono-tabular text-[#f3ece0] mt-0.5">
              {state.unlockedMuseumIds.length}/{evaluation.artifactsTotal}
            </div>
          </div>
          <div className="p-2.5 bg-[#1d1912] border border-[#8e7446]/25 rounded">
            <div className="text-[10px] text-[#b5aa94]">TANTANGAN ARKEOLOG</div>
            <div className="text-sm font-semibold text-[#89c98c] mt-1">
              {evaluation.challengeCleared ? 'Lulus' : 'Belum'}
            </div>
          </div>
        </div>

        <div className="text-xs text-[#c7bca7] bg-[#15120d] border border-[#8e7446]/25 rounded px-3.5 py-2.5 leading-relaxed">
          <strong className="text-[#e3b967]">Evaluasi Kurator:</strong> {evaluation.recommendation}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenMuseum}
            className="px-4 py-2 text-xs bg-[#2b2418] hover:bg-[#382f1f] border border-[#c89b4b]/55 text-[#e3b967] font-semibold rounded cursor-pointer"
          >
            Buka Museum Digital ({state.unlockedMuseumIds.length}/{evaluation.artifactsTotal})
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onReturnTitle}
              className="px-3.5 py-2 text-xs bg-[#262119] hover:bg-[#332c21] text-[#e7decb] rounded cursor-pointer"
            >
              Menu Utama
            </button>
            <button
              type="button"
              onClick={onContinueExploring}
              className="px-3.5 py-2 text-xs bg-[#2c2519] hover:bg-[#3a3121] border border-[#8e7446]/45 text-[#f3ece0] rounded cursor-pointer"
            >
              Lanjut Jelajah
            </button>
            <button
              type="button"
              data-start="true"
              onClick={onReplayVaried}
              className="px-4 py-2 text-xs font-semibold bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] rounded cursor-pointer"
            >
              Replay Varian Puzzle Baru
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
