import * as THREE from 'three';

/** Shared transform and local texture resolution for the research camp GLB. */
export const BUILDING_CONFIG = {
  rotationY: Math.PI,
  elevationY: 0.15,
  scale: 1,
  textureQuality: 128,
} as const;

export const BUILDING_WORLD_ORIGIN = new THREE.Vector3(-28, BUILDING_CONFIG.elevationY, 23);

export function buildingPointToWorld(localPoint: THREE.Vector3): THREE.Vector3 {
  return localPoint.clone()
    .multiplyScalar(BUILDING_CONFIG.scale)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), BUILDING_CONFIG.rotationY)
    .add(BUILDING_WORLD_ORIGIN);
}
