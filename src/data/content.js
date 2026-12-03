/**
 * content.js
 * Seluruh konten edukasi, dialog roh penjaga, soal kuis per zona, teka-teki akhir,
 * dan pesan pelestarian dalam Bahasa Indonesia, terpisah dari logika game.
 *
 * Catatan akurasi:
 * - Fakta bersumber langsung dari deskripsi situs nyata Taman Arkeologi Leang-Leang
 *   (Kel. Leang-Leang, Kec. Bantimurung, Kab. Maros, Sulawesi Selatan).
 * - Tidak mengarang angka usia lukisan atau tanggal di luar referensi yang pasti.
 * - Item yang masih perlu rujukan BPCB lanjutan ditandai `// VERIFIKASI`.
 */

export const GAME_TITLE = 'Misteri Leang-Leang';
export const GAME_SUBTITLE = 'The Lost Message of Ancient Civilization';

export const HOW_TO_PLAY = [
  'Gunakan tombol W, A, S, D (atau tombol panah) untuk berjalan menjelajahi empat zona Taman Arkeologi Leang-Leang.',
  'Seret mouse pada layar 3D untuk memutar sudut pandang kamera di sekitar karakter.',
  'Dekati objek pengetahuan bercahaya atau Roh Penjaga, lalu tekan E untuk membaca kartu fakta atau berdialog.',
  'Kumpulkan 3 objek pengetahuan di setiap zona sebelum berbicara dengan Roh Penjaga untuk mengikuti kuis 4 soal.',
  'Raih minimal skor 3 dari 4 pada kuis zona untuk mendapatkan satu Serpihan Pesan dan membuka penghalang ke zona berikutnya.',
  'Tekan J kapan saja untuk membuka Jurnal dan meninjau ulang kartu fakta, atau Esc untuk menjeda permainan.',
];

export const INTRO_SCREENS = [
  {
    title: 'Senja di Karst Maros-Pangkep',
    body: 'Sebagai juru arsip muda, kamu tiba di Taman Arkeologi Leang-Leang, Kabupaten Maros, saat cahaya senja menyentuh tebing-tebing kapur purba.',
  },
  {
    title: 'Pesan Leluhur yang Terpecah',
    body: 'Di situs gua prasejarah ini, "Pesan" peradaban kuno yang diwariskan lewat lukisan dinding telah pecah menjadi 4 Serpihan Pesan dan tersebar di empat zona taman.',
  },
  {
    title: 'Menembus Lapisan Cahaya Gua',
    body: 'Jauh di dalam gua, portal cahaya menyingkap masa lalu sebagai bayangan spiritual. Pelajari fakta arkeologi di setiap zona, jawab ujian para Roh Penjaga, dan satukan kembali pesan yang hilang.',
  },
];

