import { getDifficultyConfig, type GameStateData, type QuestObjective } from '../core/GameState';
import { getRequiredAnalysisTarget } from './ResearchSystem';

export interface ObjectiveValidationResult {
  valid: boolean;
  missingReasons: string[];
}

export function countLevel1BoardsDone(state: GameStateData): number {
  return ['l1_board_welcome', 'l1_board_rockart', 'l1_board_karst'].filter((id) =>
    state.collectedResearchItems.includes(id),
  ).length;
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
  const cfg = getDifficultyConfig(state.currentDifficulty);
  const done = new Set(state.completedQuests);

  if (state.currentLevel === 0) {
    const l0Analyzed = state.analyzedSampleIds.filter((id) => id.startsWith('sample_l0_')).length;
    return [
      {
        id: 'l0_inspect_journal',
        levelId: 0,
        title: 'Periksa Jurnal Penelitian Lama (1987) di atas meja studi',
        completed: state.collectedResearchItems.includes('l0_journal') || done.has('l0_inspect_journal'),
      },
      {
        id: 'l0_inspect_photo',
        levelId: 0,
        title: 'Amati Foto Arsip & Peta Awal Maros di atas meja',
        completed: state.collectedResearchItems.includes('l0_photo_map') || done.has('l0_inspect_photo'),
      },
      {
        id: 'l0_analyze_sample',
        levelId: 0,
        title: `Verifikasi sampel catatan di Panel Riset [N] (${Math.min(1, l0Analyzed)}/1)`,
        completed: l0Analyzed >= 1,
      },
      {
        id: 'l0_solve_cipher',
        levelId: 0,
        title: 'Pecahkan Peti Sandi Meja Penelitian',
        completed: state.solvedPuzzleIds.includes('puzzle_l0_desk_cipher'),
      },
      {
        id: 'l0_depart',
        levelId: 0,
        title: 'Buka pintu keberangkatan menuju Taman Prasejarah Leang-Leang',
        completed: done.has('l0_depart'),
      },
    ];
  }

  if (state.currentLevel === 1) {
    const boardsDone = countLevel1BoardsDone(state);
    const darkDone = state.collectedResearchItems.includes('l1_dark_carving');
    const l1Analyses = countLevel1AnalysesDone(state);
    const reqAnalysis = getRequiredAnalysisTarget(1, state.currentDifficulty);

    return [
      {
        id: 'l1_read_board',
        levelId: 1,
        title: `Pelajari Papan Informasi Situs (${Math.min(boardsDone, cfg.requiredLevel1Boards)}/${cfg.requiredLevel1Boards})`,
        completed: boardsDone >= cfg.requiredLevel1Boards,
      },
      {
        id: 'l1_dark_carving',
        levelId: 1,
        title: 'Gunakan Senter [F] untuk menyingkap Inskripsi Ceruk Gelap (sisi barat)',
        completed: darkDone,
      },
      {
        id: 'l1_collect_map',
        levelId: 1,
        title: 'Ambil Peta Penelitian Maros-Pangkep di Pos Penjaga',
        completed: state.hasMap,
      },
      {
        id: 'l1_analyze_data',
        levelId: 1,
        title: `Verifikasi sampel lapangan di Panel Riset [N] (${Math.min(l1Analyses, reqAnalysis)}/${reqAnalysis})`,
        completed: l1Analyses >= reqAnalysis,
      },
      {
        id: 'l1_gate_puzzle',
        levelId: 1,
        title: 'Pecahkan Prasasti Segel Gerbang Leang-Leang',
        completed: state.solvedPuzzleIds.includes('puzzle_l1_gate_seal'),
      },
      {
        id: 'l1_pass_gate',
        levelId: 1,
        title: 'Masuki Gerbang Leang-Leang menuju Lembah Karst',
        completed: done.has('l1_pass_gate'),
      },
    ];
  }

  if (state.currentLevel === 2) {
    const stationsDone = countLevel2StationsDone(state);
    const l2Analyses = countLevel2AnalysesDone(state);
    const reqL2Analysis = getRequiredAnalysisTarget(2, state.currentDifficulty);

    return [
      {
        id: 'l2_scan_karst',
        levelId: 2,
        title: `Pindai Titik Penelitian Lembah Karst (${Math.min(stationsDone, cfg.requiredLevel2Stations)}/${cfg.requiredLevel2Stations})`,
        completed: stationsDone >= cfg.requiredLevel2Stations,
      },
      {
        id: 'l2_analyze_samples',
        levelId: 2,
        title: `Analisis data & hipotesis di Panel Riset [N] (${Math.min(l2Analyses, reqL2Analysis)}/${reqL2Analysis})`,
        completed: l2Analyses >= reqL2Analysis,
      },
      {
        id: 'l2_hidden_bonus',
        levelId: 2,
        title: 'Opsional: Temukan Jalur Rahasia Celah Barat & Artefak Maros Point',
        completed: state.discoveredHiddenRoutes.includes('route_l2_spring_fissure'),
      },
      {
        id: 'l2_solve_monument',
        levelId: 2,
        title: 'Selesaikan Monumen Sintesis JEJAK & masuk ke The Lost Archive',
        completed: state.solvedPuzzleIds.includes('puzzle_l2_karst_synthesis'),
      },
    ];
  }

  // LEVEL 3 — THE LOST ARCHIVE
  const l3Stations = countLevel3StationsDone(state);
  const l3Analyses = countLevel3AnalysesDone(state);
  const reqL3Analyses = getRequiredAnalysisTarget(3, state.currentDifficulty);
  const l3Artifacts = countLevel3ArtifactsAnalyzed(state);
  const reqL3Artifacts = state.archaeologistChallengeActive
    ? Math.max(2, cfg.requiredLevel3Artifacts)
    : cfg.requiredLevel3Artifacts;

  return [
    {
      id: 'l3_scan_stations',
      levelId: 3,
      title: `Pindai Stasiun Riset Sanctum (${Math.min(l3Stations, cfg.requiredLevel3Stations)}/${cfg.requiredLevel3Stations})`,
      completed: l3Stations >= cfg.requiredLevel3Stations,
    },
    {
      id: 'l3_analyze_samples',
      levelId: 3,
      title: `Verifikasi Sampel & Artefak di Panel Riset [N] (${Math.min(l3Analyses, reqL3Analyses)}/${reqL3Analyses} sampel · ${Math.min(l3Artifacts, reqL3Artifacts)}/${reqL3Artifacts} artefak)`,
      completed: l3Analyses >= reqL3Analyses && l3Artifacts >= reqL3Artifacts,
    },
    {
      id: 'l3_hidden_route',
      levelId: 3,
      title: 'Gunakan Senter [F] menyingkap Jalur Rahasia di dinding barat Sanctum',
      completed: state.discoveredHiddenRoutes.includes('route_l3_lost_sanctum'),
    },
    {
      id: 'l3_solve_archive',
      levelId: 3,
      title: 'Satukan Empat Kepingan Pengetahuan di Altar Utama The Lost Archive',
      completed: state.solvedPuzzleIds.includes('puzzle_l3_lost_archive'),
    },
  ];
}

export function getPrimaryObjectiveLabel(state: GameStateData): string {
  const quests = getActiveLevelQuests(state);
  const next = quests.find((q) => !q.completed);
  return next ? next.title : 'Seluruh objektif area tervalidasi — lanjutkan ekspedisi';
}
