import { getDifficultyConfig, type DifficultyId } from '../core/GameState';

export type PuzzleStageKind = 'sequence' | 'deduction' | 'matching';

export interface PuzzleStageOption {
  id: string;
  label: string;
  crypticLabel?: string;
}

export interface PuzzleStageDef {
  id: string;
  title: string;
  kind: PuzzleStageKind;
  prompt: string;
  crypticPrompt?: string;
  options: PuzzleStageOption[];
  /**
   * For 'sequence': ordered array of option IDs of length sequenceLength.
   * For 'deduction': array with 1 winning option ID.
   * For 'matching': array of option IDs matching leftLabels index-by-index.
   */
  expectedSolution: string[];
  leftPrompts?: string[];
  hintExplorer: string;
  hintCryptic: string;
}

export interface PuzzleDefinition {
  id: string;
  levelId: number;
  variantIndex: number;
  title: string;
  subtitle: string;
  difficulty: DifficultyId;
  maxMistakes: number;
  stages: PuzzleStageDef[];
}

export interface StageEvaluationResult {
  solved: boolean;
  correctCount: number;
  totalCount: number;
  feedback: string;
}

function rotateOptions(options: PuzzleStageOption[], shift: number): PuzzleStageOption[] {
  if (shift <= 0 || options.length <= 1) return options;
  const s = shift % options.length;
  return [...options.slice(s), ...options.slice(0, s)];
}

