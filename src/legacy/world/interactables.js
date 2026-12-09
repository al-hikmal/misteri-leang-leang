// Objek interaktif: penanda stasiun, segel cahaya, dan bola fragmen
import * as THREE from 'three';
import { addMesh } from './helpers.js';
import { goldMat } from '../core/materials.js';
import { STATIONS, ORBS } from '../data/levels.js';
import { LIMITS } from '../config.js';

export function buildInteractables(scene) {
    const markers = STATIONS.map(s => addMesh(scene, new THREE.IcosahedronGeometry(.45), goldMat, s.p[0], 1.8, s.p[1]));

    const barriers = LIMITS.slice(0, 4).map((z, i) => addMesh(scene,
        new THREE.PlaneGeometry(i < 2 ? 40 : 14, 10),
        new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false }),
        0, 5, z));

    const orbs = ORBS.map(([x, z]) => addMesh(scene, new THREE.SphereGeometry(.35, 12, 12), goldMat, x, 1.3, z));

    return { markers, barriers, orbs };
}

// Animasi dan visibilitas objek interaktif tiap frame
export function animateInteractables({ markers, barriers, orbs }, state, t) {
    markers.forEach((m, i) => {
        m.visible = state.playing && i === state.stage;
        m.position.y = 1.8 + Math.sin(t * 2 + i) * .2;
        m.rotation.y = t;
    });
    barriers.forEach((b, i) => { b.visible = state.stage <= i; });
    orbs.forEach(o => {
        o.visible = state.stage === 3 && !o.userData.collected;
        o.position.y = 1.3 + Math.sin(t * 3) * .15;
    });
}
