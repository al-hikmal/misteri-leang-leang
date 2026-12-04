import * as THREE from 'three';
import type { MaterialTextureSet } from '../graphics/TextureManager';

export interface EnvironmentMaterials {
  karst: THREE.MeshStandardMaterial;
  karstDark: THREE.MeshStandardMaterial;
  moss: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;
  bark: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  stonePedestal: THREE.MeshStandardMaterial;
  plaque: THREE.MeshStandardMaterial;
  parchment: THREE.MeshStandardMaterial;
  handArt: THREE.MeshStandardMaterial;
  foliageA: THREE.MeshStandardMaterial;
  foliageB: THREE.MeshStandardMaterial;
  frond: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  thatch: THREE.MeshStandardMaterial;
  mist: THREE.MeshBasicMaterial;
}

export function createEnvironmentMaterials(tex: MaterialTextureSet): EnvironmentMaterials {
  return {
    karst: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.karstColor,
      normalMap: tex.karstNormal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: tex.karstRoughness,
      roughness: 1.0,
      metalness: 0.02,
    }),
    karstDark: new THREE.MeshStandardMaterial({
      color: 0xafa79a,
      map: tex.karstColor,
      normalMap: tex.karstNormal,
      normalScale: new THREE.Vector2(1.3, 1.3),
      roughnessMap: tex.karstRoughness,
      roughness: 1.0,
      metalness: 0.02,
    }),
    moss: new THREE.MeshStandardMaterial({
      color: 0x3b5b2a,
      normalMap: tex.grassNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughness: 0.88,
      metalness: 0.0,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.woodColor,
      normalMap: tex.woodNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tex.woodRoughness,
      roughness: 1.0,
      metalness: 0.04,
    }),
    woodDark: new THREE.MeshStandardMaterial({
      color: 0x917256,
      map: tex.woodColor,
      normalMap: tex.woodNormal,
      normalScale: new THREE.Vector2(0.85, 0.85),
      roughnessMap: tex.woodRoughness,
      roughness: 1.0,
      metalness: 0.04,
    }),
    bark: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.barkColor,
      normalMap: tex.barkNormal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.92,
      metalness: 0.02,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: 0xb68942,
      roughness: 0.32,
      metalness: 0.78,
    }),
    stonePedestal: new THREE.MeshStandardMaterial({
      color: 0x999083,
      map: tex.karstColor,
      normalMap: tex.karstNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: tex.karstRoughness,
      roughness: 1.0,
      metalness: 0.03,
    }),
    plaque: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.plaqueMap,
      roughness: 0.42,
      metalness: 0.35,
    }),
    parchment: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.mapParchment,
      roughness: 0.72,
      metalness: 0.02,
    }),
    handArt: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.handStencilArt,
      roughness: 0.82,
      metalness: 0.02,
    }),
    foliageA: new THREE.MeshStandardMaterial({
      color: 0x355e28,
      roughness: 0.82,
      metalness: 0.0,
    }),
    foliageB: new THREE.MeshStandardMaterial({
      color: 0x4b7433,
      roughness: 0.78,
      metalness: 0.0,
    }),
    frond: new THREE.MeshStandardMaterial({
      color: 0x4a7730,
      roughness: 0.68,
      metalness: 0.02,
      side: THREE.DoubleSide,
    }),
    contactShadow: new THREE.MeshBasicMaterial({
      map: tex.contactShadow,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
    thatch: new THREE.MeshStandardMaterial({
      color: 0x8a6d43,
      normalMap: tex.woodNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.92,
      metalness: 0.0,
    }),
    mist: new THREE.MeshBasicMaterial({
      color: 0xf4f7f9,
      alphaMap: tex.mistAlpha,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  };
}

export function disposeEnvironmentMaterials(mats: EnvironmentMaterials): void {
  for (const mat of Object.values(mats)) {
    mat.dispose();
  }
}

export function createContactShadowDisc(
  radius: number,
  mat: THREE.MeshBasicMaterial,
  yOffset = 0.02,
): THREE.Mesh {
  const geo = new THREE.CircleGeometry(radius, 18);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yOffset;
  return mesh;
}

/**
 * Sculpted Maros-Pangkep Limestone Karst Tower:
 * - Basal dissolution undercut notch + steep solution-fluted limestone walls
 * - Horizontal bedding ledges & craggy vertical ridges
 * - 4 grounded flank karst buttresses seated firmly below y = 0
 * - Cliff-top tropical vegetation & clinging moss patches
 */
export function createKarstTower(
  mats: EnvironmentMaterials,
  seed: number,
  height = 16,
  radius = 4.2,
): THREE.Group {
  const group = new THREE.Group();
  const rand = (n: number) => {
    const s = Math.sin(seed * 91.3 + n * 47.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Multi-harmonic limestone crag & vertical fluting displacement
  const sculptKarstColumn = (
    geo: THREE.BufferGeometry,
    amp: number,
    sOffset: number,
    undercut = true,
  ) => {
    const pos = geo.attributes.position;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const hSpan = Math.max(0.01, maxY - minY);

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const hNorm = (vy - minY) / hSpan;
      const angle = Math.atan2(vz, vx);

      // Vertical tropical rain dissolution flutes + horizontal strata ledges
      const flute = Math.sin(angle * 5 + sOffset) * 0.55 + Math.cos(angle * 9 - sOffset * 1.3) * 0.35;
      const strata = Math.sin(hNorm * Math.PI * 5 + sOffset * 0.7) * 0.32;
      const noise = Math.sin(vx * 0.8 + sOffset) * Math.cos(vz * 0.8 - sOffset);

      // Classic Maros karst basal undercut notch around hNorm ~ 0.12
      const notch = undercut ? 1 - 0.14 * Math.exp(-Math.pow((hNorm - 0.13) / 0.09, 2)) : 1;
      const radialScale = notch * (1 + (flute * 0.55 + strata * 0.3 + noise * 0.35) * amp);

      pos.setXYZ(i, vx * radialScale, vy, vz * radialScale);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // 1. Primary steep-walled karst monolith (extends slightly below y = 0 for seamless grounding)
  const mainH = height * 0.78;
  const baseGeo = sculptKarstColumn(
    new THREE.CylinderGeometry(radius * 0.56, radius * 1.02, mainH, 12, 7),
    0.2,
    seed,
    true,
  );
  const base = new THREE.Mesh(baseGeo, mats.karst);
  base.position.y = mainH * 0.46;
  base.rotation.y = rand(1) * Math.PI * 2;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // 2. Weathered craggy summit dome (authentic rounded-craggy Maros karst peak)
  const crownGeo = sculptKarstColumn(new THREE.DodecahedronGeometry(radius * 0.58, 1), 0.22, seed + 5.2, false);
  const crown = new THREE.Mesh(crownGeo, mats.karstDark);
  crown.scale.set(1.0, (height * 0.36) / (radius * 1.05), 0.94);
  crown.position.set((rand(2) - 0.5) * radius * 0.14, height * 0.78, (rand(3) - 0.5) * radius * 0.14);
  crown.rotation.y = rand(4) * Math.PI;
  crown.castShadow = true;
  crown.receiveShadow = true;
  group.add(crown);

  // 3-6. Four grounded flanking limestone buttress ribs seated firmly into y = 0
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + rand(5 + i) * 0.65;
    const dist = radius * (0.64 + rand(8 + i) * 0.18);
    const subH = height * (0.36 + rand(11 + i) * 0.26);
    const subR = radius * (0.38 + rand(14 + i) * 0.14);
    const buttressGeo = sculptKarstColumn(
      new THREE.CylinderGeometry(subR * 0.5, subR * 1.24, subH, 9, 4),
      0.18,
      seed + i * 7.3,
      false,
    );
    const buttress = new THREE.Mesh(buttressGeo, mats.karst);
    buttress.position.set(Math.cos(angle) * dist, subH * 0.44, Math.sin(angle) * dist);
    buttress.rotation.y = rand(20 + i) * Math.PI;
    buttress.castShadow = true;
    buttress.receiveShadow = true;
    group.add(buttress);

    // Multi-cluster organic cliff shrub tucked onto lower karst shoulder
    if (i < 2) {
      for (let c = 0; c < 3; c++) {
        const puffR = subR * (0.42 - c * 0.06);
        const puff = new THREE.Mesh(
          new THREE.DodecahedronGeometry(puffR, 1),
          c % 2 === 0 ? mats.foliageA : mats.moss,
        );
        puff.position.set(
          Math.cos(angle) * (dist * 0.78) + (c - 1) * subR * 0.24,
          subH * 0.82 + (c === 1 ? subR * 0.12 : 0),
          Math.sin(angle) * (dist * 0.78) + (c % 2 === 0 ? 0.14 : -0.14) * subR,
        );
        puff.scale.set(1.05, 0.78, 0.95);
        puff.receiveShadow = true;
        group.add(puff);
      }
    }
  }

  // 7. Crown tropical cliff-top scrub cluster (multi-puff instead of flat cap)
  for (let c = 0; c < 3; c++) {
    const capPuff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius * (0.34 - c * 0.04), 1),
      c === 0 ? mats.moss : mats.foliageA,
    );
    capPuff.scale.set(1.05, 0.65, 1.0);
    capPuff.position.set(
      (c - 1) * radius * 0.22,
      height * 0.9 + (c === 1 ? radius * 0.1 : 0),
      (c % 2 === 0 ? 0.12 : -0.14) * radius,
    );
    capPuff.receiveShadow = true;
    group.add(capPuff);
  }

  // 8. Hanging cliff liana vines along steep limestone wall
  const vineCount = 2;
  for (let v = 0; v < vineCount; v++) {
    const va = rand(30 + v) * Math.PI * 2;
    const vineH = height * (0.28 + rand(34 + v) * 0.18);
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, vineH, 5), mats.foliageA);
    vine.position.set(
      Math.cos(va) * radius * 0.72,
      height * 0.64 - vineH * 0.5,
      Math.sin(va) * radius * 0.72,
    );
    group.add(vine);
  }

  return group;
}

