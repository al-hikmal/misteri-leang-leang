import * as THREE from 'three';
import {
  FINAL_PORTAL,
  GUARDIAN_NPCS,
  KARST_ROCK_CLUSTERS,
  KNOWLEDGE_OBJECTS,
  LANDMARKS,
  PATH_SEGMENTS,
  STAIRCASE_CONFIG,
  TREE_POSITIONS,
  WORLD_BOUNDS,
  ZONE_BARRIERS,
} from './SiteLayoutConfig.js';

/**
 * Membangun seluruh lingkungan 3D Taman Arkeologi Leang-Leang hanya dari primitive geometry
 * Three.js dan warna flat, berpatokan penuh pada SiteLayoutConfig.js.
 */
export function buildLeangLeangEnvironment(scene) {
  const root = new THREE.Group();
  root.name = 'LeangLeangWorld';

  // Palet material flat (tanpa tekstur eksternal)
  const mat = {
    grassBase: new THREE.MeshStandardMaterial({ color: 0x3b5239, roughness: 0.92, flatShading: true }),
    grassUpper: new THREE.MeshStandardMaterial({ color: 0x455e41, roughness: 0.9, flatShading: true }),
    pathStone: new THREE.MeshStandardMaterial({ color: 0x8f8578, roughness: 0.88, flatShading: true }),
    pathBorder: new THREE.MeshStandardMaterial({ color: 0x6b6359, roughness: 0.92, flatShading: true }),
    limestoneLight: new THREE.MeshStandardMaterial({ color: 0x9c968b, roughness: 0.86, flatShading: true }),
    limestoneMid: new THREE.MeshStandardMaterial({ color: 0x76726b, roughness: 0.9, flatShading: true }),
    limestoneDark: new THREE.MeshStandardMaterial({ color: 0x52504c, roughness: 0.94, flatShading: true }),
    woodDark: new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.85, flatShading: true }),
    woodWarm: new THREE.MeshStandardMaterial({ color: 0x855836, roughness: 0.8, flatShading: true }),
    roofTerracotta: new THREE.MeshStandardMaterial({ color: 0x8d4935, roughness: 0.78, flatShading: true }),
    wallCream: new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.85, flatShading: true }),
    ochrePigment: new THREE.MeshStandardMaterial({
      color: 0xb8442a,
      emissive: 0x3d1108,
      emissiveIntensity: 0.35,
      roughness: 0.82,
      flatShading: true,
    }),
    boneIvory: new THREE.MeshStandardMaterial({ color: 0xe5dec9, roughness: 0.72, flatShading: true }),
    glassDisplay: new THREE.MeshStandardMaterial({
      color: 0x9bd3e0,
      roughness: 0.25,
      metalness: 0.1,
      transparent: true,
      opacity: 0.45,
      flatShading: true,
    }),
    foliageDeep: new THREE.MeshStandardMaterial({ color: 0x2f4d2e, roughness: 0.88, flatShading: true }),
    foliageLight: new THREE.MeshStandardMaterial({ color: 0x446a3b, roughness: 0.85, flatShading: true }),
    goldAccent: new THREE.MeshStandardMaterial({
      color: 0xf4b942,
      emissive: 0x7a4f0a,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.6,
      flatShading: true,
    }),
    shadowDisc: new THREE.MeshBasicMaterial({
      color: 0x101218,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  };

  // 1. Hamparan lembah karst & teras timur yang lebih tinggi (untuk Leang Pettakere)
  const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(340, 260), mat.grassBase);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.set(20, 0, 0);
  outerGround.receiveShadow = true;
  root.add(outerGround);

  // Dataran tinggi teras timur (Zona 4: Leang Pettakere, elevasi y = 4.5)
  const plateauWidth = WORLD_BOUNDS.maxX - STAIRCASE_CONFIG.endX + 46;
  const plateauGeo = new THREE.BoxGeometry(plateauWidth, STAIRCASE_CONFIG.topY, 120);
  const plateauMesh = new THREE.Mesh(plateauGeo, mat.grassUpper);
  plateauMesh.position.set(
    STAIRCASE_CONFIG.endX + plateauWidth / 2,
    STAIRCASE_CONFIG.topY / 2,
    0,
  );
  plateauMesh.receiveShadow = true;
  plateauMesh.castShadow = true;
  root.add(plateauMesh);

  const cameraOccluders = [];

  // Tebing batu kapur di sepanjang batas lereng antara zona 3 dan zona 4 (kecuali bukaan tangga)
  const cliffLeftLen = 28;
  const cliffLeft = new THREE.Mesh(
    new THREE.BoxGeometry(8, STAIRCASE_CONFIG.topY + 0.3, cliffLeftLen),
    mat.limestoneMid,
  );
  cliffLeft.position.set(
    (STAIRCASE_CONFIG.startX + STAIRCASE_CONFIG.endX) / 2 + 1.5,
    STAIRCASE_CONFIG.topY / 2,
    -STAIRCASE_CONFIG.width / 2 - cliffLeftLen / 2 - 0.5,
  );
  cliffLeft.castShadow = true;
  cliffLeft.receiveShadow = true;
  root.add(cliffLeft);
  cameraOccluders.push(cliffLeft);

  const cliffRight = new THREE.Mesh(
    new THREE.BoxGeometry(8, STAIRCASE_CONFIG.topY + 0.3, cliffLeftLen),
    mat.limestoneMid,
  );
  cliffRight.position.set(
    (STAIRCASE_CONFIG.startX + STAIRCASE_CONFIG.endX) / 2 + 1.5,
    STAIRCASE_CONFIG.topY / 2,
    STAIRCASE_CONFIG.width / 2 + cliffLeftLen / 2 + 0.5,
  );
  cliffRight.castShadow = true;
  cliffRight.receiveShadow = true;
  root.add(cliffRight);
  cameraOccluders.push(cliffRight);

  // 2. Jalur taman (dinaikkan >= 0.02 agar tidak z-fighting)
  for (const seg of PATH_SEGMENTS) {
    const pathGroup = new THREE.Group();
    const road = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.06, seg.d), mat.pathStone);
    road.position.set(seg.x, seg.y, seg.z);
    road.receiveShadow = true;
    pathGroup.add(road);

    const border = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.3, 0.03, seg.d + 0.35), mat.pathBorder);
    border.position.set(seg.x, seg.y - 0.01, seg.z);
    border.receiveShadow = true;
    pathGroup.add(border);
    root.add(pathGroup);
  }

  // 3. Tangga batu menuju Leang Pettakere
  root.add(buildStaircase(mat));

  // 4. Gerbang Situs Leang-Leang
  const gateGroup = buildEntranceGate(LANDMARKS.entranceGate, mat);
  root.add(gateGroup);
  cameraOccluders.push(gateGroup);

  // 5. Pusat Informasi Gambar Prasejarah Sulawesi Selatan & Tenggara
  const infoGroup = buildInfoCenter(LANDMARKS.infoCenter, mat);
  root.add(infoGroup);
  cameraOccluders.push(infoGroup);

  // 6. Dua Gua Utama: Leang Pettae (Zona 3) & Leang Pettakere (Zona 4)
  const pettaeGroup = buildLeangPettaeCave(LANDMARKS.leangPettaeCave, mat);
  root.add(pettaeGroup);
  cameraOccluders.push(pettaeGroup);

  const pettakereGroup = buildLeangPettakereCave(LANDMARKS.leangPettakereCave, mat);
  root.add(pettakereGroup);
  cameraOccluders.push(pettakereGroup);

  // 7. Gugusan Taman Batu & menara karst Maros-Pangkep di sekeliling lembah
  for (const cluster of KARST_ROCK_CLUSTERS) {
    const tower = buildKarstTower(cluster, mat);
    root.add(tower);
    cameraOccluders.push(tower);
  }
  root.add(buildHorizonKarstRing(mat));

  // 8. Pohon tropis karst komposit
  for (const t of TREE_POSITIONS) {
    root.add(buildKarstTree(t, mat));
  }

  // 9. Penghalang visual bertahap antar zona
  const barrierMeshes = {};
  for (const b of ZONE_BARRIERS) {
    const bGroup = buildZoneBarrier(b, mat);
    barrierMeshes[b.unlocksZone] = bGroup;
    root.add(bGroup);
  }

  // 10. 12 Objek Pengetahuan Interaktif
  const knowledgeMeshes = {};
  for (const k of KNOWLEDGE_OBJECTS) {
    const kObj = buildKnowledgeShrine(k, mat);
    knowledgeMeshes[k.id] = kObj;
    root.add(kObj.group);
  }

  // 11. 4 Roh Penjaga (NPC)
  const npcMeshes = {};
  for (const npc of GUARDIAN_NPCS) {
    const nObj = buildGuardianNpc(npc, mat);
    npcMeshes[npc.id] = nObj;
    root.add(nObj.group);
  }

  // 12. Portal Cahaya Gua Akhir di dalam Leang Pettakere
  const portalObj = buildFinalPortal(FINAL_PORTAL, mat);
  root.add(portalObj.group);

  // 13. Partikel bayangan spiritual di dalam gua (instanced / pooled points)
  const spiritualParticles = buildCaveSpiritParticles();
  root.add(spiritualParticles.points);

  // 14. Karakter Pemain (Juru Arsip Muda)
  const playerObj = buildPlayerCharacter(mat);
  root.add(playerObj.group);

  scene.add(root);

  return {
    root,
    cameraOccluders,
    barrierMeshes,
    knowledgeMeshes,
    npcMeshes,
    portalObj,
    spiritualParticles,
    playerObj,
  };
}

