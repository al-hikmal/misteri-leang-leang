import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DIFFICULTY_CONFIGS, type GameStateData } from '../core/GameState';
import type { HintResponse } from '../systems/HintSystem';
import {
  buildPuzzleForDifficulty,
  evaluatePuzzleStage,
  type PuzzleStageDef,
} from '../systems/PuzzleEngine';
import { getGateQuiz } from '../data/gateQuizzes';
import { FYI_BY_ID } from '../data/fyiData';

interface PuzzleModalProps {
  puzzleId: string;
  state: GameStateData;
  onUseHint: (stageIndex: number) => HintResponse;
  onRecordMistake: () => void;
  onComplete: (puzzleId: string, mistakesInRun: number) => void;
  onClose: () => void;
}

const LegacyPuzzleModal: React.FC<PuzzleModalProps> = ({
  puzzleId,
  state,
  onUseHint,
  onRecordMistake,
  onComplete,
  onClose,
}) => {
  const variantIndex = state.replayVariants?.[state.currentLevel] ?? 0;
  const puzzle = useMemo(
    () => buildPuzzleForDifficulty(puzzleId, state.currentDifficulty, variantIndex),
    [puzzleId, state.currentDifficulty, variantIndex],
  );
  const diffCfg = DIFFICULTY_CONFIGS[state.currentDifficulty];
  const isCryptic = state.currentDifficulty === 'nightmare';

  const [stageIndex, setStageIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [sequencePicks, setSequencePicks] = useState<string[]>([]);
  const [matchingPicks, setMatchingPicks] = useState<string[]>([]);
  const [deductionPick, setDeductionPick] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [activeHint, setActiveHint] = useState<string | null>(null);

  const stage: PuzzleStageDef = puzzle.stages[Math.min(stageIndex, puzzle.stages.length - 1)];

  const resetInputs = () => {
    setSequencePicks([]);
    setMatchingPicks([]);
    setDeductionPick('');
  };

  const getOptionLabel = (optId: string): string => {
    const found = stage.options.find((o) => o.id === optId);
    if (!found) return optId;
    return isCryptic && found.crypticLabel ? found.crypticLabel : found.label;
  };

  const handleToggleSequenceOption = (optId: string) => {
    setFeedback(null);
    if (sequencePicks.includes(optId)) {
      setSequencePicks((prev) => prev.filter((id) => id !== optId));
      return;
    }
    if (sequencePicks.length >= stage.expectedSolution.length) return;
    setSequencePicks((prev) => [...prev, optId]);
  };

  const handleSelectMatching = (rowIdx: number, optId: string) => {
    setFeedback(null);
    setMatchingPicks((prev) => {
      const next = [...prev];
      const count = stage.leftPrompts?.length ?? stage.expectedSolution.length;
      while (next.length < count) next.push('');
      next[rowIdx] = optId;
      return next;
    });
  };

  const handleSubmitStage = () => {
    const submitted =
      stage.kind === 'deduction'
        ? deductionPick
          ? [deductionPick]
          : []
        : stage.kind === 'sequence'
          ? sequencePicks
          : matchingPicks;

    const result = evaluatePuzzleStage(stage, submitted);
    if (result.solved) {
      if (stageIndex + 1 >= puzzle.stages.length) {
        onComplete(puzzle.id, mistakes);
      } else {
        setStageIndex((idx) => idx + 1);
        resetInputs();
        setActiveHint(null);
        setFeedback({ ok: true, text: `Tahap ${stageIndex + 1} terpecahkan! Lanjut ke tahap berikutnya.` });
      }
      return;
    }

    onRecordMistake();
    const nextMistakes = mistakes + 1;

    if (puzzle.maxMistakes < 90 && nextMistakes >= puzzle.maxMistakes) {
      setMistakes(0);
      resetInputs();
      if (state.currentDifficulty === 'hard') {
        setFeedback({
          ok: false,
          text: `${result.feedback} Batas kesalahan tahap tercapai — susunan tahap ini direset.`,
        });
      } else {
        setStageIndex(0);
        setActiveHint(null);
        setFeedback({
          ok: false,
          text: `${result.feedback} Batas kesalahan mode ${diffCfg.label} terlampaui — puzzle kembali ke Tahap I!`,
        });
      }
      return;
    }

    setMistakes(nextMistakes);
    setFeedback({ ok: false, text: result.feedback });
  };

  const handleHintClick = useCallback(() => {
    if (diffCfg.hintsAvailable <= 0 || state.hintsRemaining <= 0) return;
    const res = onUseHint(stageIndex);
    setActiveHint(res.message);
  }, [diffCfg.hintsAvailable, state.hintsRemaining, onUseHint, stageIndex]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'KeyH') {
        e.preventDefault();
        handleHintClick();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleHintClick]);

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/88 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={puzzle.title}
        className="w-full max-w-2xl bg-[#181510] border border-[#c89b4b]/55 rounded-lg p-6 max-h-[90vh] flex flex-col gap-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#8e7446]/30 pb-3">
          <div>
            <div className="text-[11px] font-mono-tabular tracking-[0.14em] text-[#d6b16a]">
              {diffCfg.label.toUpperCase()} · TAHAP {stageIndex + 1} / {puzzle.stages.length}
            </div>
            <h2 className="font-display text-xl text-[#f6efe2] mt-0.5">{puzzle.title}</h2>
            <p className="text-xs text-[#b5aa94] mt-0.5">{puzzle.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2.5 py-1 rounded bg-[#231e16] border border-[#8e7446]/35 text-xs font-mono-tabular text-[#e3d9c6]">
              {puzzle.maxMistakes >= 90
                ? `Kesalahan: ${mistakes}`
                : `Kesalahan: ${mistakes}/${puzzle.maxMistakes}`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs bg-[#2a241b] hover:bg-[#383024] text-[#f3ece0] rounded cursor-pointer"
            >
              Tutup [Esc]
            </button>
          </div>
        </div>

        {/* Stage Progress Bar */}
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${puzzle.stages.length}, minmax(0, 1fr))` }}>
          {puzzle.stages.map((s, idx) => (
            <div
              key={s.id}
              className={`h-1.5 rounded-sm ${
                idx < stageIndex
                  ? 'bg-[#69b86c]'
                  : idx === stageIndex
                    ? 'bg-[#d6b16a]'
                    : 'bg-[#2a241b]'
              }`}
            />
          ))}
        </div>

        {/* Stage Body */}
        <div className="overflow-y-auto archaeo-scroll flex flex-col gap-4 pr-1">
          <div>
            <h3 className="text-sm font-semibold text-[#e3b967]">{stage.title}</h3>
            <p className="text-sm text-[#e8dfd0] mt-1 leading-relaxed">
              {isCryptic && stage.crypticPrompt ? stage.crypticPrompt : stage.prompt}
            </p>
          </div>

          {/* SEQUENCE PUZZLE */}
          {stage.kind === 'sequence' && (
            <div className="flex flex-col gap-3">
              <div className="p-3 bg-[#1f1b14] border border-[#8e7446]/35 rounded-md">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-[#c7bca7]">
                    Urutan Dipilih ({sequencePicks.length}/{stage.expectedSolution.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSequencePicks([])}
                    className="text-xs text-[#d6b16a] hover:underline cursor-pointer"
                  >
                    Bersihkan Urutan
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Array.from({ length: stage.expectedSolution.length }).map((_, slotIdx) => {
                    const pickedId = sequencePicks[slotIdx];
                    return (
                      <div
                        key={slotIdx}
                        className="px-3 py-2 rounded border border-[#8e7446]/30 bg-[#15120d] text-xs text-[#f3ece0] flex items-center gap-2"
                      >
                        <span className="font-mono-tabular text-[#d6b16a] font-semibold">#{slotIdx + 1}</span>
                        <span className={pickedId ? 'text-[#f3ece0]' : 'text-[#7f7564]'}>
                          {pickedId ? getOptionLabel(pickedId) : 'Pilih elemen di bawah...'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {stage.options.map((opt) => {
                  const chosenPos = sequencePicks.indexOf(opt.id);
                  const isSelected = chosenPos !== -1;
                  const labelText = isCryptic && opt.crypticLabel ? opt.crypticLabel : opt.label;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleToggleSequenceOption(opt.id)}
                      className={`p-3 rounded-md border text-left text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-[#312819] border-[#d6b16a] text-[#f6efe2]'
                          : 'bg-[#211d16] hover:bg-[#2a241b] border-[#8e7446]/30 text-[#d8ceb8]'
                      }`}
                    >
                      <span>{labelText}</span>
                      {isSelected && (
                        <span className="px-2 py-0.5 rounded bg-[#c89b4b] text-[#17130d] font-mono-tabular font-bold">
                          #{chosenPos + 1}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MATCHING PUZZLE */}
          {stage.kind === 'matching' && (
            <div className="flex flex-col gap-3">
              {(stage.leftPrompts ?? []).map((promptLabel, rowIdx) => {
                const selectedOptId = matchingPicks[rowIdx] ?? '';
                return (
                  <div
                    key={promptLabel}
                    className="p-3 bg-[#1f1b14] border border-[#8e7446]/30 rounded-md flex flex-col gap-2"
                  >
                    <div className="text-xs font-semibold text-[#e3b967]">
                      {rowIdx + 1}. {promptLabel}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {stage.options.map((opt) => {
                        const active = selectedOptId === opt.id;
                        const optLabel = isCryptic && opt.crypticLabel ? opt.crypticLabel : opt.label;
                        return (
                          <button
                            key={`${rowIdx}_${opt.id}`}
                            type="button"
                            onClick={() => handleSelectMatching(rowIdx, opt.id)}
                            className={`px-3 py-1.5 rounded border text-xs cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#c89b4b] text-[#17130d] border-[#e3b967] font-semibold'
                                : 'bg-[#17140f] hover:bg-[#272219] text-[#dcd2be] border-[#8e7446]/30'
                            }`}
                          >
                            {optLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* DEDUCTION PUZZLE */}
          {stage.kind === 'deduction' && (
            <div className="flex flex-col gap-2">
              {stage.options.map((opt) => {
                const active = deductionPick === opt.id;
                const optLabel = isCryptic && opt.crypticLabel ? opt.crypticLabel : opt.label;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setDeductionPick(opt.id);
                    }}
                    className={`p-3.5 rounded-md border text-left text-xs leading-relaxed transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2f2718] border-[#d6b16a] text-[#f6efe2] font-medium'
                        : 'bg-[#211d16] hover:bg-[#2a241b] border-[#8e7446]/30 text-[#d8ceb8]'
                    }`}
                  >
                    {optLabel}
                  </button>
                );
              })}
            </div>
          )}

          {/* Active Context Hint Box */}
          {activeHint && (
            <div className="p-3 rounded-md bg-[#232014] border border-[#d6b16a]/50 text-xs text-[#f0ddb4]">
              <strong className="text-[#e3b967]">Petunjuk Lapangan:</strong> {activeHint}
            </div>
          )}

          {/* Stage Feedback Banner */}
          {feedback && (
            <div
              className={`p-3 rounded-md border text-xs ${
                feedback.ok
                  ? 'bg-[#19261b] border-[#69b86c]/55 text-[#cbe9cd]'
                  : 'bg-[#2b1713] border-[#c2543a]/60 text-[#f1c4b8]'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#8e7446]/30">
          <button
            type="button"
            disabled={diffCfg.hintsAvailable <= 0 || state.hintsRemaining <= 0}
            onClick={handleHintClick}
            className={`px-3.5 py-2 rounded border text-xs whitespace-nowrap ${
              diffCfg.hintsAvailable <= 0 || state.hintsRemaining <= 0
                ? 'bg-[#1f1b15] border-[#5f523b]/30 text-[#7d725f] cursor-not-allowed'
                : 'bg-[#242017] hover:bg-[#312b1e] border-[#a88243]/50 text-[#e3b967] cursor-pointer'
            }`}
          >
            {diffCfg.hintsAvailable <= 0
              ? 'Petunjuk Terkunci (Hardcore)'
              : `Petunjuk [H] (${state.hintsRemaining})`}
          </button>

          <button
            type="button"
            onClick={handleSubmitStage}
            data-testid="puzzle-submit-stage"
            className="px-5 py-2 rounded bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {stageIndex + 1 >= puzzle.stages.length ? 'Verifikasi & Selesaikan Puzzle' : 'Verifikasi Tahap'}
          </button>
        </div>
      </div>
    </div>
  );
};

const GateQuizModal: React.FC<PuzzleModalProps & { quizId: string }> = ({
  quizId, state, onRecordMistake, onComplete, onClose,
}) => {
  const quiz = getGateQuiz(quizId)!;
  const [questionIndex, setQuestionIndex] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [selected, setSelected] = useState('');
  const [showFyi, setShowFyi] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const question = quiz.questions[questionIndex];
  const card = FYI_BY_ID.get(question.fyiId)!;

  const submit = () => {
    if (!selected) {
      setFeedback({ ok: false, text: 'Pilih jawaban terlebih dahulu.' });
      return;
    }
    if (selected !== question.correctOptionId) {
      onRecordMistake();
      setMistakes((value) => value + 1);
      setFeedback({ ok: false, text: 'Belum tepat. Baca kembali Kartu FYI yang menjadi dasar soal ini.' });
      return;
    }
    setFeedback({ ok: true, text: question.explanation });
    if (questionIndex === quiz.questions.length - 1) {
      onComplete(quiz.id, mistakes);
      return;
    }
    window.setTimeout(() => {
      setQuestionIndex((value) => value + 1);
      setSelected('');
      setShowFyi(false);
      setFeedback(null);
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-auto bg-[#0c0b09]/90 flex items-center justify-center p-4">
      <section role="dialog" aria-modal="true" aria-label={quiz.title} className="w-full max-w-2xl bg-[#181510] border border-[#c89b4b]/55 rounded-lg p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#8e7446]/30 pb-3">
          <div>
            <div className="text-[11px] tracking-widest text-[#d6b16a]">VERIFIKASI · {questionIndex + 1}/{quiz.questions.length} · BENAR {questionIndex}/{quiz.questions.length}</div>
            <h2 className="font-display text-xl text-[#f6efe2] mt-1">{quiz.title}</h2>
            <p className="text-xs text-[#b5aa94] mt-1">{quiz.subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs bg-[#2a241b] text-[#f3ece0] rounded">Tutup [Esc]</button>
        </div>
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-[#e3b967]">{question.prompt}</h3>
          <div className="grid gap-2 mt-3">
            {question.options.map((option) => (
              <button key={option.id} type="button" onClick={() => setSelected(option.id)} className={`p-3 rounded border text-left text-sm ${selected === option.id ? 'bg-[#392e1d] border-[#d6b16a] text-white' : 'bg-[#211d16] border-[#8e7446]/30 text-[#d8ceb8]'}`}>{option.label}</button>
            ))}
          </div>
          <button type="button" onClick={() => setShowFyi((value) => !value)} className="mt-4 text-xs text-[#e3b967] underline">{showFyi ? 'Sembunyikan' : 'Baca ulang'} Kartu FYI: {card.title}</button>
          {showFyi && <div className="mt-2 p-3 rounded border border-[#8e7446]/30 bg-[#211d16]"><p className="text-xs text-[#e8dfd0]">{card.summary}</p><p className="text-[11px] text-[#d6b16a] mt-2">{card.quizHint}</p></div>}
          {feedback && <p className={`mt-3 text-xs ${feedback.ok ? 'text-[#89c98c]' : 'text-[#e7a18c]'}`}>{feedback.text}</p>}
        </div>
        <div className="flex items-center justify-between mt-5">
          <span className="text-[11px] text-[#a89d86]">Kesalahan sesi: {mistakes}</span>
          <button type="button" onClick={submit} className="px-5 py-2 bg-[#c89b4b] hover:bg-[#d8ac5c] text-xs font-semibold text-[#17130d] rounded">{questionIndex === quiz.questions.length - 1 ? 'Verifikasi laporan' : 'Periksa jawaban'}</button>
        </div>
      </section>
    </div>
  );
};

export const PuzzleModal: React.FC<PuzzleModalProps> = (props) => {
  return getGateQuiz(props.puzzleId)
    ? <GateQuizModal {...props} quizId={props.puzzleId} />
    : <LegacyPuzzleModal {...props} />;
};
