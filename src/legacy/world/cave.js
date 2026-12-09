// Isi gua: lukisan dinding, stalaktit, kristal, altar, dan obor
import * as THREE from 'three';
import { addMesh } from './helpers.js';
import { std, rockMat } from '../core/materials.js';
import { paintingTexture } from '../core/textures.js';
import { TORCHES } from '../data/levels.js';
import { rnd } from '../utils.js';

export function buildCave(scene) {
    // Lukisan dinding (cap tangan dan babi rusa)
    const painting = (withBoar, x, z, rotY) => {
        const m = addMesh(scene, new THREE.PlaneGeometry(8, 4), std({ map: paintingTexture(withBoar), roughness: 1 }), x, 3, z);
        m.rotation.y = rotY;
    };
    painting(true, -6.95, -72, Math.PI / 2);
    painting(false, 6.95, -106, -Math.PI / 2);

    // Stalaktit (menggantung) dan stalagmit (tumbuh dari lantai)
    for (let i = 0; i < 110; i++) {
        const h = 1.2 + rnd() * 3, up = i % 3 === 0;
        const m = addMesh(scene, new THREE.ConeGeometry(.3 + rnd() * .5, h, 6), rockMat, (rnd() * 2 - 1) * 6.5, up ? h / 2 : 9 - h / 2, -60 - rnd() * 100);
        m.rotation.x = up ? 0 : Math.PI;
    }

    // Kristal di gua terdalam
    for (let i = 0; i < 26; i++) {
        const h = 1 + rnd() * 2.5;
        const m = addMesh(scene, new THREE.ConeGeometry(.35, h, 5),
            std({ color: 0x66e0ff, emissive: 0x2ac8ee, emissiveIntensity: .9, flatShading: true }),
            (i % 2 ? 1 : -1) * (2.5 + rnd() * 3.5), h / 2, -130 - rnd() * 28);
        m.rotation.z = (rnd() - .5) * .5;
    }

    // Altar
    addMesh(scene, new THREE.CylinderGeometry(1.4, 1.8, 1.2, 8), rockMat, 0, .6, -152);

    // Obor dan cahaya kristal
    const torches = TORCHES.map(([x, z, color]) => {
        const l = new THREE.PointLight(color, 1.2, 24);
        l.position.set(x, 3, z);
        scene.add(l);
        return l;
    });
    return { torches };
}