function addContactShadow(parent, radius, yOffset, mat) {
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(radius, 18), mat.shadowDisc);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = yOffset;
  parent.add(shadow);
}

function buildStaircase(mat) {
  const group = new THREE.Group();
  const { startX, endX, centerZ, width, baseY, topY, stepCount } = STAIRCASE_CONFIG;
  const totalRun = endX - startX;
  const stepRun = totalRun / stepCount;
  const stepRise = (topY - baseY) / stepCount;

  // Rampa batu penopang di bawah anak tangga
  const rampLen = Math.hypot(totalRun, topY - baseY);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.6, width + 0.4), mat.limestoneDark);
  ramp.position.set((startX + endX) / 2, (baseY + topY) / 2 - 0.35, centerZ);
  ramp.rotation.z = Math.atan2(topY - baseY, totalRun);
  ramp.receiveShadow = true;
  group.add(ramp);

  for (let i = 0; i < stepCount; i += 1) {
    const stepH = (i + 1) * stepRise;
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(stepRun + 0.08, stepRise + 0.12, width),
      i % 2 === 0 ? mat.pathStone : mat.limestoneLight,
    );
    step.position.set(startX + (i + 0.5) * stepRun, baseY + stepH - stepRise * 0.5, centerZ);
    step.castShadow = true;
    step.receiveShadow = true;
    group.add(step);
  }

  // Pagar pengaman kayu/batu di kiri & kanan tangga
  const railAngle = Math.atan2(topY - baseY, totalRun);
  for (const side of [-1, 1]) {
    const zPos = centerZ + side * (width * 0.5 + 0.18);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(rampLen, 0.14, 0.14), mat.woodWarm);
    rail.position.set((startX + endX) / 2, (baseY + topY) / 2 + 0.95, zPos);
    rail.rotation.z = railAngle;
    rail.castShadow = true;
    group.add(rail);

    for (let p = 0; p <= 4; p += 1) {
      const t = p / 4;
      const px = startX + t * totalRun;
      const py = baseY + t * (topY - baseY);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.1, 0.22), mat.limestoneMid);
      post.position.set(px, py + 0.55, zPos);
      post.castShadow = true;
      group.add(post);
    }
  }

  return group;
}

