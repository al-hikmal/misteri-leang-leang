export type FyiCategory = 'Arkeologi' | 'Geologi' | 'Budaya Lokal' | 'Konservasi';

export interface FyiCard {
  id: string;
  levelId: 0 | 1 | 2 | 3;
  mission: string;
  title: string;
  category: FyiCategory;
  summary: string;
  quizHint: string;
  sourceLabel: string;
  sourceUrl?: string;
}

export const FYI_CARDS: FyiCard[] = [
  { id: 'fyi_lv0_research_1950', levelId: 0, mission: 'Prolog', title: 'Penelitian awal di Maros', category: 'Arkeologi', summary: 'H.R. van Heekeren melakukan penggalian di Leang Pettae pada 1950. Catatan awal penelitian menjadi konteks perjalanan lapangan dalam game.', quizHint: 'Nama peneliti yang terkait penggalian Pettae pada 1950 adalah H.R. van Heekeren.', sourceLabel: 'H.R. van Heekeren, The Stone Age of Indonesia', sourceUrl: 'https://tile.loc.gov/storage-services/master/gdc/gdcebookspublic/20/19/66/75/77/2019667577/2019667577.pdf' },
  { id: 'fyi_lv0_fieldwork', levelId: 0, mission: 'Prolog', title: 'Perlengkapan dokumentasi', category: 'Arkeologi', summary: 'Jurnal, peta, dan senter membantu mencatat lokasi serta mengamati permukaan tanpa mengambil atau mengubah benda dari situs.', quizHint: 'Penelitian lapangan mendokumentasikan konteks dan menjaga temuan tetap di tempatnya.', sourceLabel: 'Panduan dokumentasi lapangan arkeologi' },
  { id: 'fyi_lv1_leang_term', levelId: 1, mission: 'Gerbang Utama', title: 'Apa arti “leang”?', category: 'Budaya Lokal', summary: 'Dalam pemakaian lokal Sulawesi Selatan, “leang” merujuk pada gua atau ceruk batu. Nama tempat dapat memiliki konteks bahasa dan sejarah setempat.', quizHint: 'Leang berarti gua atau ceruk.', sourceLabel: 'Keterangan lokal dan nama rupabumi' },
  { id: 'fyi_lv1_site_history', levelId: 1, mission: 'Gerbang Utama', title: 'Taman dibuka untuk umum', category: 'Arkeologi', summary: 'Situs Leang-Leang dibuka sebagai objek wisata pada 1980; pengelolaan cagar budaya tercatat berlangsung sejak 1981 dan penetapan situs dilakukan pada 1999.', quizHint: 'Pembukaan untuk umum pada 1980 berbeda dari penetapan cagar budaya 1999.', sourceLabel: 'Data Cagar Budaya Kemendikbud', sourceUrl: 'https://budaya.data.kemdikbud.go.id/cagarbudaya/objek/KB000728' },
  { id: 'fyi_lv1_conservation', levelId: 1, mission: 'Gerbang Utama', title: 'Etika di situs gua', category: 'Konservasi', summary: 'Jangan menyentuh lukisan atau mengambil benda dari kawasan. Ikuti jalur pengunjung dan arahan petugas agar permukaan rapuh tidak terganggu.', quizHint: 'Pengunjung mengamati dari jalur yang ditentukan dan tidak menyentuh permukaan.', sourceLabel: 'Panduan konservasi situs cagar budaya' },
  { id: 'fyi_m2_karst', levelId: 1, mission: 'Taman Batu', title: 'Bentang alam karst', category: 'Geologi', summary: 'Menara dan ceruk di Maros-Pangkep terbentuk terutama melalui pelarutan batu gamping oleh air selama waktu geologi yang panjang.', quizHint: 'Pelarutan batu gamping membentuk bentang alam karst.', sourceLabel: 'Kajian karst Maros-Pangkep' },
  { id: 'fyi_m2_mollusks', levelId: 1, mission: 'Taman Batu', title: 'Jejak lingkungan masa lalu', category: 'Geologi', summary: 'Fosil dan endapan laut pada batu gamping dapat membantu peneliti memahami lingkungan pembentukan batuan dan perubahan bentang alam.', quizHint: 'Fosil laut menjadi petunjuk lingkungan masa lalu, bukan benda yang perlu diambil.', sourceLabel: 'Panduan geologi kawasan karst' },
  { id: 'fyi_m2_landscape', levelId: 1, mission: 'Taman Batu', title: 'Batu gamping dan laut purba', category: 'Geologi', summary: 'Batu gamping kawasan ini menyimpan rekaman pengendapan laut purba. Formasi yang terlihat sekarang merupakan hasil perubahan geologi jangka panjang.', quizHint: 'Batu gamping dapat merekam pengendapan laut purba.', sourceLabel: 'Kajian geologi Maros-Pangkep' },
  { id: 'fyi_m3_hand_stencils', levelId: 2, mission: 'Leang Pettakere', title: 'Cap tangan prasejarah', category: 'Arkeologi', summary: 'Cap tangan dibuat dengan menempatkan tangan pada permukaan lalu menyebarkan pigmen di sekelilingnya. Bentuk jari yang tidak lengkap tidak memiliki satu tafsir universal.', quizHint: 'Cap tangan adalah gambar negatif yang dibuat dengan pigmen di sekeliling tangan.', sourceLabel: 'Kajian seni cadas Sulawesi' },
  { id: 'fyi_m3_pigment', levelId: 2, mission: 'Leang Pettakere', title: 'Pigmen merah', category: 'Arkeologi', summary: 'Oker yang mengandung oksida besi merupakan pigmen merah yang dikenal dalam seni cadas. Pengamatan game dilakukan tanpa menyentuh panel.', quizHint: 'Pigmen merah berhubungan dengan mineral oksida besi/oker.', sourceLabel: 'Kajian pigmen seni cadas' },
  { id: 'fyi_m3_babirusa', levelId: 2, mission: 'Leang Pettakere', title: 'Figur fauna pada panel', category: 'Arkeologi', summary: 'Panel Leang Pettakere dikenal dengan cap tangan dan figur babirusa. Tafsir motif perlu dibedakan dari fakta yang benar-benar dapat diamati.', quizHint: 'Babirusa merupakan salah satu figur fauna yang dilukiskan di Leang Pettakere.', sourceLabel: 'Kajian seni cadas Leang-Leang' },
  { id: 'fyi_m4_toala', levelId: 3, mission: 'Leang Pettae', title: 'Tradisi alat batu Toalean', category: 'Arkeologi', summary: 'Temuan alat serpih dan lancipan di Sulawesi Selatan menjadi bagian penting kajian tradisi arkeologi Toalean. Bentuk artefak dan lapisan temuan membantu membangun interpretasi.', quizHint: 'Alat serpih dan lancipan merupakan jenis temuan yang dipelajari dalam konteks Toalean.', sourceLabel: 'Kajian arkeologi Toalean' },
  { id: 'fyi_m4_dating', levelId: 3, mission: 'Leang Pettae', title: 'Penanggalan seni cadas', category: 'Arkeologi', summary: 'Penanggalan kerak mineral yang menutupi pigmen dapat memberi batas usia minimum pada lukisan. Hasil untuk satu gua tidak otomatis berlaku pada gua lain.', quizHint: 'Kerak mineral di atas pigmen dapat membantu menetapkan usia minimum.', sourceLabel: 'Oktaviana et al., Nature 2024', sourceUrl: 'https://www.nature.com/articles/s41586-024-07541-7' },
  { id: 'fyi_m4_conservation', levelId: 3, mission: 'Leang Pettae', title: 'Konservasi permukaan gua', category: 'Konservasi', summary: 'Kelembapan, pertumbuhan mikroorganisme, dan sentuhan dapat memengaruhi permukaan seni cadas. Amati dari jarak aman dan ikuti batas akses situs.', quizHint: 'Tidak menyentuh lukisan adalah tindakan konservasi dasar.', sourceLabel: 'Kajian konservasi seni cadas Leang Pettae' },
];