// 12 Kartu Fakta Pengetahuan (3 per zona)
export const KNOWLEDGE_CARDS = {
  // ZONA 1: Gerbang & Pusat Informasi
  k1_pusat_info: {
    id: 'k1_pusat_info',
    zoneId: 'zona_1',
    title: 'Situs Cagar Budaya Leang-Leang',
    summary:
      'Taman Arkeologi Leang-Leang berada di Kelurahan Leang-Leang, Kecamatan Bantimurung, Kabupaten Maros, Sulawesi Selatan (sekitar 46 km dari Makassar, luas sekitar 5 hektar). Situs ini dikelola Balai Pelestarian Cagar Budaya Sulawesi Selatan sejak 1981 dan ditetapkan sebagai Situs Cagar Budaya sejak 4 Oktober 1999.',
  },
  k2_replika_lukisan: {
    id: 'k2_replika_lukisan',
    zoneId: 'zona_1',
    title: 'Pusat Informasi Gambar Prasejarah',
    summary:
      'Di dalam kompleks terdapat Pusat Informasi Gambar Prasejarah Sulawesi Selatan dan Tenggara. Fasilitas ini menyajikan replika lukisan dinding gua agar pengunjung dapat mempelajari jejak seni cadas prasejarah tanpa membahayakan lukisan asli di dalam gua.',
  },
  k3_manusia_maros: {
    id: 'k3_manusia_maros',
    zoneId: 'zona_1',
    title: 'Replika Rangka "Manusia Maros"',
    summary:
      'Pusat Informasi juga menampilkan replika rangka "Manusia Maros" yang berasal dari temuan di Leang Jarie pada tahun 2018, dengan perkiraan usia sekitar 2.700 tahun.',
  },

  // ZONA 2: Taman Batu
  k4_bentang_karst: {
    id: 'k4_bentang_karst',
    zoneId: 'zona_2',
    title: 'Bentang Alam Karst Maros-Pangkep',
    summary:
      'Taman Arkeologi Leang-Leang terletak di dalam bentang alam Karst Maros-Pangkep pada koordinat sekitar -4.978, 119.674. Perbukitan batu gamping terjal membentuk banyak ceruk dan gua alami yang menjadi hunian manusia prasejarah.',
  },
  k5_taman_batu: {
    id: 'k5_taman_batu',
    zoneId: 'zona_2',
    title: 'Area Taman Batu',
    summary:
      'Di antara gerbang dan deretan tebing gua, pengunjung melewati area Taman Batu. Gugusan bongkah batu karst alami ini memperlihatkan pelapukan batuan kapur khas kawasan Maros sebelum jalur menanjak menuju kawasan gua.',
  },
  k6_arti_leang: {
    id: 'k6_arti_leang',
    zoneId: 'zona_2',
    title: 'Arti Nama "Leang"',
    summary:
      'Dalam bahasa setempat di Sulawesi Selatan, kata "leang" berarti gua. Karena itu, situs-situs gua prasejarah di kawasan Maros-Pangkep memakai penamaan seperti Leang Pettae, Leang Pettakere, dan Leang Jarie.',
  },

  // ZONA 3: Leang Pettae
  k7_leang_pettae: {
    id: 'k7_leang_pettae',
    zoneId: 'zona_3',
    title: 'Leang Pettae, Penemuan Pertama di Maros',
    summary:
      'Leang Pettae adalah salah satu dari dua gua utama di Taman Arkeologi Leang-Leang. Gua ini merupakan lokasi ditemukannya lukisan dinding prasejarah untuk pertama kalinya di wilayah Maros.',
  },
  k8_cap_tangan: {
    id: 'k8_cap_tangan',
    zoneId: 'zona_3',
    title: 'Lukisan Cap Tangan (Hand Stencil)',
    summary:
      'Di dinding Leang Pettae terdapat lukisan cap tangan (hand stencil). Teknik ini dibuat dengan menempelkan telapak tangan pada dinding batu kapur lalu menyemprotkan pigmen alami di sekeliling jari dan tangan.', // VERIFIKASI: detail proses penyemprotan pigmen umum pada hand stencil
  },
  k9_babirusa_pettae: {
    id: 'k9_babirusa_pettae',
    zoneId: 'zona_3',
    title: 'Figur Babirusa Melompat',
    summary:
      'Selain cap tangan, dinding Leang Pettae menampilkan figur babirusa yang tampak sedang melompat dengan anak panah tertancap di bagian dada—sebuah penggambaran adegan perburuan masyarakat prasejarah.',
  },

  // ZONA 4: Leang Pettakere
  k10_lokasi_pettakere: {
    id: 'k10_lokasi_pettakere',
    zoneId: 'zona_4',
    title: 'Posisi Leang Pettakere di Sebelah Timur',
    summary:
      'Leang Pettakere merupakan gua utama kedua yang berjarak sekitar 300 meter di sebelah timur Leang Pettae. Gua ini berada pada posisi tebing yang lebih tinggi sehingga dicapai pengunjung melalui anak tangga.',
  },
  k11_babirusa_cap_tangan: {
    id: 'k11_babirusa_cap_tangan',
    zoneId: 'zona_4',
    title: 'Babirusa Dikelilingi Cap Tangan',
    summary:
      'Di dalam Leang Pettakere terdapat lukisan dinding berupa figur babirusa yang dikelilingi oleh deretan cap tangan. Pola kombinasi gambar satwa dan cap tangan ini menjadi ciri penting seni cadas di kawasan Maros.',
  },
  k12_microlith_panah: {
    id: 'k12_microlith_panah',
    zoneId: 'zona_4',
    title: 'Alat Batu Serpih Bilah (Microlith)',
    summary:
      'Selain lukisan dinding, di Leang Pettakere juga ditemukan artefak berupa alat batu serpih bilah berukuran kecil (microlith) serta mata anak panah yang menunjukkan keterampilan membuat perkakas berburu.',
  },
};

