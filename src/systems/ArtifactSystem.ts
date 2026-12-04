import { calculateScoreAward, type GameStateData } from '../core/GameState';

export type ArtifactClassification =
  | 'Fakta Arkeologi Terverifikasi'
  | 'Catatan Ekspedisi (Fiksi)';

export type ArtifactMotif =
  | 'mortar'
  | 'maros_point'
  | 'fauna_relief'
  | 'speleothem'
  | 'prism_seal'
  | 'archive_codex';

export interface ArtifactDef {
  id: string;
  accessionCode: string;
  levelId: number;
  sourceInteractableId: string;
  title: string;
  era: string;
  material: string;
  provenance: string;
  classification: ArtifactClassification;
  motif: ArtifactMotif;
  fieldObservation: string;
  archaeologicalContext: string;
  museumCuratorialNote: string;
  materialQuestion: string;
  materialOptions: string[];
  correctMaterialIndex: number;
  eraQuestion: string;
  eraOptions: string[];
  correctEraIndex: number;
}

export const ARTIFACTS_CATALOG: ArtifactDef[] = [
  {
    id: 'art_ochre_mortar',
    accessionCode: 'ACC. ML-01',
    levelId: 3,
    sourceInteractableId: 'l3_artifact_mortar',
    title: 'Lesung Penggerus Pigmen Oker',
    era: 'Pleistosen Akhir (Tradisi Seni Cadas ≥ 45.000 Tahun)',
    material: 'Batu Gamping Padat & Residu Oksida Besi (Fe2O3)',
    provenance: 'Ceruk Hunian Karst Maros, Sulawesi Selatan',
    classification: 'Fakta Arkeologi Terverifikasi',
    motif: 'mortar',
    fieldObservation:
      'Cekungan batu gamping berdiameter 18 cm dengan jejak gerusan halus berwarna merah kecokelatan pekat di bagian dasar.',
    archaeologicalContext:
      'Penghalusan mineral hematit/oker merah diperlukan sebelum pigmen dicampur cairan pengikat lalu disemprotkan sebagai stensil tangan di dinding gua.',
    museumCuratorialNote:
      'Artefak laboratorium ini memodelkan alat penyiapan pigmen oker merah yang menjadi ciri khas seni cadas tertua di kawasan karst Maros-Pangkep.',
    materialQuestion: 'Komponen mineral utama apa yang tertinggal pada cekungan lesung ini?',
    materialOptions: [
      'Oksida besi merah (hematit/oker) pada batu gamping',
      'Serbuk kaca vulkanik obsidian biru',
      'Campuran timah dan merkuri cair',
    ],
    correctMaterialIndex: 0,
    eraQuestion: 'Konteks zaman manakah yang terasosiasi dengan seni cadas oker Maros-Pangkep?',
    eraOptions: [
      'Pleistosen Akhir (tradisi seni cadas purba puluhan ribu tahun silam)',
      'Abad ke-18 Masa Kolonial Pelabuhan',
      'Era Perunggu Majapahit Awal',
    ],
    correctEraIndex: 0,
  },
  {
    id: 'art_maros_point',
    accessionCode: 'ACC. ML-02',
    levelId: 2,
    sourceInteractableId: 'l2_artifact_maros_point',
    title: 'Mata Panah Bergerigi Maros (Maros Point)',
    era: 'Holosen Awal–Tengah (Budaya Toalean ± 8.000–3.500 SM)',
    material: 'Batuan Rijang (Chert) Terpangkah Halus',
    provenance: 'Lembah & Ceruk Karst Sulawesi Selatan',
    classification: 'Fakta Arkeologi Terverifikasi',
    motif: 'maros_point',
    fieldObservation:
      'Alat serpih litik kecil berbentuk segitiga dengan lekuk pangkal berlubang serta gerigi halus di kedua sisi bilah tajam.',
    archaeologicalContext:
      'Maros Point adalah ikon teknologi mikrolitik budaya Toalean di Sulawesi Selatan—bukti keterampilan tinggi manusia prasejarah dalam meramu alat buru.',
    museumCuratorialNote:
      'Salah satu ciri diagnostik terpenting arkeologi Sulawesi Selatan. Teknik pemangkahan tekan menghasilkan tepi bergerigi simetris.',
    materialQuestion: 'Batuan apakah yang dipangkas menjadi mata panah bergerigi Maros Point?',
    materialOptions: [
      'Batuan rijang (chert) silika yang keras dan mudah menyerpih tajam',
      'Batu apung berpori ringan dari letusan pesisir',
      'Tanah liat bakar bersuhu rendah',
    ],
    correctMaterialIndex: 0,
    eraQuestion: 'Tradisi budaya arkeologi manakah yang melahirkan artefak Maros Point?',
    eraOptions: [
      'Budaya Toalean pada masa Holosen di Sulawesi Selatan',
      'Kebudayaan Megalitik Pasemah Sumatera',
      'Tradisi Pelayaran Abad ke-15',
    ],
    correctEraIndex: 0,
  },
  {
    id: 'art_babirusa_tablet',
    accessionCode: 'ACC. ML-03',
    levelId: 2,
    sourceInteractableId: 'l2_hidden_relic',
    title: 'Fragmen Relief Fauna Karst Sulawesi',
    era: 'Pleistosen Akhir (> 40.000 Tahun pada Situs Asli)',
    material: 'Lapisan Kalsium Karbonat & Pigmen Hematit',
    provenance: 'Celah Mata Air Barat — Jalur Tersembunyi Lembah Maros',
    classification: 'Fakta Arkeologi Terverifikasi',
    motif: 'fauna_relief',
    fieldObservation:
      'Pecahan batu gamping guguran alami dari langit-langit ceruk yang merekam garis siluet satwa endemik Sulawesi berkaki ramping.',
    archaeologicalContext:
      'Lukisan fauna seperti babirusa dan anoa di Maros membuktikan kepekaan pengamatan ekologis serta nilai simbolik satwa lokal bagi komunitas prasejarah.',
    museumCuratorialNote:
      'Disajikan secara digital untuk menunjukkan bagaimana guguran batu berpigmen didokumentasikan tanpa mengganggu dinding gua induk.',
    materialQuestion: 'Media batuan apa yang mengawetkan relief pigmen fauna ini?',
    materialOptions: [
      'Batu gamping kalsium karbonat (CaCO3) dengan mineral oker',
      'Lembaran kayu ulin terawetkan lumpur',
      'Pelat perunggu tuang bertatahkan emas',
    ],
    correctMaterialIndex: 0,
    eraQuestion: 'Tema utama yang terekam pada lukisan fauna Leang-Leang adalah...',
    eraOptions: [
      'Satwa endemik Sulawesi seperti babirusa dan anoa',
      'Kawanan kuda pacu Asia Tengah',
      'Naga laut mitologi Tiongkok',
    ],
    correctEraIndex: 0,
  },
  {
    id: 'art_speleothem_core',
    accessionCode: 'ACC. ML-04',
    levelId: 3,
    sourceInteractableId: 'l3_artifact_speleothem',
    title: 'Inti Kalsit Speleothem Penanggalan',
    era: 'Pleistosen–Holosen (Metode Penanggalan Seri-Uranium)',
    material: 'Endapan Kalsit Laminasi (CaCO3 Speleothem)',
    provenance: 'Galeri Dalam Sanctum Bawah Karst',
    classification: 'Fakta Arkeologi Terverifikasi',
    motif: 'speleothem',
    fieldObservation:
      'Silinder endapan mineral kapur berlapis-lapis seperti cincin pertumbuhan pohon yang terbentuk di atas lapisan pigmen purba.',
    archaeologicalContext:
      'Penanggalan seri-uranium (U-series) pada endapan kalsit ("popcorn" speleothem) di atas lukisan gua memungkinkan ilmuwan menentukan usia minimum seni cadas secara akurat.',
    museumCuratorialNote:
      'Teknik inilah yang membuktikan bahwa seni cadas di kawasan Maros-Pangkep termasuk yang tertua di dunia.',
    materialQuestion: 'Mineral apa yang membentuk lapisan speleothem penanggalan di dinding gua kapur?',
    materialOptions: [
      'Endapan kalsit karbonat (CaCO3) hasil tetesan air karst',
      'Kristal belerang murni dari kawah',
      'Silikat kaca dari sambaran petir',
    ],
    correctMaterialIndex: 0,
    eraQuestion: 'Mengapa penanggalan seri-uranium pada kalsit penting bagi arkeolog?',
    eraOptions: [
      'Memberikan batas usia minimum lukisan cadas di bawah lapisan kalsit',
      'Menghitung berat jenis emas di bawah gua',
      'Mempercepat pelarutan dinding kapur agar bersih',
    ],
    correctEraIndex: 0,
  },
  {
    id: 'art_hidden_prism_seal',
    accessionCode: 'ACC. ML-05',
    levelId: 3,
    sourceInteractableId: 'l3_hidden_prism_relic',
    title: 'Segel Prisma Kalsit Jalur Rahasia',
    era: 'Catatan Ekspedisi 1987 (Alat Kalibrasi Fiktif)',
    material: 'Kristal Kalsit Bening & Bingkai Perunggu Ukiran',
    provenance: 'Jalur Rahasia Barat — The Lost Archive',
    classification: 'Catatan Ekspedisi (Fiksi)',
    motif: 'prism_seal',
    fieldObservation:
      'Lensa kalsit berbingkai perunggu bertuliskan empat nilai: Jejak, Kehidupan, Keterampilan, Amanah.',
    archaeologicalContext:
      'Dalam alur fiksi game ini, tim peneliti 1987 merancang prisma optik untuk membaca inskripsi tersembunyi tanpa menyentuh batu kapur secara fisik.',
    museumCuratorialNote:
      'Benda fiktif permainan yang melambangkan metode pengamatan optik non-destruktif terhadap cagar budaya.',
    materialQuestion: 'Terbuat dari bahan apakah instrumen optik peninggalan mentor dalam narasi fiksi ini?',
    materialOptions: [
      'Kristal kalsit jernih berbingkai perunggu ukiran',
      'Plastik akrilik transparan industri modern',
      'Besi tuang berkarat tanpa lensa',
    ],
    correctMaterialIndex: 0,
    eraQuestion: 'Bagaimana status kesejarahan Segel Prisma Kalsit ini dalam konteks edukasi game?',
    eraOptions: [
      'Elemen narasi fiktif ekspedisi yang menggambarkan observasi tanpa sentuh',
      'Artefak resmi dinasti Nusantara abad ke-12',
      'Sisa peralatan pelaut Eropa tahun 1600',
    ],
    correctEraIndex: 0,
  },
  {
    id: 'art_archive_codex',
    accessionCode: 'ACC. ML-06',
    levelId: 3,
    sourceInteractableId: 'l3_artifact_codex',
    title: 'Kodeks Amanah Empat Kepingan',
    era: 'Narasi Penutup Ekspedisi (Fiksi)',
    material: 'Lempeng Perunggu Berlapis Batu Gamping Terukir',
    provenance: 'Altar Utama Sanctum The Lost Archive',
    classification: 'Catatan Ekspedisi (Fiksi)',
    motif: 'archive_codex',
    fieldObservation:
      'Empat lempeng tembaga-perunggu saling mengunci membentuk pesan: "Warisan sejati bukan harta karun, melainkan amanah menjaga pengetahuan."',
    archaeologicalContext:
      'Merupakan klimaks naratif yang merangkum seluruh perjalanan dari Ruang Studi (Level 0) hingga The Lost Archive (Level 3).',
    museumCuratorialNote:
      'Dipamerkan pada galeri puncak Museum Digital sebagai pengingat bahwa pelestarian cagar budaya adalah tanggung jawab lintas generasi.',
    materialQuestion: 'Susunan material apa yang membentuk Kodeks Amanah pada altar utama Sanctum?',
    materialOptions: [
      'Lempeng perunggu terukir yang bertumpu pada dudukan batu gamping',
      'Kertas papirus Mesir kuno yang digulung',
      'Emas murni batangan seberat 50 kilogram',
    ],
    correctMaterialIndex: 0,
    eraQuestion: 'Pesan akhir apa yang ditegaskan oleh Kodeks Amanah?',
    eraOptions: [
      'Memahami sejarah dan melestarikan warisan budaya bersama-sama',
      'Menjual temuan gua ke kolektor swasta luar negeri',
      'Menutup akses penelitian ilmiah terhadap situs karst',
    ],
    correctEraIndex: 0,
  },
];