/**
 * Builds sculpted limestone boulder geometry pivoted at bottom-center (minY = 0)
 * with 3 distinct geological archetypes for InstancedMesh or hero boulder scatter:
 *   0 = fractured angular limestone slab
 *   1 = eroded pitted karst nodule
 *   2 = craggy mossy talus boulder
 */
export function createKarstBoulderGeometry(variant: 0 | 1 | 2): THREE.BufferGeometry {
  const geo =
    variant === 0
      ? new THREE.DodecahedronGeometry(1.0, 1)
      : variant === 1
        ? new THREE.IcosahedronGeometry(0.95, 1)
        : new THREE.DodecahedronGeometry(0.92, 0);

  const pos = geo.attributes.position;
  let minY = Infinity;
  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);

    if (variant === 0) {
      // Stratified flat limestone block
      vy *= 0.62;
      const n = Math.sin(vx * 2.5 + 1.1) * Math.cos(vz * 2.3 - 0.7);
      vx *= 1.18 + n * 0.18;
      vz *= 0.94 + n * 0.16;
    } else if (variant === 1) {
      // Pitted weathered karst stone
      const pit = Math.sin(vx * 3.4 + vy * 2.8) * Math.cos(vz * 3.1);
      const s = 1 + pit * 0.22;
      vx *= s * 1.05;
      vy *= s * 0.85;
      vz *= s * 0.95;
    } else {
      // Sharp faceted talus shard
      const n = Math.sin(vx * 2.1 + vz * 2.9) * 0.2;
      vx *= 1 + n;
      vy *= 1.12;
      vz *= 0.85 - n * 0.5;
    }

    if (vy < 0) vy *= 0.72; // subtly flatter settled bottom
    pos.setXYZ(i, vx, vy, vz);
    if (vy < minY) minY = vy;
  }

  // Shift pivot to ground base (minY = 0) with deep earth-seat margin (-0.16)
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, pos.getY(i) - minY - 0.16);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an irregular multi-lobed tropical bush geometry pivoted at bottom (minY = 0)
 * so instanced undergrowth looks organic instead of smooth spheres.
 */