// Dialog Roh Penjaga di tiap zona
export const GUARDIAN_DIALOGS = {
  zona_1: {
    npcName: 'Roh Penjaga Gerbang',
    incompleteText:
      'Selamat datang di gerbang senja Leang-Leang, juru arsip muda. Sebelum mengambil Serpihan Pesan pertama, pelajari dahulu 3 catatan pengetahuan di sekitar Gerbang dan Pusat Informasi.',
    readyText:
      'Kamu telah membaca seluruh catatan di Gerbang dan Pusat Informasi. Jawablah minimal 3 dari 4 pertanyaan dengan tepat untuk menerima Serpihan Pesan Pertama dan membuka jalan ke Taman Batu.',
  },
  zona_2: {
    npcName: 'Roh Penjaga Taman Batu',
    incompleteText:
      'Batu-batu karst ini menyimpan ingatan lembah Maros-Pangkep. Temukan 3 objek pengetahuan di Taman Batu sebelum aku menguji pemahamanmu.',
    readyText:
      'Tiga prasasti Taman Batu telah terbuka di jurnalmu. Buktikan pemahamanmu melalui 4 pertanyaan ini untuk membuka jalan menuju Leang Pettae.',
  },
  zona_3: {
    npcName: 'Roh Penjaga Leang Pettae',
    incompleteText:
      'Di dalam ceruk Leang Pettae tersimpan bayangan lukisan pertama yang ditemukan di Maros. Amati dan baca ketiga objek pengetahuan di gua ini terlebih dahulu.',
    readyText:
      'Jejak cap tangan dan babirusa melompat telah tercatat. Jawab minimal 3 dari 4 pertanyaan agar jalan tangga menuju Leang Pettakere terbuka.',
  },
  zona_4: {
    npcName: 'Roh Penjaga Leang Pettakere',
    incompleteText:
      'Kamu telah mendaki ke gua tertinggi di sisi timur. Temukan dahulu 3 objek pengetahuan tentang Leang Pettakere, lukisannya, dan artefak batu serpih sebelum menerima serpihan terakhir.',
    readyText:
      'Seluruh pengetahuan di Leang Pettakere sudah kamu himpun. Selesaikan kuis ini untuk meraih Serpihan Pesan Keempat dan membangkitkan Portal Cahaya di ruang dalam gua!',
  },
};

