import * as THREE from 'three';

// Membuat mesh, memberi posisi, dan menambahkannya ke scene
export function addMesh(scene, geometry, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
}
