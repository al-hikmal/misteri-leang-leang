export interface GateQuizQuestion {
  id: string;
  prompt: string;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  fyiId: string;
  explanation: string;
}

export interface GateQuizDef {
  id: 'quiz_gate_lv1' | 'quiz_stone_garden' | 'quiz_pettakere' | 'quiz_pettae_final';
  levelId: 1 | 2 | 3;
  title: string;
  subtitle: string;
  requiredFyiIds: string[];
  questions: GateQuizQuestion[];
  nextLevel: number | null;
  passMessage: string;
}

const q = (id: string, prompt: string, fyiId: string, answer: string, wrong1: string, wrong2: string, explanation: string): GateQuizQuestion => ({
  id, prompt, fyiId, correctOptionId: 'correct', explanation,
  options: [
    { id: 'correct', label: answer },
    { id: 'wrong-a', label: wrong1 },
    { id: 'wrong-b', label: wrong2 },
  ],
});

export const GATE_QUIZZES: GateQuizDef[] = [
  {
    id: 'quiz_gate_lv1', levelId: 1, title: 'Verifikasi Gerbang Utama',
    subtitle: 'Jawab berdasarkan tiga Kartu FYI Gerbang yang sudah Anda pelajari.',
    requiredFyiIds: ['fyi_lv1_leang_term', 'fyi_lv1_site_history', 'fyi_lv1_conservation'], nextLevel: null,
    passMessage: 'Verifikasi selesai. Daeng Rannu membuka akses menuju kawasan Taman Batu.',
    questions: [
      q('gate-1', 'Apa arti “leang” dalam pemakaian lokal Sulawesi Selatan?', 'fyi_lv1_leang_term', 'Gua atau ceruk batu', 'Sungai besar', 'Puncak gunung', 'Kartu FYI menjelaskan arti lokal leang sebagai gua atau ceruk.'),
      q('gate-2', 'Kapan Taman Prasejarah Leang-Leang pertama kali dibuka untuk umum sebagai objek wisata?', 'fyi_lv1_site_history', '1980', '1950', '1999', 'Pembukaan umum pada 1980 berbeda dari penetapan situs cagar budaya pada 1999.'),
      q('gate-3', 'Bagaimana sikap yang tepat saat berada di sekitar seni cadas?', 'fyi_lv1_conservation', 'Mengamati dari jalur aman tanpa menyentuh', 'Menyentuh permukaan untuk menguji pigmen', 'Membawa pulang serpihan sebagai sampel', 'Tidak menyentuh dan tidak mengambil benda merupakan aturan dasar konservasi.'),
    ],
  },
  {
    id: 'quiz_stone_garden', levelId: 1, title: 'Uji Analisis Taman Batu',
    subtitle: 'Gunakan Kartu FYI Taman Batu untuk membuka jalur menuju sungai.',
    requiredFyiIds: ['fyi_m2_karst', 'fyi_m2_mollusks', 'fyi_m2_landscape'], nextLevel: 2,
    passMessage: 'Analisis Taman Batu tervalidasi. Jalur sungai dan Leang Pettakere terbuka.',
    questions: [
      q('stone-1', 'Proses utama apa yang membentuk banyak ceruk pada batu gamping?', 'fyi_m2_karst', 'Pelarutan batu gamping oleh air', 'Pembekuan lava', 'Tiupan angin yang melelehkan batu', 'Karst terbentuk melalui pelarutan batuan karbonat oleh air.'),
      q('stone-2', 'Apa yang dapat ditunjukkan fosil moluska pada batuan?', 'fyi_m2_mollusks', 'Petunjuk lingkungan masa lalu', 'Jadwal migrasi modern', 'Lokasi logam buatan', 'Fosil menjadi bukti untuk menafsirkan lingkungan pengendapan.'),
      q('stone-3', 'Batu gamping kawasan karst dapat menyimpan rekaman dari lingkungan apa?', 'fyi_m2_landscape', 'Laut purba', 'Gurun es modern', 'Kawah lava aktif', 'Endapan karbonat dapat terbentuk pada lingkungan laut purba.'),
    ],
  },
  {
    id: 'quiz_pettakere', levelId: 2, title: 'Kuis Seni Cadas Leang Pettakere',
    subtitle: 'Jawab dari Kartu FYI panel seni cadas dan pigmen.',
    requiredFyiIds: ['fyi_m3_hand_stencils', 'fyi_m3_pigment', 'fyi_m3_babirusa'], nextLevel: 3,
    passMessage: 'Pengamatan Pettakere tersimpan. Rute menuju Leang Pettae terbuka.',
    questions: [
      q('petta-kere-1', 'Bagaimana cap tangan dengan pigmen umumnya dibuat?', 'fyi_m3_hand_stencils', 'Pigmen disebarkan di sekeliling tangan yang ditempelkan', 'Jari diukir dalam pada batu', 'Cat dituangkan ke cetakan logam', 'Cap tangan merupakan gambar negatif pada permukaan gua.'),
      q('petta-kere-2', 'Mineral apa yang umum terkait pigmen merah seni cadas?', 'fyi_m3_pigment', 'Oker atau oksida besi', 'Garam dapur', 'Serbuk arang biru', 'Oker merah mengandung mineral oksida besi.'),
      q('petta-kere-3', 'Figur fauna apa yang dikenal pada panel Leang Pettakere?', 'fyi_m3_babirusa', 'Babirusa', 'Penguin', 'Unta', 'Panel Leang Pettakere dikenal dengan figur babirusa dan cap tangan.'),
    ],
  },
  {
    id: 'quiz_pettae_final', levelId: 3, title: 'Sintesis Akhir Leang Pettae',
    subtitle: 'Verifikasi temuan Toalean, metode penanggalan, dan konservasi.',
    requiredFyiIds: ['fyi_m4_toala', 'fyi_m4_dating', 'fyi_m4_conservation'], nextLevel: null,
    passMessage: 'Laporan akhir terverifikasi oleh tim. Ekspedisi Leang Pettae selesai.',
    questions: [
      q('pettae-1', 'Jenis temuan apa yang dikaji dalam konteks tradisi Toalean?', 'fyi_m4_toala', 'Alat serpih dan lancipan', 'Koin industri modern', 'Porselen abad ke-20', 'Bentuk alat dan konteks lapisannya digunakan untuk meneliti tradisi Toalean.'),
      q('pettae-2', 'Apa yang bisa disimpulkan dari kerak mineral di atas pigmen?', 'fyi_m4_dating', 'Batas usia minimum lukisan di bawahnya', 'Usia pasti semua lukisan di Sulawesi', 'Nama pembuat lukisan', 'Penanggalan lapisan penutup memberi batas minimum, bukan tanggal universal.'),
      q('pettae-3', 'Tindakan mana yang mendukung konservasi panel?', 'fyi_m4_conservation', 'Mengamati dari jarak aman dan tidak menyentuh', 'Mendekatkan senter hingga menyentuh dinding', 'Mengusap permukaan sebelum difoto', 'Permukaan gua rapuh; pengunjung mengikuti batas akses dan tidak menyentuh.'),
    ],
  },
];

export const GATE_QUIZ_BY_ID = new Map(GATE_QUIZZES.map((quiz) => [quiz.id, quiz]));
export const getGateQuiz = (id: string) => GATE_QUIZ_BY_ID.get(id as GateQuizDef['id']);
