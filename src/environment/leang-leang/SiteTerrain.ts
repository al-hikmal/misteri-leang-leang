/**
 * @file SiteTerrain.ts
 * Realistically contoured site terrain for Taman Arkeologi Leang-Leang.
 * Shares the exact deterministic height formula with player physics so
 * rendered ground and walkable elevation never diverge.
 */

import * as THREE from 'three';
import type { MaterialTextureSet } from '../../graphics/TextureManager';
import { computeLeangLeangTerrainHeight } from '../../player/Collision';

export function getSiteGroundHeight(x: number, z: number): number {
  return computeLeangLeangTerrainHeight(x, z);
}

export class SiteTerrain {
  public mesh: THREE.Mesh;

  constructor(textures: MaterialTextureSet) {
    const width = 200;
    const depth = 240;
    const segX = 110;
    const segZ = 128;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);

    // Center the terrain around (0, 0, -55) where the park is situated
    geo.translate(0, 0, -55);

    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      pos.setY(i, getSiteGroundHeight(vx, vz));
    }

    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grassColor,
      normalMap: textures.grassNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: textures.grassRoughness,
      roughness: 0.95,
      metalness: 0.01,
    });

    this.mesh = new THREE.Mesh(geo, terrainMat);
    this.mesh.name = 'SiteTerrain';
    this.mesh.receiveShadow = true;
    this.mesh.userData.disposeMaterial = true;
  }
}