export function createTropicalBushGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(0.46, 1);
  const pos = geo.attributes.position;
  let minY = Infinity;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const lobe = 1 + 0.32 * Math.sin(vx * 5.2 + 0.6) * Math.cos(vz * 4.8 - 0.4) + 0.18 * Math.sin(vy * 6.5);
    const ny = vy * 0.72;
    pos.setXYZ(i, vx * lobe * 1.12, ny, vz * lobe * 1.06);
    if (ny < minY) minY = ny;
  }
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, pos.getY(i) - minY - 0.05);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single merged BufferGeometry of 5 radiating arched tropical fern fronds
 * pivoted at (0, 0, 0) for ultra-fast InstancedMesh tropical undergrowth.
 */
export function createTropicalFernGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const frondCount = 5;
  let vertexOffset = 0;

  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.24;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const len = 0.85 + (f % 3) * 0.12;
    const rise = 0.44 + (f % 2) * 0.1;

    // 4 cross-sections along each arched frond blade: base -> mid1 -> mid2 -> tip
    const rings: Array<{ t: number; y: number; halfW: number }> = [
      { t: 0.0, y: 0.02, halfW: 0.05 },
      { t: 0.35, y: rise * 0.72, halfW: 0.17 },
      { t: 0.72, y: rise * 0.95, halfW: 0.13 },
      { t: 1.0, y: rise * 0.52, halfW: 0.015 },
    ];

    for (let r = 0; r < rings.length; r++) {
      const ring = rings[r];
      const dist = ring.t * len;
      const cx = cosY * dist;
      const cz = sinY * dist;
      // Side perpendicular vector
      const px = -sinY * ring.halfW;
      const pz = cosY * ring.halfW;

      // Left edge, center ridge (slightly raised for V-fold leaf), right edge
      positions.push(cx - px, ring.y - 0.02, cz - pz);
      positions.push(cx, ring.y + 0.025, cz);
      positions.push(cx + px, ring.y - 0.02, cz + pz);

      normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
      uvs.push(0, ring.t, 0.5, ring.t, 1, ring.t);
    }

    for (let r = 0; r < rings.length - 1; r++) {
      const row = vertexOffset + r * 3;
      const next = row + 3;
      // Left half quad
      indices.push(row, next, row + 1);
      indices.push(row + 1, next, next + 1);
      // Right half quad
      indices.push(row + 1, next + 1, row + 2);
      indices.push(row + 2, next + 1, next + 2);
    }

    vertexOffset += rings.length * 3;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Monumental Gate of Taman Prasejarah Leang-Leang (10-part composite structure + stone approach slab).
 */
export function createLeangLeangGate(mats: EnvironmentMaterials): {
  group: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  statusLampMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // Carved stone threshold pavement beneath gate archway
  const threshold = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.08, 3.4), mats.stonePedestal);
  threshold.position.set(0, 0.02, 0);
  threshold.receiveShadow = true;
  group.add(threshold);

  // 1 & 2. Left & right stepped stone plinth bases + mossy lower collars
  for (const side of [-1, 1]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.75, 2.3), mats.stonePedestal);
    plinth.position.set(side * 3.15, 0.375, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const mossBase = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.14, 2.42), mats.moss);
    mossBase.position.set(side * 3.15, 0.07, 0);
    mossBase.receiveShadow = true;
    group.add(mossBase);

    // 3 & 4. Primary carved karst-stone gate pillars
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.9, 1.55), mats.karst);
    pillar.position.set(side * 3.15, 3.15, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    // 5 & 6. Pillar stone capitals & bronze corner trims
    const capital = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.45, 2.0), mats.karstDark);
    capital.position.set(side * 3.15, 5.75, 0);
    capital.castShadow = true;
    capital.receiveShadow = true;
    group.add(capital);

    const trimRing = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.68), mats.bronze);
    trimRing.position.set(side * 3.15, 5.38, 0);
    group.add(trimRing);

    const shadowDisc = createContactShadowDisc(1.75, mats.contactShadow, 0.025);
    shadowDisc.position.x = side * 3.15;
    group.add(shadowDisc);
  }

  // 7. Heavy Sulawesi ironwood crossbeam lintel
  const beam = new THREE.Mesh(new THREE.BoxGeometry(8.9, 0.78, 1.35), mats.wood);
  beam.position.set(0, 6.28, 0);
  beam.castShadow = true;
  beam.receiveShadow = true;
  group.add(beam);

  // 8. Gabled pitched roof crest above gate
  const roofGeo = new THREE.ConeGeometry(5.8, 1.45, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, mats.woodDark);
  roof.scale.set(1.28, 1, 0.34);
  roof.position.set(0, 7.35, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // 9. Front nameplate plaque
  const plaqueFrame = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.35, 0.22), mats.bronze);
  plaqueFrame.position.set(0, 6.28, 0.72);
  group.add(plaqueFrame);

  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 1.15), mats.plaque);
  plaqueFace.position.set(0, 6.28, 0.84);
  group.add(plaqueFace);

  const plaqueBack = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 1.15), mats.plaque);
  plaqueBack.position.set(0, 6.28, -0.78);
  plaqueBack.rotation.y = Math.PI;
  group.add(plaqueBack);

  // 10. Status lantern indicator above gate center
  const statusLampMat = new THREE.MeshStandardMaterial({
    color: 0xc26538,
    emissive: 0xc24822,
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.4,
  });
  const statusLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 12), statusLampMat);
  statusLamp.position.set(0, 5.45, 0.7);
  statusLamp.userData.disposeMaterial = true;
  group.add(statusLamp);

  const buildDoorLeaf = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 2.35, 0, 0);

    const width = 2.25;
    const centerX = -side * (width / 2);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(width, 2.1, 0.14), mats.woodDark);
    frame.position.set(centerX, 1.25, 0);
    frame.castShadow = true;
    pivot.add(frame);

    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.12, 0.18, 0.2), mats.bronze);
    crossbar.position.set(centerX, 1.7, 0);
    pivot.add(crossbar);

    return pivot;
  };

  const leftDoor = buildDoorLeaf(-1);
  const rightDoor = buildDoorLeaf(1);
  group.add(leftDoor, rightDoor);

  return { group, leftDoor, rightDoor, statusLampMat };
}

