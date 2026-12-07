/**
 * @file Level01.ts
 * Taman Arkeologi Leang-Leang (Maros, Sulawesi Selatan) - Complete 3D Site Reconstruction
 * Integrates all modular environment subsystems:
 * - LeangLeangEnvironment (Terrain, Main Entrance, Facilities A-G, Karst Landscape, River & Bridge)
 * - Level 1 gameplay quests, puzzles, research items, and interactive historical markers
 * - Expanded boundaries allowing complete exploration of the heritage park
 */

import * as THREE from 'three';
import {
  createAncientMechanismAltar,
  createBatteryCellProp,
  createInfoBoard,
  createResearchMapProp,
} from '../engine/Environment';
import { getDifficultyConfig, type GameStateData } from '../core/GameState';
import {
  computeLevel1GroundHeight,
  registerCollisionMeshes,
  type AABBCollider,
  type CylinderCollider,
} from '../player/Collision';
import { createInvisibleHitbox, disposeObjectTree, type BuiltLevel, type LevelBuildContext } from './LevelTypes';
import { LeangLeangEnvironment } from '../environment/leang-leang/LeangLeangEnvironment';

export function buildLevel01(ctx: LevelBuildContext): BuiltLevel {
  const root = new THREE.Group();
  const { materials: mats, textures, interaction } = ctx;
  // 1. Comprehensive Realistic 3D Environment of Taman Arkeologi Leang-Leang
  const env = new LeangLeangEnvironment(mats, textures, interaction);
  // Keep these arrays live: the GLB loader fills them when its meshes arrive.
  const obstacleMeshes = env.obstacleMeshes;
  const aabbs: AABBCollider[] = env.aabbs;
  const cylinders: CylinderCollider[] = env.cylinders;
  root.add(env.root);

  // 2. Gate Barrier Collider & Altar Mechanism
  const gateDoorCollider: AABBCollider = {
    id: 'gate_barrier',
    minX: -2.4,
    maxX: 2.4,
    minZ: -0.45,
    maxZ: 0.45,
  };
  if (!ctx.getState().gateUnlocked) {
    aabbs.push(gateDoorCollider);
  }

  // Gate interactive inspection trigger
  const gateHit = createInvisibleHitbox(4.8, 3.2, 1.4);
  gateHit.position.set(0, 1.6, 0.2);
  root.add(gateHit);
  interaction.register({
    id: 'l1_gate',
    hitMesh: gateHit,
    anchorWorldPos: new THREE.Vector3(0, 1.6, 0.2),
    inspectCamPos: new THREE.Vector3(0, 2.4, 5.8),
    inspectLookAt: new THREE.Vector3(0, 2.2, 0),
    maxDistance: 5.5,
    payload: {
      id: 'l1_gate',
      title: 'Gerbang Taman Arkeologi Leang-Leang',
      category: 'Gerbang',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Pintu masuk kawasan cagar budaya prasejarah di kaki menara karst Maros-Pangkep.',
      detail:
        'Gerbang ini menghubungkan area perkerasan luar dengan seluruh kawasan cagar budaya: Bola Leppangeng, Pusat Informasi, Taman Batu, Sungai, Leang Pettae, dan Leang Petta Kere. Selesaikan pengumpulan peta di pos tiket dan Prasasti Segel Gerbang di sisi kanan untuk membuka akses.',
      visualType: 'gate',
      actionLabel: 'Periksa Akses Gerbang',
      validationTarget: 'l1_gate_pass',
    },
  });

  // Ancient Gate Seal Console Altar beside the right gate pillar
  const gateAltar = createAncientMechanismAltar(mats);
  gateAltar.group.position.set(3.8, 0, 1.4);
  root.add(gateAltar.group);
  cylinders.push({ id: 'l1_gate_altar_col', x: 3.8, z: 1.4, radius: 0.72 });

  const altarHit = createInvisibleHitbox(1.5, 1.9, 1.5);
  altarHit.position.set(3.8, 1.0, 1.4);
  root.add(altarHit);
  interaction.register({
    id: 'l1_gate_console',
    hitMesh: altarHit,
    anchorWorldPos: new THREE.Vector3(3.8, 1.25, 1.4),
    inspectCamPos: new THREE.Vector3(3.8, 1.95, 3.6),
    inspectLookAt: new THREE.Vector3(3.8, 1.2, 1.4),
    maxDistance: 4.2,
    payload: {
      id: 'l1_gate_console',
      title: 'Prasasti Segel Gerbang Leang-Leang',
      category: 'Mekanisme Kuno',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Altar batu berukir penyelarasan segel geologi, seni cadas, dan amanah pelestarian.',
      detail:
        'Panel batu berputar ini hanya dapat diaktifkan setelah Peta Penelitian diambil, papan informasi dipelajari, dan data sampel diverifikasi di Panel Riset [N].',
      visualType: 'karst_info',
      actionLabel: 'Aktifkan Teka-Teki Segel',
      puzzleId: 'puzzle_l1_gate_seal',
      validationTarget: 'puzzle_l1_gate_seal',
    },
  });

  // 3. Security / Ticket Booth Interior Props (Pos Penjaga at [-11.5, 0, 2.0])
  const mapProp = createResearchMapProp(mats);
  mapProp.position.set(-11.2, 1.15, 2.4);
  mapProp.rotation.y = -Math.PI / 6;
  root.add(mapProp);

  const mapBeaconMat = new THREE.MeshStandardMaterial({
    color: 0xe6b85c,
    emissive: 0xd4a03a,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    wireframe: true,
  });
  const mapBeacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), mapBeaconMat);
  mapBeacon.position.set(-11.2, 1.38, 2.4);
  root.add(mapBeacon);

  const mapHit = createInvisibleHitbox(0.85, 0.6, 0.85);
  mapHit.position.set(-11.2, 1.15, 2.4);
  root.add(mapHit);
  interaction.register({
    id: 'l1_research_map',
    hitMesh: mapHit,
    anchorWorldPos: new THREE.Vector3(-11.2, 1.15, 2.4),
    inspectCamPos: new THREE.Vector3(-11.2, 1.7, 3.1),
    inspectLookAt: new THREE.Vector3(-11.2, 1.1, 2.4),
    maxDistance: 3.5,
    payload: {
      id: 'l1_research_map',
      title: 'Peta Kawasan Arkeologi Leang-Leang (1992)',
      category: 'Peta Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Peta resmi tata letak fasilitas A sampai G, koridor sungai, dan situs gua karst.',
      detail:
        'Denah resmi Balai Pelestarian Kebudayaan: A. Bola Leppangeng, B. Pusat Informasi Gambar Prasejarah, C. Ruang Rapat & Fasilitas, D. Taman Batu, E. Bola Toana, F. Leang Petta Kere, dan G. Leang Pettae. Tekan [M] kapan saja untuk membuka peta.',
      visualType: 'map',
      actionLabel: 'Ambil & Pelajari Peta',
    },
  });

  // Flashlight Recharge Battery Cell in Security Office
  const batteryProp = createBatteryCellProp(mats);
  batteryProp.position.set(-11.8, 1.12, 1.8);
  root.add(batteryProp);

  const batteryHit = createInvisibleHitbox(0.65, 0.5, 0.65);
  batteryHit.position.set(-11.8, 1.12, 1.8);
  root.add(batteryHit);
  interaction.register({
    id: 'l1_battery_cell_1',
    hitMesh: batteryHit,
    anchorWorldPos: new THREE.Vector3(-11.8, 1.12, 1.8),
    inspectCamPos: new THREE.Vector3(-11.8, 1.6, 2.4),
    inspectLookAt: new THREE.Vector3(-11.8, 1.12, 1.8),
    maxDistance: 3.5,
    payload: {
      id: 'l1_battery_cell_1',
      title: 'Sel Baterai Lithium Ekspedisi',
      category: 'Perbekalan',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Sumber daya cadangan untuk senter penerangan dalam ceruk dan gua karst.',
      detail: 'Sel baterai berkapasitas tinggi. Tekan [R] saat berada di lapangan untuk mengisi daya senter Anda.',
      visualType: 'photo',
      actionLabel: 'Ambil Sel Baterai',
    },
  });

  // 4. Educational Information Boards along the Arrival Path
  // Board 1: Welcome Board at (3.6, 0, 14.0)
  const boardWelcome = createInfoBoard(mats);
  boardWelcome.position.set(3.6, 0, 14.0);
  boardWelcome.rotation.y = -Math.PI * 0.42;
  root.add(boardWelcome);
  obstacleMeshes.push(boardWelcome);

  const bWelcomeHit = createInvisibleHitbox(1.5, 2.0, 1.2);
  bWelcomeHit.position.set(3.6, 1.2, 14.0);
  root.add(bWelcomeHit);
  interaction.register({
    id: 'l1_board_welcome',
    hitMesh: bWelcomeHit,
    anchorWorldPos: new THREE.Vector3(3.6, 1.2, 14.0),
    inspectCamPos: new THREE.Vector3(2.6, 1.7, 14.4),
    inspectLookAt: new THREE.Vector3(3.6, 1.3, 14.0),
    maxDistance: 4.2,
    payload: {
      id: 'l1_board_welcome',
      title: 'Papan Selamat Datang Taman Arkeologi Leang-Leang',
      category: 'Papan Informasi',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Kawasan cagar budaya prasejarah Maros-Pangkep yang diakui UNESCO sebagai warisan dunia.',
      detail:
        'Taman Arkeologi Leang-Leang terletak di Kelurahan Leang-Leang, Kecamatan Bantimurung, Kabupaten Maros, Sulawesi Selatan. Kawasan ini merupakan bentang alam karst tropis istimewa dengan tinggalan budaya manusia purba Toala.',
      visualType: 'karst_info',
      actionLabel: 'Catat Pengetahuan',
    },
  });

  // Board 2: Karst Geology Board at (-4.2, 0, 6.0)
  const boardKarst = createInfoBoard(mats);
  boardKarst.position.set(-4.2, 0, 6.0);
  boardKarst.rotation.y = Math.PI * 0.45;
  root.add(boardKarst);
  obstacleMeshes.push(boardKarst);

  const bKarstHit = createInvisibleHitbox(1.5, 2.0, 1.2);
  bKarstHit.position.set(-4.2, 1.2, 6.0);
  root.add(bKarstHit);
  interaction.register({
    id: 'l1_board_karst',
    hitMesh: bKarstHit,
    anchorWorldPos: new THREE.Vector3(-4.2, 1.2, 6.0),
    inspectCamPos: new THREE.Vector3(-3.2, 1.7, 6.3),
    inspectLookAt: new THREE.Vector3(-4.2, 1.3, 6.0),
    maxDistance: 4.2,
    payload: {
      id: 'l1_board_karst',
      title: 'Papan Geologi: Menara Karst Maros-Pangkep',
      category: 'Papan Informasi',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Formasi batugamping Eosen-Miosen berusia lebih dari 30 juta tahun.',
      detail:
        'Bentang alam karst Maros adalah salah satu kawasan tower karst terindah di dunia. Pelarutan batugamping oleh air hujan membentuk menara terjal, rekahan, gua lorong, stalaktit, dan ceruk payung alam yang menjadi hunian prasejarah.',
      visualType: 'karst_info',
      actionLabel: 'Ambil Sampel Geologi',
    },
  });

  // Board 3: Rock Art Board at (3.8, 0, 5.0)
  const boardArt = createInfoBoard(mats);
  boardArt.position.set(3.8, 0, 5.0);
  boardArt.rotation.y = -Math.PI * 0.45;
  root.add(boardArt);
  obstacleMeshes.push(boardArt);

  const bArtHit = createInvisibleHitbox(1.5, 2.0, 1.2);
  bArtHit.position.set(3.8, 1.2, 5.0);
  root.add(bArtHit);
  interaction.register({
    id: 'l1_board_rockart',
    hitMesh: bArtHit,
    anchorWorldPos: new THREE.Vector3(3.8, 1.2, 5.0),
    inspectCamPos: new THREE.Vector3(2.8, 1.7, 5.3),
    inspectLookAt: new THREE.Vector3(3.8, 1.3, 5.0),
    maxDistance: 4.2,
    payload: {
      id: 'l1_board_rockart',
      title: 'Papan Edukasi: Seni Cadas Tertua Dunia',
      category: 'Papan Informasi',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Lukisan cap tangan dan babi rusa berumur hingga lebih dari 45.000 tahun yang lalu.',
      detail:
        'Penelitian penanggalan uranium-series di Leang Timpuseng dan Leang Tedongnge membuktikan bahwa tradisi lukisan cadas di Maros adalah salah satu bukti tertua ekspresi naratif dan seni figuratif manusia di muka bumi.',
      visualType: 'hand_stencil',
      actionLabel: 'Dokumentasikan Seni Cadas',
    },
  });

  // 5. Expedition Continuation Station at Leang Petta Kere / North Trail
  const nextLevelHit = createInvisibleHitbox(4.0, 3.5, 4.0);
  const pettaKerePosition = env.leangPettaKere.group.position;
  nextLevelHit.position.set(pettaKerePosition.x, 9.0, pettaKerePosition.z);
  root.add(nextLevelHit);
  const nextLevelAnchor = new THREE.Vector3(
    pettaKerePosition.x,
    9.0,
    pettaKerePosition.z,
  );
  interaction.register({
    id: 'l1_expedition_continue',
    hitMesh: nextLevelHit,
    anchorWorldPos: nextLevelAnchor,
    inspectCamPos: nextLevelAnchor.clone().add(new THREE.Vector3(-2.0, 0.8, 2.0)),
    inspectLookAt: nextLevelAnchor.clone().add(new THREE.Vector3(0, 0.2, 0)),
    maxDistance: 5.0,
    payload: {
      id: 'l1_expedition_continue',
      title: 'Jalur Ekspedisi Karst Lanjutan (Level 2)',
      category: 'Jalur Rahasia',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Menjelajahi kawasan lembah karst dan persawahan liar di balik bukit Leang-Leang.',
      detail:
        'Anda telah mencapai situs puncak Leang Petta Kere. Lanjutkan ekspedisi Anda melintasi lembah karst dan lanskap persawahan purba.',
      visualType: 'map',
      actionLabel: 'Lanjut ke Level 2',
    },
    onTrigger: () => {
      ctx.onTriggerTransition(
        2,
        'LEVEL 2 — THE KARST EXPEDITION',
        'Menelusuri Jalur Karst & Persawahan Maros-Pangkep',
      );
    },
  });

  // Realistic bounds encompassing the whole reconstructed site
  root.updateMatrixWorld(true);
  const excludedWalkables = new Set<THREE.Object3D>([
    ...env.bolaLeppangeng.walkableMeshes,
    ...env.informationCenter.walkableMeshes,
    ...env.leangPettaKere.walkableMeshes,
  ]);
  const registeredMeshes = registerCollisionMeshes(obstacleMeshes, excludedWalkables);
  const registeredMeshSet = new Set(env.meshObstacles);
  for (const mesh of registeredMeshes) {
    if (!registeredMeshSet.has(mesh)) {
      env.meshObstacles.push(mesh);
      registeredMeshSet.add(mesh);
    }
  }
  const collisionWorld = {
    aabbs,
    cylinders,
    meshObstacles: env.meshObstacles,
    walkableMeshes: env.walkableMeshes,
    bounds: { minX: -65, maxX: 65, minZ: -145, maxZ: 38 },
    getGroundHeight: (x: number, z: number, currentY?: number) =>
      env.getGroundHeight(x, z, currentY, computeLevel1GroundHeight(x, z)),
  };

  let gateOpenAlpha = ctx.getState().gateUnlocked ? 1 : 0;
  let gateUnlockedApplied = ctx.getState().gateUnlocked;
  const pettaeGroupPosition = env.leangPettae.group.position;
  const pettaKereGroupPosition = env.leangPettaKere.group.position;

  return {
    levelId: 1,
    root,
    collisionWorld,
    cameraObstacleMeshes: obstacleMeshes,
    caveZones: [
      {
        id: 'l1_leang_pettae',
        x: pettaeGroupPosition.x + 4.5,
        z: pettaeGroupPosition.z + 6.0,
        innerRadius: 4.5,
        outerRadius: 8.5,
      },
      {
        id: 'l1_leang_petta_kere',
        x: pettaKereGroupPosition.x,
        z: pettaKereGroupPosition.z,
        innerRadius: 4.0,
        outerRadius: 7.5,
      },
    ],
    titleFocusCenter: new THREE.Vector3(0, 1.2, 0),
    update: (dt: number, elapsed: number, playerPos: THREE.Vector3, state: GameStateData) => {
      const showMarkers = getDifficultyConfig(state.currentDifficulty).showObjectiveMarkers;
      env.leangPettae.update(dt);

      if (!state.hasMap && showMarkers) {
        mapBeacon.visible = true;
        mapBeacon.position.y = 1.38 + Math.sin(elapsed * 2.4) * 0.06;
        mapBeacon.rotation.z = elapsed * 0.9;
      } else {
        mapBeacon.visible = false;
      }

      if (state.gateUnlocked && !gateUnlockedApplied) {
        gateUnlockedApplied = true;
        const idx = aabbs.findIndex((b) => b.id === 'gate_barrier');
        if (idx !== -1) aabbs.splice(idx, 1);
      }

      const targetOpen = state.gateUnlocked ? 1 : 0;
      gateOpenAlpha = THREE.MathUtils.lerp(gateOpenAlpha, targetOpen, 1 - Math.exp(-4.5 * dt));
      env.entrance.setGateOpenAlpha(gateOpenAlpha, state.gateUnlocked);

      // Animate altar mechanism when not yet unlocked
      if (!state.gateUnlocked) {
        gateAltar.dialRing.rotation.z = elapsed * 0.4;
      } else {
        gateAltar.sealCoreMat.color.setHex(0x38bdf8);
        gateAltar.sealCoreMat.emissive.setHex(0x0284c7);
      }
    },
    dispose: () => {
      env.dispose();
      disposeObjectTree(root);
    },
  };
}
