/**
 * SiteLayoutConfig.js
 * Sumber kebenaran tunggal untuk seluruh posisi objek, zona, jalur, penghalang,
 * NPC roh penjaga, objek pengetahuan, gua, dan portal di Taman Arkeologi Leang-Leang.
 *
 * Catatan referensi:
 * - Lokasi nyata: Kel. Leang-Leang, Kec. Bantimurung, Kab. Maros, Sulawesi Selatan (~-4.978, 119.674).
 * - Leang Pettakere berada ~300 m di sebelah timur Leang Pettae, di elevasi lebih tinggi via tangga.
 * - Nilai koordinat di bawah diskalakan agar nyaman dijelajahi di browser dan ditandai
 *   `// VERIFIKASI` jika tidak berasal dari peta situs/screenshot resmi yang dilampirkan.
 */

export const WORLD_BOUNDS = {
  minX: -43, // VERIFIKASI: batas barat area gerbang
  maxX: 84,  // VERIFIKASI: batas timur setelah Leang Pettakere
  minZ: -24, // VERIFIKASI: batas utara tebing karst
  maxZ: 22,  // VERIFIKASI: batas selatan taman
};

export const PLAYER_SPAWN = {
  position: { x: -30, y: 0, z: 0 }, // VERIFIKASI: menghadap timur (+X) ke arah plaza gerbang & taman
  yaw: Math.PI / 2,
};

export const ZONES = [
  {
    id: 'zona_1',
    number: 1,
    name: 'Gerbang & Pusat Informasi',
    subtitle: 'Pintu Masuk Situs Cagar Budaya Leang-Leang',
    bounds: { minX: -40, maxX: -8, minZ: -24, maxZ: 22 }, // VERIFIKASI
    elevation: 0,
    serpihanName: 'Serpihan Pesan Pertama: Jejak Penghuni Awal',
  },
  {
    id: 'zona_2',
    number: 2,
    name: 'Taman Batu Karst',
    subtitle: 'Bentang Karst Maros-Pangkep',
    bounds: { minX: -8, maxX: 19, minZ: -24, maxZ: 22 }, // VERIFIKASI
    elevation: 0,
    serpihanName: 'Serpihan Pesan Kedua: Harmoni Batu & Alam',
  },
  {
    id: 'zona_3',
    number: 3,
    name: 'Leang Pettae',
    subtitle: 'Gua Lukisan Prasejarah Pertama di Maros',
    bounds: { minX: 19, maxX: 46, minZ: -24, maxZ: 22 }, // VERIFIKASI
    elevation: 0,
    serpihanName: 'Serpihan Pesan Ketiga: Cap Tangan & Babirusa',
  },
  {
    id: 'zona_4',
    number: 4,
    name: 'Leang Pettakere',
    subtitle: 'Gua Tinggi di Sebelah Timur & Portal Cahaya',
    bounds: { minX: 46, maxX: 84, minZ: -24, maxZ: 22 }, // VERIFIKASI: skala jarak timur ~300 m dari Leang Pettae
    elevation: 4.5, // VERIFIKASI: elevasi lebih tinggi dicapai lewat tangga
    serpihanName: 'Serpihan Pesan Keempat: Perkakas & Warisan Leluhur',
  },
];

// Tangga batu penghubung zona 3 (y=0) menuju teras Leang Pettakere (y=4.5)
export const STAIRCASE_CONFIG = {
  startX: 47, // VERIFIKASI
  endX: 57,   // VERIFIKASI
  centerZ: 0, // VERIFIKASI
  width: 5.2, // VERIFIKASI
  baseY: 0,
  topY: 4.5,  // VERIFIKASI
  stepCount: 14,
};

// Struktur bangunan & landmark utama situs
export const LANDMARKS = {
  entranceGate: {
    id: 'gerbang_leang_leang',
    position: { x: -37.5, y: 0, z: 0 }, // VERIFIKASI
    rotationY: Math.PI / 2,
    width: 7.4,
    height: 6.2,
  },
  infoCenter: {
    id: 'pusat_informasi',
    position: { x: -20, y: 0, z: -12 }, // VERIFIKASI: Pusat Informasi Gambar Prasejarah Sulsel & Sultra
    rotationY: 0,
    size: { w: 12, h: 4.5, d: 8 },
  },
  leangPettaeCave: {
    id: 'gua_leang_pettae',
    position: { x: 34, y: 0, z: -12 }, // VERIFIKASI: mulut gua menghadap selatan ke jalur taman
    rotationY: 0,
    cliffWidth: 16,
    cliffHeight: 11,
    cliffDepth: 10,
  },
  leangPettakereCave: {
    id: 'gua_leang_pettakere',
    position: { x: 70, y: 4.5, z: -12 }, // VERIFIKASI: di sebelah timur Leang Pettae pada dataran lebih tinggi
    rotationY: 0,
    cliffWidth: 18,
    cliffHeight: 12,
    cliffDepth: 11,
  },
};