/**
 * Pos Penjaga (Ranger & Field Ticket Post): wooden open-air pavilion with stepped stone entry.
 */
export function createGuardPost(mats: EnvironmentMaterials): THREE.Group {
  const group = new THREE.Group();

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 3.6), mats.stonePedestal);
  deck.position.y = 0.14;
  deck.receiveShadow = true;
  deck.castShadow = true;
  group.add(deck);

  // Stepped entry stone slab on front (+Z) side
  const entryStep = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.85), mats.stonePedestal);
  entryStep.position.set(0, 0.07, 2.1);
  entryStep.receiveShadow = true;
  group.add(entryStep);

  const postGeo = new THREE.CylinderGeometry(0.11, 0.13, 2.75, 8);
  const corners: [number, number][] = [
    [-1.9, -1.5],
    [1.9, -1.5],
    [-1.9, 1.5],
    [1.9, 1.5],
  ];
  for (const [px, pz] of corners) {
    const post = new THREE.Mesh(postGeo, mats.woodDark);
    post.position.set(px, 1.65, pz);
    post.castShadow = true;
    group.add(post);
  }

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.15, 0.14), mats.wood);
  backWall.position.set(0, 0.85, -1.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.95), mats.wood);
  counterTop.position.set(0, 1.05, 0.25);
  counterTop.castShadow = true;
  counterTop.receiveShadow = true;
  group.add(counterTop);

  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.78, 0.72), mats.woodDark);
  counterBase.position.set(0, 0.6, 0.25);
  counterBase.castShadow = true;
  group.add(counterBase);

  const roofGeo = new THREE.ConeGeometry(3.45, 1.35, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, mats.thatch);
  roof.scale.set(1.18, 1, 0.98);
  roof.position.set(0, 3.65, 0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const lanternBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.16, 0.28, 8),
    new THREE.MeshStandardMaterial({
      color: 0xffd28a,
      emissive: 0xffae42,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.5,
    }),
  );
  lanternBody.position.set(1.4, 2.55, 1.25);
  lanternBody.userData.disposeMaterial = true;
  group.add(lanternBody);

  return group;
}

/**
 * Archaeological Information Board (6-part composite prop).
 */
export function createInfoBoard(mats: EnvironmentMaterials, useHandArt = false): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.22, 0.65), mats.stonePedestal);
  plinth.position.y = 0.11;
  plinth.receiveShadow = true;
  group.add(plinth);

  for (const sx of [-0.68, 0.68]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 1.75, 8), mats.woodDark);
    post.position.set(sx, 1.0, 0);
    post.castShadow = true;
    group.add(post);
  }

  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.05, 0.1), mats.wood);
  boardFrame.position.set(0, 1.42, 0);
  boardFrame.castShadow = true;
  group.add(boardFrame);

  const faceMat = useHandArt ? mats.handArt : mats.plaque;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.86), faceMat);
  face.position.set(0, 1.42, 0.055);
  group.add(face);

  const eaves = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.1, 0.42), mats.woodDark);
  eaves.position.set(0, 1.98, 0.05);
  eaves.rotation.x = 0.15;
  eaves.castShadow = true;
  group.add(eaves);

  group.add(createContactShadowDisc(0.95, mats.contactShadow, 0.018));
  return group;
}

/**
 * Collectible Research Map on desk / pedestal.
 */
export function createResearchMapProp(mats: EnvironmentMaterials): THREE.Group {
  const group = new THREE.Group();

  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.02, 0.52), mats.parchment);
  sheet.position.y = 0.02;
  sheet.castShadow = true;
  group.add(sheet);

  for (const sz of [-0.26, 0.26]) {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.74, 10), mats.woodDark);
    roller.rotation.z = Math.PI / 2;
    roller.position.set(0, 0.032, sz);
    group.add(roller);
  }

  const compassBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.035, 16), mats.bronze);
  compassBody.position.set(0.2, 0.048, 0.14);
  group.add(compassBody);

  return group;
}

/**
 * Multi-layered Sulawesi Rainforest Canopy Tree:
 * Flared buttress roots, textured bark trunk, spreading branches,
 * 5 organic sculpted leaf clusters, and hanging liana vines.
 */
