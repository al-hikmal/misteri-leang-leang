/**
 * @file SiteLayoutConfig.ts
 * Master Configuration for Taman Arkeologi Leang-Leang (Maros, Sulawesi Selatan)
 * Coordinates, rotations, and architectural parameters based on the official park map
 * and Google Street View / onsite documentation.
 */

export interface FacilityConfig {
  id: string;
  code: string;
  name: string;
  category: 'gate' | 'facility' | 'nature' | 'cave' | 'river' | 'landscape';
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  dimensions?: [number, number, number];
  description: string;
  signText?: string;
  targetLevel?: number;
}

export const SITE_BOUNDS = {
  minX: -65,
  maxX: 65,
  minZ: -145,
  maxZ: 38,
  center: [0, 0, -55] as [number, number, number],
};

// Open southern clearing selected for the final altar; local +Z is its entrance.
export const ALTAR_WORLD_POSITION: [number, number, number] = [-49, 0, -67.5];
// North is world -Z, east is +X; local +Z rotated +45° faces azimuth 135° (SE).
export const ALTAR_WORLD_YAW = Math.PI / 4;
// Uniformly fit the authored altar set into the open clearing while retaining its proportions.
export const ALTAR_SCENE_SCALE = 0.5;

export const SITE_FACILITIES: Record<string, FacilityConfig> = {
  // Main Entrance Zone
  entrance: {
    id: 'entrance',
    code: 'GATE',
    name: 'Gerbang Utama Taman Arkeologi',
    category: 'gate',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    description:
      'Gerbang utama dengan dua pilar silinder krem, pos jaga batu alam, sayap kanopi kolom, pagar besi hitam, dan papan nama Archaeological Park.',
    signText: 'ARCHAELOGICAL PARK',
  },
  entranceSecurityBuilding: {
    id: 'entrance_security_building',
    code: 'SEC',
    name: 'Pos Tiket & Pengamanan',
    category: 'facility',
    position: [-11.5, 0, 2.5],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    dimensions: [4.2, 3.4, 4.4],
    description:
      'Bangunan kecil beratap merah di sebelah kiri area masuk dengan meja loket terbuka di teras depan untuk pengambilan peta & perbekalan.',
  },
  gabionSignWall: {
    id: 'gabion_sign_wall',
    code: 'SIGN',
    name: 'Dinding Tulisan Archaeological Park',
    category: 'gate',
    position: [-10.5, 0, 11.5],
    rotation: [0, 0.22, 0],
    scale: [1, 1, 1],
    description:
      'Dinding batu alam dengan huruf timbul biru "ARCHAELOGICAL PARK" menyambut pengunjung di sisi kiri jalur masuk.',
  },

  // Seven Main Objects from Denah: A through G
  bolaLeppangeng: {
    id: 'bola_leppangeng',
    code: 'A',
    name: 'Bola Leppangeng',
    category: 'facility',
    position: [13.5, 0, -13.0],
    // The GLB's front facade faces local +Z; world north is -Z.
    rotation: [0, Math.PI, 0],
    scale: [1, 1, 1],
    dimensions: [9.77, 7.74, 10.18],
    description:
      'Rumah panggung tradisional Bugis/Makassar berbahan kayu ulin dengan atap pelana dan ornamen timpa laja bertingkat di sisi kanan halaman masuk.',
  },

  informationCenter: {
    id: 'information_center',
    code: 'B',
    name: 'Pusat Informasi Gambar Prasejarah',
    category: 'facility',
    position: [-22.0, 0, -26.0],
    // The A-frame entrance and stair face east (+X).
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    // Bounds of the supplied GLB in its local Y-up orientation. It includes
    // the integrated walkway; the model loader supplies mesh-specific colliders.
    dimensions: [10.7, 7.63, 19.0],
    description:
      'Bangunan arsitektur khas A-frame (segitiga tinggi) dengan fasad kaca penuh, rangka kayu/baja putih, dan teras panggung bertangga.',
  },

  facilityBuildings: {
    id: 'facility_buildings',
    code: 'C',
    name: 'Ruang Rapat, Musala, & Toilet',
    category: 'facility',
    position: [-22.0, 0, -44.0],
    // Meeting room, musala, and toilet sit in one north-south row, facing east.
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    dimensions: [18.0, 4.5, 9.0],
    description:
      'Kompleks fasilitas layanan pengunjung mencakup Ruang Rapat, Musala beratap limasan tumpang dengan tempat wudhu, dan Toilet umum.',
  },

  stoneGarden: {
    id: 'stone_garden',
    code: 'D',
    name: 'Taman Batu (Karst Stone Garden)',
    category: 'nature',
    position: [-18.0, 0, -77.0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    dimensions: [34.0, 6.0, 42.0],
    description:
      'Kawasan taman batu karst alami dengan puluhan formasi menara karst runcing (1,5–5,5 meter), celah berlumut, dan jalan setapak bertepi beton.',
  },

  bolaToana: {
    id: 'bola_toana',
    code: 'E',
    name: 'Bola Toana',
    category: 'facility',
    position: [26.5, 0, -104.0],
    rotation: [0, -Math.PI / 8, 0],
    scale: [1, 1, 1],
    dimensions: [9.4, 6.5, 7.6],
    description:
      'Paviliun rumah kayu tradisional Bugis di seberang jembatan sungai bagian utara taman, tempat istirahat dan edukasi budaya.',
  },

  leangPettaKere: {
    id: 'leang_petta_kere',
    code: 'F',
    name: 'Leang Petta Kere',
    category: 'cave',
    // Base of the native-scale stair/cave assets sits on the flattened terrace.
    position: [41.0, 1.68, -84.0],
    rotation: [0, -Math.PI / 2, 0],
    scale: [1, 1, 1],
    dimensions: [10.9, 16.3, 10.9],
    description:
      'Gua prasejarah pada tebing karst, dicapai lewat tangga tebing, menyimpan cap tangan oker merah dan lukisan babi rusa tertua.',
  },

  leangPettae: {
    id: 'leang_pettae',
    code: 'G',
    name: 'Leang Pettae',
    category: 'cave',
    // Set the cave body into the eastern cliff line; the authored entrance
    // marker remains on the open western approach.
    position: [38.5, 0.0, -40.0],
    rotation: [0, -Math.PI / 2.6, 0],
    scale: [1, 1, 1],
    dimensions: [15.0, 7.0, 13.0],
    description:
      'Gua prasejarah di kaki tebing karst depan, memiliki ceruk alami luas, stalaktit & stalagmit, teras batu, pagar besi pelindung, dan papan nama LEANG PETTAE.',
    signText: 'LEANG PETTAE',
  },

  // River and Footbridge
  riverBridge: {
    id: 'river_bridge',
    code: 'BRIDGE',
    name: 'Jembatan Penyeberangan Sungai',
    category: 'river',
    position: [10.5, 0.0, -75.0],
    // The bridge's 12 m local Z axis must cross the north-south river east-west.
    rotation: [0, Math.PI / 2, 0],
    scale: [1, 1, 1],
    dimensions: [12.0, 1.8, 3.2],
    description:
      'Jembatan lengkung kayu dengan pagar pegangan membentang arah barat–timur di atas koridor sungai membelah kawasan Taman Batu dan area gua.',
  },
};

/**
 * Top-down Camera preset coordinates for map inspection
 */
export const TOP_DOWN_CAMERA_CONFIG = {
  position: [0, 118, -50] as [number, number, number],
  lookAt: [0, 0, -56] as [number, number, number],
  fov: 48,
};

/**
 * River centerline control points (flowing North-South well east of Bola Leppangeng)
 */
export const RIVER_SPLINE_POINTS: Array<[number, number, number]> = [
  [16.0, -1.35, -145.0],
  [13.0, -1.35, -115.0],
  [11.0, -1.35, -95.0],
  [10.5, -1.35, -75.0], // Directly under bridge
  [12.5, -1.35, -52.0],
  [18.0, -1.35, -30.0],
  [26.5, -1.35, -10.0],
  [33.0, -1.35, 12.0],
  [38.0, -1.35, 38.0],
];