function buildEntranceGate(cfg, mat) {
  const group = new THREE.Group();
  group.position.set(cfg.position.x, cfg.position.y, cfg.position.z);
  group.rotation.y = cfg.rotationY;

  // Dua pilar batu bertingkat kiri-kanan
  for (const side of [-1, 1]) {
    const px = side * (cfg.width * 0.5);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 1.5), mat.limestoneDark);
    plinth.position.set(px, 0.45, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 4.4, 1.0), mat.limestoneLight);
    pillar.position.set(px, 3.1, 0);
    pillar.castShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.9, 4), mat.roofTerracotta);
    cap.position.set(px, 5.75, 0);
    cap.rotation.y = Math.PI / 4;
    cap.castShadow = true;
    group.add(cap);
  }

  // Balok palang & atap pelana gerbang (tinggi agar kamera bebas lewat)
  const beam = new THREE.Mesh(new THREE.BoxGeometry(cfg.width + 1.8, 0.7, 1.1), mat.woodDark);
  beam.position.set(0, 5.35, 0);
  beam.castShadow = true;
  group.add(beam);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(cfg.width * 0.62, 1.5, 4), mat.roofTerracotta);
  roof.position.set(0, 6.45, 0);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.25, 1, 0.55);
  roof.castShadow = true;
  group.add(roof);

  // Papan nama gerbang
  const sign = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.65, 0.16), mat.wallCream);
  sign.position.set(0, 4.7, 0.55);
  group.add(sign);

  return group;
}