export function createTropicalTree(mats: EnvironmentMaterials, scale = 1, seed = 1): THREE.Group {
  const group = new THREE.Group();

  // Subtle organic trunk lean
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.36 * scale, 3.9 * scale, 9),
    mats.bark,
  );
  trunk.position.y = 1.95 * scale;
  trunk.rotation.z = Math.sin(seed * 2.1) * 0.05;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // Flared buttress roots anchored into soil
  for (let r = 0; r < 4; r++) {
    const ra = (r / 4) * Math.PI * 2 + seed * 0.4;
    const rootSpur = new THREE.Mesh(
      new THREE.BoxGeometry(0.16 * scale, 0.85 * scale, 0.46 * scale),
      mats.bark,
    );
    rootSpur.position.set(Math.cos(ra) * 0.28 * scale, 0.32 * scale, Math.sin(ra) * 0.28 * scale);
    rootSpur.rotation.y = -ra + Math.PI / 2;
    rootSpur.rotation.x = 0.38;
    rootSpur.castShadow = true;
    group.add(rootSpur);
  }

  // Spreading primary branches
  const branchSpecs: Array<[number, number, number, number, number]> = [
    [0.65, 3.05, 0.22, -0.58, 0.2],
    [-0.62, 3.25, -0.3, 0.62, -0.24],
    [0.18, 3.45, -0.55, 0.12, 0.56],
  ];
  for (const [bx, by, bz, rz, rx] of branchSpecs) {
    const branch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 1.9 * scale, 7),
      mats.bark,
    );
    branch.position.set(bx * scale, by * scale, bz * scale);
    branch.rotation.set(rx, 0, rz);
    branch.castShadow = true;
    group.add(branch);
  }

  // Sculpted foliage canopy puffs (non-spherical displaced icosahedra)
  const buildCanopyLobe = (rad: number, sx: number, sy: number, sz: number, mat: THREE.Material) => {
    const geo = new THREE.DodecahedronGeometry(rad * scale, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 1 + Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.9 - seed) * 0.16;
      pos.setXYZ(i, vx * n, vy, vz * n);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  };

  const lobes: Array<[number, number, number, number, number, number, number, THREE.Material]> = [
    [1.45, 1.25, 0.72, 1.2, 0.0, 4.45, 0.0, mats.foliageA],
    [1.1, 1.18, 0.68, 1.1, 1.05, 3.75, 0.42, mats.foliageB],
    [1.05, 1.15, 0.7, 1.12, -1.0, 3.9, -0.45, mats.foliageA],
    [0.95, 1.12, 0.66, 1.15, 0.25, 4.1, -0.95, mats.foliageB],
    [0.85, 1.1, 0.62, 1.05, -0.3, 4.95, 0.25, mats.moss],
  ];
  for (const [rad, sx, sy, sz, px, py, pz, mat] of lobes) {
    const lobe = buildCanopyLobe(rad, sx, sy, sz, mat);
    lobe.position.set(px * scale, py * scale, pz * scale);
    group.add(lobe);
  }

  // Hanging tropical liana vines beneath branches
  for (let v = 0; v < 2; v++) {
    const vineH = (1.3 + v * 0.45) * scale;
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * scale, 0.014 * scale, vineH, 5), mats.moss);
    vine.position.set((v === 0 ? 0.95 : -0.82) * scale, 3.2 * scale - vineH * 0.5, (v === 0 ? 0.3 : -0.35) * scale);
    group.add(vine);
  }

  group.add(createContactShadowDisc(1.75 * scale, mats.contactShadow, 0.02));
  return group;
}

/**
 * Curved Tropical Sugar-Palm / Coconut Palm (Aren / Kelapa) characteristic of Maros valleys.
 */
export function createTropicalPalm(mats: EnvironmentMaterials, scale = 1, seed = 1): THREE.Group {
  const group = new THREE.Group();
  const segments = 6;
  const totalH = 6.2 * scale;
  const segH = totalH / segments;
  const leanX = Math.sin(seed * 1.9) * 0.95 * scale;
  const leanZ = Math.cos(seed * 1.3) * 0.65 * scale;

  let topX = 0;
  let topY = 0;
  let topZ = 0;

  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    const tMid = (t0 + t1) * 0.5;
    const rBot = THREE.MathUtils.lerp(0.24, 0.12, t0) * scale;
    const rTop = THREE.MathUtils.lerp(0.24, 0.12, t1) * scale;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH * 1.08, 8), mats.bark);

    const cx = leanX * tMid * tMid;
    const cy = tMid * totalH;
    const cz = leanZ * tMid * tMid;
    seg.position.set(cx, cy, cz);

    const dx = leanX * (t1 * t1 - t0 * t0);
    const dz = leanZ * (t1 * t1 - t0 * t0);
    seg.rotation.z = -Math.atan2(dx, segH);
    seg.rotation.x = Math.atan2(dz, segH);
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);

    topX = leanX * t1 * t1;
    topY = totalH;
    topZ = leanZ * t1 * t1;
  }

  // Crown cluster of coconuts/palm fruit & arched fronds
  const crownGroup = new THREE.Group();
  crownGroup.position.set(topX, topY, topZ);
  group.add(crownGroup);

  const nutGeo = new THREE.SphereGeometry(0.13 * scale, 8, 6);
  for (let n = 0; n < 3; n++) {
    const na = (n / 3) * Math.PI * 2;
    const nut = new THREE.Mesh(nutGeo, mats.woodDark);
    nut.position.set(Math.cos(na) * 0.16 * scale, -0.1 * scale, Math.sin(na) * 0.16 * scale);
    crownGroup.add(nut);
  }

  // 8 arched palm fronds radiating from crown
  const frondLen = 2.6 * scale;
  const frondGeo = new THREE.PlaneGeometry(0.62 * scale, frondLen, 2, 5);
  frondGeo.translate(0, frondLen * 0.5, 0);
  frondGeo.rotateX(Math.PI / 2); // extend along +Z
  const fPos = frondGeo.attributes.position;
  for (let i = 0; i < fPos.count; i++) {
    const x = fPos.getX(i);
    const z = fPos.getZ(i);
    const t = Math.max(0, Math.min(1, z / frondLen));
    // Arch upward then droop gracefully + taper leaf width to tip
    const archY = Math.sin(t * Math.PI * 0.85) * 0.62 * scale - t * t * 0.85 * scale;
    const taper = Math.sin(Math.min(1, t * 0.92 + 0.08) * Math.PI);
    fPos.setXYZ(i, x * taper, archY - Math.abs(x) * 0.22, z);
  }
  frondGeo.computeVertexNormals();

  const frondCount = 8;
  for (let f = 0; f < frondCount; f++) {
    const frond = new THREE.Mesh(frondGeo, f % 2 === 0 ? mats.frond : mats.foliageB);
    frond.rotation.y = (f / frondCount) * Math.PI * 2 + seed * 0.3;
    frond.rotation.x = (f % 2 === 0 ? -0.18 : 0.12);
    frond.castShadow = true;
    crownGroup.add(frond);
  }

  group.add(createContactShadowDisc(1.25 * scale, mats.contactShadow, 0.02));
  return group;
}

/**
 * Research Desk & Prologue Artifacts for Level 0 (Study Room).
 */