// Kuis 4 soal pilihan ganda untuk setiap zona (lulus jika skor >= 3)
export const ZONE_QUIZZES = {
  zona_1: {
    title: 'Ujian Zona 1: Gerbang & Pusat Informasi',
    questions: [
      {
        question: 'Di kabupaten dan kecamatan manakah Taman Arkeologi Leang-Leang berada?',
        options: [
          'Kecamatan Bantimurung, Kabupaten Maros',
          'Kecamatan Somba Opu, Kabupaten Gowa',
          'Kecamatan Rantepao, Kabupaten Toraja Utara',
          'Kecamatan Tempe, Kabupaten Wajo',
        ],
        correctIndex: 0,
      },
      {
        question: 'Kapan Taman Arkeologi Leang-Leang ditetapkan sebagai Situs Cagar Budaya?',
        options: [
          '17 Agustus 1981',
          '4 Oktober 1999',
          '10 November 2018',
          '1 Januari 1990',
        ],
        correctIndex: 1,
      },
      {
        question: 'Temuan rangka "Manusia Maros" yang replikanya dipamerkan di Pusat Informasi berasal dari gua mana?',
        options: [
          'Leang Pettae (1981)',
          'Leang Pettakere (1999)',
          'Leang Jarie (temuan 2018)',
          'Taman Batu Bantimurung',
        ],
        correctIndex: 2,
      },
      {
        question: 'Berapa perkiraan usia rangka "Manusia Maros" dari Leang Jarie?',
        options: [
          'Sekitar 500 tahun',
          'Sekitar 1.200 tahun',
          'Sekitar 2.700 tahun',
          'Sekitar 10.000 tahun',
        ],
        correctIndex: 2,
      },
    ],
  },
  zona_2: {
    title: 'Ujian Zona 2: Taman Batu Karst',
    questions: [
      {
        question: 'Apa arti kata "leang" dalam bahasa setempat di kawasan Maros?',
        options: [
          'Batu menjulang',
          'Gua',
          'Air terjun',
          'Mata panah',
        ],
        correctIndex: 1,
      },
      {
        question: 'Termasuk dalam bentang alam apakah Taman Arkeologi Leang-Leang?',
        options: [
          'Delta Sungai Saddang',
          'Kaldera Gunung Bawakaraeng',
          'Karst Maros-Pangkep',
          'Lembah Danau Matano',
        ],
        correctIndex: 2,
      },
      {
        question: 'Berapa jarak sekitar Taman Arkeologi Leang-Leang dari Kota Makassar?',
        options: [
          'Sekitar 12 km',
          'Sekitar 46 km',
          'Sekitar 120 km',
          'Sekitar 240 km',
        ],
        correctIndex: 1,
      },
      {
        question: 'Sekitar berapa luas kawasan Taman Arkeologi Leang-Leang?',
        options: [
          'Sekitar 5 hektar',
          'Sekitar 50 hektar',
          'Sekitar 0,5 hektar',
          'Sekitar 100 hektar',
        ],
        correctIndex: 0,
      },
    ],
  },
  zona_3: {
    title: 'Ujian Zona 3: Leang Pettae',
    questions: [
      {
        question: 'Mengapa Leang Pettae memiliki arti penting dalam sejarah penelitian gua di Maros?',
        options: [
          'Menjadi lokasi pembangunan Pusat Informasi tahun 2018',
          'Menjadi gua tempat lukisan dinding pertama ditemukan di Maros',
          'Satu-satunya gua yang memiliki anak tangga batu ke atas bukit',
          'Tempat ditemukannya rangka Manusia Maros pada 2018',
        ],
        correctIndex: 1,
      },
      {
        question: 'Motif lukisan apa saja yang terdapat di dinding Leang Pettae?',
        options: [
          'Perahu layar dan aksara Lontara',
          'Cap tangan (hand stencil) dan figur babirusa melompat',
          'Peta bintang dan motif perisai',
          'Patung manusia dan kendi gerabah',
        ],
        correctIndex: 1,
      },
      {
        question: 'Detail khusus apakah yang terlihat pada figur babirusa melompat di Leang Pettae?',
        options: [
          'Seekor anak panah di bagian dadanya',
          'Kalung manik-manik di lehernya',
          'Sayap di punggungnya',
          'Mahkota emas di kepalanya',
        ],
        correctIndex: 0,
      },
      {
        question: 'Bagaimana teknik pembuatan lukisan cap tangan (hand stencil) di gua prasejarah?',
        options: [
          'Memahat batu kapur memakai besi tajam',
          'Menempelkan tangan ke dinding gua dan menyemprotkan pigmen di sekelilingnya',
          'Menjahit kulit kayu di permukaan batu',
          'Membakar permukaan dinding hingga menghitam',
        ],
        correctIndex: 1,
      },
    ],
  },
  zona_4: {
    title: 'Ujian Zona 4: Leang Pettakere',
    questions: [
      {
        question: 'Di sebelah mana dan berjarak sekitar berapa meter posisi Leang Pettakere dari Leang Pettae?',
        options: [
          'Sekitar 300 m di sebelah barat, lebih rendah',
          'Sekitar 300 m di sebelah timur, di lokasi lebih tinggi lewat tangga',
          'Sekitar 3 km di sebelah selatan, di tepi pantai',
          'Bersebelahan persis di ketinggian permukaan tanah yang sama',
        ],
        correctIndex: 1,
      },
      {
        question: 'Bagaimana komposisi lukisan dinding khas yang ada di Leang Pettakere?',
        options: [
          'Babirusa dikelilingi cap tangan',
          'Perahu bercadik dikelilingi ikan',
          'Dua sosok penari membawa obor',
          'Rangka manusia yang digambar berulang',
        ],
        correctIndex: 0,
      },
      {
        question: 'Artefak alat batu berukuran kecil apakah yang ditemukan di Leang Pettakere?',
        options: [
          'Kapak perunggu berhias',
          'Alat batu serpih bilah (microlith)',
          'Koin tembaga kuno',
          'Porselen glasir hijau',
        ],
        correctIndex: 1,
      },
      {
        question: 'Selain serpih bilah (microlith), benda berburu apakah yang juga ditemukan di Leang Pettakere?',
        options: [
          'Tombak logam panjang',
          'Mata anak panah',
          'Meriam batu',
          'Jala perunggu',
        ],
        correctIndex: 1,
      },
    ],
  },
};

