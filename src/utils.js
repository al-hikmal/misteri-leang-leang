// Fungsi bantu umum
export const rnd = Math.random;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const $ = id => document.getElementById(id);