export function buildPuzzleForDifficulty(
  puzzleId: string,
  difficulty: DifficultyId,
  variantIndex = 0,
): PuzzleDefinition {
  const cfg = getDifficultyConfig(difficulty);
  const tier = difficulty;
  const v = ((variantIndex % 3) + 3) % 3;

  if (puzzleId === 'puzzle_l0_desk_cipher') {
    const stage1Reverse = v === 1;
    const baseStages: PuzzleStageDef[] = [
      {
        id: `l0_stage_pillars_v${v}`,
        title: stage1Reverse
          ? 'Tahap I — Dekonstruksi Urutan Terbalik (Varian Replay)'
          : 'Tahap I — Urutan Pilar Pengetahuan',
        kind: 'sequence',
        prompt: stage1Reverse
          ? 'Varian Replay: Susun 3 pilar awal dari teknologi hingga bukti kehadiran (KETERAMPILAN -> KEHIDUPAN -> JEJAK).'
          : v === 2
            ? 'Varian Replay #3: Susun kronologi penelitian mulai dari JEJAK -> KEHIDUPAN -> KETERAMPILAN sesuai catatan lapangan.'
            : 'Susun urutan 3 kepingan awal dari Jurnal Penelitian Lama (1987) untuk membuka pengait laci.',
        crypticPrompt: stage1Reverse
          ? 'Balikkan urutan tiga simbol pertama: mulai dari alat batu menuju tapak pertama.'
          : 'Urutkan tiga konsep arkeologis sesuai kronologi catatan mentor yang paling awal hingga ketiga.',
        options: rotateOptions(
          [
            { id: 'jejak', label: 'JEJAK (Kehadiran Awal)', crypticLabel: 'Simbol Telapak' },
            { id: 'kehidupan', label: 'KEHIDUPAN (Fauna & Ekologi)', crypticLabel: 'Simbol Satwa' },
            { id: 'keterampilan', label: 'KETERAMPILAN (Teknologi)', crypticLabel: 'Simbol Alat' },
            ...(tier !== 'explorer'
              ? [{ id: 'emas', label: 'Harta Emas Kuno', crypticLabel: 'Simbol Logam Mulia' }]
              : []),
          ],
          v,
        ),
        expectedSolution: stage1Reverse
          ? ['keterampilan', 'kehidupan', 'jejak']
          : ['jejak', 'kehidupan', 'keterampilan'],
        hintExplorer: stage1Reverse
          ? 'Untuk variasi ini, balik urutannya: KETERAMPILAN -> KEHIDUPAN -> JEJAK.'
          : 'Buka Jurnal [J]: urutan tiga nilai pertama adalah JEJAK, KEHIDUPAN, lalu KETERAMPILAN.',
        hintCryptic: stage1Reverse
          ? 'Mulailah dari teknologi alat menuju jejak tapak paling awal.'
          : 'Mulailah dari bukti kehadiran fisik sebelum kehidupan dan penguasaan teknologi.',
      },
      {
        id: `l0_stage_pigment_v${v}`,
        title: v === 2 ? 'Tahap II — Metode Aplikasi Seni Cadas' : 'Tahap II — Validasi Pigmen Arsip',
        kind: 'deduction',
        prompt:
          v === 2
            ? 'Varian Replay #3: Bagaimana teknik penempelan stensil tangan di dinding gua Leang-Leang dilakukan?'
            : 'Pilih bahan pewarna alami yang teridentifikasi pada foto arsip cap tangan Maros-Pangkep.',
        crypticPrompt:
          v === 2
            ? 'Identifikasi teknik aplikasi mineral pewarna mengelilingi jari manusia purba.'
            : 'Tentukan mineral pelapis dinding batu kapur yang terlihat dalam dokumentasi stensil.',
        options: rotateOptions(
          v === 2
            ? [
                { id: 'oker', label: 'Menempelkan tangan lalu menyemprotkan pigmen oker merah', crypticLabel: 'Teknik Semprot Negatif' },
                { id: 'arang', label: 'Memahat batu dengan pahat baja abad ke-18', crypticLabel: 'Pahatan Logam' },
                { id: 'tembaga', label: 'Mencetak relief menggunakan perunggu cair', crypticLabel: 'Cetakan Logam' },
              ]
            : [
                { id: 'oker', label: 'Mineral Oker Merah (Oksida Besi)', crypticLabel: 'Oksida Besi Merah' },
                { id: 'arang', label: 'Jelaga Arang Kayu Bakar', crypticLabel: 'Karbon Hitam' },
                { id: 'tembaga', label: 'Serbuk Perunggu Lebur', crypticLabel: 'Oksidasi Tembaga' },
                ...(tier === 'nightmare' || tier === 'hardcore'
                  ? [{ id: 'kapur', label: 'Bubuk Kalsium Karbonat Putih', crypticLabel: 'Endapan Putih' }]
                  : []),
              ],
          v,
        ),
        expectedSolution: ['oker'],
        hintExplorer:
          v === 2
            ? 'Teknik stensil negatif dilakukan dengan menempelkan telapak tangan dan menyemprotkan oker merah.'
            : 'Foto arsip menyebut penyemprotan pigmen mineral oker merah di sekitar telapak tangan.',
        hintCryptic: 'Warna kemerahan khas seni cadas Sulawesi berasal dari mineral kaya besi yang disemprotkan.',
      },
    ];

    if (tier !== 'explorer') {
      baseStages.push({
        id: 'l0_stage_purpose',
        title: 'Tahap III — Makna Amanah Jurnal',
        kind: 'deduction',
        prompt: 'Verifikasi tujuan akhir ekspedisi menurut halaman penutup jurnal mentor.',
        crypticPrompt: 'Pastikan motivasi utama penelitian sebelum membuka peti arsip lapangan.',
        options: rotateOptions(
          [
            { id: 'amanah', label: 'Memahami & Melestarikan Warisan Budaya', crypticLabel: 'Konservasi Berkelanjutan' },
            { id: 'ekstraksi', label: 'Mengambil Artefak untuk Koleksi Pribadi', crypticLabel: 'Ekstraksi Fisik' },
            { id: 'penggalian', label: 'Membongkar Dinding Gua Secara Cepat', crypticLabel: 'Ekskavasi Paksa' },
          ],
          v,
        ),
        expectedSolution: ['amanah'],
        hintExplorer: 'Pesan terakhir mentor menekankan pelestarian warisan budaya, bukan pencarian harta.',
        hintCryptic: 'Amanah keempat berlawanan dengan pengambilan material.',
      });
    }

    if (tier === 'hardcore') {
      baseStages.push({
        id: 'l0_stage_hardcore_lock',
        title: 'Tahap IV — Pengunci Segel Empat Kepingan',
        kind: 'sequence',
        prompt: 'Susun lengkap keempat Kepingan Pengetahuan sebelum laci studi terbuka.',
        options: rotateOptions(
          [
            { id: 'jejak', label: 'JEJAK', crypticLabel: 'I · Kehadiran' },
            { id: 'kehidupan', label: 'KEHIDUPAN', crypticLabel: 'II · Ekologi' },
            { id: 'keterampilan', label: 'KETERAMPILAN', crypticLabel: 'III · Teknik' },
            { id: 'amanah', label: 'AMANAH', crypticLabel: 'IV · Pelestarian' },
          ],
          v,
        ),
        expectedSolution: ['jejak', 'kehidupan', 'keterampilan', 'amanah'],
        hintExplorer: 'Jejak -> Kehidupan -> Keterampilan -> Amanah.',
        hintCryptic: 'Dari jejak fisik hingga tanggung jawab moral.',
      });
    }

    return {
      id: puzzleId,
      levelId: 0,
      variantIndex: v,
      title: 'Peti Sandi Meja Penelitian',
      subtitle: `Kompleksitas: ${cfg.puzzleComplexity} · Varian #${v + 1}`,
      difficulty,
      maxMistakes: cfg.maxPuzzleMistakes,
      stages: baseStages,
    };
  }

  if (puzzleId === 'puzzle_l1_gate_seal') {
    const seqOrder =
      v === 1
        ? tier === 'explorer'
          ? ['amanah', 'oker', 'karst']
          : ['utara', 'amanah', 'oker', 'karst']
        : tier === 'explorer'
          ? ['karst', 'oker', 'amanah']
          : ['karst', 'oker', 'amanah', 'utara'];

    const stages: PuzzleStageDef[] = [
      {
        id: `l1_stage_symbols_v${v}`,
        title:
          v === 1
            ? 'Tahap I — Penyelarasan Prasasti Terbalik (Varian #2)'
            : 'Tahap I — Penyelarasan Prasasti Gerbang',
        kind: 'sequence',
        prompt:
          v === 1
            ? tier === 'explorer'
              ? 'Varian Replay #2: Susun balik urutan prasasti dari etika ke alam: Konservasi -> Seni Cadas -> Menara Karst.'
              : 'Varian Replay #2: Susun balik urutan dari Orientasi Utara -> Konservasi -> Seni Cadas -> Menara Karst.'
            : tier === 'explorer'
              ? 'Susun 3 relief batu berurutan dari Papan Informasi: Geologi -> Seni Cadas -> Konservasi.'
              : 'Susun 4 relief segel prasasti gerbang sesuai temuan lapangan dan ceruk gelap.',
        crypticPrompt:
          v === 1
            ? 'Susun mundur dari arah kompas masuk menuju bentukan batu kapur purba.'
            : 'Selaraskan urutan batu prasasti: bentang alam, pigmen purba, etika situs, lalu orientasi jalur.',
        options: rotateOptions(
          [
            { id: 'karst', label: 'Menara Karst Kapur', crypticLabel: 'Relief Pilar Kapur' },
            { id: 'oker', label: 'Cap Tangan Oker Merah', crypticLabel: 'Relief Lima Jari' },
            { id: 'amanah', label: 'Amanah Konservasi', crypticLabel: 'Relief Penjaga Situs' },
            ...(tier !== 'explorer'
              ? [
                  { id: 'utara', label: 'Orientasi Lembah Utara', crypticLabel: 'Relief Mata Angin' },
                  { id: 'emas', label: 'Segel Logam Palsu', crypticLabel: 'Relief Koin' },
                ]
              : [{ id: 'emas', label: 'Logam Mitos', crypticLabel: 'Relief Koin' }]),
          ],
          v,
        ),
        expectedSolution: seqOrder,
        hintExplorer:
          v === 1
            ? 'Urutan dibalik dari Utara/Konservasi menuju Menara Karst.'
            : tier === 'explorer'
              ? 'Urutannya sesuai papan I sampai III: Menara Karst -> Cap Tangan Oker -> Amanah Konservasi.'
              : 'Tambahkan Orientasi Lembah Utara dari inskripsi ceruk gelap di urutan keempat.',
        hintCryptic:
          v === 1
            ? 'Kebalikan dari pembentukan alam ke arah kompas.'
            : 'Batu kapur membentuk ceruk, tangan memberi tanda, manusia menjaga, kompas menunjuk masuk.',
      },
      {
        id: `l1_stage_matching_v${v}`,
        title: 'Tahap II — Validasi Terminologi & Fauna',
        kind: 'matching',
        prompt: 'Pasangkan setiap istilah atau temuan Leang-Leang dengan definisi arkeologis yang tepat.',
        leftPrompts:
          v === 2
            ? [
                tier === 'explorer' ? 'Aturan di depan dinding gua' : 'Penyebab kerapuhan batu gamping',
                'Arti kata "Leang" (Makassar)',
                'Fauna endemik pada lukisan cadas',
              ]
            : [
                'Arti kata "Leang" (Makassar)',
                'Fauna endemik pada lukisan cadas',
                tier === 'explorer' ? 'Aturan di depan dinding gua' : 'Penyebab kerapuhan batu gamping',
              ],
        options: rotateOptions(
          [
            { id: 'gua', label: 'Gua atau ceruk kapur', crypticLabel: 'Rongga tebing kapur' },
            { id: 'babirusa', label: 'Babirusa Sulawesi', crypticLabel: 'Satwa bertaring lengkung' },
            {
              id: 'konservasi',
              label: tier === 'explorer' ? 'Amati tanpa menyentuh dinding' : 'Sentuhan tangan & kelembapan',
              crypticLabel: tier === 'explorer' ? 'Jarak aman' : 'Kontak kimiawi & lembap',
            },
            ...(tier !== 'explorer'
              ? [{ id: 'distractor', label: 'Situs tambang granit vulkanik', crypticLabel: 'Batuan beku' }]
              : []),
          ],
          v,
        ),
        expectedSolution: v === 2 ? ['konservasi', 'gua', 'babirusa'] : ['gua', 'babirusa', 'konservasi'],
        hintExplorer: 'Leang = gua/ceruk; fauna khas = Babirusa; dinding gua rapuh terhadap sentuhan langsung.',
        hintCryptic: 'Cocokkan istilah lokal, satwa bertaring lengkung, dan faktor pelapukan.',
      },
    ];

    if (tier !== 'explorer') {
      stages.push({
        id: 'l1_stage_compass',
        title: 'Tahap III — Verifikasi Orientasi Peta Ekspedisi',
        kind: 'deduction',
        prompt: 'Berdasarkan Peta Penelitian dan ceruk batu gerbang, ke arah manakah jalur lembah karst berlanjut?',
        crypticPrompt: 'Tentukan arah jarum kompas yang membuka palang gerbang menuju lembah.',
        options: rotateOptions(
          [
            { id: 'north', label: 'Utara (000°) menembus celah menara karst', crypticLabel: 'Azimut 000°' },
            { id: 'south', label: 'Selatan (180°) kembali ke jalan masuk', crypticLabel: 'Azimut 180°' },
            { id: 'east', label: 'Timur (090°) mendaki tebing terjal', crypticLabel: 'Azimut 090°' },
          ],
          v,
        ),
        expectedSolution: ['north'],
        hintExplorer: 'Di Peta [M] dan ceruk batu gelap, gerbang menghadap lurus ke arah Utara (000°).',
        hintCryptic: 'Arah sejajar garis lurus dari tempat kedatangan awal.',
      });
    }

    if (tier === 'hardcore') {
      stages.push({
        id: 'l1_stage_protocol',
        title: 'Tahap IV — Sumpah Konservasi Lapangan (Hardcore)',
        kind: 'deduction',
        prompt: 'Sebelum palang batu diturunkan, verifikasi standar dokumentasi non-destruktif arkeologi.',
        options: rotateOptions(
          [
            { id: 'non_contact', label: 'Pemindaian optik & pencahayaan terkendali tanpa kontak fisik' },
            { id: 'scrubbing', label: 'Pembersihan dinding dengan sikat kawat sebelum difoto' },
            { id: 'flash_direct', label: 'Pengambilan fragmen batu gamping sebagai bukti fisik' },
          ],
          v,
        ),
        expectedSolution: ['non_contact'],
        hintExplorer: 'Pilih metode dokumentasi non-kontak.',
        hintCryptic: 'Pelestarian mengutamakan pengamatan optik tanpa menyentuh.',
      });
    }

    return {
      id: puzzleId,
      levelId: 1,
      variantIndex: v,
      title: 'Prasasti Segel Gerbang Leang-Leang',
      subtitle: `Kompleksitas: ${cfg.puzzleComplexity} · Varian #${v + 1}`,
      difficulty,
      maxMistakes: cfg.maxPuzzleMistakes,
      stages,
    };
  }

  if (puzzleId === 'puzzle_l2_karst_synthesis') {
    const l2MatchingLeft =
      v === 1
        ? [
            'Ekologi Lembah Sawah',
            'Geologi Karstifikasi',
            'Seni Cadas Ceruk Teduh',
            ...(tier !== 'explorer' ? ['Fauna Prasejarah'] : []),
          ]
        : [
            'Geologi Karstifikasi',
            'Seni Cadas Ceruk Teduh',
            'Ekologi Lembah Sawah',
            ...(tier !== 'explorer' ? ['Fauna Prasejarah'] : []),
          ];

    const l2MatchingExpected =
      v === 1
        ? tier === 'explorer'
          ? ['hidrologi', 'caco3', 'kalsit']
          : ['hidrologi', 'caco3', 'kalsit', 'endemik']
        : tier === 'explorer'
          ? ['caco3', 'kalsit', 'hidrologi']
          : ['caco3', 'kalsit', 'hidrologi', 'endemik'];

    const l2SeqExpected =
      v === 2
        ? tier === 'explorer'
          ? ['lukisan', 'hunian', 'pelarutan']
          : ['preservasi', 'lukisan', 'hunian', 'pelarutan']
        : tier === 'explorer'
          ? ['pelarutan', 'hunian', 'lukisan']
          : ['pelarutan', 'hunian', 'lukisan', 'preservasi'];

    const l2Stages: PuzzleStageDef[] = [
      {
        id: `l2_stage_matching_v${v}`,
        title: 'Tahap I — Sintesis Bukti Lembah Karst',
        kind: 'matching',
        prompt: 'Hubungkan setiap disiplin ilmu di Lembah Maros dengan temuan lapangan terverifikasi.',
        leftPrompts: l2MatchingLeft,
        options: rotateOptions(
          [
            { id: 'caco3', label: 'Pelarutan batu gamping CaCO3', crypticLabel: 'Erosi kimia karbonat' },
            { id: 'kalsit', label: 'Pengawetan oker oleh lapisan kalsit', crypticLabel: 'Mineral oksida & speleothem' },
            { id: 'hidrologi', label: 'Mata air karst mengairi sawah', crypticLabel: 'Siklus air bawah kapur' },
            ...(tier !== 'explorer'
              ? [
                  { id: 'endemik', label: 'Babirusa & Anoa endemik Sulawesi', crypticLabel: 'Satwa endemik lokal' },
                  { id: 'palsu', label: 'Aktivasi vulkanik dasar gua', crypticLabel: 'Endapan magma' },
                ]
              : []),
          ],
          v,
        ),
        expectedSolution: l2MatchingExpected,
        hintExplorer:
          'Karst = pelarutan CaCO3; Seni Cadas = oker & lapisan kalsit; Ekologi = mata air sawah; Fauna = Babirusa & Anoa.',
        hintCryptic: 'Padankan proses kimiawi batu, pelindung pigmen, siklus air, dan satwa lokal.',
      },
      {
        id: `l2_stage_sequence_v${v}`,
        title:
          v === 2
            ? 'Tahap II — Penelusuran Stratigrafi Mundur (Varian #3)'
            : 'Tahap II — Rekonstruksi Lapisan Pembentukan Situs',
        kind: 'sequence',
        prompt:
          v === 2
            ? 'Varian Replay #3: Urutkan lapisan penemuan dari permukaan termuda menuju dasar geologis tertua!'
            : 'Urutkan proses terbentuknya jejak hunian prasejarah di kawasan Leang-Leang secara kronologis.',
        crypticPrompt:
          v === 2
            ? 'Telusuri dari jejak paling akhir di dinding hingga pembentukan awal batu kapur.'
            : 'Susun tahapan dari pembentukan tebing kapur hingga terciptanya lukisan cadas yang lestari.',
        options: rotateOptions(
          [
            { id: 'pelarutan', label: 'Karstifikasi membentuk menara & ceruk', crypticLabel: 'Pelarutan Kapur Purba' },
            { id: 'hunian', label: 'Manusia menghuni ceruk dekat air & fauna', crypticLabel: 'Adaptasi Lembah Subur' },
            { id: 'lukisan', label: 'Pembuatan stensil oker merah di dinding', crypticLabel: 'Ekspresi Seni Cadas' },
            ...(tier !== 'explorer'
              ? [{ id: 'preservasi', label: 'Kalsit & konservasi menjaga pesan budaya', crypticLabel: 'Pelestarian Lintas Zaman' }]
              : []),
          ],
          v,
        ),
        expectedSolution: l2SeqExpected,
        hintExplorer:
          v === 2
            ? 'Urutan mundur dari permukaan terbaru (preservasi/lukisan) menuju pelarutan kapur purba.'
            : 'Batu kapur larut membentuk gua -> manusia menghuni lembah -> melukis di dinding -> lestari.',
        hintCryptic:
          v === 2
            ? 'Mundur dari lapisan teratas ke dasar geologi.'
            : 'Geologi mendahului ekologi hunian, lalu ekspresi budaya dan pelestariannya.',
      },
    ];

    if (tier !== 'explorer') {
      l2Stages.push({
        id: 'l2_stage_fragment',
        title: 'Tahap III — Validasi Kepingan Pengetahuan I: JEJAK',
        kind: 'deduction',
        prompt: 'Mengapa Kepingan Pengetahuan pertama dari lembah Maros ini diberi nama "JEJAK"?',
        options: rotateOptions(
          [
            {
              id: 'jejak_meaning',
              label: 'Karena ia menandai bukti awal kehadiran manusia & relasinya dengan bentang karst.',
              crypticLabel: 'Bukti Awal Kehadiran & Bentang Alam',
            },
            {
              id: 'treasure_map',
              label: 'Karena menjadi peta koordinat peti logam mulia di dasar sungai.',
              crypticLabel: 'Penanda Harta Benda',
            },
            {
              id: 'modern_trail',
              label: 'Karena menunjukkan jalur jalan raya modern kecamatan.',
              crypticLabel: 'Infrastruktur Modern',
            },
          ],
          v,
        ),
        expectedSolution: ['jejak_meaning'],
        hintExplorer: 'JEJAK melambangkan jejak kehadiran manusia prasejarah di kawasan karst Maros.',
        hintCryptic: 'Pilih makna arkeologis yang berkaitan dengan kehadiran manusia purba.',
      });
    }

    if (tier === 'hardcore') {
      l2Stages.push({
        id: 'l2_stage_hardcore_synthesis',
        title: 'Tahap IV — Sintesis Akhir Arkeolog (Hardcore)',
        kind: 'deduction',
        prompt: 'Simpulkan batas tegas antara fakta arkeologi Maros dan narasi fiksi ekspedisi permainan ini.',
        options: rotateOptions(
          [
            {
              id: 'fact_vs_fiction',
              label: 'Karst Maros & seni cadas oker adalah fakta; jurnal 1987 & kepingan adalah fiksi.',
            },
            {
              id: 'all_fiction',
              label: 'Seluruh kawasan Leang-Leang dan lukisan cap tangan adalah lokasi fiksi.',
            },
            {
              id: 'all_fact',
              label: 'Peti sandi dan Kepingan JEJAK merupakan artefak resmi yang digali pada 1987.',
            },
          ],
          v,
        ),
        expectedSolution: ['fact_vs_fiction'],
        hintExplorer: 'Pisahkan fakta arkeologi nyata dengan unsur fiksi cerita game.',
        hintCryptic: 'Taman Prasejarah dan seni cadas nyata; mekanisme kepingan adalah narasi.',
      });
    }

    return {
      id: puzzleId,
      levelId: 2,
      variantIndex: v,
      title: 'Monumen Sintesis Kepingan JEJAK',
      subtitle: `Kompleksitas: ${cfg.puzzleComplexity} · Varian #${v + 1}`,
      difficulty,
      maxMistakes: cfg.maxPuzzleMistakes,
      stages: l2Stages,
    };
  }

  // LEVEL 3B — ARCHAEOLOGIST CHALLENGE TRIAL
  if (puzzleId === 'puzzle_l3_challenge_trial') {
    const challengeStages: PuzzleStageDef[] = [
      {
        id: `l3_chal_dating_v${v}`,
        title: 'Ujian I — Validasi Penanggalan & Teknologi Toalean',
        kind: 'matching',
        prompt: 'Padankan setiap bukti arkeologi Sulawesi Selatan dengan metode atau identitas ilmiahnya secara presisi.',
        leftPrompts:
          v === 1
            ? ['Maros Point (Budaya Toalean)', 'Speleothem CaCO3', 'Lesung Hematit (Fe2O3)']
            : ['Speleothem CaCO3', 'Maros Point (Budaya Toalean)', 'Lesung Hematit (Fe2O3)'],
        options: rotateOptions(
          [
            { id: 'u_series', label: 'Penanggalan Seri-Uranium usia minimum seni cadas', crypticLabel: 'Metode U-Series' },
            { id: 'chert', label: 'Alat serpih rijang bergerigi masa Holosen', crypticLabel: 'Mikrolitik Rijang' },
            { id: 'pigment', label: 'Penghalus mineral oker merah stensil tangan', crypticLabel: 'Preparasi Oksida Besi' },
            { id: 'fake_gold', label: 'Logam campuran abad pertengahan Eropa', crypticLabel: 'Instrumen Logam Muda' },
          ],
          v,
        ),
        expectedSolution:
          v === 1 ? ['chert', 'u_series', 'pigment'] : ['u_series', 'chert', 'pigment'],
        hintExplorer: 'Speleothem = Seri-Uranium; Maros Point = Alat serpih rijang; Hematit = Pigmen oker merah.',
        hintCryptic: 'Pasangkan endapan kapur dengan radiometri, rijang dengan Toalean, dan hematit dengan pewarna.',
      },
      {
        id: `l3_chal_ethics_v${v}`,
        title: 'Ujian II — Pemisahan Fakta Sejarah & Fiksi Ekspedisi',
        kind: 'deduction',
        prompt:
          'Dalam Ujian Tantangan Arkeolog, manakah pernyataan yang menjaga integritas fakta sejarah Sulawesi Selatan sekaligus memahami narasi game?',
        options: rotateOptions(
          [
            {
              id: 'integrity',
              label:
                'Bentang karst Maros, seni cadas oker, penanggalan speleothem, dan budaya Toalean adalah fakta; The Lost Archive, prisma kalsit, dan keempat Kepingan Pengetahuan adalah fiksi permainan.',
              crypticLabel: 'Pemisahan Fakta Karst/Toalean & Fiksi Sanctum',
            },
            {
              id: 'myth',
              label:
                'Seluruh ruang bawah tanah The Lost Archive dan Kodeks Perunggu adalah situs galian arkeologi resmi tahun 1987.',
              crypticLabel: 'Klaim Fiksi sebagai Fakta',
            },
            {
              id: 'deny',
              label:
                'Kawasan Maros-Pangkep dan Maros Point hanyalah rekaan fiksi tanpa bukti ilmiah.',
              crypticLabel: 'Penyangkalan Fakta Sejarah',
            },
          ],
          v,
        ),
        expectedSolution: ['integrity'],
        hintExplorer: 'Fakta nyata mencakup karst Maros, oker, U-series, dan Toalean; ruang rahasia & kepingan adalah fiksi.',
        hintCryptic: 'Jaga garis tegas antara arkeologi terverifikasi dan bingkai cerita permainan.',
      },
    ];

    if (tier !== 'explorer') {
      challengeStages.push({
        id: 'l3_chal_order',
        title: 'Ujian III — Hierarki Empat Kepingan Warisan',
        kind: 'sequence',
        prompt: 'Susun lengkap empat Kepingan Pengetahuan dari akar fisik menuju amanah pelestarian.',
        options: rotateOptions(
          [
            { id: 'jejak', label: 'JEJAK · Bukti Kehadiran', crypticLabel: 'I · Tapak' },
            { id: 'kehidupan', label: 'KEHIDUPAN · Fauna & Lembah', crypticLabel: 'II · Ekologi' },
            { id: 'keterampilan', label: 'KETERAMPILAN · Mikrolitik & Pigmen', crypticLabel: 'III · Teknologi' },
            { id: 'amanah', label: 'AMANAH · Pelestarian Budaya', crypticLabel: 'IV · Tanggung Jawab' },
          ],
          v,
        ),
        expectedSolution: ['jejak', 'kehidupan', 'keterampilan', 'amanah'],
        hintExplorer: 'JEJAK -> KEHIDUPAN -> KETERAMPILAN -> AMANAH.',
        hintCryptic: 'Dari kehadiran fisik, kehidupan hayati, kecakapan teknik, hingga tanggung jawab moral.',
      });
    }

    return {
      id: puzzleId,
      levelId: 3,
      variantIndex: v,
      title: 'Monumen Tantangan Arkeolog',
      subtitle: `Ujian Presisi Sanctum · Varian #${v + 1}`,
      difficulty,
      maxMistakes: Math.min(cfg.maxPuzzleMistakes, 2),
      stages: challengeStages,
    };
  }

  // LEVEL 3A — THE LOST ARCHIVE MAIN ENDGAME SANCTUM PUZZLE
  const archiveMatchLeft =
    v === 1
      ? ['Kepingan II: KEHIDUPAN', 'Kepingan III: KETERAMPILAN', 'Kepingan I: JEJAK', 'Kepingan IV: AMANAH']
      : ['Kepingan I: JEJAK', 'Kepingan II: KEHIDUPAN', 'Kepingan III: KETERAMPILAN', 'Kepingan IV: AMANAH'];

  const archiveMatchExpected =
    v === 1
      ? ['relasi_fauna', 'teknik_litik', 'stensil_karst', 'konservasi_budaya']
      : ['stensil_karst', 'relasi_fauna', 'teknik_litik', 'konservasi_budaya'];

  const archiveStages: PuzzleStageDef[] = [
    {
      id: `l3_stage_pillars_matching_v${v}`,
      title: 'Tahap I — Penyatuan Empat Kepingan Pengetahuan',
      kind: 'matching',
      prompt: 'Satukan keempat Kepingan Pengetahuan di Sanctum The Lost Archive dengan pilar makna sejarahnya.',
      leftPrompts: archiveMatchLeft,
      options: rotateOptions(
        [
          {
            id: 'stensil_karst',
            label: 'Stensil tangan oker & hunian gua karst Maros',
            crypticLabel: 'Tapak Oker di Karst',
          },
          {
            id: 'relasi_fauna',
            label: 'Hubungan manusia dengan babirusa, anoa, & mata air lembah',
            crypticLabel: 'Harmoni Fauna & Air',
          },
          {
            id: 'teknik_litik',
            label: 'Keahlian pemangkahan alat batu Toalean & racikan mineral oker',
            crypticLabel: 'Teknologi Serpih & Pigmen',
          },
          {
            id: 'konservasi_budaya',
            label: 'Tanggung jawab menjaga & meneliti warisan tanpa merusak',
            crypticLabel: 'Amanah Pelestarian',
          },
        ],
        v,
      ),
      expectedSolution: archiveMatchExpected,
      hintExplorer:
        'JEJAK = stensil karst; KEHIDUPAN = fauna & air; KETERAMPILAN = teknik batu/pigmen; AMANAH = pelestarian.',
      hintCryptic: 'Hubungkan masing-masing nilai dengan bukti kehadiran, ekologi, teknologi, dan etika.',
    },
    {
      id: `l3_stage_sequence_sanctum_v${v}`,
      title:
        v === 2
          ? 'Tahap II — Ritual Penutupan Arsip Terbalik (Varian #3)'
          : 'Tahap II — Kronologi Pesan Peradaban Kuno',
      kind: 'sequence',
      prompt:
        v === 2
          ? 'Varian Replay #3: Kunci segel Sanctum dari AMANAH -> KETERAMPILAN -> KEHIDUPAN -> JEJAK.'
          : 'Susun urutan 4 Kepingan Pengetahuan pada Altar Utama The Lost Archive.',
      crypticPrompt:
        v === 2
          ? 'Susun mundur dari tanggung jawab masa kini hingga jejak leluhur pertama.'
          : 'Dari jejak pertama menuju amanah abadi.',
      options: rotateOptions(
        [
          { id: 'jejak', label: '1. JEJAK', crypticLabel: 'I · Stensil' },
          { id: 'kehidupan', label: '2. KEHIDUPAN', crypticLabel: 'II · Babirusa' },
          { id: 'keterampilan', label: '3. KETERAMPILAN', crypticLabel: 'III · Maros Point' },
          { id: 'amanah', label: '4. AMANAH', crypticLabel: 'IV · Pelestarian' },
        ],
        v,
      ),
      expectedSolution:
        v === 2
          ? ['amanah', 'keterampilan', 'kehidupan', 'jejak']
          : ['jejak', 'kehidupan', 'keterampilan', 'amanah'],
      hintExplorer:
        v === 2
          ? 'Urutan dibalik: AMANAH -> KETERAMPILAN -> KEHIDUPAN -> JEJAK.'
          : 'JEJAK -> KEHIDUPAN -> KETERAMPILAN -> AMANAH.',
      hintCryptic:
        v === 2
          ? 'Mulailah dari pesan moral penutup kembali ke titik awal.'
          : 'Mulailah dari tanda kehadiran manusia menuju amanah.',
    },
  ];

  if (tier !== 'explorer') {
    archiveStages.push({
      id: 'l3_stage_twist',
      title: 'Tahap III — Penyingkapan Pesan Sejati The Lost Archive',
      kind: 'deduction',
      prompt:
        'Seluruh segel Sanctum telah menyatu. Pesan apakah yang sebenarnya ditinggalkan oleh jurnal mentor dan arsip kuno ini?',
      options: rotateOptions(
        [
          {
            id: 'true_message',
            label:
              'Pesan yang dicari bukanlah harta karun fisik, melainkan ajakan untuk memahami sejarah manusia dan melestarikan warisan budaya.',
            crypticLabel: 'Warisan Sejati adalah Pengetahuan & Pelestarian',
          },
          {
            id: 'gold_vault',
            label: 'Ruang bawah tanah ini menyimpan timbunan emas untuk dijual kepada kolektor.',
            crypticLabel: 'Timbunan Logam Mulia',
          },
          {
            id: 'erase_archive',
            label: 'Situs cagar budaya harus disembunyikan dan dilupakan selamanya.',
            crypticLabel: 'Penghapusan Jejak Sejarah',
          },
        ],
        v,
      ),
      expectedSolution: ['true_message'],
      hintExplorer: 'Pesan penutup menegaskan bahwa warisan sejati adalah pemahaman dan pelestarian budaya.',
      hintCryptic: 'Tolak pencarian harta benda; pilih pelestarian pengetahuan.',
    });
  }

  if (tier === 'hardcore') {
    archiveStages.push({
      id: 'l3_stage_hardcore_curatorial',
      title: 'Tahap IV — Sumpah Kurator Agung (Hardcore)',
      kind: 'deduction',
      prompt: 'Tentukan standar etika tertinggi dalam mengelola temuan Museum Digital & situs Leang-Leang.',
      options: rotateOptions(
        [
          {
            id: 'curate_open',
            label: 'Dokumentasi digital non-destruktif, penanggalan ilmiah transparan, dan edukasi publik.',
          },
          {
            id: 'monopoly',
            label: 'Monopoli akses eksklusif tanpa memisahkan fakta sejarah dan fiksi.',
          },
          {
            id: 'chisel_wall',
            label: 'Memotong bagian tebing stensil tangan agar mudah dipindahkan.',
          },
        ],
        v,
      ),
      expectedSolution: ['curate_open'],
      hintExplorer: 'Dokumentasi digital non-destruktif dan edukasi publik adalah kunci kuratorial modern.',
      hintCryptic: 'Pilih pelestarian berbasis dokumentasi dan keterbukaan ilmiah.',
    });
  }

  return {
    id: puzzleId,
    levelId: 3,
    variantIndex: v,
    title: 'Altar Utama The Lost Archive',
    subtitle: `Klimaks Ekspedisi · ${cfg.puzzleComplexity} · Varian #${v + 1}`,
    difficulty,
    maxMistakes: cfg.maxPuzzleMistakes,
    stages: archiveStages,
  };
}

