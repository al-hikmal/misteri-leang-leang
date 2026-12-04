# Misteri Leang-Leang

**The Lost Message of Ancient Civilization** adalah game edukasi eksplorasi 3D berbasis browser. Game ini mengajak pemain mengenal Taman Prasejarah Leang-Leang di Kabupaten Maros, Sulawesi Selatan, melalui lingkungan yang dapat dijelajahi, papan informasi, kegiatan riset, dan teka-teki.

Proyek ini dikembangkan untuk mata kuliah **Grafika Komputer**. Geometri dan lingkungan saat ini dirakit secara prosedural menggunakan Three.js; aset model GLB/GLTF dan tekstur dapat ditambahkan pada tahap pengembangan berikutnya.

> **Catatan edukasi:** Level 1 menggambarkan kawasan Leang-Leang, sedangkan Level 0 (ruang studi) dan Level 3 (The Lost Archive) adalah bingkai cerita fiksi. Level 2 membawa pemain ke bentang karst Maros-Pangkep. Unsur cerita, artefak, dan teka-teki fiksi tidak dimaksudkan sebagai temuan arkeologi nyata. Tata letak 3D merupakan rekonstruksi visual untuk game, bukan survei ukur atau denah resmi berskala 1:1.

## Fitur

- Eksplorasi lingkungan 3D dengan kamera orang pertama dan orang ketiga.
- Empat level: prolog penelitian, kawasan Taman Prasejarah Leang-Leang, ekspedisi lembah karst, dan penutup naratif fiksi.
- Rekonstruksi kawasan Level 1 yang mencakup gerbang, Bola Leppangeng, pusat informasi/museum, fasilitas rapat dan musholla, Taman Batu, Bola Toana, koridor sungai dan jembatan, Leang Pettae, serta Leang Petta Kere.
- Jalur pengunjung yang mengikuti susunan lingkungan, termasuk akses penyeberangan sungai menuju area gua dan pendakian bertangga ke gua yang berada lebih tinggi.
- Papan informasi, titik penelitian, sampel, artefak, dan objek interaktif.
- Panel riset untuk memeriksa dan menganalisis temuan, dilengkapi kuis dan teka-teki dengan syarat progres.
- Jurnal, inventaris, peta, petunjuk, pencapaian, museum digital, dan penyimpanan progres lokal.
- Senter dengan baterai untuk membantu eksplorasi area gelap.
- Pengaturan tingkat kesulitan, audio, grafis, dan mode tantangan.

## Level

| Level | Nama | Isi |
|---|---|---|
| 0 | **Prologue: The Forgotten Journal** | Ruang studi fiksi untuk memperkenalkan jurnal, sampel, riset, dan tujuan ekspedisi. |
| 1 | **Gate of Leang-Leang** | Kawasan taman arkeologi: gerbang dan fasilitas pengunjung, taman batu karst, sungai, jembatan, serta area Leang Pettae dan Leang Petta Kere. |
| 2 | **The Karst Expedition** | Ekspedisi edukatif di lanskap lembah karst dan persawahan Maros-Pangkep. |
| 3 | **The Lost Archive** | Penutup petualangan di ruang bawah karst fiksi, dengan teka-teki rangkuman dan pesan pelestarian. |

Pemain mengikuti objektif di HUD, memeriksa papan dan titik riset, menganalisis temuan, lalu menyelesaikan teka-teki untuk membuka progres berikutnya. Persyaratan dapat berbeda menurut tingkat kesulitan.

## Kontrol

