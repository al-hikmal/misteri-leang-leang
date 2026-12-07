# Misteri Leang-Leang

**The Lost Message of Ancient Civilization** adalah game edukasi eksplorasi 3D berbasis browser. Pemain menjelajahi Taman Prasejarah Leang-Leang di Kabupaten Maros, Sulawesi Selatan, membaca informasi situs, melakukan riset, dan menyelesaikan teka-teki.

Proyek ini dikembangkan untuk mata kuliah **Grafika Komputer** menggunakan React, TypeScript, dan Three.js.

> **Catatan edukasi:** Level 1 menggambarkan kawasan Leang-Leang. Level 0 (ruang penelitian) dan Level 3 (The Lost Archive) adalah bagian cerita fiksi, sedangkan Level 2 membawa pemain ke lanskap karst Maros-Pangkep. Rekonstruksi 3D, tata letak, dan aktivitas dalam game adalah interpretasi visual untuk kebutuhan permainan, bukan survei ukur atau denah resmi berskala 1:1. Unsur fiksi tidak dimaksudkan sebagai temuan arkeologi nyata.

## Fitur

- Eksplorasi 3D dengan kamera orang pertama dan orang ketiga.
- Empat level yang menggabungkan pengenalan riset, kunjungan situs, ekspedisi lanskap karst, dan penutup cerita.
- Rekonstruksi kawasan Level 1 yang mencakup gerbang, Bola Leppangeng, pusat informasi, fasilitas pengunjung, Taman Batu, Bola Toana, sungai dan jembatan, Leang Pettae, serta Leang Petta Kere.
- Papan informasi, titik riset, sampel, artefak, dan objek interaktif.
- Panel riset, kuis, teka-teki, jurnal, inventaris, peta, petunjuk, pencapaian, dan museum digital.
- Senter dengan baterai, pengaturan kesulitan, audio dan grafis, serta penyimpanan progres lokal di `localStorage`.

## Level

| Level | Nama | Isi |
|---|---|---|
| 0 | **Prologue: The Forgotten Journal** | Ruang penelitian fiksi untuk memperkenalkan jurnal, riset, dan tujuan ekspedisi. |
| 1 | **Gate of Leang-Leang** | Taman Prasejarah Leang-Leang: gerbang, fasilitas pengunjung, taman batu karst, sungai, jembatan, dan dua area gua. |
| 2 | **The Karst Expedition** | Ekspedisi edukatif di lanskap lembah karst dan persawahan Maros-Pangkep. |
| 3 | **The Lost Archive** | Penutup petualangan di ruang bawah karst fiksi dengan teka-teki rangkuman dan pesan pelestarian. |

Pemain mengikuti objektif pada HUD, memeriksa papan dan titik riset, menganalisis temuan, lalu menyelesaikan teka-teki untuk membuka progres berikutnya. Persyaratan progres dapat berbeda menurut tingkat kesulitan.

## Pembaruan lingkungan 3D

Lingkungan Leang-Leang memakai gabungan model GLB dan geometri prosedural. Model berada di `public/models/` dan dimuat oleh modul lingkungan masing-masing melalui `GLTFLoader`.

- Aset GLB mencakup gerbang, Bola Leppangeng, Bola Toana, pusat informasi, Taman Batu, Leang Pettae, Leang Pettakere, dan konteks jalur pengunjung.
- Leang Pettae menggunakan posisi, marker, dan mesh interaksi dari modelnya; Leang Petta Kere memakai model gabungan gua, tangga, platform, dan papan nama. Mesh struktural didaftarkan untuk collision, sementara lantai gua dan tangga menjadi permukaan yang dapat dilalui.
- Formasi pegunungan dan tebing karst utama tetap dibuat secara prosedural di `KarstLandscape.ts`. Gua dan massa tebing disusun agar saling menyatu, dengan jalur masuk, tangga, dan papan informasi tetap terbuka.
- Terrain dan ground collision memakai mask di sekitar lantai serta akses gua agar elevasi pemain mengikuti permukaan yang dapat dilalui.
- `VisitorPath.glb` dimuat melalui [VisitorStonePath.ts](src/environment/leang-leang/VisitorStonePath.ts). Mesh papan `Papan_Utama_*` dan `Papan_Cabang_*` dihapus sebelum scene dirender, lalu diganti jalur batu `Jalan_Batu_Visitor` berbentuk lurus dengan cabang siku 90 derajat. Posisi batu diperiksa terhadap mesh penghalang, dan mesh jalur didaftarkan sebagai permukaan walkable. Jalur konektor taman lainnya tetap tersedia.

