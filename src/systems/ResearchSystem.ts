import { calculateScoreAward, getDifficultyConfig, type DifficultyId, type GameStateData } from '../core/GameState';

export type ResearchDiscipline = 'geologi' | 'seni_cadas' | 'ekologi';

export interface ResearchSampleDef {
  id: string;
  sourceInteractableId: string;
  levelId: number;
  discipline: ResearchDiscipline;
  title: string;
  classification: 'Fakta Arkeologi Terverifikasi' | 'Catatan Ekspedisi (Fiksi)';
  rawObservation: string;
  hypothesisQuestion: string;
  options: string[];
  correctOptionIndex: number;
  verifiedConclusion: string;
  puzzleClue: string;
}

export const RESEARCH_SAMPLES: ResearchSampleDef[] = [
  // LEVEL 0
  {
    id: 'sample_l0_journal',
    sourceInteractableId: 'l0_journal',
    levelId: 0,
    discipline: 'seni_cadas',
    title: 'Catatan Sandi Mentor (1987)',
    classification: 'Catatan Ekspedisi (Fiksi)',
    rawObservation:
      'Tertulis di pinggir halaman jurnal: urutan empat nilai ekspedisi—Jejak, Kehidupan, Keterampilan, dan Amanah—beserta sketsa menara kapur.',
    hypothesisQuestion: 'Apa kesimpulan inti yang dicatat mentor dalam jurnal penelitian lama tersebut?',
    options: [
      'Warisan sejati Leang-Leang adalah pesan pelestarian, bukan harta benda fisik.',
      'Di bawah gua Leang Pettae tersimpan peti emas kerajaan kuno.',
      'Seluruh lukisan gua dibuat oleh pelaut abad ke-19.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Jurnal menegaskan bahwa tujuan ekspedisi adalah memahami jejak peradaban prasejarah dan menjaga kelestarian cagar budaya.',
    puzzleClue: 'Urutan 3 pilar awal pada kunci laci: Jejak -> Kehidupan -> Keterampilan.',
  },
  {
    id: 'sample_l0_photo',
    sourceInteractableId: 'l0_photo_map',
    levelId: 0,
    discipline: 'seni_cadas',
    title: 'Analisis Foto Stensil Tangan Maros',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Foto arsip memperlihatkan bidang negatif telapak tangan dikelilingi semprotan mineral merah kecokelatan di dinding batu gamping.',
    hypothesisQuestion: 'Bagaimana teknik pembuatan lukisan cap tangan (hand stencil) di kawasan Leang-Leang?',
    options: [
      'Menempelkan telapak tangan di dinding gua lalu menyemprotkan pigmen oker merah.',
      'Memahat batu kapur menggunakan pahat besi lalu mengecatnya dengan getah pinus.',
      'Menempelkan cetakan tanah liat basah di lantai gua.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Seni cadas stensil tangan di Maros-Pangkep dibuat dengan teknik semprot pigmen mineral oker merah di sekeliling tangan.',
    puzzleClue: 'Elemen warna pigmen prasejarah adalah Oker Merah (Mineral Besi Oksida).',
  },

  // LEVEL 1
  {
    id: 'sample_l1_karst',
    sourceInteractableId: 'l1_board_welcome',
    levelId: 1,
    discipline: 'geologi',
    title: 'Geomorfologi Tower Karst Maros',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Tebing kapur menjulang curam dengan alur pelarutan vertikal (fluting) serta takik bawah tebing akibat pelarutan air tropis.',
    hypothesisQuestion: 'Apa arti kata "Leang" dalam bahasa Makassar dan tipe bentang alam kawasan ini?',
    options: [
      'Gua atau ceruk pada kawasan karst bertipe menara (tower karst).',
      'Sungai bawah tanah pada lereng gunung api aktif.',
      'Dataran alluvial pesisir yang terbentuk oleh delta sungai.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      '"Leang" berarti gua atau ceruk. Kawasan Maros-Pangkep terkenal dengan menara karst kapur yang menjadi hunian prasejarah.',
    puzzleClue: 'Simbol Geologi pertama pada segel gerbang: Menara Kapur (Karst).',
  },
  {
    id: 'sample_l1_ochre',
    sourceInteractableId: 'l1_board_rockart',
    levelId: 1,
    discipline: 'seni_cadas',
    title: 'Identifikasi Pigmen Oker & Fauna',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Dokumentasi motif cap tangan negatif berpigmen merah tua serta figur satwa berkaki empat bertaring melengkung.',
    hypothesisQuestion: 'Selain cap tangan, motif fauna khas Sulawesi apakah yang tercatat pada seni cadas Leang-Leang?',
    options: [
      'Babirusa Sulawesi dengan ciri taring melengkung.',
      'Harimau Jawa dan badak bercula satu.',
      'Gajah Asia dengan pelana perunggu.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Panel seni cadas di Leang-Leang dan Leang Pettakere menampilkan cap tangan oker merah serta figur fauna endemik seperti babirusa.',
    puzzleClue: 'Simbol Seni Cadas kedua pada segel gerbang: Cap Tangan Oker.',
  },
  {
    id: 'sample_l1_conservation',
    sourceInteractableId: 'l1_board_karst',
    levelId: 1,
    discipline: 'ekologi',
    title: 'Protokol Konservasi Dinding Kapur',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Batu gamping berpori mudah mengalami pelapukan kimiawi bila tersentuh minyak kulit atau terpapar kelembapan tak terkendali.',
    hypothesisQuestion: 'Langkah pelestarian apa yang wajib dipatuhi saat meneliti dinding gua prasejarah?',
    options: [
      'Mengamati dari jarak aman tanpa menyentuh permukaan lukisan cadas.',
      'Membasahi dinding dengan air bersih agar warna oker lebih cerah.',
      'Menggores batas skala langsung di sebelah lukisan gua.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Konservasi melarang sentuhan langsung dan kontak fisik pada dinding gua agar lapisan pigmen dan kapur tidak rusak.',
    puzzleClue: 'Simbol Konservasi penutup pada segel gerbang: Amanah Pelestarian.',
  },
  {
    id: 'sample_l1_dark_glyph',
    sourceInteractableId: 'l1_dark_carving',
    levelId: 1,
    discipline: 'seni_cadas',
    title: 'Inskripsi Ceruk Gelap Gerbang',
    classification: 'Catatan Ekspedisi (Fiksi)',
    rawObservation:
      'Di bawah sinar senter LED, ukiran simbol tiga urutan di ceruk batu kapur memperlihatkan arah mata air ke Utara (-Z).',
    hypothesisQuestion: 'Petunjuk arah manakah yang tersingkap oleh sorotan senter pada ceruk batu gerbang?',
    options: [
      'Jalur lembah menuju gua utama membentang ke arah Utara melewati Gerbang.',
      'Jalur penelitian kembali berputar ke Selatan menuju pesisir.',
      'Pintu masuk gua berada di puncak tebing Timur.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Ukiran ceruk gelap mengonfirmasi orientasi Utara dan mengaitkan 3 elemen: Karst -> Oker -> Amanah.',
    puzzleClue: 'Kode arah Kompas Segel Gerbang: UTARA (000°).',
  },

  // LEVEL 2
  {
    id: 'sample_l2_valley',
    sourceInteractableId: 'l2_station_1',
    levelId: 2,
    discipline: 'geologi',
    title: 'Relasi Karst & Persawahan Maros',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Lembah subur di kaki tebing gamping menampung limpasan mata air karst untuk mengairi lahan persawahan sekitar.',
    hypothesisQuestion: 'Mengapa manusia prasejarah memilih gua di kaki menara karst yang berbatasan dengan lembah subur?',
    options: [
      'Ceruk kapur memberi perlindungan teduh sementara lembah menyediakan air dan sumber pangan.',
      'Karena batu kapur menghasilkan panas bumi untuk peleburan logam.',
      'Karena area lembah selalu tertutup es sepanjang tahun.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Kombinasi gua teduh untuk berlindung dan ekosistem lembah kaya air serta fauna menjadikan karst Maros hunian ideal.',
    puzzleClue: 'Fungsi Karst: Perlindungan & Sumber Mata Air.',
  },
  {
    id: 'sample_l2_hydrology',
    sourceInteractableId: 'l2_station_2',
    levelId: 2,
    discipline: 'ekologi',
    title: 'Ekologi Mata Air & Vegetasi Tropis',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Vegetasi palem aren, pakis tropis, dan pohon berakar banir menjaga kestabilan kelembapan tanah serta sumber mata air bawah karst.',
    hypothesisQuestion: 'Apa peran vegetasi penutup di sekitar kaki menara karst terhadap situs arkeologi?',
    options: [
      'Menstabilkan mikroklimat, mencegah erosi tanah, dan menjaga keseimbangan air karst.',
      'Mengubah batu gamping menjadi batuan granit keras dalam satu dekade.',
      'Menghilangkan seluruh cadangan air tanah di lembah.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Tutupan vegetasi tropis menjaga kestabilan erosi dan mikroklimat yang melindungi pelestarian situs gua.',
    puzzleClue: 'Kunci Ekologi: Keseimbangan Air & Vegetasi.',
  },
  {
    id: 'sample_l2_cave_ochre',
    sourceInteractableId: 'l2_station_3',
    levelId: 2,
    discipline: 'seni_cadas',
    title: 'Jejak Oker Ceruk Gelap Lembah',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Di dalam ceruk teduh tanpa sinar matahari langsung, berkas senter menyingkap sisa pigmen merah besi oksida yang terlindung dari hujan.',
    hypothesisQuestion: 'Mengapa lukisan cadas di Leang-Leang bertahan ribuan tahun di dalam ceruk yang teduh?',
    options: [
      'Terlindung dari terpaan hujan langsung dan sinar matahari tajam serta terikat mineral kalsit.',
      'Karena dilindungi lapisan cat minyak modern sejak zaman prasejarah.',
      'Karena berada di dasar lautan yang dalam.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Mikroklimat ceruk batu kapur yang teduh serta pengendapan lapisan kalsit tipis (speleothem) membantu mengawetkan pigmen oker.',
    puzzleClue: 'Faktor Pengawetan Alami: Ceruk Teduh & Lapisan Kalsit.',
  },
  {
    id: 'sample_l2_fauna',
    sourceInteractableId: 'l2_station_4',
    levelId: 2,
    discipline: 'ekologi',
    title: 'Rekonstruksi Fauna Endemik Sulawesi',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Temuan sisa tulang fauna dan penggambaran satwa menunjukkan keterikatan erat manusia prasejarah dengan fauna endemik Sulawesi.',
    hypothesisQuestion: 'Manakah pasangan fauna endemik Sulawesi yang berkerabat dengan catatan ekologi prasejarah kawasan Maros?',
    options: [
      'Babirusa dan Anoa sebagai fauna khas daratan Sulawesi.',
      'Kanguru pohon Australia dan penguin antarktika.',
      'Serigala kutub dan bison Amerika.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Babirusa dan anoa merupakan bagian dari fauna endemik Sulawesi yang mencerminkan kondisi lingkungan prasejarah lokal.',
    puzzleClue: 'Jejak Kehidupan: Fauna Endemik Babirusa & Anoa.',
  },
  {
    id: 'sample_l2_strata',
    sourceInteractableId: 'l2_station_5',
    levelId: 2,
    discipline: 'geologi',
    title: 'Stratigrafi & Pelapukan Batu Gamping',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Lapisan sedimen batu gamping (CaCO3) membentuk bidang perlapisan horizontal yang dipotong rekahan vertikal alami.',
    hypothesisQuestion: 'Proses geologi apakah yang paling dominan membentuk gua dan ceruk di batu kapur Maros?',
    options: [
      'Pelarutan kimiawi batu gamping oleh air hujan yang sedikit asam (karstifikasi).',
      'Letusan lava basaltik bersuhu ekstrem di dasar gua.',
      'Tumbukan meteorit besi pada abad pertengahan.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Proses karstifikasi melarutkan kalsium karbonat secara perlahan selama jutaan tahun hingga membentuk menara karst dan gua.',
    puzzleClue: 'Proses Geologi Utama: Karstifikasi Batu Gamping.',
  },

  // LEVEL 3 — THE LOST ARCHIVE
  {
    id: 'sample_l3_speleothem',
    sourceInteractableId: 'l3_station_speleothem',
    levelId: 3,
    discipline: 'geologi',
    title: 'Lapisan Kalsit Speleothem & Penanggalan Uranium',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Endapan kalsit tipis ("popcorn" speleothem) tumbuh di atas bekas oker di langit-langit ruang karst yang lembap.',
    hypothesisQuestion: 'Bagaimana endapan kalsit speleothem membantu ilmuwan menentukan usia seni cadas Sulawesi?',
    options: [
      'Penanggalan seri-uranium pada kalsit menetapkan usia minimum lapisan pigmen di bawahnya.',
      'Warna kalsit dihitung manual dengan jumlah huruf prasasti.',
      'Kalsit dicairkan dengan asam kuat agar pigmen terlepas ke lantai.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Teknik uranium-series dating pada kerak kalsit yang menutupi lukisan oker membuktikan usia prasejarah puluhan ribu tahun di Maros-Pangkep.',
    puzzleClue: 'Kunci Keterampilan Ilmiah: Penanggalan Seri-Uranium pada Speleothem.',
  },
  {
    id: 'sample_l3_toalean',
    sourceInteractableId: 'l3_station_toalean',
    levelId: 3,
    discipline: 'seni_cadas',
    title: 'Teknologi Alat Batu Budaya Toalean',
    classification: 'Fakta Arkeologi Terverifikasi',
    rawObservation:
      'Rekaman arsip memperlihatkan serpih rijang bergerigi halus (Maros Point) bersama lancipan tulang dari masa Holosen Sulawesi Selatan.',
    hypothesisQuestion: 'Apa makna penemuan alat mikrolitik seperti Maros Point di kawasan gua Sulawesi Selatan?',
    options: [
      'Bukti penguasaan teknik pemangkahan batu presisi dalam tradisi Toalean prasejarah.',
      'Sisa peralatan bengkel besi kapal dagang modern.',
      'Benda dekorasi plastik buatan abad ke-20.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Teknologi alat serpih-bilah dan Maros Point menunjukkan keahlian adaptif masyarakat pemburu-peramu Holosen di Sulawesi Selatan.',
    puzzleClue: 'Kepingan III — KETERAMPILAN: Teknologi Mikrolitik Toalean.',
  },
  {
    id: 'sample_l3_hidden_fissure',
    sourceInteractableId: 'l3_station_hidden',
    levelId: 3,
    discipline: 'ekologi',
    title: 'Catatan Konservasi Galeri Tersembunyi',
    classification: 'Catatan Ekspedisi (Fiksi)',
    rawObservation:
      'Di balik celah barat The Lost Archive, tablet batu mencatat bahaya kondensasi napas, kilatan cahaya tak terkontrol, dan sentuhan fisik terhadap gua.',
    hypothesisQuestion: 'Prinsip amanah apa yang dirumuskan dalam galeri rahasia The Lost Archive?',
    options: [
      'Warisan budaya dipahami secara ilmiah dan dijaga tanpa mengambil atau merusak situs.',
      'Seluruh artefak gua harus dipindahkan paksa ke gudang tertutup tanpa riset.',
      'Penjelajah bebas mengukir nama pribadi pada dinding kapur.',
    ],
    correctOptionIndex: 0,
    verifiedConclusion:
      'Amanah sejati Leang-Leang menuntut dokumentasi bertanggung jawab dan konservasi cagar budaya bagi generasi mendatang.',
    puzzleClue: 'Kepingan IV — AMANAH: Pelestarian Warisan Budaya.',
  },
];

export function getSamplesForLevel(levelId: number): ResearchSampleDef[] {
  return RESEARCH_SAMPLES.filter((s) => s.levelId === levelId);
}

export function getSampleByInteractableId(interactableId: string): ResearchSampleDef | undefined {
  return RESEARCH_SAMPLES.find((s) => s.sourceInteractableId === interactableId);
}

export function getRequiredAnalysisTarget(levelId: number, difficulty: DifficultyId): number {
  const cfg = getDifficultyConfig(difficulty);
  if (levelId === 0) return 1;
  if (levelId === 1) return cfg.requiredLevel1Analyses;
  if (levelId === 2) return cfg.requiredLevel2Analyses;
  return cfg.requiredLevel3Analyses;
}

export function getSampleOptionsForDifficulty(
  sample: ResearchSampleDef,
  difficulty: DifficultyId,
): Array<{ index: number; label: string }> {
  // Explorer simplifies hypothesis verification to 2 distinct options; Hard+ keeps all 3
  const base = sample.options.map((label, index) => ({ index, label }));
  if (difficulty === 'explorer') {
    return base.slice(0, 2);
  }
  return base;
}

export interface AnalyzeSampleResult {
  success: boolean;
  alreadyAnalyzed: boolean;
  pointsAwarded: number;
  message: string;
}

export function evaluateAndApplySampleAnalysis(
  state: GameStateData,
  sampleId: string,
  chosenOptionIndex: number,
): AnalyzeSampleResult {
  const sample = RESEARCH_SAMPLES.find((s) => s.id === sampleId);
  if (!sample) {
    return {
      success: false,
      alreadyAnalyzed: false,
      pointsAwarded: 0,
      message: 'Sampel penelitian tidak ditemukan.',
    };
  }
  if (!state.collectedSampleIds.includes(sampleId)) {
    return {
      success: false,
      alreadyAnalyzed: false,
      pointsAwarded: 0,
      message: 'Kumpulkan sampel di lapangan terlebih dahulu sebelum dianalisis.',
    };
  }
  if (state.analyzedSampleIds.includes(sampleId)) {
    return {
      success: true,
      alreadyAnalyzed: true,
      pointsAwarded: 0,
      message: 'Sampel ini sudah terverifikasi.',
    };
  }

  if (chosenOptionIndex !== sample.correctOptionIndex) {
    state.researchMistakesTotal += 1;
    if (state.currentDifficulty === 'hardcore') {
      state.score = Math.max(0, state.score - 25);
    }
    return {
      success: false,
      alreadyAnalyzed: false,
      pointsAwarded: 0,
      message:
        state.currentDifficulty === 'explorer'
          ? 'Hipotesis belum tepat. Coba tinjau kembali pengamatan lapangan sampel ini.'
          : 'Verifikasi hipotesis ditolak. Baca ulang catatan lapangan pada Jurnal [J].',
    };
  }

  state.analyzedSampleIds = [...state.analyzedSampleIds, sampleId];
  const points = calculateScoreAward(75, state.currentDifficulty);
  state.score += points;

  return {
    success: true,
    alreadyAnalyzed: false,
    pointsAwarded: points,
    message: `Analisis terverifikasi! (+${points} skor)`,
  };
}
