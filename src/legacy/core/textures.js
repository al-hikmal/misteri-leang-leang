// Tekstur prosedural yang digambar dengan Canvas 2D (tanpa file gambar)
import * as THREE from 'three';
import { rnd } from '../utils.js';

export function makeTexture(w, h, draw, repeat) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
    return t;
}

const noise = (base, n, color) => (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) { g.fillStyle = color(); g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 7, 2 + rnd() * 4); }
};

export const rockTexture = makeTexture(256, 256, noise('#8a7d6b', 2500, () => { const v = 90 + rnd() * 80 | 0; return `rgba(${v},${v - 10},${v - 25},.5)`; }), [3, 2]);
export const grassTexture = makeTexture(256, 256, noise('#4d7a3a', 3000, () => `rgba(${50 + rnd() * 40 | 0},${90 + rnd() * 50 | 0},40,.5)`), [40, 40]);
export const floorTexture = makeTexture(256, 256, noise('#5b4e40', 2500, () => { const v = 60 + rnd() * 50 | 0; return `rgba(${v},${v - 8},${v - 18},.5)`; }), [8, 40]);

// Lukisan dinding gua: cap tangan, dan (opsional) babi rusa
export function paintingTexture(withBoar) {
    return makeTexture(512, 256, (g, w, h) => {
        noise('#6b5a47', 1500, () => `rgba(${60 + rnd() * 60 | 0},${50 + rnd() * 40 | 0},35,.35)`)(g, w, h);
        g.fillStyle = g.strokeStyle = '#a8281c';
        const hand = (x, y, s, f) => {
            g.save(); g.translate(x, y); g.scale(s * f, s);
            g.beginPath(); g.ellipse(0, 0, 22, 26, 0, 0, 7); g.fill();
            [[-16, -18, -.35, 34], [-6, -22, -.1, 40], [5, -22, .05, 42], [15, -19, .2, 36], [22, -2, 1.1, 26]]
                .forEach(([a, b, r, l]) => { g.save(); g.translate(a, b); g.rotate(r); g.fillRect(-5, -l, 10, l); g.restore(); });
            g.restore();
        };
        if (withBoar) {
            g.beginPath(); g.ellipse(250, 150, 72, 32, 0, 0, 7); g.fill();
            g.beginPath(); g.ellipse(325, 140, 28, 20, 0, 0, 7); g.fill();
            [190, 225, 275, 305].forEach(x => g.fillRect(x, 170, 10, 44));
            g.lineWidth = 6;
            g.beginPath(); g.arc(340, 128, 20, Math.PI, Math.PI * 1.75); g.stroke();
            g.beginPath(); g.moveTo(180, 140); g.quadraticCurveTo(150, 150, 160, 185); g.stroke();
            hand(70, 90, .8, 1); hand(440, 70, .9, -1); hand(450, 190, .7, 1);
        } else {
            [[90, 90, 1, 1], [200, 70, .8, -1], [320, 110, 1.1, 1], [430, 80, .9, -1], [150, 190, .9, -1], [380, 200, .8, 1]]
                .forEach(a => hand(...a));
        }
    });
}

// Papan nama di gerbang
export function signTexture() {
    return makeTexture(512, 128, (g, w) => {
        g.fillStyle = '#5a3a20'; g.fillRect(0, 0, w, 128);
        g.fillStyle = '#f0dcb4'; g.textAlign = 'center';
        g.font = 'bold 54px Georgia,serif'; g.fillText('LEANG-LEANG', w / 2, 64);
        g.font = '26px Georgia,serif'; g.fillText('Taman Prasejarah, Maros', w / 2, 102);
    });
}
