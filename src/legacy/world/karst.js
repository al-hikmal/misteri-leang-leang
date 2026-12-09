// Bukit karst dan pepohonan di sekitar jalur
import * as THREE from 'three';
import { addMesh } from './helpers.js';
import { std, karstMat } from '../core/materials.js';
import { rnd } from '../utils.js';

export function buildKarst(scene) {
    for (let i = 0; i < 46; i++) {
        const s = 1 + rnd() * 1.2, h = (16 + rnd() * 18) * s;
        addMesh(scene, new THREE.ConeGeometry(7 * s, h, 7), karstMat, (i % 2 ? 1 : -1) * (28 + rnd() * 34), h / 2 - 1, 18 - rnd() * 72);
    }
    for (let i = 0; i < 40; i++) {
        const x = (i % 2 ? 1 : -1) * (5 + rnd() * 18), z = 20 - rnd() * 74;
        addMesh(scene, new THREE.CylinderGeometry(.15, .25, 2.5, 6), std({ color: 0x6b4a2b }), x, 1.25, z);
        addMesh(scene, new THREE.ConeGeometry(1.4, 3.2, 7), std({ color: 0x2f6b3f, flatShading: true }), x, 3.7, z);
    }
}