export const FYI_BY_ID = new Map(FYI_CARDS.map((card) => [card.id, card]));

export const FYI_REWARDS_BY_INTERACTABLE: Record<string, string[]> = {
  l0_journal: ['fyi_lv0_research_1950'],
  l0_photo_map: ['fyi_lv0_fieldwork'],
  npc_daeng_rannu: ['fyi_lv1_conservation'],
  npc_dr_ratna: ['fyi_m2_karst'],
  npc_ardi: ['fyi_lv1_leang_term'],
  l1_research_map: ['fyi_lv1_site_history'],
  l1_board_welcome: ['fyi_lv1_leang_term'],
  l1_board_rockart: ['fyi_lv1_conservation'],
  l1_board_karst: ['fyi_m2_karst'],
  l1_stone_shells: ['fyi_m2_mollusks'],
  l1_stone_outcrop: ['fyi_m2_landscape'],
  l1_stone_tower: ['fyi_m2_karst'],
  petta_kere_hand_stencils: ['fyi_m3_hand_stencils'],
  petta_kere_rock_art_babirusa: ['fyi_m3_babirusa'],
  petta_kere_pigment_panel: ['fyi_m3_pigment'],
  l3_station_toalean: ['fyi_m4_toala'],
  l3_station_speleothem: ['fyi_m4_dating'],
  l3_station_conservation: ['fyi_m4_conservation'],
};

export function getFyiCards(ids: string[]): FyiCard[] {
  return ids.map((id) => FYI_BY_ID.get(id)).filter((card): card is FyiCard => card !== undefined);
}
