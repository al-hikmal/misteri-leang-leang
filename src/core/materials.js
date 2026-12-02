// Material yang dipakai bersama oleh banyak objek
import * as THREE from 'three';
import { rockTexture } from './textures.js';

export const std = o => new THREE.MeshStandardMaterial(o);

export const rockMat = std({ map: rockTexture, color: 0xcfc4b0, roughness: 1 });
export const karstMat = std({ map: rockTexture, color: 0xb9b2a0, flatShading: true, roughness: 1 });
export const goldMat = std({ color: 0xffc24a, emissive: 0xe8a33d, emissiveIntensity: 1.1 });