// Jalur pejalan kaki utama yang menghubungkan keempat zona
export const PATH_SEGMENTS = [
  { x: -34, z: 0, w: 18, d: 4.2, y: 0.02 },  // Gerbang -> Plaza Awal // VERIFIKASI
  { x: -20, z: -4, w: 4.0, d: 8.5, y: 0.02 }, // Cabang ke Pusat Informasi // VERIFIKASI
  { x: -18, z: 0, w: 24, d: 4.2, y: 0.02 },  // Plaza -> Zona 2 // VERIFIKASI
  { x: 5, z: 0, w: 26, d: 4.0, y: 0.02 },    // Jalur Taman Batu // VERIFIKASI
  { x: 31, z: 0, w: 28, d: 4.0, y: 0.02 },   // Jalur ke area Leang Pettae // VERIFIKASI
  { x: 34, z: -5.5, w: 4.4, d: 9.5, y: 0.02 }, // Cabang masuk mulut Leang Pettae // VERIFIKASI
  { x: 64, z: 0, w: 18, d: 4.2, y: 4.52 },   // Teras atas setelah tangga // VERIFIKASI
  { x: 70, z: -5.5, w: 4.6, d: 9.5, y: 4.52 }, // Masuk mulut Leang Pettakere // VERIFIKASI
];

// Penghalang visual bertahap antar zona (hilang setelah syarat serpihan zona sebelumnya terpenuhi)
export const ZONE_BARRIERS = [
  {
    id: 'barrier_zona_2',
    unlocksZone: 2,
    requiredSerpihan: 1,
    position: { x: -8, y: 0, z: 0 }, // VERIFIKASI
    width: 1.2,
    height: 4.4,
    depth: 40,
    gateCenterZ: 0,
    gateWidth: 5.5,
  },
  {
    id: 'barrier_zona_3',
    unlocksZone: 3,
    requiredSerpihan: 2,
    position: { x: 19, y: 0, z: 0 }, // VERIFIKASI
    width: 1.2,
    height: 4.4,
    depth: 40,
    gateCenterZ: 0,
    gateWidth: 5.5,
  },
  {
    id: 'barrier_zona_4',
    unlocksZone: 4,
    requiredSerpihan: 3,
    position: { x: 46, y: 0, z: 0 }, // VERIFIKASI: kaki tangga naik menuju Leang Pettakere
    width: 1.2,
    height: 5.2,
    depth: 40,
    gateCenterZ: 0,
    gateWidth: 6.0,
  },
];

