# Misteri Leang-Leang

**The Lost Message of Ancient Civilization** adalah game edukasi petualangan dan eksplorasi 3D berbasis browser yang mengambil inspirasi dari Taman Prasejarah Leang-Leang, Kabupaten Maros, Sulawesi Selatan. Pemain mengikuti ekspedisi untuk menelusuri jejak prasejarah, memeriksa temuan, memecahkan teka-teki, dan mengungkap misteri Relik Toala.

> **Version 4.0.0 — Major Release**

Proyek ini dikembangkan untuk mata kuliah **Grafika Komputer** menggunakan React, TypeScript, dan Three.js.

> **Catatan edukasi dan fiksi:** Kawasan Leang-Leang, Leang Pettae, Leang Pettakere, serta lanskap karst Maros menjadi rujukan edukasi dan visual permainan. Namun, sebagian alur cerita, tokoh, jurnal ekspedisi, relik, mekanisme altar, dan kejadian di dalam game merupakan fiksi. Rekonstruksi 3D, tata letak, dan aktivitas dalam game adalah interpretasi visual untuk kebutuhan permainan, bukan survei ukur atau denah resmi berskala 1:1. Konten fiksi tidak dimaksudkan sebagai temuan arkeologi nyata.

---

## Daftar Isi

- [Tentang Game](#tentang-game)
- [What's New in v4.0.0](#whats-new-in-v400)
- [Fitur Utama](#fitur-utama)
- [Cerita dan Babak](#cerita-dan-babak)
- [Multiple Endings](#multiple-endings)
- [Sistem Gameplay](#sistem-gameplay)
- [Lingkungan dan Aset 3D](#lingkungan-dan-aset-3d)
- [Kontrol](#kontrol)
- [Teknologi](#teknologi)
- [Menjalankan Secara Lokal](#menjalankan-secara-lokal)
- [Struktur Proyek](#struktur-proyek)
- [Catatan Kompatibilitas Save](#catatan-kompatibilitas-save)
- [Kredit](#kredit)
- [Referensi Teknis](#referensi-teknis)
- [Hubungi Tim](#hubungi-tim)

## Tentang Game

Misteri Leang-Leang merupakan game 3D berbasis browser yang memadukan eksplorasi lingkungan, edukasi arkeologi, investigasi, interaksi objek, dan teka-teki. Pada versi 4.0.0, pengalaman permainan dikembangkan dengan alur cerita yang lebih terarah, sistem objektif berbasis babak, karakter yang dapat diajak berinteraksi, serta beberapa kemungkinan akhir cerita.

Pemain berperan sebagai Tari, anggota ekspedisi yang mengikuti jejak Profesor Hadi. Sepanjang perjalanan, pemain mengamati lingkungan, mengumpulkan fragmen sejarah, menyelesaikan tantangan, dan menentukan nasib Relik Toala.

## What's New in v4.0.0

**v4.0.0 merupakan major release** yang membawa perubahan besar pada struktur cerita, sistem progres, interaksi karakter, tantangan gameplay, dan dukungan kontrol.

### Major Updates

- **Story Campaign Baru** — Alur permainan disusun menjadi lima babak yang saling terhubung.
- **Story Progression System** — Menambahkan objektif cerita, prasyarat penyelesaian, dan perpindahan babak.
- **Multiple Endings** — Menghadirkan tiga kemungkinan akhir yang dipengaruhi keputusan dan pencapaian pemain.
- **NPC & Dialogue System** — Menambahkan karakter interaktif, dialog, pilihan respons, dan bantuan berbasis karakter.
- **Story Puzzle System** — Menambahkan rangkaian teka-teki yang terhubung dengan petunjuk dan perkembangan cerita.
- **Final Altar Environment** — Menambahkan lingkungan ruang altar sebagai bagian akhir ekspedisi.
- **Ending Cinematics** — Menambahkan video cutscene untuk tiga ending.

### Gameplay Improvements

- Empat tingkat kesulitan: Explorer, Hard, Nightmare, dan Hardcore.
- Archaeologist Challenge.
- Evaluasi hasil ekspedisi dan sistem peringkat.
- Sistem achievement dan koleksi artefak.
- Objective guidance dan navigation trail.
- Peningkatan sistem quest, inventory, journal, hint, dan interaksi.
- Variasi tantangan dan kondisi penyelesaian berdasarkan progres cerita.

### Mobile & Interface Improvements

- Virtual joystick untuk pergerakan pada perangkat layar sentuh.
- Area sentuh untuk mengatur arah pandang kamera.
- Tombol interaksi khusus layar sentuh.
- Penyesuaian antarmuka permainan untuk kontrol sentuh.
- Pembaruan komponen HUD, dialog, transisi level, ringkasan ekspedisi, dan tampilan ending.

### Technical Improvements

- Penambahan modul `StoryProgression.ts`.
- Penambahan `DialogueSystem.ts` dan `NPCManager.ts`.
- Penambahan `NavigationTrail.ts`.
- Penambahan `LevelAltar.ts`.
- Pembaruan sistem penyimpanan dengan format save versi 4.
- Penambahan dan perluasan unit test untuk sejumlah sistem inti.

## Fitur Utama

- Eksplorasi 3D dengan kamera orang pertama dan orang ketiga.
- Lima babak cerita yang membentuk satu kampanye ekspedisi.
- Rekonstruksi kawasan Leang-Leang yang mencakup gerbang, Bola Leppangeng, pusat informasi, fasilitas pengunjung, Taman Batu, Bola Toana, sungai dan jembatan, Leang Pettae, serta Leang Pettakere.
- Lingkungan karst, gua, jalur pengunjung, dan ruang altar.
- Papan informasi, titik riset, sampel, artefak, dan objek interaktif.
- Sistem objektif, quest, dialog NPC, dan teka-teki.
- Panel riset, jurnal, inventaris, peta, petunjuk, achievement, dan museum digital.
- Senter dengan baterai dan mekanisme pengisian ulang.
- Empat tingkat kesulitan dengan aturan bantuan dan tantangan yang berbeda.
- Evaluasi ekspedisi dan peringkat hasil permainan.
- Tiga ending dengan cutscene masing-masing.
- Penyimpanan progres lokal menggunakan `localStorage`.
- Kontrol keyboard/mouse dan dukungan kontrol layar sentuh.

## Cerita dan Babak

Versi 4.0.0 memiliki lima babak cerita. Empat babak pertama berfokus pada perjalanan ekspedisi dan investigasi, sedangkan babak kelima menjadi tahap keputusan akhir.

| Babak | Judul | Fokus |
|---|---|---|
| 1 | **Panggilan dari Karst** | Memeriksa jurnal dan perlengkapan penelitian Profesor Hadi, memperoleh petunjuk awal, serta memulai ekspedisi. |
| 2 | **Jejak di Dinding Prasejarah** | Mengamati lukisan babirusa, memeriksa cap tangan, menggunakan senter UV, dan menelusuri kamera Profesor Hadi. |
| 3 | **Labirin Sungai Bawah Tanah** | Menyalakan obor damar, memecahkan teka-teki gema stalaktit, dan menemukan visi ritual Toala. |
| 4 | **Ruang Altar** | Menelusuri ruang altar dan berupaya menyelamatkan Profesor Hadi. |
| 5 | **Nasib Relik Toala** | Menentukan keputusan akhir yang memengaruhi hasil ekspedisi. |

**Catatan struktur:** Lima babak cerita tidak sama dengan lima modul level lingkungan. Pada implementasi saat ini, metadata level lingkungan menggunakan ID 0–4; beberapa babak berlangsung pada area yang merujuk lokasi nyata, sementara area dan peristiwa tertentu merupakan bagian fiksi cerita.

Pemain mengikuti objektif pada HUD, memeriksa objek dan titik investigasi, mengumpulkan petunjuk, lalu menyelesaikan teka-teki untuk membuka progres berikutnya. Sebagian objektif memiliki prasyarat sehingga urutan penyelesaian menjadi bagian dari gameplay.

## Multiple Endings

Keputusan pemain dan kondisi yang dicapai selama ekspedisi menentukan akhir cerita.

| Ending | Nama | Gambaran |
|---|---|---|
| 1 | **Penjaga Warisan** | Jalur ending ketika pemain memilih menyegel relik, menyelesaikan urutan ritual dengan benar, dan mengumpulkan fragmen sejarah yang dipersyaratkan. |
| 2 | **Pelarian di Ambang Runtuh** | Jalur ending ketika Profesor Hadi berhasil diselamatkan, tetapi relik dan lorong rahasia tidak berhasil dipertahankan. |
| 3 | **Amarah Karst** | Jalur ending ketika kondisi akhir ekspedisi berujung pada kegagalan mempertahankan segel atau kegagalan tantangan tertentu. |

Ending tidak hanya ditentukan oleh pilihan terakhir. Sistem juga memeriksa kondisi cerita seperti status penyelamatan Profesor Hadi, fragmen sejarah yang terkumpul, ketepatan urutan ritual, dan kegagalan puzzle berbatas waktu.

Video cutscene ending disimpan di:

```text
public/videos/
├── ending_1_penjaga_warisan.mp4
├── ending_2_pelarian_runtuh.mp4
└── ending_3_amarah_karst.mp4
```

## Sistem Gameplay

### Difficulty Modes

| Mode | Karakteristik |
|---|---|
| **Explorer** | Berfokus pada edukasi dan eksplorasi santai, dengan penanda objektif lebih lengkap dan bantuan lebih banyak. |
| **Hard** | Membutuhkan observasi lebih teliti, dengan jumlah petunjuk dan toleransi kesalahan puzzle yang lebih terbatas. |
| **Nightmare** | Mengurangi bantuan navigasi, menyamarkan informasi peta, dan memperketat pengelolaan baterai. |
| **Hardcore** | Tantangan tertinggi dengan bantuan minimal, persyaratan riset lebih ketat, dan toleransi kesalahan puzzle yang lebih kecil. |

Detail aturan setiap mode mengikuti konfigurasi kesulitan di dalam game dan dapat memengaruhi bantuan, penanda objektif, baterai, batas kesalahan, serta perolehan skor.

### Research, Artifacts, and Inventory

Pemain dapat memeriksa objek dan temuan, membaca informasi, mengumpulkan artefak, serta menyimpan catatan pada jurnal dan inventaris. Temuan tertentu menjadi bagian dari persyaratan progres cerita.

### NPC & Dialogue

Karakter non-playable character (NPC) dapat menjadi sumber informasi, bantuan, atau bagian dari konflik cerita. Sistem dialog menyediakan teks dan pilihan respons yang dapat berhubungan dengan quest serta kondisi progres pemain.

### Evaluation & Achievements

Hasil ekspedisi dievaluasi berdasarkan aspek permainan seperti temuan yang dianalisis, ketelitian, kesalahan, dan tantangan yang diselesaikan. Permainan juga menyediakan pencapaian dan peringkat hasil ekspedisi.

## Lingkungan dan Aset 3D

Lingkungan Leang-Leang memakai gabungan model GLB dan geometri prosedural. Model berada di `public/models/` dan dimuat oleh modul lingkungan masing-masing melalui `GLTFLoader`.

Aset GLB yang tersedia mencakup:

- `GerbangLeang-Leang.glb`
- `BolaLeppangeng.glb`
- `BolaToana.glb`
- `PusatInformasiLeang-Leang.glb`
- `BebatuanTamanBatuLeang-Leang.glb`
- `LeangPettae.glb`
- `LeangPettakere.glb`
- `VisitorPath.glb`
- `BangunanDepan.glb`
- `PlayerCharacter.glb`
- `AltarTerakhir.glb`

### Environment Implementation

- Leang Pettae menggunakan posisi, marker, dan mesh interaksi dari modelnya.
- Leang Petta Kere memakai model gabungan gua, tangga, platform, dan papan nama.
- Mesh struktural didaftarkan untuk collision, sementara lantai gua dan tangga menjadi permukaan yang dapat dilalui.
- Formasi pegunungan dan tebing karst utama dibuat secara prosedural di `KarstLandscape.ts`.
- Terrain dan ground collision memakai mask di sekitar lantai serta akses gua agar elevasi pemain mengikuti permukaan yang dapat dilalui.
- Jalur pengunjung dimuat melalui `VisitorStonePath.ts`. Mesh papan jalur tertentu dihapus sebelum scene dirender dan diganti dengan jalur batu yang didaftarkan sebagai permukaan walkable.

### Memproses Ulang Visitor Path dengan Blender

Untuk memproses ulang GLB jalur pengunjung, tersedia script `scripts/replace_visitor_path.py`:

```bash
blender --background --python scripts/replace_visitor_path.py -- \
  --input public/models/VisitorPath.glb \
  --output public/models/VisitorPath_Stone.glb
```

Tambahkan `--collision-glb path/to/full_site.glb` bila pemeriksaan Blender perlu menggunakan mesh penghalang dari GLB lingkungan lain. Pemeriksaan runtime juga memakai mesh penghalang yang sudah dimuat dalam lingkungan game.

## Kontrol

### Desktop — Keyboard & Mouse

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

Beberapa aksi hanya tersedia saat permainan aktif. HUD juga menampilkan petunjuk kontrol yang relevan.

### Mobile — Touchscreen

Pada perangkat layar sentuh, kontrol yang tersedia meliputi:

- **Virtual joystick** untuk menggerakkan karakter.
- **Area drag kamera** untuk mengubah arah pandang.
- **Tombol interaksi** untuk berinteraksi dengan objek atau karakter ketika berada dalam jangkauan.

Tampilan dan ketersediaan kontrol sentuh mengikuti antarmuka permainan.

## Teknologi

- **React 19** dan **TypeScript** untuk antarmuka serta logika aplikasi.
- **Three.js** untuk rendering 3D, kamera, pencahayaan, model, dan interaksi lingkungan.
- **Vite** untuk server pengembangan dan build produksi.
- **Tailwind CSS 4** untuk styling antarmuka.
- **GLTFLoader** dari Three.js untuk memuat aset model GLB.
- **Blender Python API** untuk pemrosesan aset jalur pengunjung.

Game inti berjalan di browser dan menyimpan progres secara lokal. Alur permainan utama saat ini tidak memerlukan API key Gemini.

## Menjalankan Secara Lokal

### Prasyarat

- Node.js
- npm

### Instalasi

Clone repository, lalu masuk ke direktori proyek:

```bash
git clone <repository-url>
cd <project-directory>
```

Instal dependensi:

```bash
npm install
```

Jalankan development server:

```bash
npm run dev
```

Buka alamat lokal yang ditampilkan Vite. Server pengembangan proyek dikonfigurasi pada port `3000`.

### Pemeriksaan dan Production Build

Memeriksa tipe TypeScript:

```bash
npm run lint
```

Membuat production build:

```bash
npm run build
```

Menjalankan hasil build secara lokal:

```bash
npm run preview
```

## Struktur Proyek

Gambaran direktori utama proyek:

```text
.
├── public/
│   ├── models/                  # Aset lingkungan dan karakter GLB
│   └── videos/                  # Video cutscene ending
├── scripts/
│   └── replace_visitor_path.py  # Pemrosesan jalur melalui Blender
├── src/
│   ├── audio/                   # Pengelolaan audio
│   ├── core/                    # Game loop, state, dan orkestrasi
│   ├── data/                    # Data dan konten game
│   ├── dlc/                     # Registri konten dan validasi manifest
│   ├── engine/                  # Renderer dan layanan lingkungan
│   ├── environment/             # Model, layout, terrain, dan jalur
│   ├── graphics/                # Pengaturan grafis dan post-processing
│   ├── legacy/                  # Source code legacy
│   ├── levels/                  # Implementasi level dan transisi
│   ├── player/                  # Kontrol, gerakan, dan collision
│   ├── systems/                 # Quest, riset, dialog, progres, dan save
│   └── ui/                      # Menu, HUD, peta, jurnal, dialog, dan panel
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Catatan Kompatibilitas Save

Versi 4.0.0 menggunakan format penyimpanan progres cerita versi 4. Save versi lama dari kampanye riset v3.1.1 tidak sepenuhnya kompatibel dengan struktur progres cerita yang baru.

Ketika save lama dimuat, progres kampanye akan diarahkan ke awal cerita versi 4.0.0. Sejumlah pengaturan dan data persisten yang didukung dapat dipertahankan, tetapi progres objektif dan babak cerita lama tidak dijamin dapat dipulihkan.

Data permainan disimpan secara lokal melalui `localStorage` pada browser yang digunakan.

## Kredit

| Nama | NIM | Kontribusi |
|---|---|---|
| AL Hikmal | 47226023 | Ketua kelompok & Programming |
| Nur Auliya Zalzabila | 47226010 | Game Mechanics & Systems Design |
| Aisyah Mutiara Arsyad Rahman | 47226007 | 3D Character & Environment Art |
| Yulia Rasty Junidar | 47226025 | Quality Assurance (QA) / Playtesting |

**Mata kuliah:** Grafika Komputer  
**Dosen pengampu:** Alvian Bastian, S.ST., M.Sc.; M. Rudini Kurniawan Amiruddin, S.ST.T., M.T.

## Referensi Teknis

- [Three.js Documentation](https://threejs.org/docs/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vite.dev/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

## Hubungi Tim

Email: [leangstudio@gmail.com](mailto:leangstudio@gmail.com)

---

**Misteri Leang-Leang — The Lost Message of Ancient Civilization**  
**Release:** `v4.0.0`  
**Release Type:** Major Release
