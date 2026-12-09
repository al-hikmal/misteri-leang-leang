import * as THREE from 'three';
import {
  createAncientMechanismAltar,
  createArtifactPedestal,
  createBatteryCellProp,
  createCaveGrottoAlcove,
  createInfoBoard,
  createKarstBoulderGeometry,
  createKarstTower,
  createResearchStationProp,
  createTropicalFernGeometry,
  createTropicalPalm,
  createTropicalTree,
} from '../engine/Environment';
import { getDifficultyConfig, type GameStateData } from '../core/GameState';
import { computeLevel2GroundHeight, registerCollisionMeshes, type AABBCollider, type CylinderCollider } from '../player/Collision';
import { createInvisibleHitbox, disposeObjectTree, type BuiltLevel, type LevelBuildContext } from './LevelTypes';
import { LeangPettaKere } from '../environment/leang-leang/LeangPettaKere';
import { SITE_FACILITIES } from '../environment/leang-leang/SiteLayoutConfig';

export function buildLevel02(ctx: LevelBuildContext): BuiltLevel {
  const root = new THREE.Group();
  const { materials: mats, textures, interaction } = ctx;
  const cylinders: CylinderCollider[] = [];
  const aabbs: AABBCollider[] = [];
  const obstacleMeshes: THREE.Object3D[] = [];
  const meshObstacles: THREE.Object3D[] = [];

  // Extended valley terrain with full PBR normal + roughness maps
  const groundGeo = new THREE.PlaneGeometry(180, 180, 56, 56);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, computeLevel2GroundHeight(posAttr.getX(i), posAttr.getZ(i)));
  }
  groundGeo.computeVertexNormals();

  const groundMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.grassColor,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.grassRoughness,
    roughness: 1.0,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  ground.userData.disposeMaterial = true;
  root.add(ground);

  // Winding limestone expedition footpath
  const trailGeo = new THREE.PlaneGeometry(4.8, 66, 10, 36);
  trailGeo.rotateX(-Math.PI / 2);
  const tPos = trailGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const lx = tPos.getX(i);
    const lz = tPos.getZ(i);
    tPos.setX(i, lx + Math.sin(lz * 0.09) * 3.2);
    tPos.setY(i, computeLevel2GroundHeight(lx + Math.sin(lz * 0.09) * 3.2, lz) + 0.03);
  }
  trailGeo.computeVertexNormals();
  const trailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.trailColor,
    normalMap: textures.trailNormal,
    normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: textures.trailRoughness,
    roughness: 1.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const trail = new THREE.Mesh(trailGeo, trailMat);
  trail.receiveShadow = true;
  trail.userData.disposeMaterial = true;
  root.add(trail);

  // Rice Paddy Water Terrace on the far-west valley flank (west of x = -14.25 so rocky coves remain dry)
  const paddyMat = new THREE.MeshStandardMaterial({
    color: 0x4b7766,
    normalMap: textures.grassNormal,
    normalScale: new THREE.Vector2(0.18, 0.18),
    roughness: 0.12,
    metalness: 0.32,
  });
  const paddy = new THREE.Mesh(new THREE.PlaneGeometry(17.5, 48), paddyMat);
  paddy.rotation.x = -Math.PI / 2;
  paddy.position.set(-23.0, -0.22, 0);
  paddy.userData.disposeMaterial = true;
  root.add(paddy);

  // Karst monoliths & distant cliffs
  const karsts: Array<[number, number, number, number]> = [
    [13, 14, 20, 4.7],
    [16, -2, 24, 5.3],
    [11, -18, 22, 4.9],
    [-14, -22, 21, 5.0],
    [0, -40, 32, 7.0],
    [-26, -34, 25, 5.6],
    [28, -32, 27, 6.1],
  ];
  karsts.forEach(([kx, kz, kh, kr], idx) => {
    const tower = createKarstTower(mats, idx + 41, kh, kr);
    tower.position.set(kx, computeLevel2GroundHeight(kx, kz) - 0.35, kz);
    root.add(tower);
    cylinders.push({ id: `l2_karst_${idx}`, x: kx, z: kz, radius: kr * 0.85 });
    obstacleMeshes.push(tower);
  });

  // Scattered limestone karst boulders
  const boulderGeo = createKarstBoulderGeometry(0);
  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.karstColor,
    normalMap: textures.karstNormal,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.karstRoughness,
    roughness: 1.0,
    metalness: 0.02,
  });
  boulderMat.userData = { dispose: true };
  const boulderCount = 28;
  const boulderMesh = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);
  boulderMesh.castShadow = true;
  boulderMesh.receiveShadow = true;
  boulderMesh.userData.disposeMaterial = true;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  for (let i = 0; i < boulderCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const bz = -22 + i * 1.9;
    const trailCx = Math.sin(bz * 0.09) * 3.2;
    let bx = trailCx + side * (5.2 + ((i * 2.7) % 8.0));
    if (bx > 7.0 && bx < 13.0 && bz > -7.2 && bz < -1.8) {
      bx = 13.4;
    }
    const by = computeLevel2GroundHeight(bx, bz) - 0.05;
    const sc = 0.55 + ((i * 0.31) % 0.9);
    dummy.position.set(bx, by, bz);
    dummy.rotation.set(0.1, i * 1.2, 0);
    dummy.scale.set(sc * 1.1, sc * 0.85, sc);
    dummy.updateMatrix();
    boulderMesh.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.1, 0.1, 0.74 + (i % 4) * 0.05).convertSRGBToLinear();
    boulderMesh.setColorAt(i, tint);
  }
  boulderMesh.instanceMatrix.needsUpdate = true;
  if (boulderMesh.instanceColor) boulderMesh.instanceColor.needsUpdate = true;
  boulderMesh.computeBoundingSphere();
  root.add(boulderMesh);

  // The Pettakere level is an approach valley ending at the authored cave GLB.
  // Keep collision and interaction arrays live because GLTFLoader resolves asynchronously.
  const pettakere = new LeangPettaKere({
    ...SITE_FACILITIES.leangPettaKere,
    position: [0, 0, -31],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  }, (modelObstacles, colliders, playerCollisionMeshes) => {
    root.updateMatrixWorld(true);
    obstacleMeshes.push(...modelObstacles);
    meshObstacles.push(...registerCollisionMeshes(modelObstacles, new Set(pettakere.walkableMeshes)));
    aabbs.push(...colliders);
    for (const panel of pettakere.interactiveObjects) {
      const bounds = new THREE.Box3().setFromObject(panel);
      if (bounds.isEmpty()) continue;
      const name = panel.name.replace(/\.\d{3}$/, '');
      const id = name === 'Panel_Utama_Babirusa'
        ? 'petta_kere_rock_art_babirusa'
        : name === 'Panel_Samping_Cap_Tangan'
          ? 'petta_kere_hand_stencils'
          : 'petta_kere_pigment_panel';
      interaction.register({
        id,
        hitMesh: panel,
        anchorWorldPos: bounds.getCenter(new THREE.Vector3()),
        inspectCamPos: bounds.getCenter(new THREE.Vector3()).add(new THREE.Vector3(0.4, 0.2, 2.2)),
        inspectLookAt: bounds.getCenter(new THREE.Vector3()),
        maxDistance: 5.2,
        payload: {
          id,
          title: name === 'Panel_Utama_Babirusa' ? 'Panel figur babirusa' : name === 'Panel_Samping_Cap_Tangan' ? 'Panel cap tangan' : 'Papan informasi Leang Pettakere',
          category: 'Papan Informasi',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: 'Amati panel seni cadas dari jalur pengunjung dan catat pengamatan tanpa menyentuh permukaan.',
          detail: 'Gunakan konteks gambar, pigmen, dan permukaan batu untuk membedakan hasil pengamatan dari penafsiran.',
          visualType: 'hand_stencil',
          actionLabel: 'Tambahkan Kartu FYI',
        },
      });
    }
    const checkpoint = pettakere.navigationWaypoints[pettakere.navigationWaypoints.length - 1]?.position;
    if (checkpoint) {
      const hit = createInvisibleHitbox(2.4, 2, 2.4);
      hit.position.copy(checkpoint).add(new THREE.Vector3(0, 1, 0));
      root.add(hit);
      interaction.register({
        id: 'l2_pettakere_checkpoint', hitMesh: hit, anchorWorldPos: hit.position.clone(),
        inspectCamPos: hit.position.clone().add(new THREE.Vector3(0, 1, 2.6)), inspectLookAt: hit.position.clone(), maxDistance: 4.5,
        payload: { id: 'l2_pettakere_checkpoint', title: 'Gerbang Lorong Altar', category: 'Mekanisme Kuno', classification: 'Catatan Ekspedisi (Fiksi)', summary: 'Aliran dan gema dari stalaktit menunjukkan jalur aman menuju ruang altar.', detail: 'Setelah obor damar dinyalakan dan gema dikenali, Tari dapat melewati pintu batu.', visualType: 'karst_info', actionLabel: 'Masuki ruang altar' },
        onTrigger: () => {
          const required = ['river_torches', 'river_acoustic', 'toala_vision'];
          const state = ctx.getState();
          const missing = required.some((objective) => !state.completedObjectives.includes(objective));
          if (missing) return;
          ctx.onTriggerTransition(3, 'RUANG ALTAR', 'Temukan Profesor Hadi dan hadapi Kalingga.');
        },
      });
    }
    interaction.retainOnly(['l2_torch_1', 'l2_stalactite_1', 'l2_stalactite_2', 'l2_stalactite_3', 'l2_stalactite_4', 'l2_pettakere_checkpoint']);
    void playerCollisionMeshes;
  }, computeLevel2GroundHeight);
  root.add(pettakere.group);
  obstacleMeshes.push(boulderMesh);

  // Tropical trees & palms
  const torch = new THREE.Group();
  torch.name = 'Obor_Damar';
  const torchStick = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.1, 7), mats.woodDark);
  torchStick.position.y = 0.55;
  const torchIsLit = ctx.getState().litTorchIds.includes('l2_torch_1');
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: torchIsLit ? 0xffe289 : 0xffaa45 }));
  flame.position.y = 1.2;
  const torchLight = new THREE.PointLight(0xffb35c, torchIsLit ? 1.2 : 0, 9, 2);
  torchLight.position.y = 1.2;
  torch.add(torchStick, flame, torchLight);
  torch.position.set(1.8, 0, 18);
  root.add(torch);
  const torchHit = createInvisibleHitbox(1.2, 2, 1.2);
  torchHit.position.set(1.8, 1, 18);
  root.add(torchHit);
  interaction.register({ id: 'l2_torch_1', hitMesh: torchHit, anchorWorldPos: torchHit.position.clone(), inspectCamPos: torchHit.position.clone().add(new THREE.Vector3(0.5, 0.4, 2)), inspectLookAt: torchHit.position.clone(), maxDistance: 3.8, payload: { id: 'l2_torch_1', title: 'Obor Getah Damar', category: 'Perbekalan', classification: 'Catatan Ekspedisi (Fiksi)', summary: 'Obor tradisional menerangi lorong tanpa menguras baterai senter.', detail: 'Nyalakan obor sebelum mengikuti gema sungai bawah tanah.', visualType: 'journal', actionLabel: 'Nyalakan obor' }, onTrigger: () => { flame.material.color.setHex(0xffe289); torchLight.intensity = 1.2; } });

  // Tropical trees & palms
  const trees: Array<[number, number, number]> = [
    [-7.5, 18, 1.1],
    [7.2, 8, 1.15],
    [-8.2, -4, 1.0],
    [8.0, -11, 1.2],
  ];
  trees.forEach(([tx, tz, sc], idx) => {
    const tree = createTropicalTree(mats, sc, idx + 15);
    tree.position.set(tx, computeLevel2GroundHeight(tx, tz), tz);
    root.add(tree);
    cylinders.push({ id: `l2_tree_${idx}`, x: tx, z: tz, radius: 0.45 * sc });
  });

  const palms: Array<[number, number, number]> = [
    [-5.8, 12, 1.05],
    [6.4, 21, 1.12],
    [6.8, -2, 1.0],
    [-6.5, -14, 1.15],
  ];
  palms.forEach(([px, pz, sc], idx) => {
    const palm = createTropicalPalm(mats, sc, idx + 9);
    palm.position.set(px, computeLevel2GroundHeight(px, pz), pz);
    root.add(palm);
    cylinders.push({ id: `l2_palm_${idx}`, x: px, z: pz, radius: 0.34 * sc });
  });

  // Instanced Tropical Fern undergrowth
  const fernCount = 72;
  const fernGeo = createTropicalFernGeometry();
  const fernMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  fernMat.userData = { dispose: true };
  const fernMesh = new THREE.InstancedMesh(fernGeo, fernMat, fernCount);
  fernMesh.receiveShadow = true;
  fernMesh.userData.disposeMaterial = true;

  for (let i = 0; i < fernCount; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const fz = -20 + ((i * 4.3) % 48);
    const trailCx = Math.sin(fz * 0.09) * 3.2;
    let fx = trailCx + side * (3.1 + ((i * 2.1) % 6.0));
    if (fx > 7.0 && fx < 13.0 && fz > -7.2 && fz < -1.8) {
      fx = 13.4;
    }
    const fy = computeLevel2GroundHeight(fx, fz);
    const sc = 0.75 + ((i * 0.27) % 0.75);
    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    fernMesh.setMatrixAt(i, dummy.matrix);
    tint.setHSL(0.26 + ((i % 5) - 2) * 0.015, 0.58, 0.25 + (i % 4) * 0.04).convertSRGBToLinear();
    fernMesh.setColorAt(i, tint);
  }
  fernMesh.instanceMatrix.needsUpdate = true;
  if (fernMesh.instanceColor) fernMesh.instanceColor.needsUpdate = true;
  fernMesh.computeBoundingSphere();
  root.add(fernMesh);

  // Drifting low karst valley mist
  const mistGeo = new THREE.PlaneGeometry(24, 7.5);
  const mistPlanes: Array<{ mesh: THREE.Mesh; baseX: number; phase: number }> = [];
  [
    [0, 5.2, -34],
    [-20, 4.4, -24],
    [22, 4.8, -20],
  ].forEach(([mx, my, mz], idx) => {
    const m = new THREE.Mesh(mistGeo, mats.mist);
    m.position.set(mx, my, mz);
    root.add(m);
    mistPlanes.push({ mesh: m, baseX: mx, phase: idx * 1.7 });
  });

  // Objective Beacon Rings (visible on Explorer & Hard, hidden on Nightmare & Hardcore)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xe6b85c,
    emissive: 0xc98c2c,
    emissiveIntensity: 0.75,
    roughness: 0.3,
    metalness: 0.5,
  });
  const stationBeacons: Array<{ id: string; mesh: THREE.Mesh; baseY: number }> = [];
  const addBeacon = (id: string, x: number, y: number, z: number) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 20), beaconMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z);
    ring.userData.disposeMaterial = true;
    root.add(ring);
    stationBeacons.push({ id, mesh: ring, baseY: y });
  };

  // --- 5 RESEARCH STATIONS ACROSS LEVEL 2 VALLEY ---
  // Station 1: Lembah Karst & Sawah Maros
  const markerBoard = createInfoBoard(mats, false);
  const mx1 = 2.8;
  const mz1 = 10;
  const my1 = computeLevel2GroundHeight(mx1, mz1);
  markerBoard.position.set(mx1, my1, mz1);
  markerBoard.rotation.y = -0.65;
  root.add(markerBoard);
  cylinders.push({ id: 'l2_marker_1', x: mx1, z: mz1, radius: 0.9 });
  addBeacon('l2_station_1', mx1, my1 + 2.25, mz1);

  const hit1 = createInvisibleHitbox(1.75, 2.0, 0.85);
  hit1.position.set(mx1, my1 + 1.15, mz1);
  hit1.rotation.y = -0.65;
  root.add(hit1);
  interaction.register({
    id: 'l2_station_1',
    hitMesh: hit1,
    anchorWorldPos: new THREE.Vector3(mx1, my1 + 1.35, mz1),
    inspectCamPos: new THREE.Vector3(mx1 - 1.4, my1 + 1.5, mz1 + 1.6),
    inspectLookAt: new THREE.Vector3(mx1, my1 + 1.4, mz1),
    maxDistance: 4.5,
    payload: {
      id: 'l2_station_1',
      title: 'Titik Penelitian I — Lembah Karst & Sawah Maros',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Hubungan menara karst kapur, sumber air alami, dan lahan persawahan di Maros.',
      detail:
        'Kawasan karst Maros-Pangkep merupakan salah satu bentang alam karst menara terbesar di dunia. Gua-gua alami di tebing kapur menyediakan perlindungan, sedangkan lembah subur di bawahnya menopang kehidupan sejak masa prasejarah.',
      visualType: 'karst_info',
      actionLabel: 'Kumpulkan Data Titik I',
    },
  });

  // Station 2: Ekologi Mata Air & Vegetasi (beside paddy terrace)
  const st2X = -5.8;
  const st2Z = 2.5;
  const st2Y = computeLevel2GroundHeight(st2X, st2Z);
  const st2Prop = createResearchStationProp(mats, 'ecology');
  st2Prop.position.set(st2X, st2Y, st2Z);
  root.add(st2Prop);
  cylinders.push({ id: 'l2_st2_col', x: st2X, z: st2Z, radius: 0.72 });
  addBeacon('l2_station_2', st2X, st2Y + 1.85, st2Z);

  const hit2 = createInvisibleHitbox(1.4, 1.8, 1.4);
  hit2.position.set(st2X, st2Y + 1.0, st2Z);
  root.add(hit2);
  interaction.register({
    id: 'l2_station_2',
    hitMesh: hit2,
    anchorWorldPos: new THREE.Vector3(st2X, st2Y + 1.2, st2Z),
    inspectCamPos: new THREE.Vector3(st2X + 1.8, st2Y + 1.65, st2Z + 1.5),
    inspectLookAt: new THREE.Vector3(st2X, st2Y + 1.15, st2Z),
    maxDistance: 4.5,
    payload: {
      id: 'l2_station_2',
      title: 'Titik Penelitian II — Hidrologi & Vegetasi Karst',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Peran vegetasi tropis dan mata air bawah tanah dalam menjaga kelembapan lembah.',
      detail:
        'Akar pohon banir, palem aren, dan pakis hutan menahan erosi kaki tebing serta menjaga aliran mata air karst yang mengairi area persawahan di sebelah barat jalur.',
      visualType: 'flora',
      actionLabel: 'Kumpulkan Sampel Ekologi',
    },
  });

  // Station 3: Walk-in Dark Cave Ochre Grotto (REQUIRES FLASHLIGHT ON!)
  const st3X = 9.8;
  const st3Z = -4.5;
  const st3Y = computeLevel2GroundHeight(st3X, st3Z);
  const st3Prop = createCaveGrottoAlcove(mats);
  st3Prop.position.set(st3X, st3Y, st3Z);
  st3Prop.rotation.y = -Math.PI * 0.5;
  root.add(st3Prop);
  obstacleMeshes.push(st3Prop);
  cylinders.push(
    { id: 'l2_cave_back', x: 11.55, z: -4.5, radius: 1.05 },
    { id: 'l2_cave_north', x: 10.1, z: -6.35, radius: 0.9 },
    { id: 'l2_cave_south', x: 10.1, z: -2.65, radius: 0.9 },
  );
  addBeacon('l2_station_3', st3X - 1.9, st3Y + 3.25, st3Z);

  const hit3 = createInvisibleHitbox(1.6, 2.0, 1.8);
  hit3.position.set(10.65, st3Y + 1.25, st3Z);
  root.add(hit3);
  interaction.register({
    id: 'l2_station_3',
    hitMesh: hit3,
    anchorWorldPos: new THREE.Vector3(10.8, st3Y + 1.3, st3Z),
    inspectCamPos: new THREE.Vector3(7.9, st3Y + 1.5, st3Z),
    inspectLookAt: new THREE.Vector3(11.0, st3Y + 1.35, st3Z),
    maxDistance: 4.8,
    payload: {
      id: 'l2_station_3',
      title: 'Titik Penelitian III — Ceruk Gua Oker Lembah',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Sisa pigmen oker di dalam ceruk gua gelap (membutuhkan Senter [F] aktif).',
      detail:
        'Terlindung dari terpaan hujan dan sinar matahari langsung, pigmen oksida besi di dalam ceruk gua ini terikat lapisan kalsit alami sehingga bertahan melintasi milenia.',
      visualType: 'hand_stencil',
      actionLabel: 'Pindai Pigmen Ceruk Gua',
      requiresFlashlight: true,
    },
  });

  // Station 4: Relief Fauna Endemik Sulawesi
  const st4X = -7.6;
  const st4Z = -12.5;
  const st4Y = computeLevel2GroundHeight(st4X, st4Z);
  const st4Prop = createResearchStationProp(mats, 'fauna');
  st4Prop.position.set(st4X, st4Y, st4Z);
  st4Prop.rotation.y = 0.65;
  root.add(st4Prop);
  cylinders.push({ id: 'l2_st4_col', x: st4X, z: st4Z, radius: 0.72 });
  addBeacon('l2_station_4', st4X, st4Y + 1.95, st4Z);

  const hit4 = createInvisibleHitbox(1.5, 1.9, 1.5);
  hit4.position.set(st4X, st4Y + 1.05, st4Z);
  root.add(hit4);
  interaction.register({
    id: 'l2_station_4',
    hitMesh: hit4,
    anchorWorldPos: new THREE.Vector3(st4X, st4Y + 1.25, st4Z),
    inspectCamPos: new THREE.Vector3(st4X + 1.6, st4Y + 1.65, st4Z + 1.7),
    inspectLookAt: new THREE.Vector3(st4X, st4Y + 1.3, st4Z),
    maxDistance: 4.5,
    payload: {
      id: 'l2_station_4',
      title: 'Titik Penelitian IV — Relief Fauna Endemik Sulawesi',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Dokumentasi fauna purba khas Sulawesi seperti babirusa dan anoa.',
      detail:
        'Penggambaran babirusa pada seni cadas Leang-Leang mencerminkan kedekatan kehidupan manusia prasejarah Sulawesi dengan satwa endemik hutan karst.',
      visualType: 'hand_stencil',
      actionLabel: 'Kumpulkan Data Fauna',
    },
  });

  // Station 5: Stratigrafi Batu Gamping
  const st5X = 6.6;
  const st5Z = -15.8;
  const st5Y = computeLevel2GroundHeight(st5X, st5Z);
  const st5Prop = createResearchStationProp(mats, 'geology');
  st5Prop.position.set(st5X, st5Y, st5Z);
  root.add(st5Prop);
  cylinders.push({ id: 'l2_st5_col', x: st5X, z: st5Z, radius: 0.72 });
  addBeacon('l2_station_5', st5X, st5Y + 1.9, st5Z);

  const hit5 = createInvisibleHitbox(1.5, 1.9, 1.5);
  hit5.position.set(st5X, st5Y + 1.05, st5Z);
  root.add(hit5);
  interaction.register({
    id: 'l2_station_5',
    hitMesh: hit5,
    anchorWorldPos: new THREE.Vector3(st5X, st5Y + 1.25, st5Z),
    inspectCamPos: new THREE.Vector3(st5X - 1.7, st5Y + 1.65, st5Z + 1.6),
    inspectLookAt: new THREE.Vector3(st5X, st5Y + 1.25, st5Z),
    maxDistance: 4.5,
    payload: {
      id: 'l2_station_5',
      title: 'Titik Penelitian V — Stratigrafi Batu Gamping',
      category: 'Benda Penelitian',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Sampel inti batu kapur (CaCO3) hasil proses karstifikasi jutaan tahun.',
      detail:
        'Pelarutan kimiawi batuan karbonat oleh air hujan yang sedikit asam membentuk menara kapur terjal serta jaringan gua yang kelak dihuni manusia prasejarah.',
      visualType: 'karst_info',
      actionLabel: 'Kumpulkan Sampel Geologi',
    },
  });

  // Spare Battery Pickup Crate at (4.2, 0, -5.5) (hidden on Hardcore)
  const crateY = computeLevel2GroundHeight(4.2, -5.5);
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.65), mats.woodDark);
  crate.position.set(4.2, crateY + 0.21, -5.5);
  crate.castShadow = true;
  root.add(crate);
  cylinders.push({ id: 'l2_crate_col', x: 4.2, z: -5.5, radius: 0.55 });

  const batProp = createBatteryCellProp(mats);
  batProp.position.set(4.2, crateY + 0.44, -5.5);
  root.add(batProp);

  const showBattery =
    ctx.getState().currentDifficulty !== 'hardcore' &&
    !ctx.getState().collectedResearchItems.includes('l2_battery_1');
  batProp.visible = showBattery;

  if (showBattery) {
    const batHit = createInvisibleHitbox(1.1, 1.2, 1.1);
    batHit.position.set(4.2, crateY + 0.65, -5.5);
    root.add(batHit);
    interaction.register({
      id: 'l2_battery_1',
      hitMesh: batHit,
      anchorWorldPos: new THREE.Vector3(4.2, crateY + 0.6, -5.5),
      inspectCamPos: new THREE.Vector3(3.0, crateY + 1.4, -4.5),
      inspectLookAt: new THREE.Vector3(4.2, crateY + 0.55, -5.5),
      maxDistance: 3.8,
      payload: {
        id: 'l2_battery_1',
        title: 'Sel Baterai Cadangan Lembah',
        category: 'Perbekalan',
        classification: 'Catatan Ekspedisi (Fiksi)',
        summary: 'Sel daya cadangan yang ditinggalkan tim survei sebelumnya.',
        detail:
          'Menambahkan 1 sel baterai ke tas Anda. Gunakan tombol R untuk mengisi ulang senter sebelum memeriksa ceruk gua gelap.',
        visualType: 'karst_info',
        actionLabel: 'Ambil Sel Baterai (+1)',
      },
      onTrigger: () => {
        batProp.visible = false;
        interaction.unregister('l2_battery_1');
      },
    });
  }

  // Collectible Artifact Pedestal: Maros Point (East Karst Outcrop)
  const mpX = 9.0;
  const mpZ = -12.2;
  const mpY = computeLevel2GroundHeight(mpX, mpZ);
  const mpPed = createArtifactPedestal(mats, 'maros_point');
  mpPed.group.position.set(mpX, mpY, mpZ);
  root.add(mpPed.group);
  cylinders.push({ id: 'l2_mp_col', x: mpX, z: mpZ, radius: 0.65 });
  const mpHit = createInvisibleHitbox(1.3, 1.8, 1.3);
  mpHit.position.set(mpX, mpY + 1.0, mpZ);
  root.add(mpHit);
  interaction.register({
    id: 'l2_artifact_maros_point',
    hitMesh: mpHit,
    anchorWorldPos: new THREE.Vector3(mpX, mpY + 1.35, mpZ),
    inspectCamPos: new THREE.Vector3(mpX - 1.4, mpY + 1.65, mpZ + 1.4),
    inspectLookAt: new THREE.Vector3(mpX, mpY + 1.32, mpZ),
    maxDistance: 4.2,
    payload: {
      id: 'l2_artifact_maros_point',
      title: 'Artefak: Mata Panah Bergerigi Maros (Maros Point)',
      category: 'Artefak Analisis',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Alat serpih rijang mikrolitik bergerigi khas budaya Toalean Sulawesi Selatan.',
      detail:
        'Catat artefak ini ke tas penelitian lalu selesaikan identifikasi material, era, dan statusnya di tab Analisis Artefak [N] untuk dimasukkan ke Museum Digital.',
      visualType: 'karst_info',
      actionLabel: 'Dokumentasikan Artefak Maros Point',
    },
  });

  // Hidden Route West of Valley Ridge: Shaded Mossy Cleft + Fauna Relief Relic
  const hrX = -11.4;
  const hrZ = -7.2;
  const hrY = computeLevel2GroundHeight(hrX, hrZ);
  const hrAlcove = createCaveGrottoAlcove(mats);
  hrAlcove.position.set(hrX, hrY, hrZ);
  hrAlcove.rotation.y = Math.PI * 0.45;
  hrAlcove.scale.setScalar(0.88);
  root.add(hrAlcove);
  obstacleMeshes.push(hrAlcove);
  cylinders.push({ id: 'l2_hr_back', x: hrX - 1.6, z: hrZ, radius: 1.0 });

  const hrPed = createArtifactPedestal(mats, 'fauna_relief');
  hrPed.group.position.set(hrX - 0.3, hrY + 0.08, hrZ);
  root.add(hrPed.group);
  cylinders.push({ id: 'l2_hr_ped_col', x: hrX - 0.3, z: hrZ, radius: 0.65 });
  const hrHit = createInvisibleHitbox(1.5, 1.9, 1.5);
  hrHit.position.set(hrX - 0.3, hrY + 1.1, hrZ);
  root.add(hrHit);
  interaction.register({
    id: 'l2_hidden_relic',
    hitMesh: hrHit,
    anchorWorldPos: new THREE.Vector3(hrX - 0.3, hrY + 1.3, hrZ),
    inspectCamPos: new THREE.Vector3(hrX + 1.9, hrY + 1.5, hrZ + 0.4),
    inspectLookAt: new THREE.Vector3(hrX - 0.3, hrY + 1.3, hrZ),
    maxDistance: 4.5,
    payload: {
      id: 'l2_hidden_relic',
      title: 'Jalur Rahasia Barat: Fragmen Relief Fauna Sulawesi',
      category: 'Jalur Rahasia',
      classification: 'Fakta Arkeologi Terverifikasi',
      summary: 'Celah mata air tersembunyi yang menyingkap guguran batu berpigmen fauna (memerlukan Senter [F]).',
      detail:
        'Terlindung di balik punggungan karst barat, ceruk kecil ini melestarikan fragmen relief satwa endemik serta mencatat rute tersembunyi ekspedisi.',
      visualType: 'hand_stencil',
      actionLabel: 'Buka Jalur Rahasia & Catat Artefak',
      requiresFlashlight: true,
    },
  });

  // North Expedition Monument — Progressive Synthesis Puzzle for Kepingan JEJAK
  const monZ = -22.5;
  const monX = Math.sin(monZ * 0.09) * 3.2;
  const monY = computeLevel2GroundHeight(monX, monZ);
  const monument = createAncientMechanismAltar(mats);
  monument.group.position.set(monX, monY, monZ);
  monument.group.scale.setScalar(1.2);
  root.add(monument.group);
  cylinders.push({ id: 'l2_monument_col', x: monX, z: monZ, radius: 1.05 });

  const monHit = createInvisibleHitbox(1.9, 2.2, 1.9);
  monHit.position.set(monX, monY + 1.2, monZ);
  root.add(monHit);
  const acousticNotes: Array<{ note: string; offset: [number, number, number] }> = [
    { note: 'drop', offset: [-1.8, 0, 0] }, { note: 'low', offset: [-0.6, 0, 0] },
    { note: 'high', offset: [0.6, 0, 0] }, { note: 'low', offset: [1.8, 0, 0] },
  ];
  acousticNotes.forEach(({ note, offset }, index) => {
    const stalactite = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.45, 7), mats.stonePedestal);
    stalactite.rotation.x = Math.PI;
    stalactite.position.set(monX + offset[0], monY + 3.25, monZ + offset[2]);
    stalactite.castShadow = true;
    root.add(stalactite);
    const hit = createInvisibleHitbox(0.8, 1, 0.8);
    hit.position.set(stalactite.position.x, monY + 2.25, stalactite.position.z);
    root.add(hit);
    const id = `l2_stalactite_${index + 1}`;
    interaction.register({ id, hitMesh: hit, anchorWorldPos: hit.position.clone(), inspectCamPos: hit.position.clone().add(new THREE.Vector3(0.4, 0.5, 1.8)), inspectLookAt: hit.position.clone(), maxDistance: 3.5, payload: { id, title: `Stalaktit bernada ${index + 1}`, category: 'Mekanisme Kuno', classification: 'Catatan Ekspedisi (Fiksi)', summary: 'Bentuk dan tetesan air memberi nada yang berbeda.', detail: 'Ketuk dalam pola gema yang Tari dengar di aliran sungai.', visualType: 'journal', actionLabel: 'Ketuk stalaktit' } });
  });

  root.updateMatrixWorld(true);
  meshObstacles.push(...registerCollisionMeshes(obstacleMeshes));

  return {
    levelId: 2,
    root,
    collisionWorld: {
      aabbs,
      cylinders,
      meshObstacles,
      walkableMeshes: pettakere.walkableMeshes,
      bounds: { minX: -24, maxX: 24, minZ: -38, maxZ: 30 },
      getGroundHeight: computeLevel2GroundHeight,
    },
    cameraObstacleMeshes: meshObstacles,
    caveZones: [
      { id: 'l2_pettakere_approach', x: 0, z: -31, innerRadius: 3.5, outerRadius: 10 },
      { id: 'l2_west_hidden_cleft', x: -11.4, z: -7.2, innerRadius: 2.2, outerRadius: 5.5 },
    ],
    titleFocusCenter: new THREE.Vector3(0, 1.5, 4),
    update: (_dt: number, elapsed: number, _playerPos: THREE.Vector3, state: GameStateData) => {
      for (const mp of mistPlanes) {
        mp.mesh.position.x = mp.baseX + Math.sin(elapsed * 0.16 + mp.phase) * 3.5;
      }

      const showMarkers = getDifficultyConfig(state.currentDifficulty).showObjectiveMarkers;
      for (const sb of stationBeacons) {
        const done = state.collectedResearchItems.includes(sb.id);
        sb.mesh.visible = showMarkers && !done;
        if (sb.mesh.visible) {
          sb.mesh.position.y = sb.baseY + Math.sin(elapsed * 2.5) * 0.06;
          sb.mesh.rotation.z = elapsed * 0.8;
        }
      }

      if (state.solvedPuzzleIds.includes('puzzle_l2_karst_synthesis')) {
        monument.sealCoreMat.color.setHex(0x69b86c);
        monument.sealCoreMat.emissive.setHex(0x3f8f47);
      } else {
        monument.dialRing.rotation.z = elapsed * 0.45;
      }
    },
    dispose: () => {
      root.remove(pettakere.group);
      pettakere.dispose();
      disposeObjectTree(root);
    },
  };
}