// 3 Objek pengetahuan interaktif per zona (total 12 objek)
export const KNOWLEDGE_OBJECTS = [
  // Zona 1: Gerbang & Pusat Informasi
  {
    id: 'k1_pusat_info',
    zoneId: 'zona_1',
    label: 'Papan Cagar Budaya Situs',
    position: { x: -25, y: 0, z: 5.5 }, // VERIFIKASI
    visualType: 'plaque',
  },
  {
    id: 'k2_replika_lukisan',
    zoneId: 'zona_1',
    label: 'Replika Lukisan Prasejarah',
    position: { x: -17.5, y: 0, z: -6.2 }, // VERIFIKASI: di serambi Pusat Informasi
    visualType: 'easel',
  },
  {
    id: 'k3_manusia_maros',
    zoneId: 'zona_1',
    label: 'Replika Rangka Manusia Maros',
    position: { x: -22.5, y: 0, z: -6.2 }, // VERIFIKASI: di serambi Pusat Informasi
    visualType: 'relic',
  },

  // Zona 2: Taman Batu
  {
    id: 'k4_bentang_karst',
    zoneId: 'zona_2',
    label: 'Prasasti Karst Maros-Pangkep',
    position: { x: 0, y: 0, z: -6.5 }, // VERIFIKASI
    visualType: 'monolith',
  },
  {
    id: 'k5_taman_batu',
    zoneId: 'zona_2',
    label: 'Formasi Taman Batu',
    position: { x: 6.5, y: 0, z: 6.5 }, // VERIFIKASI
    visualType: 'monolith',
  },
  {
    id: 'k6_arti_leang',
    zoneId: 'zona_2',
    label: 'Batu Makna "Leang"',
    position: { x: 13.5, y: 0, z: -5.5 }, // VERIFIKASI
    visualType: 'plaque',
  },

  // Zona 3: Leang Pettae
  {
    id: 'k7_leang_pettae',
    zoneId: 'zona_3',
    label: 'Prasasti Penemuan Leang Pettae',
    position: { x: 27, y: 0, z: 4.5 }, // VERIFIKASI
    visualType: 'plaque',
  },
  {
    id: 'k8_cap_tangan',
    zoneId: 'zona_3',
    label: 'Panel Lukisan Cap Tangan',
    position: { x: 31.8, y: 0.1, z: -10.5 }, // VERIFIKASI: di dinding dalam Leang Pettae
    visualType: 'wall_art',
  },
  {
    id: 'k9_babirusa_pettae',
    zoneId: 'zona_3',
    label: 'Panel Babirusa & Anak Panah',
    position: { x: 36.2, y: 0.1, z: -10.5 }, // VERIFIKASI: di dinding dalam Leang Pettae
    visualType: 'wall_art',
  },

  // Zona 4: Leang Pettakere
  {
    id: 'k10_lokasi_pettakere',
    zoneId: 'zona_4',
    label: 'Papan Ketinggian Leang Pettakere',
    position: { x: 60, y: 4.5, z: 5 }, // VERIFIKASI: teras atas setelah tangga
    visualType: 'plaque',
  },
  {
    id: 'k11_babirusa_cap_tangan',
    zoneId: 'zona_4',
    label: 'Panel Babirusa Dikelilingi Cap Tangan',
    position: { x: 67.8, y: 4.6, z: -10.5 }, // VERIFIKASI: di dalam Leang Pettakere
    visualType: 'wall_art',
  },
  {
    id: 'k12_microlith_panah',
    zoneId: 'zona_4',
    label: 'Vitrin Serpih Bilah & Mata Panah',
    position: { x: 72.2, y: 4.6, z: -10.5 }, // VERIFIKASI: di dalam Leang Pettakere
    visualType: 'relic',
  },
];

// 1 Roh Penjaga (NPC) di tiap zona
export const GUARDIAN_NPCS = [
  {
    id: 'npc_zona_1',
    zoneId: 'zona_1',
    name: 'Roh Penjaga Gerbang',
    position: { x: -11.5, y: 0, z: 3.2 }, // VERIFIKASI
    color: 0x67e8f9,
  },
  {
    id: 'npc_zona_2',
    zoneId: 'zona_2',
    name: 'Roh Penjaga Taman Batu',
    position: { x: 15.5, y: 0, z: 3.2 }, // VERIFIKASI
    color: 0xa7f3d0,
  },
  {
    id: 'npc_zona_3',
    zoneId: 'zona_3',
    name: 'Roh Penjaga Leang Pettae',
    position: { x: 42.5, y: 0, z: 3.2 }, // VERIFIKASI
    color: 0xfde68a,
  },
  {
    id: 'npc_zona_4',
    zoneId: 'zona_4',
    name: 'Roh Penjaga Leang Pettakere',
    position: { x: 65, y: 4.5, z: 4.2 }, // VERIFIKASI
    color: 0xfdba74,
  },
];

// Portal cahaya dunia lapis kedua di ruang dalam Leang Pettakere
export const FINAL_PORTAL = {
  id: 'portal_gua_akhir',
  zoneId: 'zona_4',
  position: { x: 70, y: 4.6, z: -14.5 }, // VERIFIKASI: bagian dalam gua yang memperlihatkan bayangan spiritual masa lalu
  requiredSerpihan: 4,
};

// Gugusan batu karst di Taman Batu (Zona 2) & lanskap sekitar
export const KARST_ROCK_CLUSTERS = [
  // Taman Batu (Zona 2) - di antara jalur agar mudah dijelajahi
  { x: -3, z: 9, scale: 1.4, height: 4.2, y: 0 },     // VERIFIKASI
  { x: 3, z: -12, scale: 1.8, height: 5.5, y: 0 },    // VERIFIKASI
  { x: 9, z: 11, scale: 1.6, height: 4.8, y: 0 },     // VERIFIKASI
  { x: 12, z: -11, scale: 1.5, height: 5.0, y: 0 },   // VERIFIKASI
  { x: 2, z: 12, scale: 1.2, height: 3.4, y: 0 },     // VERIFIKASI
  { x: 15, z: 10, scale: 1.3, height: 3.9, y: 0 },    // VERIFIKASI
  // Pilar karst pembatas alam sekitar situs
  { x: -36, z: -16, scale: 2.8, height: 11, y: 0 },   // VERIFIKASI
  { x: -36, z: 15, scale: 2.5, height: 9.5, y: 0 },   // VERIFIKASI
  { x: -10, z: -18, scale: 3.2, height: 13, y: 0 },   // VERIFIKASI
  { x: 16, z: -18, scale: 3.4, height: 14, y: 0 },    // VERIFIKASI
  { x: 24, z: 15, scale: 2.4, height: 8.5, y: 0 },    // VERIFIKASI
  { x: 44, z: 15, scale: 2.6, height: 10, y: 0 },     // VERIFIKASI
  { x: 52, z: -18, scale: 3.6, height: 16, y: 4.5 },  // VERIFIKASI
  { x: 80, z: -16, scale: 3.8, height: 17, y: 4.5 },  // VERIFIKASI
  { x: 80, z: 13, scale: 2.9, height: 12, y: 4.5 },   // VERIFIKASI
];

