// Data isi game: stasiun (narasi + kuis), teks misi, bola fragmen, dan obor.
// Edit file ini untuk mengubah narasi, pertanyaan, atau jawaban.

export const STATIONS = [
    { p: [0, -2], t: 'Papan informasi di gerbang', n: 'Selamat datang di Taman Prasejarah Leang-Leang, Kabupaten Maros, Sulawesi Selatan. Di sinilah dinding karst menyimpan lukisan gua yang dibuat puluhan ribu tahun lalu. Segel cahaya di depanmu hanya terbuka bagi yang mau belajar. Jawab pertanyaan penjaga untuk membukanya.', q: 'Di kabupaten manakah Taman Prasejarah Leang-Leang berada?', o: ['Maros', 'Gowa', 'Bone'], a: 0, f: 'Kata leang berarti gua dalam bahasa setempat. Segel pertama terbuka.' },
    { p: [0, -36], t: 'Jalur karst', n: 'Tebing menjulang ini bagian dari kawasan karst Maros-Pangkep, salah satu karst terbesar di dunia. Karst terbentuk ketika air hujan yang sedikit asam melarutkan batuan kapur selama ribuan tahun, membentuk bukit, lorong, dan gua.', q: 'Karst terbentuk terutama dari pelarutan batuan apa?', o: ['Batu gamping (kapur)', 'Granit', 'Basal'], a: 0, f: 'Karena itu gua di sini dihiasi stalaktit dan stalagmit. Kamu mendapat Kepingan Karst.' },
    { p: [-3, -72], t: 'Leang Pettae: dinding lukisan', n: 'Cahaya senter menyorot dinding: telapak tangan merah dan seekor babi rusa (babirusa). Cap tangan dibuat dengan menempelkan tangan ke dinding lalu menyemburkan pigmen merah di sekitarnya. Penelitian tahun 2014 di beberapa gua kawasan Maros-Pangkep menaksir cap tangan tertuanya berusia hampir 40.000 tahun.', q: 'Bagaimana cap tangan di dinding gua dibuat?', o: ['Menempelkan tangan lalu menyemburkan pigmen di sekelilingnya', 'Memahat bentuk tangan pada batu', 'Mencetak dengan cap kayu'], a: 0, f: 'Teknik ini disebut stensil tangan. Kamu mendapat Kepingan Lukisan.' },
    { p: [0, -108], t: 'Leang Pettakere: fragmen dan alat batu', n: 'Fragmen yang kamu kumpulkan menyatu menjadi pola lukisan lama. Di situs gua prasejarah, peneliti juga menemukan serpihan alat batu dan sisa makanan, bukti bahwa manusia purba pernah tinggal dan berburu di sekitar sini.', q: 'Selain lukisan, peninggalan apa yang lazim ditemukan di situs gua prasejarah?', o: ['Alat batu', 'Mesin uap', 'Koin logam'], a: 0, f: 'Alat serpih batu dipakai untuk memotong daging dan mengolah makanan. Kamu mendapat Kepingan Alat Batu.' },
    { p: [0, -148], t: 'Altar di gua terdalam', n: 'Ruang rahasia ini hanya ada dalam cerita game ini. Kristal bersinar di sekeliling altar. Tiga kepingan di tanganmu bergetar. Satu pertanyaan terakhir sebelum pesan leluhur terbuka.', q: 'Apa sikap yang tepat saat berkunjung ke situs prasejarah?', o: ['Tidak menyentuh lukisan dan menjaga kebersihan', 'Menulis nama di dinding sebagai kenang-kenangan', 'Membawa pulang batu sebagai suvenir'], a: 0, f: 'Lukisan setua ini rapuh, minyak dari tangan bisa merusaknya. Kamu mendapat Kepingan Pesan.' }
];

export const OBJECTIVES = [
    'Baca papan informasi di dekat gerbang. Ikuti titik emas, lalu tekan E.',
    'Susuri jalur karst menuju titik emas berikutnya.',
    'Masuki Leang Pettae dan amati dinding lukisan.',
    'Kumpulkan 3 bola cahaya (fragmen lukisan) di Leang Pettakere.',
    'Capai altar di gua terdalam.'
];

// Posisi [x, z] bola fragmen di Leang Pettakere
export const ORBS = [[-4, -96], [4, -103], [-3, -115]];

// [x, z, warna] obor dan cahaya kristal
export const TORCHES = [[-4, -72, 0xffa24a], [4, -108, 0xffa24a], [0, -148, 0xffa24a], [0, -140, 0x55ddff]];