Untuk memproses ulang GLB jalur pengunjung melalui Blender, tersedia `scripts/replace_visitor_path.py`:

```bash
blender --background --python scripts/replace_visitor_path.py -- \
  --input public/models/VisitorPath.glb \
  --output public/models/VisitorPath_Stone.glb
```

Tambahkan `--collision-glb path/to/full_site.glb` bila pemeriksaan Blender perlu menggunakan mesh penghalang dari GLB lingkungan lain. Pemeriksaan runtime juga memakai mesh penghalang yang sudah dimuat dalam lingkungan game.

## Kontrol

Klik area permainan untuk mengunci kursor. Gerakkan mouse untuk melihat sekeliling.

| Tombol / input | Fungsi |
|---|---|
| `W` `A` `S` `D` | Bergerak |
| `Panah atas/bawah` | Bergerak maju/mundur |
| `Panah kiri/kanan` | Memutar arah pandang |
| `Shift` | Berlari jika diizinkan pada level tersebut |
| `E` | Berinteraksi |
| `F` | Menyalakan atau mematikan senter |
| `R` | Mengisi ulang senter |
| `H` | Meminta petunjuk |
| `N` | Membuka panel riset |
| `I` | Membuka inventaris |
| `J` | Membuka jurnal |
| `M` | Membuka peta |
| `C` | Mengganti kamera orang pertama/ketiga |
| `T` | Mengganti tampilan atas |
| `Esc` | Menjeda permainan atau melepas kursor |

Beberapa aksi hanya tersedia saat permainan aktif. HUD juga menampilkan petunjuk kontrol.

## Teknologi

- **React 19** dan **TypeScript** untuk antarmuka serta logika aplikasi.
- **Three.js** untuk rendering 3D, kamera, pencahayaan, model, dan interaksi lingkungan.
- **Vite** untuk server pengembangan dan build produksi.
- **Tailwind CSS 4** untuk styling antarmuka.

Game inti berjalan di browser dan menyimpan progres lokal. Alur permainan saat ini tidak memerlukan API key Gemini.

## Menjalankan secara lokal

**Prasyarat:** Node.js dan npm.

```bash
npm install
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Server pengembangan proyek dikonfigurasi pada port `3000`.

Untuk memeriksa tipe TypeScript, membuat build produksi, atau melihat build secara lokal:

```bash
npm run lint
npm run build
npm run preview
```

## Struktur proyek

```text
.
├── public/
│   └── models/                 # Aset GLB lingkungan
├── scripts/
│   └── replace_visitor_path.py # Penggantian jalur melalui Blender
├── src/
│   ├── core/                   # Game loop, state, dan orkestrasi
│   ├── engine/                 # Renderer dan layanan lingkungan
│   ├── environment/            # Model, layout, terrain, dan jalur
│   ├── levels/                 # Level 0 sampai Level 3
│   ├── player/                 # Kontrol, gerakan, dan collision
│   ├── systems/                # Riset, quest, progres, dan penyimpanan
│   ├── data/                   # Data dan konten game
│   └── ui/                     # Menu, HUD, peta, jurnal, dan panel
├── index.html
├── package.json
└── vite.config.ts
```

## Kredit

| Nama | NIM | Kontribusi |
|---|---|---|
| AL Hikmal | 47226023 | Ketua kelompok & Programming |
| Nur Auliya Zalzabila | 47226010 | Game Mechanics & Systems Design |
| Aisyah Mutiara Arsyad Rahman | 47226007 | 3D Character & Environment Art |
| Yulia Rasty Junidar | 47226025 | Quality Assurance (QA) / Playtesting |

**Mata kuliah:** Grafika Komputer  
**Dosen pengampu:** Alvian Bastian, S.ST., M.Sc.; M. Rudini Kurniawan Amiruddin, S.ST.T., M.T.

## Referensi teknis

- [Three.js](https://threejs.org/docs/)
- [React](https://react.dev/)
- [Vite](https://vite.dev/)

## Hubungi Tim

Email: [leangstudio@gmail.com](mailto:leangstudio@gmail.com)