function buildInfoCenter(cfg, mat) {
  const group = new THREE.Group();
  group.position.set(cfg.position.x, cfg.position.y, cfg.position.z);
  const { w, h, d } = cfg.size;

  // Pondasi teras & serambi
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.35, d + 3.8), mat.pathBorder);
  plinth.position.set(0, 0.175, 1.2);
  plinth.receiveShadow = true;
  group.add(plinth);

  // Badan bangunan utama Pusat Informasi
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 1.0, d), mat.wallCream);
  body.position.set(0, 0.35 + (h - 1.0) / 2, -0.5);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Panel kayu dekoratif & jendela kaca depan
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(w - 2.4, 1.8, 0.15), mat.glassDisplay);
  glassFront.position.set(0, 2.0, d / 2 - 0.45);
  group.add(glassFront);

  // Tiang serambi depan
  for (const sx of [-w * 0.44, -w * 0.16, w * 0.16, w * 0.44]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, h - 0.8, 8), mat.woodDark);
    col.position.set(sx, (h - 0.8) / 2 + 0.3, d / 2 + 2.2);
    col.castShadow = true;
    group.add(col);
  }

  // Atap bertingkat khas arsitektur Sulawesi Selatan
  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(w * 0.78, 2.1, 4), mat.roofTerracotta);
  roofLower.position.set(0, h + 0.7, 0.3);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.scale.set(1.15, 1, 0.88);
  roofLower.castShadow = true;
  group.add(roofLower);

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(w * 0.45, 1.5, 4), mat.woodDark);
  roofUpper.position.set(0, h + 1.85, 0.3);
  roofUpper.rotation.y = Math.PI / 4;
  roofUpper.scale.set(1.1, 1, 0.8);
  roofUpper.castShadow = true;
  group.add(roofUpper);

  return group;
}