export function createStudyDesk(mats: EnvironmentMaterials): THREE.Group {
  const group = new THREE.Group();

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 1.2), mats.wood);
  top.position.y = 0.85;
  top.castShadow = true;
  top.receiveShadow = true;
  group.add(top);

  for (const lx of [-1.05, 1.05]) {
    for (const lz of [-0.48, 0.48]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.82, 0.1), mats.woodDark);
      leg.position.set(lx, 0.41, lz);
      leg.castShadow = true;
      group.add(leg);
    }
  }

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.06, 12), mats.bronze);
  lampBase.position.set(0.75, 0.93, -0.35);
  group.add(lampBase);

  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.45, 8), mats.bronze);
  lampStem.position.set(0.75, 1.16, -0.35);
  group.add(lampStem);

  const lampShade = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.18, 12, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0x3b6e4c,
      emissive: 0x35250e,
      emissiveIntensity: 0.4,
      roughness: 0.35,
      side: THREE.DoubleSide,
    }),
  );
  lampShade.position.set(0.75, 1.38, -0.35);
  lampShade.userData.disposeMaterial = true;
  group.add(lampShade);

  return group;
}

/**
 * Third-person Archaeologist Protagonist Avatar pivoted at feet (y = 0).
 */
export function createArchaeologistAvatar(mats: EnvironmentMaterials): {
  root: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const root = new THREE.Group();

  const khakiMat = new THREE.MeshStandardMaterial({ color: 0x9b8662, roughness: 0.78, metalness: 0.04 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x4b563b, roughness: 0.82, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xc9966f, roughness: 0.65, metalness: 0.02 });
  const bootsMat = new THREE.MeshStandardMaterial({ color: 0x3a281a, roughness: 0.85, metalness: 0.08 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x6e5438, roughness: 0.75, metalness: 0.05 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.26), vestMat);
  torso.position.y = 1.14;
  torso.castShadow = true;
  root.add(torso);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), khakiMat);
  pack.position.set(0, 1.16, 0.2);
  pack.castShadow = true;
  root.add(pack);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;
  root.add(head);

  const hairMat = new THREE.MeshStandardMaterial({ color: 0x241a12, roughness: 0.85 });
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
  hairBack.position.set(0, 1.59, 0.02);
  hairBack.rotation.x = -0.35;
  root.add(hairBack);

  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.12, 0.2), bootsMat);
  flap.position.set(0, 1.34, 0.2);
  root.add(flap);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.03, 16), hatMat);
  brim.position.y = 1.67;
  root.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.12, 14), hatMat);
  crown.position.y = 1.74;
  root.add(crown);

  const legGeo = new THREE.BoxGeometry(0.16, 0.72, 0.18);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, khakiMat);
  leftLeg.position.set(-0.12, 0.86, 0);
  leftLeg.castShadow = true;

  const rightLeg = new THREE.Mesh(legGeo, khakiMat);
  rightLeg.position.set(0.12, 0.86, 0);
  rightLeg.castShadow = true;

  const bootGeo = new THREE.BoxGeometry(0.185, 0.16, 0.255);
  const leftBoot = new THREE.Mesh(bootGeo, bootsMat);
  leftBoot.position.set(0, -0.66, -0.025);
  leftLeg.add(leftBoot);
  const rightBoot = new THREE.Mesh(bootGeo, bootsMat);
  rightBoot.position.set(0, -0.66, -0.025);
  rightLeg.add(rightBoot);

  const armGeo = new THREE.BoxGeometry(0.13, 0.5, 0.14);
  armGeo.translate(0, -0.22, 0);
  const leftArm = new THREE.Mesh(armGeo, khakiMat);
  leftArm.position.set(-0.31, 1.36, 0);
  leftArm.castShadow = true;

  const rightArm = new THREE.Mesh(armGeo, khakiMat);
  rightArm.position.set(0.31, 1.36, 0);
  rightArm.castShadow = true;

  root.add(leftLeg, rightLeg, leftArm, rightArm);
  root.add(createContactShadowDisc(0.42, mats.contactShadow, 0.02));

  for (const part of [torso, pack, head, hairBack, flap, brim, crown, leftLeg, rightLeg, leftBoot, rightBoot, leftArm, rightArm]) {
    part.userData.disposeMaterial = true;
  }

  return { root, leftLeg, rightLeg, leftArm, rightArm };
}

/**
 * Ancient Limestone & Bronze Seal Altar (used for progressive multi-stage puzzles).
 */
export function createAncientMechanismAltar(mats: EnvironmentMaterials): {
  group: THREE.Group;
  dialRing: THREE.Mesh;
  sealCoreMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.88, 0.28, 8), mats.stonePedestal);
  plinth.position.y = 0.14;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.92, 8), mats.karstDark);
  column.position.y = 0.72;
  column.castShadow = true;
  column.receiveShadow = true;
  group.add(column);

  const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 20), mats.bronze);
  dialRing.rotation.x = Math.PI / 2;
  dialRing.position.y = 1.24;
  group.add(dialRing);

  const sealCoreMat = new THREE.MeshStandardMaterial({
    color: 0xc2543a,
    emissive: 0x9c3720,
    emissiveIntensity: 0.65,
    roughness: 0.35,
    metalness: 0.4,
  });
  const sealTablet = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.1, 12), sealCoreMat);
  sealTablet.position.y = 1.24;
  sealTablet.userData.disposeMaterial = true;
  group.add(sealTablet);

  group.add(createContactShadowDisc(0.95, mats.contactShadow, 0.02));
  return { group, dialRing, sealCoreMat };
}

/**
 * Collectible Field Battery Cell Canister.
 */
export function createBatteryCellProp(mats: EnvironmentMaterials): THREE.Group {
  const group = new THREE.Group();

  const casingMat = new THREE.MeshStandardMaterial({ color: 0x2d3a2c, roughness: 0.48, metalness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 12), casingMat);
  body.position.y = 0.14;
  body.castShadow = true;
  body.userData.disposeMaterial = true;
  group.add(body);

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 10), mats.bronze);
  cap.position.y = 0.3;
  group.add(cap);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.015, 6, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf0be59,
      emissive: 0xd99a2b,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    }),
  );
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.22;
  glowRing.userData.disposeMaterial = true;
  group.add(glowRing);

  return group;
}