export interface AnalyzeArtifactResult {
  success: boolean;
  alreadyAnalyzed: boolean;
  pointsAwarded: number;
  message: string;
}

export function getArtifactByInteractableId(interactableId: string): ArtifactDef | undefined {
  return ARTIFACTS_CATALOG.find((a) => a.sourceInteractableId === interactableId);
}

export function evaluateAndApplyArtifactAnalysis(
  state: GameStateData,
  artifactId: string,
  materialIdx: number,
  eraIdx: number,
  chosenClassification: ArtifactClassification,
): AnalyzeArtifactResult {
  const artifact = ARTIFACTS_CATALOG.find((a) => a.id === artifactId);
  if (!artifact) {
    return {
      success: false,
      alreadyAnalyzed: false,
      pointsAwarded: 0,
      message: 'Data artefak tidak ditemukan.',
    };
  }

  if (!state.collectedArtifactIds.includes(artifactId)) {
    return {
      success: false,
      alreadyAnalyzed: false,
      pointsAwarded: 0,
      message: 'Kumpulkan atau pindai artefak ini di lapangan terlebih dahulu.',
    };
  }

  if (state.analyzedArtifactIds.includes(artifactId)) {
    return {
      success: true,
      alreadyAnalyzed: true,
      pointsAwarded: 0,
      message: 'Artefak ini sudah teranalisis dan masuk ke Museum Digital.',
    };
  }

  const materialOk = materialIdx === artifact.correctMaterialIndex;
  const eraOk = eraIdx === artifact.correctEraIndex;
  const classOk = chosenClassification === artifact.classification;

  if (!materialOk || !eraOk || !classOk) {
    state.researchMistakesTotal += 1;
    if (state.currentDifficulty === 'hardcore') {
      state.score = Math.max(0, state.score - 25);
    }
    const hints: string[] = [];
    if (!materialOk) hints.push('identifikasi material');
    if (!eraOk) hints.push('periode/konteks');
    if (!classOk) hints.push('klasifikasi Fakta vs Fiksi');
    return {
      success: false,
      alreadyAnalyzed: false,
      pointsAwarded: 0,
      message: `Verifikasi ditolak pada bagian: ${hints.join(', ')}. Periksa kembali observasi lapangan.`,
    };
  }

  state.analyzedArtifactIds = [...state.analyzedArtifactIds, artifactId];
  if (!state.unlockedMuseumIds.includes(artifactId)) {
    state.unlockedMuseumIds = [...state.unlockedMuseumIds, artifactId];
  }

  const points = calculateScoreAward(110, state.currentDifficulty);
  state.score += points;

  if (
    state.analyzedArtifactIds.length >= 4 &&
    !state.unlockedAchievements.includes('artifact_analyst')
  ) {
    state.unlockedAchievements = [...state.unlockedAchievements, 'artifact_analyst'];
    state.score += calculateScoreAward(140, state.currentDifficulty);
  }

  if (
    state.unlockedMuseumIds.length >= 5 &&
    !state.unlockedAchievements.includes('museum_curator')
  ) {
    state.unlockedAchievements = [...state.unlockedAchievements, 'museum_curator'];
    state.score += calculateScoreAward(160, state.currentDifficulty);
  }

  return {
    success: true,
    alreadyAnalyzed: false,
    pointsAwarded: points,
    message: `Analisis artefak terverifikasi! (+${points} skor) — Diarsipkan ke Museum Digital.`,
  };
}
