import { getDifficultyConfig, type GameStateData, type QuestObjective } from '../core/GameState';
import { getRequiredAnalysisTarget } from './ResearchSystem';
import { getStoryObjectives } from './StoryProgression';

export interface ObjectiveValidationResult {
  valid: boolean;
  missingReasons: string[];
}

export function countLevel1BoardsDone(state: GameStateData): number {
  void state;
  return 0;
}

export function countLevel1AnalysesDone(state: GameStateData): number {
  return state.analyzedSampleIds.filter((id) => id.startsWith('sample_l1_')).length;
}

export function countLevel2StationsDone(state: GameStateData): number {
  return [
    'l2_station_1',
    'l2_station_2',
    'l2_station_3',
    'l2_station_4',
    'l2_station_5',
  ].filter((id) => state.collectedResearchItems.includes(id)).length;
}

export function countLevel2AnalysesDone(state: GameStateData): number {
  return state.analyzedSampleIds.filter((id) => id.startsWith('sample_l2_')).length;
}

export function countLevel3StationsDone(state: GameStateData): number {
  return ['l3_station_speleothem', 'l3_station_toalean', 'l3_station_hidden'].filter((id) =>
    state.collectedResearchItems.includes(id),
  ).length;
}

export function countLevel3AnalysesDone(state: GameStateData): number {
  return state.analyzedSampleIds.filter((id) => id.startsWith('sample_l3_')).length;
}

export function countLevel3ArtifactsAnalyzed(state: GameStateData): number {
  return ['art_ochre_mortar', 'art_speleothem_core', 'art_archive_codex', 'art_hidden_prism_seal'].filter((id) =>
    state.analyzedArtifactIds.includes(id),
  ).length;
}

/**
 * Validates strict prerequisites before allowing puzzle triggers or level transitions.
 */