/**
 * Shaded Karst Rock Niche containing hidden ochre carvings (requires flashlight ON to read).
 */
export function createDarkCarvingNiche(mats: EnvironmentMaterials): THREE.Group {
  return createCaveGrottoAlcove(mats);
}

/**
 * Walk-in Shaded Limestone Cave Grotto Alcove (Ceruk Gua Leang-Leang):
 * Features overhanging dark rock ceiling, jagged flanking walls, hanging stalactites,
 * floor stalagmites, and recessed ochre hand-stencil panel illuminated by SpotLight.
 */
export function createCaveGrottoAlcove(mats: EnvironmentMaterials): THREE.Group {
  const group = new THREE.Group();

  // Dark cave floor slab
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 3.6), mats.karstDark);
  floor.position.set(0, 0.05, 0.0);
  floor.receiveShadow = true;
  group.add(floor);

  // Rear cave wall (with shadow casting overhang)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.1, 0.55), mats.karstDark);
  backWall.position.set(0, 1.55, -1.6);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Sculpted side rock walls framing open +Z entrance
  for (const side of [-1, 1] as const) {
    const wall = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55, 1), mats.karstDark);
    wall.scale.set(0.75, 1.45, 1.45);
    wall.position.set(side * 1.85, 1.45, -0.25);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    const pillarButtress = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), mats.karst);
    pillarButtress.scale.set(0.72, 1.25, 0.85);
    pillarButtress.position.set(side * 1.65, 1.2, 1.05);
    pillarButtress.castShadow = true;
    pillarButtress.receiveShadow = true;
    group.add(pillarButtress);
  }

  // Deep overhanging limestone vault blocking sky/sunlight
  const roof = new THREE.Mesh(new THREE.DodecahedronGeometry(2.45, 1), mats.karstDark);
  roof.scale.set(1.15, 0.58, 1.15);
  roof.position.set(0, 3.35, -0.15);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Brow rock ridge over cave mouth
  const brow = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.72, 1.15), mats.karst);
  brow.position.set(0, 2.95, 1.35);
  brow.rotation.x = 0.14;
  brow.castShadow = true;
  brow.receiveShadow = true;
  group.add(brow);

  // Hanging limestone stalactites (no castShadow on small details for FPS)
  const stalactiteSpecs: Array<[number, number, number, number, number]> = [
    [-0.95, 2.55, 0.95, 0.13, 0.68],
    [0.85, 2.58, 0.85, 0.14, 0.74],
    [-0.4, 2.65, 0.15, 0.1, 0.55],
    [0.52, 2.68, -0.35, 0.12, 0.62],
    [0.0, 2.6, 1.1, 0.11, 0.52],
  ];
  for (const [sx, sy, sz, rad, h] of stalactiteSpecs) {
    const stalactite = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), mats.karst);
    stalactite.rotation.x = Math.PI;
    stalactite.position.set(sx, sy - h * 0.35, sz);
    stalactite.receiveShadow = true;
    group.add(stalactite);
  }

  // Floor stalagmites flanking entrance sides
  for (const [gx, gz, gh] of [
    [-1.18, 0.35, 0.65],
    [1.18, -0.2, 0.78],
  ] as Array<[number, number, number]>) {
    const stalagmite = new THREE.Mesh(new THREE.ConeGeometry(0.16, gh, 7), mats.karst);
    stalagmite.position.set(gx, 0.1 + gh * 0.5, gz);
    stalagmite.receiveShadow = true;
    group.add(stalagmite);
  }

  // Recessed prehistoric ochre hand-stencil rock panel (weathered limestone blend, lights up with SpotLight)
  const rockArtMat = new THREE.MeshStandardMaterial({
    color: 0xa4947e,
    map: mats.handArt.map,
    normalMap: mats.karst.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughness: 0.92,
    metalness: 0.02,
  });
  const carvingFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.05), rockArtMat);
  carvingFace.position.set(0, 1.38, -1.29);
  carvingFace.receiveShadow = true;
  carvingFace.userData.disposeMaterial = true;
  group.add(carvingFace);

  group.add(createContactShadowDisc(2.3, mats.contactShadow, 0.02));
  return group;
}

/**
 * Field Research Station Marker for Level 2 exploration points.
 */
export function createResearchStationProp(
  mats: EnvironmentMaterials,
  kind: 'geology' | 'ecology' | 'fauna',
): THREE.Group {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 0.9), mats.stonePedestal);
  base.position.y = 0.11;
  base.receiveShadow = true;
  group.add(base);

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.92, 8), mats.woodDark);
  post.position.y = 0.65;
  post.castShadow = true;
  group.add(post);

  if (kind === 'geology') {
    const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.karst);
    core.position.y = 1.28;
    core.castShadow = true;
    group.add(core);
  } else if (kind === 'fauna') {
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.52, 0.12), mats.karstDark);
    tablet.position.y = 1.34;
    tablet.castShadow = true;
    group.add(tablet);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.38), mats.handArt);
    art.position.set(0, 1.34, 0.065);
    group.add(art);
  } else {
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.16, 12), mats.bronze);
    dish.position.y = 1.18;
    group.add(dish);
    const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), mats.foliageB);
    leaves.position.y = 1.34;
    group.add(leaves);
  }

  group.add(createContactShadowDisc(0.72, mats.contactShadow, 0.02));
  return group;
}

/**
 * Subterranean Limestone Archive Pillar with carved bronze collar and optional warm brazier bowl.
 */
export function createArchivePillar(mats: EnvironmentMaterials, withBrazier = true): THREE.Group {
  const group = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, 1.45), mats.stonePedestal);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 6.4, 8), mats.karstDark);
  shaft.position.y = 3.6;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.24, 8), mats.bronze);
  collar.position.y = 1.95;
  group.add(collar);

  const capital = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 1.55), mats.karst);
  capital.position.y = 6.95;
  capital.castShadow = true;
  capital.receiveShadow = true;
  group.add(capital);

  if (withBrazier) {
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.48), mats.bronze);
    bracket.position.set(0, 1.95, 0.62);
    group.add(bracket);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.18, 10), mats.bronze);
    bowl.position.set(0, 2.08, 0.78);
    group.add(bowl);

    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xffb347,
      emissive: 0xff7b1c,
      emissiveIntensity: 1.35,
      roughness: 0.4,
    });
    const ember = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), emberMat);
    ember.position.set(0, 2.2, 0.78);
    ember.userData.disposeMaterial = true;
    group.add(ember);
  }

  group.add(createContactShadowDisc(1.1, mats.contactShadow, 0.02));
  return group;
}

