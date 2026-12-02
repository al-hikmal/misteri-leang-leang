// Gerbang masuk Taman Prasejarah
import * as THREE from 'three';
import { addMesh } from './helpers.js';
import { std } from '../core/materials.js';
import { signTexture } from '../core/textures.js';

export function buildGate(scene) {
    const wood = std({ color: 0x6b4a2b });
    [-4, 4].forEach(x => addMesh(scene, new THREE.BoxGeometry(.9, 5.6, .9), wood, x, 2.8, 8));
    addMesh(scene, new THREE.BoxGeometry(9.8, .8, .9), wood, 0, 5.4, 8);
    addMesh(scene, new THREE.PlaneGeometry(6.4, 1.6), new THREE.MeshBasicMaterial({ map: signTexture() }), 0, 4.2, 8.5);
}