// Teka-teki penyusunan pesan di Gua Akhir (5 soal gabungan setelah 4 serpihan terkumpul)
export const FINAL_PUZZLE = {
  title: 'Portal Cahaya: Penyusunan Pesan Peradaban Kuno',
  intro:
    'Keempat Serpihan Pesan telah menyatu di Portal Cahaya Leang Pettakere. Jawab kelima pertanyaan gabungan berikut untuk merangkai kembali pesan utuh para leluhur Maros-Pangkep.',
  questions: [
    {
      question: 'Rangkaian 1 — Lembaga manakah yang mengelola Taman Arkeologi Leang-Leang sejak tahun 1981?',
      options: [
        'Balai Pelestarian Cagar Budaya Sulawesi Selatan',
        'Dinas Pariwisata Kota Makassar saja',
        'Museum Nasional Jakarta secara langsung',
        'Balai Taman Nasional Lore Lindu',
      ],
      correctIndex: 0,
    },
    {
      question: 'Rangkaian 2 — Apa fungsi utama Pusat Informasi Gambar Prasejarah di kawasan situs?',
      options: [
        'Tempat pengunjung melukis ulang dinding gua asli',
        'Menampilkan replika lukisan gua dan replika rangka Manusia Maros untuk edukasi',
        'Gudang penyimpanan ekskavator tambang kapur',
        'Pos pendakian menuju puncak Gunung Latimojong',
      ],
      correctIndex: 1,
    },
    {
      question: 'Rangkaian 3 — Jika pengunjung berpindah dari Leang Pettae menuju Leang Pettakere, jalur apa yang ditempuh?',
      options: [
        'Menyeberangi sungai ke arah barat sejauh 5 km',
        'Berjalan sekitar 300 m ke arah timur lalu menaiki tangga ke lokasi lebih tinggi',
        'Menuruni terowongan bawah tanah di Pusat Informasi',
        'Mengitari danau buatan di selatan gerbang',
      ],
      correctIndex: 1,
    },
    {
      question: 'Rangkaian 4 — Perpaduan bukti kehidupan berburu apakah yang ditemukan di Leang Pettae dan Leang Pettakere?',
      options: [
        'Lukisan babirusa (termasuk yang tertusuk panah), cap tangan, serpih bilah (microlith), dan mata anak panah',
        'Candi batu bata, prasasti beraksara Pallawa, dan arca logam',
        'Benteng pertahanan laut dan kapal kayu besar',
        'Lukisan gajah berkendara dan alat bajak besi modern',
      ],
      correctIndex: 0,
    },
    {
      question: 'Rangkaian 5 — Mengapa pengunjung dilarang menyentuh lukisan dinding di dalam gua Leang-Leang?',
      options: [
        'Karena pigmen mudah luntur oleh sentuhan, vandalisme, serta perubahan lembap yang memicu jamur',
        'Karena dinding gua memiliki aliran listrik statis alami',
        'Karena lukisan hanya boleh difoto dengan lampu kilat jarak dekat sambil disentuh',
        'Karena lukisan dibuat dengan cat minyak modern yang belum kering',
      ],
      correctIndex: 0,
    },
  ],
};

// Pesan pelestarian pada layar Ending
export const ENDING_CONTENT = {
  title: 'Pesan Peradaban Kuno Telah Utuh',
  reconstructedMessage:
    '"Dari ceruk batu kapur Maros-Pangkep, kami tinggalkan jejak tangan, satwa buruan, dan alat serpih agar generasi mendatang mengenal harmoni manusia dengan alamnya. Jagalah dinding gua ini tetap hening dan lestari."',
  preservationTitle: 'Pesan Pelestarian Cagar Budaya Leang-Leang',
  preservationPoints: [
    'Jangan menyentuh lukisan dinding gua: minyak alami dari kulit tangan dan gesekan dapat merusak lapisan pigmen purba secara permanen.',
    'Hentikan vandalisme: mencoret, menggores, atau menempelkan benda apa pun pada dinding karst menghancurkan bukti sejarah yang tak tergantikan.',
    'Waspadai ancaman jamur dan mikroorganisme: kelembapan berlebih, sampah, atau napas kerumunan yang tak terkendali mempercepat pertumbuhan jamur perusak permukaan lukisan cadas.',
  ],
};
