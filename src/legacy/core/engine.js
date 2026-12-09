// Scene, kamera, renderer, dan pencahayaan dasar
import * as THREE from 'three';
import { COLORS } from '../config.js';

export function createEngine() {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, .1, 300);
    camera.rotation.order = 'YXZ';

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight);
    document.body.prepend(renderer.domElement);

    const skyColor = new THREE.Color(COLORS.sky);
    const caveColor = new THREE.Color(COLORS.cave);
    scene.background = skyColor.clone();
    scene.fog = new THREE.Fog(COLORS.sky, 25, 130);

    const hemi = new THREE.HemisphereLight(0xdff2ff, 0x5a4a35, .9);
    const sun = new THREE.DirectionalLight(0xfff0d0, .9);
    sun.position.set(30, 60, 20);

    // Senter menempel di kamera
    const flashlight = new THREE.SpotLight(0xfff2cc, .3, 45, .55, .5);
    flashlight.position.set(0, 0, 0);
    flashlight.target.position.set(0, 0, -1);
    camera.add(flashlight, flashlight.target);

    scene.add(hemi, sun, camera);

    addEventListener('resize', () => {
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
    });

    return { scene, camera, renderer, skyColor, caveColor, lights: { hemi, sun, flashlight } };
}