function buildCaveShell(cfg, mat, wallLightColor) {
  const group = new THREE.Group();
  group.position.set(cfg.position.x, cfg.position.y, cfg.position.z);
  const { cliffWidth: cw, cliffHeight: ch, cliffDepth: cd } = cfg;

  // Lantai batu gua
  const caveFloor = new THREE.Mesh(new THREE.BoxGeometry(cw - 2, 0.22, cd - 1), mat.limestoneDark);
  caveFloor.position.set(0, 0.11, -0.5);
  caveFloor.receiveShadow = true;
  group.add(caveFloor);

  // Dinding kiri & kanan gua
  const sideW = cw * 0.28;
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.DodecahedronGeometry(sideW * 0.75, 0), mat.limestoneMid);
    wall.scale.set(0.9, ch / (sideW * 1.1), cd / (sideW * 1.1));
    wall.position.set(side * (cw * 0.36), ch * 0.42, -0.5);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Dinding belakang gua
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.72, ch * 0.85, 2.6), mat.limestoneDark);
  backWall.position.set(0, ch * 0.42, -cd * 0.44);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);

  // Langit-langit tebing karst menjorok (overhang)
  const overhang = new THREE.Mesh(new THREE.DodecahedronGeometry(cw * 0.48, 0), mat.limestoneLight);
  overhang.scale.set(1.25, 0.48, 0.82);
  overhang.position.set(0, ch * 0.76, -0.4);
  overhang.castShadow = true;
  overhang.receiveShadow = true;
  group.add(overhang);

  // Puncak tebing karst di atas gua
  const peak1 = new THREE.Mesh(new THREE.ConeGeometry(cw * 0.34, ch * 0.65, 6), mat.limestoneMid);
  peak1.position.set(-cw * 0.18, ch * 0.98, -1.8);
  peak1.castShadow = true;
  group.add(peak1);

  const peak2 = new THREE.Mesh(new THREE.ConeGeometry(cw * 0.28, ch * 0.55, 5), mat.limestoneLight);
  peak2.position.set(cw * 0.2, ch * 0.92, -1.4);
  peak2.castShadow = true;
  group.add(peak2);

  // Cahaya hangat interior gua (terbatas & terarah)
  const caveGlow = new THREE.PointLight(wallLightColor, 5.5, 16, 1.5);
  caveGlow.position.set(0, 3.2, -1.5);
  group.add(caveGlow);

  return group;
}

function buildHandStencilMotif(mat, scale = 1) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.45 * scale, 0.48 * scale, 0.08), mat.ochrePigment);
  g.add(palm);
  const fingerAngles = [-0.48, -0.22, 0.02, 0.24, 0.48];
  for (let i = 0; i < fingerAngles.length; i += 1) {
    const len = i === 0 ? 0.3 : 0.42 - Math.abs(i - 2) * 0.04;
    const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * scale, 0.04 * scale, len * scale, 6), mat.ochrePigment);
    finger.position.set(
      Math.sin(fingerAngles[i]) * 0.28 * scale,
      (0.32 + Math.cos(fingerAngles[i]) * 0.14) * scale,
      0,
    );
    finger.rotation.z = -fingerAngles[i];
    g.add(finger);
  }
  return g;
}

function buildBabirusaMotif(mat, withArrow = true) {
  const g = new THREE.Group();
  // Tubuh babirusa melompat
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.12), mat.ochrePigment);
  body.rotation.z = 0.18;
  g.add(body);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 5), mat.ochrePigment);
  head.position.set(0.68, 0.22, 0);
  head.rotation.z = -1.25;
  g.add(head);

  // Taring melengkung khas babirusa
  const tusk = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 5, 10, Math.PI * 1.1), mat.ochrePigment);
  tusk.position.set(0.75, 0.36, 0.04);
  g.add(tusk);

  // 4 kaki melompat
  const legOffsets = [
    [-0.45, -0.35, 0.5],
    [-0.25, -0.38, 0.3],
    [0.35, -0.25, -0.55],
    [0.52, -0.22, -0.7],
  ];
  for (const [lx, ly, rot] of legOffsets) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.42, 5), mat.ochrePigment);
    leg.position.set(lx, ly, 0);
    leg.rotation.z = rot;
    g.add(leg);
  }

  if (withArrow) {
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), mat.goldAccent);
    arrow.position.set(0.24, -0.1, 0.08);
    arrow.rotation.z = 0.78;
    g.add(arrow);
  }

  return g;
}

