import { getCardinalLabel, getDifficultyConfig, type GameStateData } from '../core/GameState';
import { buildPuzzleForDifficulty } from './PuzzleEngine';
import { countLevel3ArtifactsAnalyzed, countLevel3StationsDone } from './QuestManager';
import { getRequiredAnalysisTarget } from './ResearchSystem';

export interface HintResponse {
  used: boolean;
  hintsRemaining: number;
  message: string;
}

function bearingHint(px: number, pz: number, tx: number, tz: number): string {
  const dx = tx - px;
  const dz = tz - pz;
  const dist = Math.round(Math.hypot(dx, dz));
  // Three.js: North (-Z) = 0 deg, East (+X) = 90 deg
  const angleRad = Math.atan2(dx, -dz);
  const deg = ((angleRad * 180) / Math.PI + 360) % 360;
  const label = getCardinalLabel(deg);
  return `arah ${label} (${Math.round(deg)}°, sekitar ${dist}m)`;
}

export function consumeContextHint(
  state: GameStateData,
  activePuzzleId?: string | null,
  activeStageIndex = 0,
): HintResponse {
  const cfg = getDifficultyConfig(state.currentDifficulty);

  if (cfg.hintsAvailable <= 0) {
    return {
      used: false,
      hintsRemaining: 0,
      message: 'Mode Hardcore menonaktifkan seluruh petunjuk. Andalkan observasi lapangan dan Jurnal [J].',
    };
  }

  if (state.hintsRemaining <= 0) {
    return {
      used: false,
      hintsRemaining: 0,
      message: 'Jatah petunjuk terbatas Anda sudah habis untuk ekspedisi ini.',
    };
  }

  let message = '';
  const isCryptic = state.currentDifficulty === 'nightmare';

  // 1. Inside an active puzzle modal
  if (activePuzzleId) {
    const variant = state.replayVariants?.[state.currentLevel] ?? 0;
    const puzzle = buildPuzzleForDifficulty(activePuzzleId, state.currentDifficulty, variant);
    const stage = puzzle.stages[Math.min(activeStageIndex, puzzle.stages.length - 1)];
    if (stage) {
      message = isCryptic ? stage.hintCryptic : stage.hintExplorer;
    }
  } else {
    // 2. Exploration & objective guidance
    const px = state.playerPosition.x;
    const pz = state.playerPosition.z;

    if (state.currentLevel === 0) {
      if (!state.collectedResearchItems.includes('l0_journal')) {
        message = isCryptic
          ? 'Buku bersampul cokelat di meja menyimpan awal pesan mentor.'
          : 'Periksa Jurnal Penelitian Lama di sisi kiri meja studi dengan menekan E.';
      } else if (!state.collectedResearchItems.includes('l0_photo_map')) {
        message = isCryptic
          ? 'Arsip gambar dinding gua terbentang di sisi kanan meja.'
          : 'Amati Foto Arsip & Peta Awal di sebelah kanan lampu meja studi.';
      } else if (state.analyzedSampleIds.length < 1) {
        message = 'Buka Panel Riset [N] lalu verifikasi hipotesis dari sampel jurnal atau foto arsip.';
      } else if (!state.solvedPuzzleIds.includes('puzzle_l0_desk_cipher')) {
        message = 'Periksa Peti Sandi di meja studi untuk memecahkan kode sebelum berangkat.';
      } else {
        message = 'Menuju pintu kayu di dinding utara ruang studi untuk berangkat ke Maros.';
      }
    } else if (state.currentLevel === 1) {
      const boardsDone = ['l1_board_welcome', 'l1_board_rockart', 'l1_board_karst'].filter((id) =>
        state.collectedResearchItems.includes(id),
      ).length;
      const darkDone = state.collectedResearchItems.includes('l1_dark_carving');
      const requiredAnalysis = getRequiredAnalysisTarget(1, state.currentDifficulty);

      if (boardsDone < cfg.requiredLevel1Boards) {
        const nextBoard = !state.collectedResearchItems.includes('l1_board_welcome')
          ? { x: 3.85, z: 17.5, name: 'Papan Informasi I' }
          : !state.collectedResearchItems.includes('l1_board_rockart')
            ? { x: 4.2, z: 6.4, name: 'Papan Informasi II' }
            : { x: -4.2, z: 3.4, name: 'Papan Informasi III' };
        message = isCryptic
          ? 'Masih ada papan informasi lapangan di sepanjang jalan masuk yang belum didokumentasikan.'
          : `Pelajari ${nextBoard.name} (${bearingHint(px, pz, nextBoard.x, nextBoard.z)}).`;
      } else if (!darkDone) {
        message = isCryptic
          ? 'Sebuah ceruk tebing gelap di sisi barat menyimpan ukiran yang hanya terbaca dengan cahaya buatan.'
          : `Nyalakan Senter [F] dan periksa Inskripsi Ceruk Gelap di sisi barat tebing (${bearingHint(px, pz, -9.8, 4.5)}).`;
      } else if (!state.hasMap) {
        message = isCryptic
          ? 'Meja penjaga beratap rumbia di kiri jalur menyimpan peta topografi kawasan.'
          : `Ambil Peta Penelitian di meja Pos Penjaga (${bearingHint(px, pz, -5.95, 10.65)}).`;
      } else if (state.analyzedSampleIds.filter((id) => id.startsWith('sample_l1_')).length < requiredAnalysis) {
        message = `Buka Panel Riset [N] dan verifikasi minimal ${requiredAnalysis} sampel Level 1 sebelum menyentuh konsol gerbang.`;
      } else if (!state.solvedPuzzleIds.includes('puzzle_l1_gate_seal')) {
        message = isCryptic
          ? 'Prasasti segel batu berdiri di depan gerbang utama untuk membuka palang kayu.'
          : `Periksa Konsol Prasasti di depan Gerbang (${bearingHint(px, pz, 2.3, 1.8)}) untuk membuka segel.`;
      } else {
        message = 'Gerbang telah terbuka! Berjalanlah melewati gerbang ke arah Utara menuju Lembah Karst.';
      }
    } else if (state.currentLevel === 2) {
      const stations = [
        { id: 'l2_station_1', x: 2.8, z: 10, name: 'Titik I (Lembah & Sawah)' },
        { id: 'l2_station_2', x: -5.8, z: 2.5, name: 'Titik II (Mata Air Karst)' },
        { id: 'l2_station_3', x: 10.6, z: -4.5, name: 'Titik III (Ceruk Oker Gelap - butuh Senter)' },
        { id: 'l2_station_4', x: -7.6, z: -12.5, name: 'Titik IV (Relief Fauna Endemik)' },
        { id: 'l2_station_5', x: 6.6, z: -15.8, name: 'Titik V (Stratigrafi Batu Kapur)' },
      ];
      const scannedCount = stations.filter((s) => state.collectedResearchItems.includes(s.id)).length;
      const requiredAnalysis = getRequiredAnalysisTarget(2, state.currentDifficulty);
      const l2Analyzed = state.analyzedSampleIds.filter((id) => id.startsWith('sample_l2_')).length;

      if (scannedCount < cfg.requiredLevel2Stations) {
        const nextSt = stations.find((s) => !state.collectedResearchItems.includes(s.id))!;
        message = isCryptic
          ? `Cari penanda penelitian yang tersisa di lembah (${scannedCount}/${cfg.requiredLevel2Stations} selesai); satu ceruk gelap membutuhkan senter.`
          : `Pindai ${nextSt.name} (${bearingHint(px, pz, nextSt.x, nextSt.z)}).`;
      } else if (l2Analyzed < requiredAnalysis) {
        message = `Buka Panel Riset [N] dan analisis minimal ${requiredAnalysis} sampel Lembah Karst.`;
      } else if (!state.solvedPuzzleIds.includes('puzzle_l2_karst_synthesis')) {
        message = isCryptic
          ? 'Monumen batu di ujung utara lembah menanti sintesis seluruh temuan Anda.'
          : `Menuju Monumen Kepingan JEJAK di ujung utara jalur (${bearingHint(px, pz, -2.8, -22.5)}).`;
      } else {
        message = 'Lintasi gerbang ke Level 3: The Lost Archive!';
      }
    } else {
      // LEVEL 3 — THE LOST ARCHIVE
      const l3Stations = countLevel3StationsDone(state);
      const l3Analyses = state.analyzedSampleIds.filter((id) => id.startsWith('sample_l3_')).length;
      const reqAnalyses = getRequiredAnalysisTarget(3, state.currentDifficulty);
      const l3Artifacts = countLevel3ArtifactsAnalyzed(state);
      const reqArtifacts = state.archaeologistChallengeActive
        ? Math.max(2, cfg.requiredLevel3Artifacts)
        : cfg.requiredLevel3Artifacts;

      if (l3Stations < cfg.requiredLevel3Stations) {
        const nextPos = !state.collectedResearchItems.includes('l3_station_speleothem')
          ? { x: 8.2, z: 2.0, name: 'Stasiun Speleothem Timur' }
          : { x: -7.6, z: 10.2, name: 'Stasiun Toalean Barat' };
        message = isCryptic
          ? 'Pilar riset di sisi timur dan barat rotunda Sanctum menyimpan data speleothem serta mikrolitik Toalean.'
          : `Pindai ${nextPos.name} (${bearingHint(px, pz, nextPos.x, nextPos.z)}).`;
      } else if (!state.discoveredHiddenRoutes.includes('route_l3_lost_sanctum')) {
        message = isCryptic
          ? 'Celah tebing barat rotunda menyembunyikan lorong rahasia bila tersorot cahaya senter.'
          : `Nyalakan Senter [F] lalu periksa Celah Rahasia di dinding barat (${bearingHint(px, pz, -11.4, -1.5)}).`;
      } else if (l3Analyses < reqAnalyses || l3Artifacts < reqArtifacts) {
        message = `Buka Panel Riset [N] untuk memverifikasi Sampel Sanctum (${l3Analyses}/${reqAnalyses}) dan tab Analisis Artefak (${l3Artifacts}/${reqArtifacts}).`;
      } else if (!state.solvedPuzzleIds.includes('puzzle_l3_lost_archive')) {
        message = isCryptic
          ? 'Altar Utama di pusat Sanctum menunggu penyatuan keempat Kepingan Pengetahuan.'
          : `Menuju Altar Utama The Lost Archive di pusat ruangan (${bearingHint(px, pz, 0, -2.5)}).`;
      } else {
        message = `Coba Monumen Tantangan Arkeolog di teras utara (${bearingHint(px, pz, 0, -16.5)}) atau akhiri ekspedisi.`;
      }
    }
  }

  state.hintsRemaining = Math.max(0, state.hintsRemaining - 1);
  state.hintsUsed += 1;

  return {
    used: true,
    hintsRemaining: state.hintsRemaining,
    message,
  };
}
