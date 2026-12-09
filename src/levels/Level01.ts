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
import { addNpcsForLevel } from '../systems/NPCManager';

export function buildLevel01(ctx: LevelBuildContext): BuiltLevel {
  const root = new THREE.Group();
  const { materials: mats, textures, interaction } = ctx;
  addNpcsForLevel(1, root, interaction);
  // 1. Comprehensive Realistic 3D Environment of Taman Arkeologi Leang-Leang
  const env = new LeangLeangEnvironment(mats, textures, interaction);
  // Keep both caves and their location interactions active in the continuous park.
  // Keep these arrays live: the GLB loader fills them when its meshes arrive.
  const obstacleMeshes = env.obstacleMeshes;
  const aabbs: AABBCollider[] = env.aabbs;
  const cylinders: CylinderCollider[] = env.cylinders;
  root.add(env.root);

  // Relocate the existing ancient mechanism design to the altar mark on the
  // hand-drawn plan (west of the upper cross path).
  const altarPosition = new THREE.Vector3(-46, 0, -27);
  const relocatedAltar = createAncientMechanismAltar(mats);
  relocatedAltar.group.name = 'DenahAltar_MekanismeKuno';
  altarPosition.y = env.getGroundHeight(altarPosition.x, altarPosition.z);
  relocatedAltar.group.position.copy(altarPosition);
  root.add(relocatedAltar.group);
  root.updateMatrixWorld(true);
  const altarCollisionMeshes = registerCollisionMeshes([relocatedAltar.group]);
  obstacleMeshes.push(...altarCollisionMeshes);
  env.meshObstacles.push(...altarCollisionMeshes);
  const altarHit = createInvisibleHitbox(2.2, 2.0, 2.2);
  altarHit.position.copy(altarPosition).add(new THREE.Vector3(0, 1.0, 0));
  root.add(altarHit);
  interaction.register({
    id: 'l1_site_altar',
    hitMesh: altarHit,
    anchorWorldPos: altarHit.position.clone(),
    inspectCamPos: altarHit.position.clone().add(new THREE.Vector3(-2.8, 1.0, 2.6)),
    inspectLookAt: altarPosition.clone().add(new THREE.Vector3(0, 0.7, 0)),
    maxDistance: 4.5,
    payload: {
      id: 'l1_site_altar',
      title: 'Altar Mekanisme Kuno',
      category: 'Mekanisme Kuno',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Mekanisme batu dan perunggu yang ditandai pada denah kawasan.',
      detail: 'Periksa pola pada cincin dan inti segel sebelum melanjutkan penyelidikan situs.',
      visualType: 'journal',
      actionLabel: 'Periksa altar',
    },
  });

  // Story landmarks remain in the park scene and are anchored to the actual cave areas.
  const registerStoryAnchor = (id: string, title: string, position: THREE.Vector3, detail: string, visibleProp?: THREE.Object3D, puzzleId?: 'story_symbol_sequence') => {
    if (visibleProp) {
      visibleProp.position.copy(position);
      root.add(visibleProp);
    }
    const hit = createInvisibleHitbox(1.25, 1.4, 1.25);
    hit.position.copy(position).add(new THREE.Vector3(0, 0.8, 0));
    root.add(hit);
    interaction.register({
      id,
      hitMesh: hit,
      anchorWorldPos: hit.position.clone(),
      inspectCamPos: hit.position.clone().add(new THREE.Vector3(0.8, 0.35, 1.8)),
      inspectLookAt: hit.position.clone(),
      maxDistance: 4,
      payload: {
        id, title, category: 'Mekanisme Kuno', classification: 'Catatan Ekspedisi (Fiksi)',
        summary: title, detail, visualType: 'journal', actionLabel: puzzleId ? 'Cocokkan simbol' : 'Periksa', ...(puzzleId ? { puzzleId } : {}),
      },
    });
  };
  registerStoryAnchor('l1_symbol_mechanism', 'Catatan simbol pada dinding Pettae', new THREE.Vector3(38.5, 1, -39), 'Bandingkan simbol yang terlihat di dekat lukisan dengan urutan dalam jurnal Profesor Hadi.', undefined, 'story_symbol_sequence');
  registerStoryAnchor('l1_hadi_camera', 'Kamera terakhir Profesor Hadi', new THREE.Vector3(40.5, 0.35, -38), 'Kamera lapangan ini menyimpan rekaman terakhir ekspedisi di Leang Pettae.');
  const torch = new THREE.Group();
  const torchPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.35, 7), mats.woodDark);
  torchPole.position.y = 0.68;
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 6), new THREE.MeshStandardMaterial({ color: 0xff9c3d, emissive: 0xff4b12, emissiveIntensity: 1.4, roughness: 0.5 }));
  flame.userData.disposeMaterial = true;
  flame.position.y = 1.45;
  torch.add(torchPole, flame);
  registerStoryAnchor('l2_torch_1', 'Obor damar', new THREE.Vector3(40, 0, -84), 'Nyalakan obor damar untuk menerangi lorong sungai bawah tanah.', torch);
  const acousticPositions = [-1.8, -0.6, 0.6, 1.8];
  acousticPositions.forEach((offset, index) => {
    const position = new THREE.Vector3(41 + offset, 1.9, -91);
    const stalactite = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 7), mats.stonePedestal);
    stalactite.rotation.x = Math.PI;
    registerStoryAnchor(`l2_stalactite_${index + 1}`, `Stalaktit bernada ${index + 1}`, position, 'Ketuk dalam urutan gema yang terdengar di aliran bawah tanah.', stalactite);
  });

  // 2. Gate Barrier Collider & Altar Mechanism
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

  // Stone-garden field observations feed the checkpoint quiz before the river route.
  const stoneGardenPosition = env.stoneGarden.group.position;
  const stoneObservations = [
    { id: 'l1_stone_shells', title: 'Singkapan batu gamping & fosil moluska', offset: [-5, -2] as const, summary: 'Permukaan batu menyimpan petunjuk lingkungan pengendapan masa lalu.' },
    { id: 'l1_stone_outcrop', title: 'Singkapan laut purba', offset: [5, -6] as const, summary: 'Batu gamping merupakan rekaman perubahan bentang alam.' },
    { id: 'l1_stone_tower', title: 'Formasi menara karst', offset: [0, 8] as const, summary: 'Pelarutan batu gamping membentuk ceruk dan menara karst.' },
  ];
  for (const [index, observation] of stoneObservations.entries()) {
    const x = stoneGardenPosition.x + observation.offset[0];
    const z = stoneGardenPosition.z + observation.offset[1];
    const hit = createInvisibleHitbox(2.4, 2.2, 2.4);
    hit.position.set(x, 1.1, z);
    root.add(hit);
    interaction.register({
      id: observation.id,
      hitMesh: hit,
      anchorWorldPos: new THREE.Vector3(x, 1.0, z),
      inspectCamPos: new THREE.Vector3(x + 1.6, 1.6, z + 2.5),
      inspectLookAt: new THREE.Vector3(x, 0.8, z),
      maxDistance: 4.5,
      payload: {
        id: observation.id,
        title: observation.title,
        category: 'Papan Informasi',
        classification: 'Fakta Arkeologi Terverifikasi',
        summary: observation.summary,
        detail: 'Amati formasi dari jalur pengunjung. Dokumentasikan bukti dan jangan mengambil material dari kawasan.',
        visualType: 'karst_info',
        actionLabel: 'Dokumentasikan pengamatan',
      },
    });
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mapBeaconMat);
    beacon.position.set(x, 0.3 + index * 0.05, z);
    beacon.userData.disposeMaterial = true;
    root.add(beacon);
  }

  // 5. Checkpoint at the Taman Batu exit; the quiz unlocks Level 2.
  const nextLevelHit = createInvisibleHitbox(4.0, 3.5, 4.0);
  const stoneQuizPosition = new THREE.Vector3(stoneGardenPosition.x, 0, stoneGardenPosition.z + 15.5);
  nextLevelHit.position.set(stoneQuizPosition.x, 1.6, stoneQuizPosition.z);
  root.add(nextLevelHit);
  const nextLevelAnchor = new THREE.Vector3(stoneQuizPosition.x, 1.6, stoneQuizPosition.z);
  interaction.register({
    id: 'l1_expedition_continue',
    hitMesh: nextLevelHit,
    anchorWorldPos: nextLevelAnchor,
    inspectCamPos: nextLevelAnchor.clone().add(new THREE.Vector3(-2.0, 0.8, 2.0)),
    inspectLookAt: nextLevelAnchor.clone().add(new THREE.Vector3(0, 0.2, 0)),
    maxDistance: 5.0,
    payload: {
      id: 'l1_expedition_continue',
      title: 'Pos Verifikasi Taman Batu',
      category: 'Jalur Rahasia',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Kirim laporan analisis Taman Batu untuk membuka rute sungai dan Leang Pettakere.',
      detail: 'Pastikan tiga Kartu FYI Taman Batu sudah terkumpul sebelum mengikuti kuis checkpoint.',
      visualType: 'map',
      actionLabel: 'Lanjut ke Level 2',
      puzzleId: 'quiz_stone_garden',
    },
  });

  // Realistic bounds encompassing the whole reconstructed site
  root.updateMatrixWorld(true);
  const excludedWalkables = new Set<THREE.Object3D>([
    ...env.informationCenter.walkableMeshes,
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

  return {
    levelId: 1,
    root,
    collisionWorld,
    cameraObstacleMeshes: obstacleMeshes,
    caveZones: [],
    titleFocusCenter: new THREE.Vector3(0, 1.2, 0),
    update: (dt: number, elapsed: number, playerPos: THREE.Vector3, state: GameStateData) => {
      const showMarkers = getDifficultyConfig(state.currentDifficulty).showObjectiveMarkers;

      if (!state.hasMap && showMarkers) {
        mapBeacon.visible = true;
        mapBeacon.position.y = 1.38 + Math.sin(elapsed * 2.4) * 0.06;
        mapBeacon.rotation.z = elapsed * 0.9;
      } else {
        mapBeacon.visible = false;
      }

      if (state.gateUnlocked && !gateUnlockedApplied) {
        gateUnlockedApplied = true;
      }

      const targetOpen = state.gateUnlocked ? 1 : 0;
      gateOpenAlpha = THREE.MathUtils.lerp(gateOpenAlpha, targetOpen, 1 - Math.exp(-4.5 * dt));
      env.entrance.setGateOpenAlpha(gateOpenAlpha, state.gateUnlocked);

    },
    dispose: () => {
      env.dispose();
      disposeObjectTree(root);
    },
  };
}
