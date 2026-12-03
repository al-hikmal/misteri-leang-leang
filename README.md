# Misteri Leang-Leang: The Lost Message of Ancient Civilization

Game edukasi 3D berbasis browser yang berlatar di **Taman Arkeologi Leang-Leang** (juga dikenal sebagai Taman Prasejarah Leang-Leang), Kabupaten Maros, Sulawesi Selatan. Pemain menjelajahi situs, mulai dari gerbang, Taman Batu karst, hingga gua-gua purba, sambil belajar tentang karst, lukisan gua, dan peninggalan manusia prasejarah.

Proyek akhir mata kuliah **Grafika Komputer** (materi Three.js).

![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)
![Status: Draft v1.0](https://img.shields.io/badge/Status-Draft%20v1.0-orange.svg)

> **Status:** Draft v1.0 untuk laporan sementara. Game masih dalam tahap pengembangan.

Game ini berjalan sepenuhnya di sisi klien (tanpa backend dan tanpa API key). Seluruh visual dibangun dari geometri primitif Three.js, tanpa file model atau tekstur eksternal.

## Cerita Singkat

Kamu adalah seorang juru arsip muda yang tiba di Taman Arkeologi Leang-Leang saat senja. "Pesan" peradaban kuno yang diwariskan lewat lukisan dinding telah pecah menjadi **empat Serpihan Pesan** dan tersebar di empat zona situs. Untuk mengumpulkannya, kamu harus membaca papan informasi, menjawab ujian para Roh Penjaga, dan menjelajahi kawasan sampai ke Portal Cahaya di Leang Pettakere.

## Fitur

- Dunia 3D yang bisa dijelajahi bebas dengan kamera orbit di sekitar karakter, dibangun sepenuhnya dengan kode
- 4 zona berurutan: Gerbang & Pusat Informasi, Taman Batu Karst, Leang Pettae, dan Leang Pettakere
- 12 objek pengetahuan interaktif (3 per zona) yang membuka kartu fakta
- 4 Roh Penjaga (NPC) dengan dialog dan kuis pilihan ganda 4 soal per zona
- Penghalang visual antarzona yang terbuka bertahap setelah Serpihan Pesan didapat
- Tangga batu menuju teras Leang Pettakere yang berada di ketinggian berbeda
- Jurnal berisi semua kartu fakta yang sudah ditemukan
- Teka-teki akhir di Portal Cahaya (5 soal gabungan) dan layar ending dengan pesan pelestarian
- Progress tersimpan otomatis di `localStorage`

## Alur Permainan

Di setiap zona, pemain mengumpulkan **3 objek pengetahuan**, lalu berbicara dengan Roh Penjaga untuk mengikuti kuis 4 soal. Skor minimal **3 dari 4** memberi satu Serpihan Pesan dan membuka penghalang ke zona berikutnya. Jika gagal, pemain bisa mengulang setelah membaca kartu fakta lagi.

| No | Zona | Objek Pengetahuan | Hadiah |
|---|---|---|---|
| 1 | Gerbang & Pusat Informasi | Papan Cagar Budaya Situs, Replika Lukisan Prasejarah, Replika Rangka Manusia Maros | Serpihan Pertama: Jejak Penghuni Awal |
| 2 | Taman Batu Karst | Prasasti Karst Maros-Pangkep, Formasi Taman Batu, Batu Makna "Leang" | Serpihan Kedua: Harmoni Batu & Alam |
| 3 | Leang Pettae | Prasasti Penemuan Leang Pettae, Panel Lukisan Cap Tangan, Panel Babirusa & Anak Panah | Serpihan Ketiga: Cap Tangan & Babirusa |
| 4 | Leang Pettakere | Papan Ketinggian Leang Pettakere, Panel Babirusa Dikelilingi Cap Tangan, Vitrin Serpih Bilah & Mata Panah | Serpihan Keempat: Perkakas & Warisan Leluhur |

Setelah keempat serpihan terkumpul, pemain menjawab **5 pertanyaan gabungan** di Portal Cahaya untuk merangkai pesan utuh, lalu layar ending ditampilkan.

Urutan lengkapnya: menu utama (kamera menyusuri taman), 3 layar intro, empat zona, Portal Cahaya, ending.

## Kontrol

| Input | Fungsi |
|-------|--------|
| `W` `A` `S` `D` atau tombol panah | Berjalan |
| Seret mouse pada layar 3D | Memutar kamera |
| Scroll mouse | Zoom kamera |
| `E` | Berinteraksi dengan objek pengetahuan atau Roh Penjaga |
| `J` | Membuka Jurnal |
| `Esc` | Menjeda permainan |
| `Enter` atau `Space` | Memulai dari menu utama |

## Teknologi

- [Three.js](https://threejs.org/) untuk rendering 3D
- React 19 dan TypeScript untuk UI (menu, HUD, dialog, kuis, jurnal)
- Tailwind CSS 4
- Vite sebagai build tool

## Konsep Grafika Komputer yang Dipakai

- **Scene graph, kamera perspektif, dan renderer WebGL**, dengan kamera orbit yang mengikuti karakter
- **Pencahayaan:** `HemisphereLight`, `DirectionalLight` (matahari, dengan bayangan `PCFSoftShadowMap`), dan `PointLight`, ditambah pencahayaan lingkungan dari `RoomEnvironment` (PMREM)
- **Material:** `MeshStandardMaterial` untuk permukaan berbasis fisika, `MeshBasicMaterial` untuk elemen bercahaya, dan `PointsMaterial` untuk partikel
- **Tone mapping:** `ACESFilmicToneMapping`
- **Geometri prosedural:** bangunan dan gerbang dari `BoxGeometry` dan `CylinderGeometry`, pohon dan bukit dari `ConeGeometry`, formasi batu karst dari `DodecahedronGeometry`, kristal dari `OctahedronGeometry`, serta `TorusGeometry` dan `RingGeometry` untuk portal dan penanda
- **Fog eksponensial (`FogExp2`)** untuk kedalaman suasana
- **Deteksi tabrakan sederhana** terhadap objek padat dan penghalang zona
- **Ketinggian tanah dinamis:** karakter naik dari y=0 ke y=4,5 melalui tangga menuju Leang Pettakere
- **Kontrol orang ketiga:** konversi input menjadi gerak berdasarkan arah kamera (yaw dan pitch)

## Menjalankan Secara Lokal

**Prasyarat:** Node.js (disarankan versi LTS terbaru) dan npm.

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan mode pengembangan
npm run dev
```

Buka `http://localhost:3000` di browser modern (Chrome, Edge, Firefox, atau Safari). Server dev berjalan di port 3000 dan dapat diakses dari jaringan lokal (`--host=0.0.0.0`).

> **Catatan:** kode game tidak memanggil Gemini atau API eksternal apa pun, sehingga `GEMINI_API_KEY` **tidak diperlukan**. Berkas `.env.example` adalah sisa dari template AI Studio.

### Perintah yang tersedia

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Menjalankan dev server di port 3000 |
| `npm run build` | Build produksi ke folder `dist/` |
| `npm run preview` | Menjalankan hasil build secara lokal |
| `npm run lint` | Pengecekan tipe TypeScript (`tsc --noEmit`) |
| `npm run clean` | Menghapus `dist/` |

### Menjalankan unit test

Test untuk logika game ada di `src/game/gameState.test.ts` dan memakai test runner bawaan Node (`node:test`). Belum ada script `npm test`. Salah satu cara menjalankannya adalah dengan `tsx` yang sudah ada di devDependencies:

```bash
npx tsx --test src/game/gameState.test.ts
```

Test mencakup: pengumpulan pengetahuan, syarat lulus kuis, syarat membuka portal akhir, tabrakan dengan penghalang zona, ketinggian tangga, serta simpan dan muat progress.

## Struktur Proyek

```text
.
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── src
    ├── main.tsx                      # Entry point React
    ├── App.tsx                       # Alur layar (menu, intro, bermain, jeda, ending) dan input global
    ├── index.css
    ├── components
    │   ├── TitleOverlay.tsx          # Menu utama
    │   ├── GameHud.tsx               # HUD: serpihan, objective, petunjuk interaksi
    │   └── Modals.tsx                # Kartu fakta, dialog, kuis, jurnal, teka-teki akhir
    ├── game
    │   ├── ThreeGameEngine.js        # Render loop, kamera, gerak, tabrakan, interaksi
    │   ├── gameState.ts              # Logika progress, kuis, zona, simpan/muat
    │   └── gameState.test.ts         # Unit test logika game
    ├── environment
    │   └── leang-leang
    │       ├── SiteLayoutConfig.js   # Sumber tunggal posisi objek, zona, jalur, penghalang, NPC
    │       └── LeangLeangEnvironment.js  # Membangun lingkungan taman 3D dari konfigurasi
    └── data
        └── content.js                # Semua teks: kartu fakta, dialog, kuis, teka-teki, ending
```

## Kustomisasi

**Mengubah isi pertanyaan atau narasi:** edit `src/data/content.js`. Soal kuis tiap zona ada di `ZONE_QUIZZES` dengan bentuk berikut:

```js
{
  question: 'Teks pertanyaan',
  options: ['Opsi A', 'Opsi B', 'Opsi C', 'Opsi D'],
  correctIndex: 0, // indeks jawaban benar
}
```

Bagian lain di file yang sama: `KNOWLEDGE_CARDS` (kartu fakta), `GUARDIAN_DIALOGS` (dialog Roh Penjaga), `INTRO_SCREENS`, `FINAL_PUZZLE`, dan `ENDING_CONTENT`.

**Mengubah tata letak:** edit `src/environment/leang-leang/SiteLayoutConfig.js`. File ini adalah satu-satunya sumber posisi dan ukuran objek, zona, jalur, penghalang, NPC, tangga, dan gua, jadi ubah tata letak di sana, bukan di kode lingkungan.

**Penyimpanan progress** memakai kunci `misteri_leang_leang_save_v1`. Jika struktur data progress diubah, naikkan versi kunci tersebut agar save lama tidak merusak game.

## Catatan Konten Edukasi dan Akurasi

- Fakta pada narasi dan kuis (lokasi, proses terbentuknya karst, teknik cap tangan, dan perkiraan usia lukisan) disusun secara ringkas untuk keperluan edukasi. Sebelum dikumpulkan atau dipublikasikan, sebaiknya diverifikasi ulang dengan sumber resmi, misalnya Balai Pelestarian Kebudayaan dan Dinas Pariwisata Kabupaten Maros. Bagian yang masih meragukan ditandai `// VERIFIKASI` di `content.js`.
- Tata letak 3D adalah versi yang **disederhanakan** untuk kenyamanan menjelajah di browser: zona disusun berurutan dari barat ke timur dan jaraknya diskalakan. Tata letak ini belum sama persis dengan denah resmi taman.
- Nilai koordinat yang belum bersumber dari denah atau foto referensi ditandai `// VERIFIKASI` di `SiteLayoutConfig.js` (lebih dari 80 penanda saat ini). Periksa dan sesuaikan jika ingin rekonstruksi yang lebih akurat.

## Keterbatasan

- Model bersifat prosedural dari geometri primitif, sehingga tampilannya sederhana dibanding game dengan aset 3D profesional
- Tabrakan masih sederhana (objek padat dan penghalang zona)
- Belum ada musik latar, efek suara, maupun narator suara
- Belum ada kontrol layar sentuh
- Tata letak taman belum 1:1 dengan situs asli

## Pengembangan Lanjutan

- Mengganti geometri prosedural dengan model GLTF dan tekstur foto
- Menambahkan musik latar, efek suara langkah, dan narator suara berbahasa Indonesia
- Menambahkan kontrol layar sentuh
- Menambahkan peta mini
- Menambahkan level baru, misalnya kawasan karst Rammang-Rammang
- Menyesuaikan tata letak dengan denah resmi taman

## Tim Pengembang

**Nama tim: Leang Studio**

| Nama | NIM | Peran |
|---|---|---|
| AL Hikmal | 47226023 | Ketua dan Pemrogram |
| Nur Auliya Zalzabila | 47226010 | Pencetus Ide 1: Cerita dan Konten Edukasi |
| Aisyah Mutiara Arsyad Rahman | 47226007 | Pencetus Ide 2: Desain Visual dan Gameplay |
| Yulia Rasty Junidar | 47226025 | Pembuat Laporan |

**Mata kuliah:** Grafika Komputer
**Dosen pengampu:** Alvian Bastian, S.ST., M.Sc.; M. Rudini Kurniawan Amiruddin, S.ST.T., M.T.

## Lisensi

Proyek ini dilisensikan di bawah [MIT License](LICENSE).

Three.js dan dependensi lain yang dipakai memiliki lisensinya masing-masing.

## Referensi

- Dokumentasi Three.js: https://threejs.org/docs/
- Taman Prasejarah Leang-Leang, Kabupaten Maros (sumber resmi dari instansi terkait)