/**
 * Stepped Archaeological Display & Lab Pedestal holding distinct procedural 3D artifact geometry.
 */
export function createArtifactPedestal(
  mats: EnvironmentMaterials,
  motif: 'mortar' | 'maros_point' | 'fauna_relief' | 'speleothem' | 'prism_seal' | 'archive_codex',
): { group: THREE.Group; artifactMesh: THREE.Object3D } {
  const group = new THREE.Group();

  const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 1.1), mats.stonePedestal);
  step.position.y = 0.09;
  step.receiveShadow = true;
  group.add(step);

  const column = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.92, 0.68), mats.karstDark);
  column.position.y = 0.64;
  column.castShadow = true;
  column.receiveShadow = true;
  group.add(column);

  const bronzeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.76), mats.bronze);
  bronzeTrim.position.y = 1.12;
  group.add(bronzeTrim);

  const artifactGroup = new THREE.Group();
  artifactGroup.position.y = 1.36;

  if (motif === 'mortar') {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.18, 12), mats.karst);
    const ochreMat = new THREE.MeshStandardMaterial({ color: 0xa23d28, roughness: 0.85 });
    const powder = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.03, 12), ochreMat);
    powder.position.y = 0.08;
    powder.userData.disposeMaterial = true;
    const pestle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.28, 8), mats.stonePedestal);
    pestle.rotation.z = 0.75;
    pestle.position.set(0.06, 0.13, 0);
    artifactGroup.add(bowl, powder, pestle);
  } else if (motif === 'maros_point') {
    const chertMat = new THREE.MeshStandardMaterial({ color: 0x6f685f, roughness: 0.42, metalness: 0.12 });
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 4), chertMat);
    blade.scale.set(0.5, 1.0, 1.0);
    blade.rotation.x = 0.25;
    blade.userData.disposeMaterial = true;
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.06, 8), mats.bronze);
    mount.position.y = -0.18;
    artifactGroup.add(blade, mount);
  } else if (motif === 'fauna_relief') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.09), mats.karst);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.26), mats.handArt);
    art.position.z = 0.05;
    artifactGroup.add(slab, art);
  } else if (motif === 'speleothem') {
    const calciteMat = new THREE.MeshStandardMaterial({
      color: 0xe8e0cf,
      roughness: 0.38,
      metalness: 0.08,
    });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.36, 12), calciteMat);
    core.rotation.z = 0.15;
    core.userData.disposeMaterial = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 16), mats.bronze);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.1;
    artifactGroup.add(core, ring);
  } else if (motif === 'prism_seal') {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x9ce2ee,
      emissive: 0x2d7f8f,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.3,
    });
    const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
    prism.userData.disposeMaterial = true;
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.024, 8, 20), mats.bronze);
    artifactGroup.add(prism, bezel);
  } else {
    // archive_codex
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.03, 8, 24), mats.bronze);
    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20), mats.bronze);
    ringInner.rotation.y = Math.PI / 3;
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshStandardMaterial({ color: 0xf0be59, emissive: 0xd99326, emissiveIntensity: 0.9 }),
    );
    core.userData.disposeMaterial = true;
    artifactGroup.add(ringOuter, ringInner, core);
  }

  group.add(artifactGroup);
  group.add(createContactShadowDisc(0.75, mats.contactShadow, 0.02));
  return { group, artifactMesh: artifactGroup };
}

/**
 * Secret Karst Fissure Gate for Hidden Routes (slides open smoothly once revealed/activated).
 */
export function createSecretPassageGate(mats: EnvironmentMaterials): {
  group: THREE.Group;
  slabMesh: THREE.Mesh;
  seamMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  // Flanking rough karst jamb boulders
  for (const sz of [-1.45, 1.45]) {
    const jamb = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), mats.karstDark);
    jamb.scale.set(0.9, 1.9, 0.72);
    jamb.position.set(0, 1.4, sz);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    group.add(jamb);
  }

  const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 3.6), mats.karstDark);
  lintel.position.set(0, 2.95, 0);
  lintel.castShadow = true;
  group.add(lintel);

  const slabMesh = new THREE.Mesh(new THREE.BoxGeometry(0.58, 2.65, 2.25), mats.karst);
  slabMesh.position.set(0, 1.32, 0);
  slabMesh.castShadow = true;
  slabMesh.receiveShadow = true;
  group.add(slabMesh);

  // Subtle ochre/bronze seam glyph only evident under direct light
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0xa84c32,
    emissive: 0x3b1a10,
    emissiveIntensity: 0.45,
    roughness: 0.7,
  });
  const seamGlyph = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.05), seamMat);
  seamGlyph.rotation.y = Math.PI / 2;
  seamGlyph.position.set(0.3, 1.4, 0);
  seamGlyph.userData.disposeMaterial = true;
  slabMesh.add(seamGlyph);

  return { group, slabMesh, seamMat };
}

/**
 * Knowledge Fragment Plinth representing JEJAK, KEHIDUPAN, KETERAMPILAN, or AMANAH in Sanctum.
 */
export function createSanctumFragmentPlinth(
  mats: EnvironmentMaterials,
  accentHex: number,
): { group: THREE.Group; orb: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.68, 0.95, 8), mats.stonePedestal);
  base.position.y = 0.475;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 20), mats.bronze);
  ring.position.y = 1.28;
  group.add(ring);

  const orbMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.35,
  });
  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat);
  orb.position.y = 1.28;
  orb.userData.disposeMaterial = true;
  group.add(orb);

  return { group, orb, ring };
}


