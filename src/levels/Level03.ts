import * as THREE from 'three';
import {
  createAncientMechanismAltar,
  createArchivePillar,
  createArtifactPedestal,
  createBatteryCellProp,
  createKarstTower,
  createResearchStationProp,
  createSanctumFragmentPlinth,
  createSecretPassageGate,
} from '../engine/Environment';
import { getDifficultyConfig, type GameStateData } from '../core/GameState';
import {
  computeLevel3GroundHeight,
  registerCollisionMeshes,
  type AABBCollider,
  type CylinderCollider,
} from '../player/Collision';
import {
  createInvisibleHitbox,
  disposeObjectTree,
  type BuiltLevel,
  type LevelBuildContext,
} from './LevelTypes';
import { addNpcsForLevel } from '../systems/NPCManager';

export function buildLevel03(ctx: LevelBuildContext): BuiltLevel {
  const root = new THREE.Group();
  const { materials: mats, textures, interaction } = ctx;
  addNpcsForLevel(3, root, interaction);
  const cylinders: CylinderCollider[] = [];
  const aabbs: AABBCollider[] = [];
  const obstacleMeshes: THREE.Object3D[] = [];

  // 1. Subterranean Carved Limestone Floor
  const floorGeo = new THREE.PlaneGeometry(60, 62, 42, 42);
  floorGeo.rotateX(-Math.PI / 2);
  const posAttr = floorGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, computeLevel3GroundHeight(posAttr.getX(i), posAttr.getZ(i)));
  }
  floorGeo.computeVertexNormals();

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x8a8275,
    map: textures.trailColor,
    normalMap: textures.karstNormal,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: textures.karstRoughness,
    roughness: 0.96,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  floor.userData.disposeMaterial = true;
  root.add(floor);

  // Raised Central Sanctum Stone Dais Disc
  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.9, 0.34, 16), mats.stonePedestal);
  daisBase.position.set(0, 0.14, -2.5);
  daisBase.receiveShadow = true;
  root.add(daisBase);

  const daisRing = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.06, 8, 36), mats.bronze);
  daisRing.rotation.x = Math.PI / 2;
  daisRing.position.set(0, 0.32, -2.5);
  root.add(daisRing);

  // 2. Subterranean Vaulted Limestone Ceiling & Oculus Opening (blocks outdoor glare, frames light shaft)
  const ceilingRing = new THREE.Mesh(
    new THREE.RingGeometry(4.5, 32, 24),
    mats.karstDark,
  );
  ceilingRing.rotation.x = Math.PI / 2;
  ceilingRing.position.set(0, 8.6, -2.5);
  root.add(ceilingRing);

  const oculusRim = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.45, 8, 24), mats.karst);
  oculusRim.rotation.x = Math.PI / 2;
  oculusRim.position.set(0, 8.45, -2.5);
  root.add(oculusRim);

  // 3. Perimeter Subterranean Karst Walls (opening at west wall z: -3.5..+0.5 for Secret Hidden Route!)
  const wallSpecs: Array<[number, number, number, number, string]> = [
    // East wall
    [13.5, 0, 2.2, 48, 'l3_wall_east'],
    // South entrance wall
    [0, 23.5, 29, 2.0, 'l3_wall_south'],
    // North Challenge terrace back wall
    [0, -23.5, 29, 2.0, 'l3_wall_north'],
    // West wall split north & south around Hidden Route passage (z = -1.5)
    [-12.2, 11.8, 1.8, 23.2, 'l3_wall_west_south'],
    [-12.2, -13.8, 1.8, 21.4, 'l3_wall_west_north'],
    // Hidden Western Chamber enclosing walls (x: -12.5..-22.5, z: -7.5..+4.5)
    [-22.5, -1.5, 1.8, 14.5, 'l3_hidden_west_back'],
    [-17.2, 4.8, 11.0, 1.6, 'l3_hidden_south'],
    [-17.2, -7.8, 11.0, 1.6, 'l3_hidden_north'],
  ];

  for (const [wx, wz, ww, wd, id] of wallSpecs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, 9.2, wd), mats.karstDark);
    wall.position.set(wx, 4.4, wz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    root.add(wall);
    obstacleMeshes.push(wall);
    aabbs.push({
      id,
      minX: wx - ww * 0.5,
      maxX: wx + ww * 0.5,
      minZ: wz - wd * 0.5,
      maxZ: wz + wd * 0.5,
    });
  }

  // Sculpted Karst buttresses framing the subterranean chamber
  const buttressSpots: Array<[number, number, number, number]> = [
    [12.2, 14, 10, 2.8],
    [-10.8, 14, 10, 2.7],
    [12.2, -14, 10, 2.9],
    [-10.8, -14, 10, 2.8],
    [-21.2, -5.5, 8.5, 2.4],
    [-21.2, 2.5, 8.5, 2.4],
  ];
  buttressSpots.forEach(([bx, bz, bh, br], idx) => {
    const tower = createKarstTower(mats, idx + 81, bh, br);
    tower.position.set(bx, computeLevel3GroundHeight(bx, bz) - 0.3, bz);
    root.add(tower);
    obstacleMeshes.push(tower);
    cylinders.push({ id: `l3_buttress_${idx}`, x: bx, z: bz, radius: br * 0.72 });
  });

  // 4. Eight Monumental Archive Pillars with Braziers flanking the Rotunda
  const pillarPositions: Array<[number, number, boolean]> = [
    [-7.8, 12.0, false],
    [7.8, 12.0, false],
    [-7.8, 6.5, true],
    [7.8, 6.5, true],
    [-7.8, -9.5, true],
    [7.8, -9.5, true],
    [-5.8, -15.5, false],
    [5.8, -15.5, false],
  ];
  pillarPositions.forEach(([px, pz, hasBrazier], idx) => {
    const pillar = createArchivePillar(mats, hasBrazier);
    pillar.position.set(px, computeLevel3GroundHeight(px, pz), pz);
    pillar.rotation.y = px < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    root.add(pillar);
    obstacleMeshes.push(pillar);
    cylinders.push({ id: `l3_pillar_${idx}`, x: px, z: pz, radius: 0.85 });
  });

  // 5. Four Knowledge Fragment Plinths around Central Altar (JEJAK, KEHIDUPAN, KETERAMPILAN, AMANAH)
  const fragmentPlinthSpecs: Array<{
    key: string;
    x: number;
    z: number;
    color: number;
  }> = [
    { key: 'JEJAK', x: -2.9, z: 0.4, color: 0xe69f45 },
    { key: 'KEHIDUPAN', x: 2.9, z: 0.4, color: 0x69b86c },
    { key: 'KETERAMPILAN', x: -2.9, z: -5.4, color: 0x6ebbd4 },
    { key: 'AMANAH', x: 2.9, z: -5.4, color: 0xf2c96b },
  ];
  const fragmentPlinths: Array<{ key: string; orb: THREE.Mesh; ring: THREE.Mesh }> = [];
  for (const spec of fragmentPlinthSpecs) {
    const built = createSanctumFragmentPlinth(mats, spec.color);
    built.group.position.set(spec.x, computeLevel3GroundHeight(spec.x, spec.z), spec.z);
    root.add(built.group);
    cylinders.push({ id: `l3_frag_plinth_${spec.key}`, x: spec.x, z: spec.z, radius: 0.65 });
    fragmentPlinths.push({ key: spec.key, orb: built.orb, ring: built.ring });
  }

  // Objective Beacon Rings (shown on Explorer & Hard, hidden on Nightmare & Hardcore)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xe6b85c,
    emissive: 0xc98c2c,
    emissiveIntensity: 0.78,
    roughness: 0.3,
    metalness: 0.5,
  });
  const beacons: Array<{ id: string; mesh: THREE.Mesh; baseY: number; isArtifact?: boolean }> = [];
  const addBeacon = (id: string, x: number, y: number, z: number, isArtifact = false) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.024, 8, 20), beaconMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z);
    ring.userData.disposeMaterial = true;
    root.add(ring);
    beacons.push({ id, mesh: ring, baseY: y, isArtifact });
  };

  // 6. Research Stations in Sanctum
  // Station A: East Speleothem Core Station
  const st1X = 8.2;
  const st1Z = 2.0;
  const st1Y = computeLevel3GroundHeight(st1X, st1Z);
  const st1Prop = createResearchStationProp(mats, 'geology');
  st1Prop.position.set(st1X, st1Y, st1Z);
  root.add(st1Prop);
  cylinders.push({ id: 'l3_st1_col', x: st1X, z: st1Z, radius: 0.72 });
  addBeacon('l3_station_speleothem', st1X, st1Y + 1.9, st1Z);

  const hitSt1 = createInvisibleHitbox(1.5, 1.9, 1.5);
  hitSt1.position.set(st1X, st1Y + 1.05, st1Z);
  root.add(hitSt1);
  interaction.register({
    id: 'l3_station_speleothem',
    hitMesh: hitSt1,
    anchorWorldPos: new THREE.Vector3(st1X, st1Y + 1.25, st1Z),
    inspectCamPos: new THREE.Vector3(st1X - 1.7, st1Y + 1.65, st1Z + 1.5),
    inspectLookAt: new THREE.Vector3(st1X, st1Y + 1.25, st1Z),
    maxDistance: 4.5,
    payload: {
      id: 'l3_station_speleothem',
      title: 'Stasiun Sanctum I — Penanggalan Kalsit Speleothem',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Endapan kalsit laminasi di atas pigmen oker yang diukur dengan seri-uranium.',
      detail:
        'Kerak kalsit tipis ("popcorn" speleothem) tumbuh di atas permukaan lukisan gua Maros, memungkinkan ilmuwan menentukan usia minimum seni cadas secara ilmiah.',
      visualType: 'karst_info',
      actionLabel: 'Pindai Data Speleothem',
    },
  });

  // Station B: West Toalean Technology Station
  const st2X = -7.6;
  const st2Z = 10.2;
  const st2Y = computeLevel3GroundHeight(st2X, st2Z);
  const st2Prop = createResearchStationProp(mats, 'fauna');
  st2Prop.position.set(st2X, st2Y, st2Z);
  st2Prop.rotation.y = 0.45;
  root.add(st2Prop);
  cylinders.push({ id: 'l3_st2_col', x: st2X, z: st2Z, radius: 0.72 });
  addBeacon('l3_station_toalean', st2X, st2Y + 1.9, st2Z);

  const hitSt2 = createInvisibleHitbox(1.5, 1.9, 1.5);
  hitSt2.position.set(st2X, st2Y + 1.05, st2Z);
  root.add(hitSt2);
  interaction.register({
    id: 'l3_station_toalean',
    hitMesh: hitSt2,
    anchorWorldPos: new THREE.Vector3(st2X, st2Y + 1.25, st2Z),
    inspectCamPos: new THREE.Vector3(st2X + 1.7, st2Y + 1.65, st2Z + 1.5),
    inspectLookAt: new THREE.Vector3(st2X, st2Y + 1.25, st2Z),
    maxDistance: 4.5,
    payload: {
      id: 'l3_station_toalean',
      title: 'Stasiun Sanctum II — Rekonstruksi Budaya Toalean',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Rekaman teknologi alat serpih rijang bergerigi (Maros Point) dan lancipan tulang.',
      detail:
        'Budaya Toalean di Sulawesi Selatan mengembangkan teknik pemangkahan batu presisi pada masa Holosen untuk menghasilkan mata panah bergerigi halus.',
      visualType: 'hand_stencil',
      actionLabel: 'Pindai Data Toalean',
    },
  });

  // 7. Three Collectible Artifact Pedestals in Main Sanctum
  const artifactPlacements: Array<{
    id: string;
    artifactId: string;
    motif: 'mortar' | 'speleothem' | 'archive_codex';
    x: number;
    z: number;
    title: string;
    classification: 'Fakta Arkeologi Terverifikasi' | 'Catatan Ekspedisi (Fiksi)';
    summary: string;
    detail: string;
  }> = [
    {
      id: 'l3_artifact_mortar',
      artifactId: 'art_ochre_mortar',
      motif: 'mortar',
      x: 5.5,
      z: 10.2,
      title: 'Artefak: Lesung Penggerus Pigmen Oker',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Cekungan batu gamping dengan sisa gerusan hematit merah untuk seni cadas.',
      detail:
        'Catat artefak ini lalu selesaikan verifikasi material & zaman di tab Analisis Artefak [N] untuk membuka pameran Museum Digital.',
    },
    {
      id: 'l3_artifact_speleothem',
      artifactId: 'art_speleothem_core',
      motif: 'speleothem',
      x: 8.2,
      z: -4.2,
      title: 'Artefak: Inti Kalsit Speleothem',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Contoh endapan kalsit CaCO3 berlapis untuk penanggalan radiometri seri-uranium.',
      detail:
        'Catat inti kalsit ini lalu analisis komponen mineral serta fungsinya pada tab Analisis Artefak [N].',
    },
    {
      id: 'l3_artifact_codex',
      artifactId: 'art_archive_codex',
      motif: 'archive_codex',
      x: 0,
      z: 5.8,
      title: 'Artefak Sanctum: Kodeks Amanah Empat Kepingan',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Mekanisme perunggu empat lapis milik tim peneliti ekspedisi Leang-Leang.',
      detail:
        'Benda narasi fiksi yang merangkum pesan pelestarian. Analisis di Panel Riset [N] untuk melengkapi arsip Museum Digital.',
    },
  ];

  const rotatingArtifacts: THREE.Object3D[] = [];
  for (const ap of artifactPlacements) {
    const ay = computeLevel3GroundHeight(ap.x, ap.z);
    const ped = createArtifactPedestal(mats, ap.motif);
    ped.group.position.set(ap.x, ay, ap.z);
    root.add(ped.group);
    rotatingArtifacts.push(ped.artifactMesh);
    cylinders.push({ id: `${ap.id}_col`, x: ap.x, z: ap.z, radius: 0.65 });
    addBeacon(ap.artifactId, ap.x, ay + 1.85, ap.z, true);

    const hit = createInvisibleHitbox(1.3, 1.8, 1.3);
    hit.position.set(ap.x, ay + 1.0, ap.z);
    root.add(hit);
    interaction.register({
      id: ap.id,
      hitMesh: hit,
      anchorWorldPos: new THREE.Vector3(ap.x, ay + 1.35, ap.z),
      inspectCamPos: new THREE.Vector3(ap.x, ay + 1.65, ap.z + 1.7),
      inspectLookAt: new THREE.Vector3(ap.x, ay + 1.32, ap.z),
      maxDistance: 4.2,
      payload: {
        id: ap.id,
        title: ap.title,
        category: 'Artefak Analisis',
        classification: ap.classification,
        summary: ap.summary,
        detail: ap.detail,
        visualType: 'karst_info',
        actionLabel: 'Catat ke Lab Analisis Artefak',
      },
    });
  }

  // Spare Battery Pickup near South Entry
  const batX = -3.8;
  const batZ = 14.5;
  const batY = computeLevel3GroundHeight(batX, batZ);
  const batProp = createBatteryCellProp(mats);
  batProp.position.set(batX, batY + 0.05, batZ);
  root.add(batProp);
  const showBattery =
    ctx.getState().currentDifficulty !== 'hardcore' &&
    !ctx.getState().collectedResearchItems.includes('l3_battery_1');
  batProp.visible = showBattery;
  if (showBattery) {
    const batHit = createInvisibleHitbox(1.0, 1.1, 1.0);
    batHit.position.set(batX, batY + 0.55, batZ);
    root.add(batHit);
    interaction.register({
      id: 'l3_battery_1',
      hitMesh: batHit,
      anchorWorldPos: new THREE.Vector3(batX, batY + 0.45, batZ),
      inspectCamPos: new THREE.Vector3(batX + 1.2, batY + 1.3, batZ + 1.3),
      inspectLookAt: new THREE.Vector3(batX, batY + 0.4, batZ),
      maxDistance: 3.8,
      payload: {
        id: 'l3_battery_1',
        title: 'Sel Baterai Cadangan Sanctum',
        category: 'Perbekalan',
        classification: 'Catatan Ekspedisi (Fiksi)',
        summary: 'Sel baterai berkapasitas tinggi untuk menelusuri Jalur Rahasia Barat.',
        detail: 'Tekan R kapan saja untuk mengisi ulang daya Senter LED Anda.',
        visualType: 'karst_info',
        actionLabel: 'Ambil Sel Baterai (+1)',
      },
      onTrigger: () => {
        batProp.visible = false;
        interaction.unregister('l3_battery_1');
      },
    });
  }

  // 8. HIDDEN ROUTE WEST WALL FISSURE (x = -11.9, z = -1.5)
  const gateX = -11.9;
  const gateZ = -1.5;
  const hiddenGate = createSecretPassageGate(mats);
  hiddenGate.group.userData.dynamicCollisionBounds = true;
  hiddenGate.group.position.set(gateX, 0, gateZ);
  root.add(hiddenGate.group);
  obstacleMeshes.push(hiddenGate.group);

  // Collider blocking western passage until Hidden Route is discovered
  const hiddenGateCollider: AABBCollider = {
    id: 'l3_hidden_gate_blocker',
    minX: gateX - 0.5,
    maxX: gateX + 0.5,
    minZ: gateZ - 1.35,
    maxZ: gateZ + 1.35,
  };
  let hiddenOpened = ctx.getState().discoveredHiddenRoutes.includes('route_l3_lost_sanctum');
  if (!hiddenOpened) {
    aabbs.push(hiddenGateCollider);
  } else {
    hiddenGate.slabMesh.position.z = 2.4;
    hiddenGate.seamMat.emissive.setHex(0x69b86c);
  }

  const gateHit = createInvisibleHitbox(1.5, 2.5, 2.2);
  gateHit.position.set(gateX + 0.55, 1.3, gateZ);
  root.add(gateHit);
  interaction.register({
    id: 'l3_hidden_gate',
    hitMesh: gateHit,
    anchorWorldPos: new THREE.Vector3(gateX + 0.35, 1.4, gateZ),
    inspectCamPos: new THREE.Vector3(gateX + 3.0, 1.6, gateZ),
    inspectLookAt: new THREE.Vector3(gateX, 1.4, gateZ),
    maxDistance: 4.5,
    payload: {
      id: 'l3_hidden_gate',
      title: 'Celah Rahasia Dinding Barat Sanctum',
      category: 'Jalur Rahasia',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Retakan batu kapur dengan simbol oker tersembunyi (butuh Senter [F] untuk menyingkap engselnya).',
      detail:
        'Menggeser lempeng batu ini membuka lorong Jalur Rahasia The Lost Archive yang menyimpan Tablet Konservasi dan Segel Prisma Kalsit.',
      visualType: 'hand_stencil',
      actionLabel: 'Buka Jalur Rahasia Barat',
      requiresFlashlight: true,
    },
    onTrigger: () => {
      hiddenOpened = true;
      const idx = aabbs.findIndex((b) => b.id === 'l3_hidden_gate_blocker');
      if (idx !== -1) aabbs.splice(idx, 1);
      hiddenGate.seamMat.emissive.setHex(0x69b86c);
      interaction.unregister('l3_hidden_gate');
    },
  });

  // Inside Hidden Route Western Chamber (x: -16..-19.5, z: -4..+1)
  const hsX = -16.8;
  const hsZ = -4.2;
  const hsY = computeLevel3GroundHeight(hsX, hsZ);
  const hsProp = createResearchStationProp(mats, 'ecology');
  hsProp.position.set(hsX, hsY, hsZ);
  root.add(hsProp);
  cylinders.push({ id: 'l3_hidden_st_col', x: hsX, z: hsZ, radius: 0.72 });

  const hsHit = createInvisibleHitbox(1.5, 1.9, 1.5);
  hsHit.position.set(hsX, hsY + 1.05, hsZ);
  root.add(hsHit);
  interaction.register({
    id: 'l3_station_hidden',
    hitMesh: hsHit,
    anchorWorldPos: new THREE.Vector3(hsX, hsY + 1.25, hsZ),
    inspectCamPos: new THREE.Vector3(hsX + 1.8, hsY + 1.6, hsZ + 1.2),
    inspectLookAt: new THREE.Vector3(hsX, hsY + 1.25, hsZ),
    maxDistance: 4.5,
    payload: {
      id: 'l3_station_hidden',
      title: 'Tablet Konservasi Galeri Tersembunyi',
      category: 'Jalur Rahasia',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Prinsip dokumentasi etis dan perlindungan mikroklimat gua di Jalur Rahasia.',
      detail:
        'Catatan arsip dari tim 1987 menegaskan bahwa peneliti tidak boleh meninggalkan jejak perusakan atau memindahkan benda cagar budaya.',
      visualType: 'karst_info',
      actionLabel: 'Catat Sampel Jalur Rahasia',
    },
  });

  // Hidden Route Artifact: Segel Prisma Kalsit
  const hpX = -18.5;
  const hpZ = 1.0;
  const hpY = computeLevel3GroundHeight(hpX, hpZ);
  const hpPed = createArtifactPedestal(mats, 'prism_seal');
  hpPed.group.position.set(hpX, hpY, hpZ);
  root.add(hpPed.group);
  rotatingArtifacts.push(hpPed.artifactMesh);
  cylinders.push({ id: 'l3_hidden_prism_col', x: hpX, z: hpZ, radius: 0.65 });

  const hpHit = createInvisibleHitbox(1.4, 1.8, 1.4);
  hpHit.position.set(hpX, hpY + 1.0, hpZ);
  root.add(hpHit);
  interaction.register({
    id: 'l3_hidden_prism_relic',
    hitMesh: hpHit,
    anchorWorldPos: new THREE.Vector3(hpX, hpY + 1.35, hpZ),
    inspectCamPos: new THREE.Vector3(hpX + 1.8, hpY + 1.65, hpZ + 0.8),
    inspectLookAt: new THREE.Vector3(hpX, hpY + 1.32, hpZ),
    maxDistance: 4.2,
    payload: {
      id: 'l3_hidden_prism_relic',
      title: 'Artefak Rahasia: Segel Prisma Kalsit',
      category: 'Jalur Rahasia',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Instrumen kalibrasi optik non-destruktif milik mentor peneliti tahun 1987.',
      detail:
        'Catat Segel Prisma Kalsit lalu verifikasi pada tab Analisis Artefak [N] untuk melengkapi Museum Digital.',
      visualType: 'karst_info',
      actionLabel: 'Ambil Data Segel Prisma Kalsit',
    },
  });

  // 9. CENTRAL LOST ARCHIVE ALTAR (0, -2.5)
  const altX = 0;
  const altZ = -2.5;
  const altY = computeLevel3GroundHeight(altX, altZ);
  const mainAltar = createAncientMechanismAltar(mats);
  mainAltar.group.position.set(altX, altY, altZ);
  mainAltar.group.scale.setScalar(1.25);
  root.add(mainAltar.group);
  cylinders.push({ id: 'l3_main_altar_col', x: altX, z: altZ, radius: 1.05 });

  const altHit = createInvisibleHitbox(2.0, 2.3, 2.0);
  altHit.position.set(altX, altY + 1.25, altZ);
  root.add(altHit);
  interaction.register({
    id: 'l3_archive_altar',
    hitMesh: altHit,
    anchorWorldPos: new THREE.Vector3(altX, altY + 1.45, altZ),
    inspectCamPos: new THREE.Vector3(altX, altY + 2.2, altZ + 3.0),
    inspectLookAt: new THREE.Vector3(altX, altY + 1.35, altZ),
    maxDistance: 4.8,
    payload: {
      id: 'l3_archive_altar',
      title: 'Altar Utama The Lost Archive',
      category: 'Mekanisme Kuno',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Singkap pesan sejati ekspedisi dengan menyatukan 4 Kepingan Pengetahuan.',
      detail:
        'Setelah memindai Stasiun Sanctum serta menganalisis sampel dan artefak di Panel Riset [N], aktifkan Altar Utama untuk menyelesaikan ekspedisi.',
      visualType: 'karst_info',
      actionLabel: 'Aktifkan Altar The Lost Archive',
      puzzleId: 'puzzle_l3_lost_archive',
      validationTarget: 'puzzle_l3_lost_archive',
    },
  });

  // 10. ARCHAEOLOGIST CHALLENGE MONOLITH (North Terrace: 0, -16.5)
  const chX = 0;
  const chZ = -16.5;
  const chY = computeLevel3GroundHeight(chX, chZ);
  const chalAltar = createAncientMechanismAltar(mats);
  chalAltar.group.position.set(chX, chY, chZ);
  chalAltar.sealCoreMat.color.setHex(0x6ebbd4);
  chalAltar.sealCoreMat.emissive.setHex(0x2d7f9c);
  root.add(chalAltar.group);
  cylinders.push({ id: 'l3_chal_altar_col', x: chX, z: chZ, radius: 0.95 });

  const chHit = createInvisibleHitbox(1.9, 2.1, 1.9);
  chHit.position.set(chX, chY + 1.2, chZ);
  root.add(chHit);
  interaction.register({
    id: 'l3_challenge_monolith',
    hitMesh: chHit,
    anchorWorldPos: new THREE.Vector3(chX, chY + 1.35, chZ),
    inspectCamPos: new THREE.Vector3(chX, chY + 2.1, chZ + 2.7),
    inspectLookAt: new THREE.Vector3(chX, chY + 1.3, chZ),
    maxDistance: 4.8,
    payload: {
      id: 'l3_challenge_monolith',
      title: 'Monumen Tantangan Arkeolog',
      category: 'Ujian Presisi',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Ujian kuratorial tingkat lanjut dengan batas 2 kesalahan & verifikasi ilmiah presisi.',
      detail:
        'Menuntut minimal 2 artefak teranalisis. Selesaikan untuk meraih gelar Juara Tantangan Arkeolog serta bonus Peringkat S.',
      visualType: 'karst_info',
      actionLabel: 'Mulai Tantangan Arkeolog',
      puzzleId: 'puzzle_l3_challenge_trial',
      validationTarget: 'puzzle_l3_challenge_trial',
    },
  });

  root.updateMatrixWorld(true);
  const meshObstacles = registerCollisionMeshes(obstacleMeshes);

  return {
    levelId: 3,
    root,
    collisionWorld: {
      aabbs,
      cylinders,
      meshObstacles,
      bounds: { minX: -21.5, maxX: 12.4, minZ: -22.2, maxZ: 22.4 },
      getGroundHeight: computeLevel3GroundHeight,
    },
    cameraObstacleMeshes: meshObstacles,
    caveZones: [
      { id: 'l3_west_hidden_chamber', x: -17.0, z: -1.5, innerRadius: 3.5, outerRadius: 6.2 },
    ],
    titleFocusCenter: new THREE.Vector3(0, 1.8, -2.5),
    update: (dt: number, elapsed: number, _playerPos: THREE.Vector3, state: GameStateData) => {
      // Smoothly slide open Secret Passage stone slab once discovered
      const targetZ = hiddenOpened || state.discoveredHiddenRoutes.includes('route_l3_lost_sanctum') ? 2.45 : 0;
      hiddenGate.slabMesh.position.z = THREE.MathUtils.lerp(
        hiddenGate.slabMesh.position.z,
        targetZ,
        1 - Math.exp(-5.0 * dt),
      );

      // Gentle levitation for Artifact pedestals & Fragment Plinth orbs
      for (let i = 0; i < rotatingArtifacts.length; i++) {
        rotatingArtifacts[i].rotation.y = elapsed * 0.65 + i * 1.1;
      }
      for (let i = 0; i < fragmentPlinths.length; i++) {
        const fp = fragmentPlinths[i];
        const unlocked = state.collectedFragments.includes(fp.key);
        fp.ring.rotation.y = elapsed * (unlocked ? 1.1 : 0.35) + i;
        fp.orb.position.y = 1.28 + Math.sin(elapsed * 2.2 + i) * 0.05;
        fp.orb.scale.setScalar(unlocked ? 1.22 : 0.72);
      }

      const showMarkers = getDifficultyConfig(state.currentDifficulty).showObjectiveMarkers;
      for (const b of beacons) {
        const done = b.isArtifact
          ? state.collectedArtifactIds.includes(b.id)
          : state.collectedResearchItems.includes(b.id);
        b.mesh.visible = showMarkers && !done;
        if (b.mesh.visible) {
          b.mesh.position.y = b.baseY + Math.sin(elapsed * 2.4) * 0.05;
          b.mesh.rotation.z = elapsed * 0.85;
        }
      }

      if (state.solvedPuzzleIds.includes('puzzle_l3_lost_archive')) {
        mainAltar.sealCoreMat.color.setHex(0x69b86c);
        mainAltar.sealCoreMat.emissive.setHex(0x3f8f47);
      } else {
        mainAltar.dialRing.rotation.z = elapsed * 0.5;
      }

      if (state.solvedPuzzleIds.includes('puzzle_l3_challenge_trial')) {
        chalAltar.sealCoreMat.color.setHex(0xf0be59);
        chalAltar.sealCoreMat.emissive.setHex(0xc98a25);
      } else {
        chalAltar.dialRing.rotation.z = -elapsed * 0.65;
      }
    },
    dispose: () => disposeObjectTree(root),
  };
}