function buildLeangPettaeCave(cfg, mat) {
  const group = buildCaveShell(cfg, mat, 0xffaa66);

  // Panel dinding batu kapur dengan lukisan Cap Tangan & Babirusa melompat
  const stencilPanel = buildHandStencilMotif(mat, 1.0);
  stencilPanel.position.set(-2.2, 2.2, -2.9);
  group.add(stencilPanel);

  const stencilPanel2 = buildHandStencilMotif(mat, 0.85);
  stencilPanel2.position.set(-1.3, 2.6, -2.9);
  stencilPanel2.rotation.z = -0.25;
  group.add(stencilPanel2);

  const babirusa = buildBabirusaMotif(mat, true);
  babirusa.position.set(2.1, 2.3, -2.9);
  group.add(babirusa);

  return group;
}

function buildLeangPettakereCave(cfg, mat) {
  const group = buildCaveShell(cfg, mat, 0x67e8f9);

  // Babirusa dikelilingi cap tangan di dinding Leang Pettakere
  const babirusa = buildBabirusaMotif(mat, false);
  babirusa.position.set(-2.1, 2.35, -3.2);
  group.add(babirusa);

  const ringAngles = [0, 1.1, 2.2, 3.4, 4.7];
  for (const ang of ringAngles) {
    const hand = buildHandStencilMotif(mat, 0.65);
    hand.position.set(-2.1 + Math.cos(ang) * 1.35, 2.35 + Math.sin(ang) * 1.0, -3.2);
    hand.rotation.z = ang * 0.25;
    group.add(hand);
  }

  // Vitrin batu untuk alat serpih bilah (microlith) & mata anak panah
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.9), mat.limestoneMid);
  plinth.position.set(2.2, 0.6, -2.5);
  group.add(plinth);

  for (let i = 0; i < 3; i += 1) {
    const flake = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 4), mat.boneIvory);
    flake.position.set(1.85 + i * 0.32, 1.2, -2.5);
    flake.rotation.x = Math.PI / 2;
    flake.rotation.z = (i - 1) * 0.3;
    group.add(flake);
  }

  return group;
}

function buildKarstTower(cluster, mat) {
  const group = new THREE.Group();
  group.position.set(cluster.x, cluster.y ?? 0, cluster.z);

  const base = new THREE.Mesh(
    new THREE.DodecahedronGeometry(cluster.scale * 1.1, 0),
    mat.limestoneDark,
  );
  base.scale.set(1.15, 0.65, 1.1);
  base.position.y = cluster.scale * 0.45;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const spire = new THREE.Mesh(
    new THREE.ConeGeometry(cluster.scale * 0.85, cluster.height, 6),
    mat.limestoneMid,
  );
  spire.position.y = cluster.height * 0.5;
  spire.castShadow = true;
  spire.receiveShadow = true;
  group.add(spire);

  const sideCrag = new THREE.Mesh(
    new THREE.DodecahedronGeometry(cluster.scale * 0.68, 0),
    mat.limestoneLight,
  );
  sideCrag.position.set(cluster.scale * 0.55, cluster.height * 0.36, cluster.scale * 0.35);
  sideCrag.scale.set(0.85, 1.35, 0.85);
  sideCrag.castShadow = true;
  group.add(sideCrag);

  return group;
}

function buildHorizonKarstRing(mat) {
  const group = new THREE.Group();
  // Cincin tebing karst jauh di luar area bermain agar dunia tampak berlanjut alami hingga kabut senja
  const distantHills = [
    [-62, -32, 8, 24],
    [-25, -36, 10, 28],
    [18, -38, 11, 32],
    [60, -36, 10, 30],
    [104, -22, 9, 28],
    [106, 14, 8, 22],
    [-58, 28, 7, 18],
    [14, 38, 8, 19],
    [65, 36, 9, 24],
  ];
  for (const [x, z, r, h] of distantHills) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), mat.limestoneDark);
    hill.position.set(x, h * 0.48, z);
    hill.rotation.y = x * 0.13;
    group.add(hill);
  }
  return group;
}