// Pohon tropis karst di area luar & taman
export const TREE_POSITIONS = [
  { x: -32, z: -10, y: 0, scale: 1.0 },  // VERIFIKASI
  { x: -30, z: 11, y: 0, scale: 1.15 },  // VERIFIKASI
  { x: -14, z: 12, y: 0, scale: 0.95 },  // VERIFIKASI
  { x: -4, z: -13, y: 0, scale: 1.1 },   // VERIFIKASI
  { x: 7, z: -14, y: 0, scale: 1.2 },    // VERIFIKASI
  { x: 22, z: -9, y: 0, scale: 1.05 },   // VERIFIKASI
  { x: 28, z: 12, y: 0, scale: 1.1 },    // VERIFIKASI
  { x: 40, z: 11, y: 0, scale: 0.9 },    // VERIFIKASI
  { x: 58, z: 12, y: 4.5, scale: 1.05 }, // VERIFIKASI
  { x: 76, z: 9, y: 4.5, scale: 1.15 },  // VERIFIKASI
];

// Obstacle kotak padat untuk tumbukan pemain (bangunan & tebing gua samping, pintu gua tetap terbuka)
export const SOLID_COLLIDERS = [
  // Dinding Pusat Informasi (meninggalkan serambi depan terbuka)
  { minX: -26, maxX: -14, minZ: -16.5, maxZ: -9.5, minY: -1, maxY: 6 }, // VERIFIKASI
  // Dinding samping & belakang Leang Pettae (ruang dalam x: 29..39, z: -14..-7 terbuka)
  { minX: 25, maxX: 29, minZ: -17, maxZ: -7, minY: -1, maxY: 12 },   // VERIFIKASI
  { minX: 39, maxX: 43, minZ: -17, maxZ: -7, minY: -1, maxY: 12 },   // VERIFIKASI
  { minX: 25, maxX: 43, minZ: -17, maxZ: -13.8, minY: -1, maxY: 12 }, // VERIFIKASI
  // Dinding samping & belakang Leang Pettakere (ruang dalam x: 65..75, z: -16.5..-7 terbuka)
  { minX: 60.5, maxX: 65, minZ: -18, maxZ: -7, minY: 3.5, maxY: 18 }, // VERIFIKASI
  { minX: 75, maxX: 79.5, minZ: -18, maxZ: -7, minY: 3.5, maxY: 18 }, // VERIFIKASI
  { minX: 60.5, maxX: 79.5, minZ: -18, maxZ: -16.3, minY: 3.5, maxY: 18 }, // VERIFIKASI
];

// Posisi kamera tur sinematik pada Menu Utama
export const TITLE_CAMERA_TOUR = {
  center: { x: 2, y: 3, z: -3 }, // VERIFIKASI
  radiusX: 28,
  radiusZ: 20,
  height: 15.5,
};

/**
 * Menghitung elevasi tanah pada koordinat (x, z) termasuk lereng tangga ke Leang Pettakere.
 */
export function groundHeightAt(x, z) {
  if (x <= STAIRCASE_CONFIG.startX) {
    return STAIRCASE_CONFIG.baseY;
  }
  if (x >= STAIRCASE_CONFIG.endX) {
    return STAIRCASE_CONFIG.topY;
  }
  // Pada rentang tangga: pemain hanya boleh naik di koridor tangga, atau tetap di elevasi teras saat di atas
  const t = (x - STAIRCASE_CONFIG.startX) / (STAIRCASE_CONFIG.endX - STAIRCASE_CONFIG.startX);
  if (Math.abs(z - STAIRCASE_CONFIG.centerZ) <= STAIRCASE_CONFIG.width * 0.65) {
    return STAIRCASE_CONFIG.baseY + t * (STAIRCASE_CONFIG.topY - STAIRCASE_CONFIG.baseY);
  }
  return t > 0.5 ? STAIRCASE_CONFIG.topY : STAIRCASE_CONFIG.baseY;
}
