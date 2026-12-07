import * as THREE from 'three';
import { createResearchMapProp, createStudyDesk } from '../engine/Environment';
import type { GameStateData } from '../core/GameState';
import { createInvisibleHitbox, disposeObjectTree, type BuiltLevel, type LevelBuildContext } from './LevelTypes';
import { registerCollisionMeshes } from '../player/Collision';

export function buildLevel00(ctx: LevelBuildContext): BuiltLevel {
  const root = new THREE.Group();
  const { materials: mats, textures, interaction } = ctx;
  const obstacleMeshes: THREE.Object3D[] = [];

  // Wooden study room floor
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.studyFloorColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.userData.disposeMaterial = true;
  root.add(floor);

  // Walls (warm plaster & timber wainscot)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x3b3329, roughness: 0.9, metalness: 0.02 });
  const wallConfigs: Array<[number, number, number, number, number, number]> = [
    [0, 2, -4.8, 10, 4, 0.3],
    [0, 2, 4.8, 10, 4, 0.3],
    [-4.8, 2, 0, 0.3, 4, 10],
    [4.8, 2, 0, 0.3, 4, 10],
  ];
  for (const [wx, wy, wz, ww, wh, wd] of wallConfigs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(ww, wh, wd), wallMat);
    wall.position.set(wx, wy, wz);
    wall.receiveShadow = true;
    wall.userData.disposeMaterial = true;
    root.add(wall);
    obstacleMeshes.push(wall);
  }

  // Ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), wallMat);
  ceiling.position.y = 4;
  ceiling.rotation.x = Math.PI / 2;
  ceiling.userData.disposeMaterial = true;
  root.add(ceiling);

  // Study Desk at center-front
  const desk = createStudyDesk(mats);
  desk.position.set(0, 0, -0.5);
  root.add(desk);

  // Old Research Journal on Desk
  const journalGroup = new THREE.Group();
  const cover = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.05, 0.56),
    new THREE.MeshStandardMaterial({ color: 0x5d2e1e, roughness: 0.72 }),
  );
  cover.userData.disposeMaterial = true;
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.52), mats.parchment);
  pages.position.set(0.01, 0.015, 0);
  journalGroup.add(cover, pages);
  journalGroup.position.set(-0.45, 0.91, -0.45);
  journalGroup.rotation.y = 0.22;
  root.add(journalGroup);

  const journalHit = createInvisibleHitbox(0.75, 0.5, 0.75);
  journalHit.position.set(-0.45, 1.05, -0.45);
  root.add(journalHit);

  interaction.register({
    id: 'l0_journal',
    hitMesh: journalHit,
    anchorWorldPos: new THREE.Vector3(-0.45, 1.0, -0.45),
    inspectCamPos: new THREE.Vector3(-0.45, 1.55, 0.25),
    inspectLookAt: new THREE.Vector3(-0.45, 0.92, -0.45),
    maxDistance: 3.4,
    payload: {
      id: 'l0_journal',
      title: 'Jurnal Penelitian Lama (1987)',
      category: 'Jurnal',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Catatan mentor yang menyebut adanya pesan pelestarian di balik situs karst Maros.',
      detail:
        'Di halaman terakhir jurnal lusuh ini tertulis: "Empat kepingan pengetahuan—Jejak, Kehidupan, Keterampilan, dan Amanah—tersebar dari Gerbang Leang-Leang hingga ruang terdalam. Bukan emas yang ditinggalkan leluhur, melainkan kesadaran untuk menjaga warisan."',
      visualType: 'journal',
      actionLabel: 'Catat ke Jurnal',
    },
  });

  // Historical Photo & Topographical Map on Desk
  const mapProp = createResearchMapProp(mats);
  mapProp.position.set(0.32, 0.9, -0.4);
  mapProp.rotation.y = -0.18;
  root.add(mapProp);

  const photoFrame = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.42), mats.woodDark);
  photoFrame.position.set(0.15, 0.91, -0.82);
  const photoArt = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.34), mats.handArt);
  photoArt.rotation.x = -Math.PI / 2;
  photoArt.position.set(0.15, 0.93, -0.82);
  root.add(photoFrame, photoArt);

  const photoHit = createInvisibleHitbox(0.85, 0.5, 0.85);
  photoHit.position.set(0.24, 1.02, -0.6);
  root.add(photoHit);

  interaction.register({
    id: 'l0_photo_map',
    hitMesh: photoHit,
    anchorWorldPos: new THREE.Vector3(0.24, 1.0, -0.6),
    inspectCamPos: new THREE.Vector3(0.24, 1.55, 0.15),
    inspectLookAt: new THREE.Vector3(0.24, 0.92, -0.6),
    maxDistance: 3.4,
    payload: {
      id: 'l0_photo_map',
      title: 'Foto Arsip & Peta Awal Maros',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Dokumentasi lukisan cap tangan (hand stencil) di dinding batu kapur Leang-Leang.',
      detail:
        'Foto arsip ini memperlihatkan teknik stensil tangan negatif yang dibuat dengan menyemprotkan pigmen oker merah di sekitar telapak tangan pada dinding gua kapur di kawasan Maros-Pangkep, Sulawesi Selatan.',
      visualType: 'hand_stencil',
      actionLabel: 'Pelajari Dokumentasi',
    },
  });

  // Mentor's Locked Archive Cipher Box on Desk (Stage 2 Prologue Puzzle)
  const cipherGroup = new THREE.Group();
  const cipherBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.28), mats.woodDark);
  const cipherTrim = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.3), mats.bronze);
  cipherTrim.position.y = 0.06;
  const cipherLockMat = new THREE.MeshStandardMaterial({
    color: 0xc2543a,
    emissive: 0x8a2e1a,
    emissiveIntensity: 0.6,
    roughness: 0.35,
    metalness: 0.6,
  });
  const cipherLock = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), cipherLockMat);
  cipherLock.position.set(0, 0.095, 0.08);
  cipherLock.userData.disposeMaterial = true;
  cipherGroup.add(cipherBody, cipherTrim, cipherLock);
  cipherGroup.position.set(-0.85, 0.98, -0.72);
  cipherGroup.rotation.y = 0.18;
  root.add(cipherGroup);

  const cipherHit = createInvisibleHitbox(0.55, 0.45, 0.55);
  cipherHit.position.set(-0.85, 1.05, -0.72);
  root.add(cipherHit);

  interaction.register({
    id: 'l0_cipher_box',
    hitMesh: cipherHit,
    anchorWorldPos: new THREE.Vector3(-0.85, 1.02, -0.72),
    inspectCamPos: new THREE.Vector3(-0.85, 1.48, 0.02),
    inspectLookAt: new THREE.Vector3(-0.85, 0.98, -0.72),
    maxDistance: 3.4,
    payload: {
      id: 'l0_cipher_box',
      title: 'Peti Sandi Meja Penelitian',
      category: 'Mekanisme Kuno',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Peti arsip berkunci kode tiga pilar pengetahuan untuk mengambil Surat Izin Lapangan.',
      detail:
        'Peti ini terkunci oleh kombinasi temuan dari Jurnal Penelitian Lama dan Foto Arsip. Verifikasi analisis di Panel Riset [N] lalu pecahkan sandinya.',
      visualType: 'journal',
      actionLabel: 'Buka Mekanisme Sandi',
      puzzleId: 'puzzle_l0_desk_cipher',
      validationTarget: 'puzzle_l0_desk_cipher',
    },
    onTrigger: () => {
      cipherLockMat.color.setHex(0x69b86c);
      cipherLockMat.emissive.setHex(0x3f8f47);
    },
  });

  // Departure Door to Leang-Leang
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.5, 0.28), mats.woodDark);
  doorFrame.position.set(0, 1.25, -4.6);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.3, 0.14), mats.wood);
  doorPanel.position.set(0, 1.18, -4.55);
  const doorKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), mats.bronze);
  doorKnob.position.set(0.45, 1.12, -4.45);
  root.add(doorFrame, doorPanel, doorKnob);

  const doorHit = createInvisibleHitbox(1.5, 2.4, 0.7);
  doorHit.position.set(0, 1.25, -4.45);
  root.add(doorHit);

  interaction.register({
    id: 'l0_depart_door',
    hitMesh: doorHit,
    anchorWorldPos: new THREE.Vector3(0, 1.2, -4.45),
    inspectCamPos: new THREE.Vector3(0, 1.6, -2.8),
    inspectLookAt: new THREE.Vector3(0, 1.35, -4.55),
    maxDistance: 3.5,
    payload: {
      id: 'l0_depart_door',
      title: 'Berangkat ke Taman Prasejarah Leang-Leang',
      category: 'Gerbang',
      classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Semua perlengkapan penelitian telah siap. Perjalanan menuju Kabupaten Maros menanti.',
      detail:
        'Anda mengemas jurnal penelitian lama, analisis awal, dan surat izin lapangan. Klik tombol di bawah untuk menuju Gerbang Taman Prasejarah Leang-Leang (Level 1).',
      visualType: 'gate',
      actionLabel: 'Berangkat ke Leang-Leang',
      validationTarget: 'l0_depart_door',
    },
    onTrigger: () => {
      ctx.onTriggerTransition(
        1,
        'LEVEL 1 — GATE OF LEANG-LEANG',
        'Taman Prasejarah Leang-Leang, Kabupaten Maros, Sulawesi Selatan',
      );
    },
  });

  // Bookshelf props along left wall
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2.2, 2.6), mats.woodDark);
  shelf.position.set(-4.35, 1.1, -1.2);
  shelf.castShadow = true;
  root.add(shelf);

  root.updateMatrixWorld(true);
  const meshObstacles = registerCollisionMeshes(obstacleMeshes);
  const cameraFurnitureMeshes = registerCollisionMeshes([desk, shelf]);
  const collisionWorld = {
    aabbs: [
      { id: 'desk', minX: -1.3, maxX: 1.3, minZ: -1.2, maxZ: 0.2 },
      { id: 'shelf', minX: -4.8, maxX: -3.9, minZ: -2.6, maxZ: 0.2 },
    ],
    cylinders: [],
    meshObstacles,
    bounds: { minX: -4.4, maxX: 4.4, minZ: -4.3, maxZ: 4.3 },
    getGroundHeight: () => 0,
  };

  return {
    levelId: 0,
    root,
    collisionWorld,
    cameraObstacleMeshes: [...meshObstacles, ...cameraFurnitureMeshes],
    caveZones: [],
    titleFocusCenter: new THREE.Vector3(0, 0.9, -0.5),
    update: (_dt: number, _elapsed: number, _playerPos: THREE.Vector3, _state: GameStateData) => {},
    dispose: () => disposeObjectTree(root),
  };
}
