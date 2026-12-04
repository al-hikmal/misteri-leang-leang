import { type GameStateData } from '../core/GameState';
import { ARTIFACTS_CATALOG } from './ArtifactSystem';
import { RESEARCH_SAMPLES } from './ResearchSystem';

export type EvaluationRank = 'S' | 'A' | 'B' | 'C';

export interface ExpeditionEvaluation {
  precisionScore: number; // 0..100
  completenessScore: number; // 0..100
  overallScore: number; // 0..100
  rank: EvaluationRank;
  rankTitle: string;
  mistakesTotal: number;
  hintsUsed: number;
  samplesAnalyzed: number;
  samplesTotal: number;
  artifactsAnalyzed: number;
  artifactsTotal: number;
  fragmentsCollected: number;
  hiddenRoutesFound: number;
  challengeCleared: boolean;
  recommendation: string;
}

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function computeExpeditionEvaluation(state: GameStateData): ExpeditionEvaluation {
  const totalMistakes = state.puzzleMistakesTotal + state.researchMistakesTotal;
  const mistakePenaltyWeight = state.archaeologistChallengeActive ? 6 : 4;
  const hintPenaltyWeight = 4;

  const rawPrecision = 100 - totalMistakes * mistakePenaltyWeight - state.hintsUsed * hintPenaltyWeight;
  const precisionFloor = state.solvedPuzzleIds.length > 0 ? 15 : 0;
  const precisionScore = clampPct(Math.max(precisionFloor, rawPrecision));

  const samplesTotal = RESEARCH_SAMPLES.length;
  const artifactsTotal = ARTIFACTS_CATALOG.length;

  const sampleRatio = Math.min(1, state.analyzedSampleIds.length / Math.max(1, samplesTotal - 2));
  const artifactRatio = Math.min(1, state.analyzedArtifactIds.length / Math.max(1, artifactsTotal - 1));
  const fragmentRatio = Math.min(1, state.collectedFragments.length / 4);
  const researchScanRatio = Math.min(1, state.collectedResearchItems.length / 10);
  const hiddenRouteBonus = Math.min(1, state.discoveredHiddenRoutes.length / 2) * 12;

  const rawCompleteness =
    researchScanRatio * 18 +
    sampleRatio * 24 +
    artifactRatio * 26 +
    fragmentRatio * 20 +
    hiddenRouteBonus;

  const completenessScore = clampPct(rawCompleteness);
  const challengeBonus = state.archaeologistChallengeCompleted ? 4 : 0;
  const overallScore = clampPct(precisionScore * 0.48 + completenessScore * 0.52 + challengeBonus);

  let rank: EvaluationRank = 'C';
  let rankTitle = 'Penjelajah Pemula';
  if (overallScore >= 90 && precisionScore >= 85 && completenessScore >= 85) {
    rank = 'S';
    rankTitle = 'Kurator Agung Nusantara';
  } else if (overallScore >= 78 && precisionScore >= 70) {
    rank = 'A';
    rankTitle = 'Arkeolog Lapangan Utama';
  } else if (overallScore >= 60) {
    rank = 'B';
    rankTitle = 'Peneliti Karst Terampil';
  }

  let recommendation = 'Pertahankan ketelitian dokumentasi non-destruktif pada seluruh situs.';
  if (state.discoveredHiddenRoutes.length === 0) {
    recommendation =
      'Telusuri Jalur Rahasia di celah barat Lembah Karst atau The Lost Archive dengan Senter [F] untuk melengkapi arsip.';
  } else if (state.analyzedArtifactIds.length < artifactsTotal) {
    recommendation =
      'Selesaikan Analisis Artefak yang tersisa di Panel Riset [N] agar seluruh koleksi Museum Digital terbuka.';
  } else if (precisionScore < 85) {
    recommendation =
      'Ulangi bab dengan variasi puzzle baru dan hindari kesalahan hipotesis serta pemakaian petunjuk untuk meraih Peringkat S.';
  } else if (!state.archaeologistChallengeCompleted) {
    recommendation =
      'Coba Tantangan Arkeolog di Monumen Utara The Lost Archive atau lewat Pilih Level untuk gelar Juara Arkeolog.';
  }

  return {
    precisionScore,
    completenessScore,
    overallScore,
    rank,
    rankTitle,
    mistakesTotal: totalMistakes,
    hintsUsed: state.hintsUsed,
    samplesAnalyzed: state.analyzedSampleIds.length,
    samplesTotal,
    artifactsAnalyzed: state.analyzedArtifactIds.length,
    artifactsTotal,
    fragmentsCollected: state.collectedFragments.length,
    hiddenRoutesFound: state.discoveredHiddenRoutes.length,
    challengeCleared: state.archaeologistChallengeCompleted,
    recommendation,
  };
}