function buildKarstTree(t, mat) {
  const group = new THREE.Group();
  group.position.set(t.x, t.y ?? 0, t.z);
  const s = t.scale ?? 1;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.28 * s, 2.3 * s, 6), mat.woodDark);
  trunk.position.y = 1.15 * s;
  trunk.castShadow = true;
  group.add(trunk);

  const canopy1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15 * s, 0), mat.foliageDeep);
  canopy1.position.set(0, 2.6 * s, 0);
  canopy1.scale.set(1.1, 0.85, 1.1);
  canopy1.castShadow = true;
  group.add(canopy1);

  const canopy2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.82 * s, 0), mat.foliageLight);
  canopy2.position.set(0.45 * s, 3.25 * s, -0.25 * s);
  canopy2.castShadow = true;
  group.add(canopy2);

  addContactShadow(group, 1.2 * s, 0.03, mat);
  return group;
}

function buildZoneBarrier(b, mat) {
  const group = new THREE.Group();
  group.position.set(b.position.x, b.position.y, b.position.z);

  const curtainMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(b.depth, b.height), curtainMat);
  curtain.rotation.y = Math.PI / 2;
  curtain.position.y = b.height * 0.5;
  group.add(curtain);

  // Pilar batu penanda gerbang penghalang di tepi jalur
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, b.height, 6), mat.limestoneMid);
    pillar.position.set(0, b.height * 0.5, side * (b.gateWidth * 0.5));
    pillar.castShadow = true;
    group.add(pillar);

    const orb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.34, 0),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.85,
        flatShading: true,
      }),
    );
    orb.position.set(0, b.height + 0.4, side * (b.gateWidth * 0.5));
    group.add(orb);
  }

  return group;
}

function buildKnowledgeShrine(k, mat) {
  const group = new THREE.Group();
  group.position.set(k.position.x, k.position.y, k.position.z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.62, 0.35, 6), mat.limestoneDark);
  base.position.y = 0.175;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.45), mat.limestoneLight);
  pedestal.position.y = 0.72;
  pedestal.castShadow = true;
  group.add(pedestal);

  if (k.visualType === 'easel') {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 0.08), mat.wallCream);
    board.position.set(0, 1.38, 0);
    board.rotation.x = -0.25;
    group.add(board);
    const paintDot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.09), mat.ochrePigment);
    paintDot.position.set(0, 1.38, 0.01);
    paintDot.rotation.x = -0.25;
    group.add(paintDot);
  } else if (k.visualType === 'relic') {
    const caseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.65), mat.glassDisplay);
    caseMesh.position.y = 1.42;
    group.add(caseMesh);
    const relic = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mat.boneIvory);
    relic.position.y = 1.42;
    group.add(relic);
  } else {
    const tablet = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.62, 0.14), mat.woodWarm);
    tablet.position.y = 1.38;
    tablet.rotation.x = -0.2;
    group.add(tablet);
  }

  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    flatShading: true,
  });
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), crystalMat);
  beacon.position.y = 2.15;
  group.add(beacon);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.4,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.82, 20), ringMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.04;
  group.add(auraRing);

  addContactShadow(group, 0.7, 0.03, mat);

  return { group, beacon, crystalMat, ringMat };
}