| Tombol / input | Fungsi |
|---|---|
| `W` `A` `S` `D` | Bergerak |
| `Panah atas/bawah` | Bergerak maju/mundur |
| `Panah kiri/kanan` | Memutar arah pandang |
| `Shift` | Berlari jika diizinkan pada level tersebut |
| Gerakkan mouse | Melihat sekeliling; klik area game untuk mengunci kursor |
| `E` | Berinteraksi dengan objek atau lokasi |
| `F` | Menyalakan/mematikan senter |
| `R` | Mengisi ulang senter |
| `H` | Meminta petunjuk |
| `N` | Membuka panel riset |
| `I` | Membuka inventaris |
| `J` | Membuka jurnal |
| `M` | Membuka peta |
| `C` | Mengganti kamera orang pertama/ketiga |
| `T` | Mengganti tampilan atas |
| `Esc` | Jeda permainan / melepas kursor |

Tombol yang tersedia juga ditampilkan pada HUD. Beberapa aksi hanya berfungsi saat permainan aktif.

## Teknologi

- **React 19** dan **TypeScript** untuk antarmuka serta logika aplikasi.
- **Three.js** untuk scene 3D, rendering, kamera, pencahayaan, lingkungan, dan objek game.
- **Vite** untuk server pengembangan dan proses build.
- **Tailwind CSS 4** untuk styling antarmuka.

Game saat ini berjalan di browser dan menyimpan progres pada `localStorage`. Dependensi Gemini tercantum di `package.json`, tetapi alur permainan inti tidak memerlukan API key Gemini.

## Menjalankan secara lokal

**Prasyarat:** Node.js dan npm.

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite (konfigurasi proyek menggunakan port `3000`). Untuk membuat build produksi dan menjalankannya secara lokal:

```bash
npm run build
npm run preview
```

Pemeriksaan tipe TypeScript tersedia melalui:

```bash
npm run lint
```

## Struktur proyek

```text
.
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                 # Integrasi antarmuka dan game
    ├── main.tsx                # Entry point aplikasi
    ├── core/                   # Game loop, state, dan orkestrasi game
    ├── engine/                 # Renderer dan komponen lingkungan
    ├── environment/            # Lingkungan Leang-Leang dan konfigurasi tata letak
    ├── levels/                 # Level 0 sampai Level 3
    ├── player/                 # Kontrol, gerakan, dan tabrakan pemain
    ├── systems/                # Riset, teka-teki, quest, simpanan, dan progres
    ├── data/                   # Konten level dan data game
    └── ui/                     # Menu, HUD, peta, jurnal, inventaris, dan panel
```

## Pengembangan aset dan konten

Lingkungan saat ini menyediakan blockout 3D prosedural agar tata kawasan dan alur eksplorasi dapat dimainkan sebelum aset final tersedia. Model bangunan dan lingkungan dapat diganti atau dilengkapi dengan GLB/GLTF, sementara material dan tekstur dapat ditambahkan kemudian. Pertahankan titik interaksi, jalur pemain, tabrakan, dan orientasi bangunan saat mengganti aset agar objek tetap dapat digunakan dalam permainan.

Konten edukasi sebaiknya diperiksa terhadap sumber arkeologi dan pengelola cagar budaya sebelum dipakai sebagai bahan pembelajaran. Jangan menyentuh, memindahkan, atau merekonstruksi lukisan dan tinggalan asli sebagai bagian dari aktivitas di game.

## Kredit

Informasi tim dan mata kuliah mengikuti data pada README proyek sebelumnya:

| Nama | NIM | Kontribusi |
|---|---|---|
| AL Hikmal | 47226023 | Ketua dan pemrogram |
| Nur Auliya Zalzabila | 47226010 | Ide cerita dan konten edukasi |
| Aisyah Mutiara Arsyad Rahman | 47226007 | Ide desain visual dan gameplay |
| Yulia Rasty Junidar | 47226025 | Laporan |

**Mata kuliah:** Grafika Komputer  
**Dosen pengampu:** Alvian Bastian, S.ST., M.Sc.; M. Rudini Kurniawan Amiruddin, S.ST.T., M.T.

## Referensi teknis

- [Three.js](https://threejs.org/docs/)
- [React](https://react.dev/)
- [Vite](https://vite.dev/)

## Hubungi Tim

Email: [leangstudio@gmail.com](mailto:leangstudio@gmail.com)