export function validateObjectivePrerequisites(
  state: GameStateData,
  targetId:
    | 'puzzle_l0_desk_cipher'
    | 'l0_depart_door'
    | 'puzzle_l1_gate_seal'
    | 'l1_gate_pass'
    | 'puzzle_l2_karst_synthesis'
    | 'puzzle_l3_lost_archive'
    | 'puzzle_l3_challenge_trial',
): ObjectiveValidationResult {
  const cfg = getDifficultyConfig(state.currentDifficulty);
  const missing: string[] = [];

  if (targetId === 'puzzle_l0_desk_cipher') {
    if (!state.collectedResearchItems.includes('l0_journal')) {
      missing.push('Periksa Jurnal Penelitian Lama (1987) di atas meja.');
    }
    if (!state.collectedResearchItems.includes('l0_photo_map')) {
      missing.push('Amati Foto Arsip & Peta Awal di meja studi.');
    }
    if (state.analyzedSampleIds.filter((id) => id.startsWith('sample_l0_')).length < 1) {
      missing.push('Verifikasi minimal 1 sampel di Panel Riset [N].');
    }
  } else if (targetId === 'l0_depart_door') {
    if (!state.solvedPuzzleIds.includes('puzzle_l0_desk_cipher')) {
      missing.push('Pecahkan Peti Sandi Meja Penelitian untuk mengambil Surat Izin Lapangan.');
    }
  } else if (targetId === 'puzzle_l1_gate_seal') {
    const boardsDone = countLevel1BoardsDone(state);
    if (boardsDone < cfg.requiredLevel1Boards) {
      missing.push(
        `Pelajari minimal ${cfg.requiredLevel1Boards} Papan Informasi (${boardsDone}/${cfg.requiredLevel1Boards} selesai).`,
      );
    }
    if (!state.collectedResearchItems.includes('l1_dark_carving')) {
      missing.push('Nyalakan Senter [F] dan pindai Inskripsi Ceruk Gelap di sisi barat tebing.');
    }
    if (!state.hasMap) {
      missing.push('Ambil Peta Penelitian Maros-Pangkep di Pos Penjaga.');
    }
    const l1Analyses = countLevel1AnalysesDone(state);
    if (l1Analyses < cfg.requiredLevel1Analyses) {
      missing.push(
        `Analisis minimal ${cfg.requiredLevel1Analyses} sampel Level 1 di Panel Riset [N] (${l1Analyses}/${cfg.requiredLevel1Analyses}).`,
      );
    }
  } else if (targetId === 'l1_gate_pass') {
    if (!state.hasMap) {
      missing.push('Ambil Peta Penelitian di Pos Penjaga.');
    }
    if (!state.solvedPuzzleIds.includes('puzzle_l1_gate_seal')) {
      missing.push('Selesaikan teka-teki Prasasti Segel Gerbang di sebelah gerbang.');
    }
  } else if (targetId === 'puzzle_l2_karst_synthesis') {
    const stationsDone = countLevel2StationsDone(state);
    if (stationsDone < cfg.requiredLevel2Stations) {
      missing.push(
        `Pindai minimal ${cfg.requiredLevel2Stations} Titik Penelitian Lembah (${stationsDone}/${cfg.requiredLevel2Stations} selesai).`,
      );
    }
    if (
      (state.currentDifficulty === 'nightmare' || state.currentDifficulty === 'hardcore') &&
      !state.collectedResearchItems.includes('l2_station_3')
    ) {
      missing.push('Nyalakan Senter [F] dan dokumentasikan Ceruk Oker Gelap (Titik III).');
    }
    const l2Analyses = countLevel2AnalysesDone(state);
    if (l2Analyses < cfg.requiredLevel2Analyses) {
      missing.push(
        `Verifikasi minimal ${cfg.requiredLevel2Analyses} sampel Lembah Karst di Panel Riset [N] (${l2Analyses}/${cfg.requiredLevel2Analyses}).`,
      );
    }
  } else if (targetId === 'puzzle_l3_lost_archive') {
    const l3Stations = countLevel3StationsDone(state);
    const reqStations = state.archaeologistChallengeActive
      ? Math.max(2, cfg.requiredLevel3Stations)
      : cfg.requiredLevel3Stations;
    if (l3Stations < reqStations) {
      missing.push(
        `Pindai minimal ${reqStations} Stasiun Riset The Lost Archive (${l3Stations}/${reqStations} selesai).`,
      );
    }
    const l3Analyses = countLevel3AnalysesDone(state);
    if (l3Analyses < cfg.requiredLevel3Analyses) {
      missing.push(
        `Verifikasi minimal ${cfg.requiredLevel3Analyses} sampel Sanctum di Panel Riset [N] (${l3Analyses}/${cfg.requiredLevel3Analyses}).`,
      );
    }
    const l3Artifacts = countLevel3ArtifactsAnalyzed(state);
    const reqArtifacts = state.archaeologistChallengeActive
      ? Math.max(2, cfg.requiredLevel3Artifacts)
      : cfg.requiredLevel3Artifacts;
    if (l3Artifacts < reqArtifacts) {
      missing.push(
        `Selesaikan Analisis Artefak untuk ${reqArtifacts} artefak di Panel Riset [N] (${l3Artifacts}/${reqArtifacts} selesai).`,
      );
    }
  } else if (targetId === 'puzzle_l3_challenge_trial') {
    if (state.analyzedArtifactIds.length < 2) {
      missing.push(
        `Tantangan Arkeolog mensyaratkan minimal 2 artefak teranalisis di Panel Riset [N] (${state.analyzedArtifactIds.length}/2).`,
      );
    }
  }

  return {
    valid: missing.length === 0,
    missingReasons: missing,
  };
}

export function getActiveLevelQuests(state: GameStateData): QuestObjective[] {
  return getStoryObjectives(state).map(({ id, title }) => ({ id, levelId: state.currentLevel, title, completed: false }));
}

export function getPrimaryObjectiveLabel(state: GameStateData): string {
  const quests = getActiveLevelQuests(state);
  const next = quests.find((q) => !q.completed);
  return next ? next.title : 'Semua petunjuk di babak ini telah dirangkai. Temukan jalan berikutnya.';
}