export function evaluatePuzzleStage(stage: PuzzleStageDef, submitted: string[]): StageEvaluationResult {
  if (stage.kind === 'deduction') {
    const picked = submitted[0];
    const ok = Boolean(picked) && picked === stage.expectedSolution[0];
    return {
      solved: ok,
      correctCount: ok ? 1 : 0,
      totalCount: 1,
      feedback: ok
        ? 'Validasi deduksi tepat!'
        : 'Deduksi belum sesuai dengan bukti lapangan.',
    };
  }

  // 'sequence' or 'matching'
  const total = stage.expectedSolution.length;
  if (submitted.length !== total || submitted.some((s) => !s)) {
    return {
      solved: false,
      correctCount: 0,
      totalCount: total,
      feedback: `Lengkapi seluruh ${total} slot jawaban terlebih dahulu.`,
    };
  }

  let correctCount = 0;
  for (let i = 0; i < total; i++) {
    if (submitted[i] === stage.expectedSolution[i]) {
      correctCount++;
    }
  }

  const solved = correctCount === total;
  return {
    solved,
    correctCount,
    totalCount: total,
    feedback: solved
      ? 'Susunan artefak & data terverifikasi sempurna!'
      : `${correctCount} dari ${total} posisi sudah tepat. Periksa kembali bukti riset.`,
  };
}