function buildGuardianNpc(npc, mat) {
  const group = new THREE.Group();
  group.position.set(npc.position.x, npc.position.y, npc.position.z);

  const spiritMat = new THREE.MeshStandardMaterial({
    color: npc.color,
    emissive: npc.color,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    transparent: true,
    opacity: 0.9,
    flatShading: true,
  });

  const robe = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.45, 7), spiritMat);
  robe.position.y = 1.05;
  group.add(robe);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.65, 7), spiritMat);
  torso.position.y = 1.65;
  group.add(torso);

  const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 1), spiritMat);
  head.position.y = 2.22;
  group.add(head);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 6, 16), mat.goldAccent);
  halo.position.y = 2.65;
  halo.rotation.x = Math.PI / 2;
  group.add(halo);

  addContactShadow(group, 0.75, 0.03, mat);

  return { group, halo, spiritMat };
}

function buildFinalPortal(cfg, mat) {
  const group = new THREE.Group();
  group.position.set(cfg.position.x, cfg.position.y, cfg.position.z);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 0.3, 8), mat.limestoneDark);
  base.position.y = 0.15;
  group.add(base);

  const outerRingMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x1e293b,
    emissiveIntensity: 0.3,
    roughness: 0.4,
    metalness: 0.5,
    flatShading: true,
  });
  const outerRing = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.16, 8, 20), outerRingMat);
  outerRing.position.y = 1.95;
  group.add(outerRing);

  const innerCoreMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
  });
  const innerCore = new THREE.Mesh(new THREE.CircleGeometry(1.25, 20), innerCoreMat);
  innerCore.position.y = 1.95;
  group.add(innerCore);

  return { group, outerRing, outerRingMat, innerCore, innerCoreMat };
}

function buildCaveSpiritParticles() {
  const count = 90;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const inSecondCave = i >= 45;
    const cx = inSecondCave ? 70 : 34;
    const cy = inSecondCave ? 5.2 : 0.8;
    positions[i * 3] = cx + (Math.random() - 0.5) * 10;
    positions[i * 3 + 1] = cy + Math.random() * 4.2;
    positions[i * 3 + 2] = -11.5 + (Math.random() - 0.5) * 7;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x7dd3fc,
    size: 0.16,
    transparent: true,
    opacity: 0.72,
  });
  const points = new THREE.Points(geo, pMat);
  return { points, positions, count };
}

function buildPlayerCharacter(mat) {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group();
  group.add(bodyRoot);

  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xc26d38, roughness: 0.75, flatShading: true });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3b4a, roughness: 0.85, flatShading: true });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a77e, roughness: 0.7, flatShading: true });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x6b533b, roughness: 0.85, flatShading: true });

  // Kaki kiri & kanan (pivot di pinggul)
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.65, 0.2), pantsMat);
  leftLeg.position.set(-0.14, 0.35, 0);
  leftLeg.castShadow = true;
  bodyRoot.add(leftLeg);

  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.65, 0.2), pantsMat);
  rightLeg.position.set(0.14, 0.35, 0);
  rightLeg.castShadow = true;
  bodyRoot.add(rightLeg);

  // Badan & tas arsip punggung
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.3), jacketMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  bodyRoot.add(torso);

  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.45, 0.18), mat.woodDark);
  satchel.position.set(0, 1.0, -0.22);
  satchel.castShadow = true;
  bodyRoot.add(satchel);

  // Lengan kiri & kanan
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.16), jacketMat);
  leftArm.position.set(-0.36, 1.0, 0);
  leftArm.castShadow = true;
  bodyRoot.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.56, 0.16), jacketMat);
  rightArm.position.set(0.36, 1.0, 0);
  rightArm.castShadow = true;
  bodyRoot.add(rightArm);

  // Kepala & topi lapangan juru arsip
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
  head.position.y = 1.58;
  head.castShadow = true;
  bodyRoot.add(head);

  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.06, 8), hatMat);
  hatBrim.position.y = 1.76;
  bodyRoot.add(hatBrim);

  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.18, 8), hatMat);
  hatCrown.position.y = 1.86;
  bodyRoot.add(hatCrown);

  addContactShadow(group, 0.52, 0.03, mat);

  return { group, bodyRoot, leftLeg, rightLeg, leftArm, rightArm };
}
