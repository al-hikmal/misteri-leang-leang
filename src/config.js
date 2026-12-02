// Konfigurasi umum game
export const PLAYER = { start: [0, 1.7, 14], speed: 6, interactRange: 4.5, orbRange: 1.8 };

// Batas gerak (sumbu z) untuk tiap tahap. Indeks = jumlah stasiun yang sudah selesai.
export const LIMITS = [-12, -56, -88, -122, -160];

export const CAVE_ENTRANCE_Z = -57;
export const GEMS_TOTAL = 4;
export const ORBS_TOTAL = 3;
export const COLORS = { sky: 0x9ad1e6, cave: 0x0b0806 };

// [batas z (area berlaku jika z lebih besar), nama area]
export const ZONES = [
    [-8, 'Gerbang Leang-Leang'],
    [-57, 'Jalur Karst'],
    [-88, 'Leang Pettae'],
    [-122, 'Leang Pettakere'],
    [-Infinity, 'Gua Terdalam']
];
