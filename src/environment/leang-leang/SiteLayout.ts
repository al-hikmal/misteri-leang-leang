/**
 * @file SiteLayout.ts
 * Spatial Layout Manager for Taman Arkeologi Leang-Leang.
 * Manages spatial queries, facility lookups, bounding colliders,
 * and visual 3D pin markers for layout inspection.
 */

import * as THREE from 'three';
import { SITE_FACILITIES, type FacilityConfig } from './SiteLayoutConfig';
import type { AABBCollider } from '../../player/Collision';

export class SiteLayout {
  public static getAllFacilities(): FacilityConfig[] {
    return Object.values(SITE_FACILITIES);
  }

  public static getFacility(key: string): FacilityConfig | undefined {
    return SITE_FACILITIES[key];
  }

  public static getFacilityByCode(code: string): FacilityConfig | undefined {
    return Object.values(SITE_FACILITIES).find((f) => f.code === code);
  }

  /**
   * Generates default collision boxes for standalone buildings.
   * Multi-building complexes (like facilityBuildings) provide finer-grained AABBs themselves.
   */
  public static generateFacilityColliders(): AABBCollider[] {
    const colliders: AABBCollider[] = [];

    for (const fac of Object.values(SITE_FACILITIES)) {
      if (
        fac.category === 'facility' &&
        fac.dimensions &&
        fac.id !== 'facility_buildings' &&
        fac.id !== 'bola_toana' &&
        fac.id !== 'bola_leppangeng' &&
        fac.id !== 'information_center'
      ) {
        const [w, h, d] = fac.dimensions;
        const [x, y, z] = fac.position;
        const rotY = Math.abs(fac.rotation[1]);
        const cos = Math.abs(Math.cos(rotY));
        const sin = Math.abs(Math.sin(rotY));
        const halfX = (w * cos + d * sin) * 0.48;
        const halfZ = (w * sin + d * cos) * 0.48;

        colliders.push({
          id: `col_${fac.id}`,
          minX: x - halfX,
          maxX: x + halfX,
          minZ: z - halfZ,
          maxZ: z + halfZ,
          maxY: y + h,
        });
      }
    }

    return colliders;
  }

  /**
   * Creates 3D floating markers with codes (A, B, C, D, E, F, G, GATE, etc.)
   * for top-down inspection mode to confirm layout matches the official denah.
   */
  public static createLayoutInspectionPins(): THREE.Group {
    const pinsGroup = new THREE.Group();
    pinsGroup.name = 'LayoutInspectionPins';
    pinsGroup.visible = false;

    for (const fac of Object.values(SITE_FACILITIES)) {
      if (fac.id === 'bola_leppangeng') continue;
      const pin = new THREE.Group();
      pin.name = `FacilityPin_${fac.id}`;
      pin.position.set(fac.position[0], fac.position[1] + 5.5, fac.position[2]);

      // Vertical pin pole
      const poleGeo = new THREE.CylinderGeometry(0.1, 0.1, 4.5, 8);
      const poleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = -2.25;
      pole.userData.disposeMaterial = true;
      pin.add(pole);

      // Pin head sphere
      const sphereMat = new THREE.MeshBasicMaterial({
        color:
          fac.category === 'cave'
            ? 0xef4444
            : fac.category === 'nature'
              ? 0x10b981
              : fac.category === 'river'
                ? 0x06b6d4
                : 0x3b82f6,
      });
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 14), sphereMat);
      sphere.userData.disposeMaterial = true;
      pin.add(sphere);

      // Canvas text badge for the code (A, B, C, D, E, F, G, etc.)
      const canvas = document.createElement('canvas');
      canvas.width = 384;
      canvas.height = 128;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(8, 8, 368, 112, 18);
      else ctx.rect(8, 8, 368, 112);
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${fac.code}: ${fac.name.slice(0, 18)}`, 192, 64);

      const badgeTex = new THREE.CanvasTexture(canvas);
      const badgeMat = new THREE.SpriteMaterial({ map: badgeTex, depthTest: false });
      const sprite = new THREE.Sprite(badgeMat);
      sprite.position.y = 2.6;
      sprite.scale.set(9.0, 3.0, 1);
      pin.add(sprite);

      pinsGroup.add(pin);
    }

    return pinsGroup;
  }
}
