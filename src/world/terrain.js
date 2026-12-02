// Tanah, jalur setapak, lantai dan dinding gua
import * as THREE from 'three';
import { addMesh } from './helpers.js';
import { std, rockMat, karstMat } from '../core/materials.js';
import { grassTexture, floorTexture } from '../core/textures.js';

export function buildTerrain(scene) {
    const ground = addMesh(scene, new THREE.PlaneGeometry(240, 260), std({ map: grassTexture }), 0, 0, -80);
    ground.rotation.x = -Math.PI / 2;

    const path = addMesh(scene, new THREE.PlaneGeometry(5, 76), std({ color: 0x9b7b52, roughness: 1 }), 0, .02, -20);
    path.rotation.x = -Math.PI / 2;

    const caveFloor = addMesh(scene, new THREE.PlaneGeometry(14, 104), std({ map: floorTexture }), 0, .03, -109);
    caveFloor.rotation.x = -Math.PI / 2;

    // Dinding, atap, ujung gua, dan lintel pintu masuk
    const wall = (w, h, d, x, y, z) => addMesh(scene, new THREE.BoxGeometry(w, h, d), rockMat, x, y, z);
    wall(1, 10, 104, -7.5, 5, -109);
    wall(1, 10, 104, 7.5, 5, -109);
    wall(16, 1, 104, 0, 9.5, -109);
    wall(16, 10, 1, 0, 5, -161.5);
    wall(16, 5, 3, 0, 11.5, -57.5);

    // Bukit besar di atas gua
    addMesh(scene, new THREE.ConeGeometry(50, 45, 10), karstMat, 0, 22, -107);
}
