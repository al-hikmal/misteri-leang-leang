import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { GameStateData } from '../core/GameState';
import { createInvisibleHitbox, disposeObjectTree, type BuiltLevel, type LevelBuildContext } from './LevelTypes';
import { registerCollisionMeshes } from '../player/Collision';
import { addNpcsForLevel } from '../systems/NPCManager';
import { BUILDING_CONFIG } from '../environment/leang-leang/BuildingConfig';

const CAMP_MODEL_URL = '/models/BangunanDepan.glb';
const WALKABLE_NODES = new Set([
  'Lantai_Papan_Interior',
  'Lantai_Papan_Utama',
  'Tangga_Depan_Anak_01',
  'Tangga_Depan_Anak_02',
  'Tangga_Depan_Anak_03',
  'Tangga_Depan_Anak_04',
  'Tangga_Depan_Anak_05',
  'Tangga_Depan_Anak_06',
  'Tangga_Depan_Anak_07',
]);

export function buildLevel00(ctx: LevelBuildContext): BuiltLevel {
  const root = new THREE.Group();
  root.name = 'ResearchCamp_BangunanDepan';
  root.rotation.y = BUILDING_CONFIG.rotationY;
  root.position.y = BUILDING_CONFIG.elevationY;
  root.scale.setScalar(BUILDING_CONFIG.scale);
  const { interaction } = ctx;
  const obstacleMeshes: THREE.Object3D[] = [];
  const cameraObstacleMeshes: THREE.Object3D[] = [];
  const walkableMeshes: THREE.Mesh[] = [];
  let disposed = false;
  let loadedModel: THREE.Group | null = null;
  const structuralSupportNodes: THREE.Mesh[] = [];

  // The GLB contains the authored Daeng Baco character, so only create his
  // interaction anchor here; the NPC manager's placeholder body is omitted.
  addNpcsForLevel(0, root, interaction, { visualsHandledByModel: new Set(['dr_ratna']) });

  const registerModelItem = (
    id: string,
    name: string,
    position: THREE.Vector3,
    size: THREE.Vector3,
    payload: {
      title: string;
      category: 'Jurnal' | 'Benda Penelitian';
      classification: 'Catatan Ekspedisi (Fiksi)' | 'Fakta Arkeologi Terverifikasi';
      summary: string;
      detail: string;
      visualType: 'journal' | 'photo';
      actionLabel: string;
    },
  ) => {
    const hit = createInvisibleHitbox(size.x, size.y, size.z);
    hit.name = `Interaction_${name}`;
    hit.position.copy(position);
    root.add(hit);
    interaction.register({
      id,
      hitMesh: hit,
      anchorWorldPos: position.clone(),
      inspectCamPos: position.clone().add(new THREE.Vector3(0.25, 0.62, 0.95)),
      inspectLookAt: position.clone(),
      maxDistance: 3.4,
      payload: { id, ...payload },
    });
  };

  // Position the interactables on the meshes authored into BangunanDepan.glb.
  // These hitboxes use authored model-local coordinates and inherit the same
  // root rotation, elevation, and scale as their GLB items.
  registerModelItem('l0_journal', 'Prop_JurnalPenelitian', new THREE.Vector3(-0.78, 2.15, -0.26), new THREE.Vector3(0.5, 0.18, 0.48), {
    title: 'Jurnal Penelitian Lama (1987)', category: 'Jurnal', classification: 'Catatan Ekspedisi (Fiksi)',
    summary: 'Catatan mentor yang menyebut adanya pesan pelestarian di balik situs karst Maros.',
    detail: 'Di halaman terakhir jurnal lusuh ini tertulis: "Empat kepingan pengetahuan—Jejak, Kehidupan, Keterampilan, dan Amanah—tersebar dari Gerbang Leang-Leang hingga ruang terdalam. Bukan emas yang ditinggalkan leluhur, melainkan kesadaran untuk menjaga warisan."',
    visualType: 'journal', actionLabel: 'Catat ke Jurnal',
  });
  registerModelItem('l0_compass', 'Prop_KompasProfHadi', new THREE.Vector3(0.25, 2.16, -0.07), new THREE.Vector3(0.28, 0.16, 0.28), {
    title: 'Kompas tua Profesor Hadi', category: 'Benda Penelitian', classification: 'Catatan Ekspedisi (Fiksi)',
    summary: 'Kompas berhenti dekat arah ceruk Pettae.', detail: 'Catat arah kompas ini untuk memeriksa kembali rute ekspedisi.', visualType: 'photo', actionLabel: 'Catat petunjuk',
  });
  registerModelItem('l0_photo_map', 'Prop_FotoArsip_Prop_PetaAwalMaros', new THREE.Vector3(-0.22, 2.11, -0.45), new THREE.Vector3(0.62, 0.16, 0.58), {
    title: 'Foto Arsip & Peta Awal Maros', category: 'Benda Penelitian', classification: 'Fakta Arkeologi Terverifikasi',
    summary: 'Dokumentasi lukisan cap tangan (hand stencil) di dinding batu kapur Leang-Leang.',
    detail: 'Foto arsip ini memperlihatkan teknik stensil tangan negatif yang dibuat dengan menyemprotkan pigmen oker merah di sekitar telapak tangan pada dinding gua kapur di kawasan Maros-Pangkep, Sulawesi Selatan.',
    visualType: 'photo', actionLabel: 'Pelajari Dokumentasi',
  });
  registerModelItem('l0_uv_flashlight', 'Prop_SenterUV', new THREE.Vector3(0.97, 2.12, -0.03), new THREE.Vector3(0.46, 0.16, 0.2), {
    title: 'Senter UV lapangan', category: 'Benda Penelitian', classification: 'Catatan Ekspedisi (Fiksi)',
    summary: 'Senter UV menyingkap pigmen dan simbol yang tidak tampak dalam cahaya biasa.', detail: 'Gunakan cahaya UV saat memeriksa pigmen dan simbol di dalam situs.', visualType: 'photo', actionLabel: 'Catat petunjuk',
  });
  registerModelItem('l0_red_hand_note', 'Prop_CatatanCapTanganMerah', new THREE.Vector3(0.8, 2.1, -0.46), new THREE.Vector3(0.32, 0.12, 0.3), {
    title: 'Catatan Cap Tangan Merah', category: 'Benda Penelitian', classification: 'Catatan Ekspedisi (Fiksi)',
    summary: 'Catatan Profesor Hadi menghubungkan cap tangan merah dengan jejak menuju bagian dalam Leang Pettae.', detail: 'Periksa hubungan catatan ini dengan foto arsip dan peta lapangan.', visualType: 'journal', actionLabel: 'Catat petunjuk',
  });

  // The GLB has research specimens but no cipher box; retain the existing
  // story interactable as a small prop on the authored desk.
  const cipherMaterial = new THREE.MeshStandardMaterial({ color: 0x653b29, roughness: 0.72 });
  const cipherBox = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.3), cipherMaterial);
  cipherBox.name = 'CampCipherBox';
  cipherBox.position.set(-1.0, 2.12, -0.82);
  cipherBox.castShadow = true;
  cipherBox.userData.disposeMaterial = true;
  root.add(cipherBox);
  const cipherHit = createInvisibleHitbox(0.5, 0.4, 0.45);
  cipherHit.position.set(-1.0, 2.18, -0.82);
  root.add(cipherHit);
  interaction.register({
    id: 'l0_cipher_box', hitMesh: cipherHit, anchorWorldPos: cipherHit.position.clone(),
    inspectCamPos: cipherHit.position.clone().add(new THREE.Vector3(0, 0.6, 0.9)),
    inspectLookAt: cipherHit.position.clone(), maxDistance: 3.4,
    payload: {
      id: 'l0_cipher_box', title: 'Kotak Arsip Lapangan', category: 'Jurnal', classification: 'Catatan Ekspedisi (Fiksi)',
      summary: 'Kotak catatan menyimpan perlengkapan dokumentasi yang dibawa dalam ekspedisi.',
      detail: 'Jurnal dan foto arsip memberi konteks awal untuk membedakan pengamatan dari hipotesis.',
      visualType: 'journal', actionLabel: 'Periksa arsip',
    },
  });

  // Keep the original departure interaction on the authored entry porch.
  const doorHit = createInvisibleHitbox(1.8, 2.3, 0.75);
  doorHit.name = 'Interaction_CampDepartureDoor';
  doorHit.position.set(0, 2.4, 5.1);
  root.add(doorHit);
  interaction.register({
    id: 'l0_depart_door', hitMesh: doorHit,
    anchorWorldPos: new THREE.Vector3(0, 2.4, 5.1),
    inspectCamPos: new THREE.Vector3(0, 2.85, 3.0), inspectLookAt: new THREE.Vector3(0, 2.5, 5.1), maxDistance: 3.5,
    payload: {
      id: 'l0_depart_door', title: 'Berangkat ke Taman Prasejarah Leang-Leang', category: 'Gerbang',
      classification: 'Catatan Ekspedisi (Fiksi)', summary: 'Semua perlengkapan penelitian telah siap. Perjalanan menuju Kabupaten Maros menanti.',
      detail: 'Semua perlengkapan penelitian telah siap. Perjalanan menuju Taman Prasejarah Leang-Leang menanti.', visualType: 'gate', actionLabel: 'Berangkat ke Leang-Leang',
    },
    onTrigger: () => ctx.onTriggerTransition(1, 'LEVEL 1 — TAMAN BATU LEANG-LEANG', 'Mulai dari gerbang dan kenali fasilitas serta lanskap luar taman.'),
  });

  const modelReady = new GLTFLoader().loadAsync(CAMP_MODEL_URL).then((gltf) => {
    const model = gltf.scene;
    if (disposed) {
      disposeModelResources(model);
      return;
    }
    loadedModel = model;
    model.name = 'BangunanDepan_GLTF';
    model.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        const pbr = material as THREE.MeshStandardMaterial;
        if (pbr.map) pbr.map.colorSpace = THREE.SRGBColorSpace;
        if (pbr.emissiveMap) pbr.emissiveMap.colorSpace = THREE.SRGBColorSpace;
        applyArchitecturalBaseMap(pbr, BUILDING_CONFIG.textureQuality);
        material.needsUpdate = true;
      }
      const meshName = mesh.name.replace(/\.\d{3}$/, '');
      if (/^Tiang_Kolong_\d+/.test(meshName)) structuralSupportNodes.push(mesh);
      if (WALKABLE_NODES.has(meshName)) {
        mesh.userData.walkableSurface = true;
        walkableMeshes.push(mesh);
      }
    });
    root.add(model);
    root.updateMatrixWorld(true);
    const accessStep = addRaisedSupportsAndGroundStep(root, structuralSupportNodes);
    if (accessStep) walkableMeshes.push(accessStep);
    root.updateMatrixWorld(true);
    for (const surface of walkableMeshes) {
      surface.updateWorldMatrix(true, false);
      surface.geometry.computeBoundingBox();
      surface.userData.collisionBounds = new THREE.Box3().setFromObject(surface);
    }
    obstacleMeshes.push(...registerCollisionMeshes([root]));
    cameraObstacleMeshes.push(...obstacleMeshes);
  }).catch((error: unknown) => {
    console.error(`Gagal memuat model tenda/pos Daeng Baco (${CAMP_MODEL_URL}).`, error);
  });

  const collisionWorld = {
    aabbs: [],
    cylinders: [],
    meshObstacles: obstacleMeshes,
    walkableMeshes,
    bounds: { minX: -9, maxX: 8, minZ: -9, maxZ: 10 },
    getGroundHeight: () => 0,
  };

  return {
    levelId: 0,
    root,
    collisionWorld,
    cameraObstacleMeshes,
    caveZones: [],
    titleFocusCenter: new THREE.Vector3(0, 0.9, 0),
    update: (_dt: number, _elapsed: number, _playerPos: THREE.Vector3, _state: GameStateData) => {},
    dispose: () => {
      disposed = true;
      void modelReady;
      if (loadedModel) disposeModelResources(loadedModel);
      loadedModel = null;
      disposeObjectTree(root);
    },
  };
}

function disposeModelResources(scene: THREE.Object3D): void {
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const geometries = new Set<THREE.BufferGeometry>();
  scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const material of (Array.isArray(mesh.material) ? mesh.material : [mesh.material])) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if ((value as THREE.Texture | undefined)?.isTexture) textures.add(value as THREE.Texture);
      }
    }
  });
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => material.dispose());
  geometries.forEach((geometry) => geometry.dispose());
}

function applyArchitecturalBaseMap(material: THREE.MeshStandardMaterial, size: number): void {
  if (material.map) return;
  const name = material.name.toLowerCase();
  const family = name.includes('roof') || name.includes('shingle')
    ? 'roof'
    : name.includes('stone') || name.includes('karst') || name.includes('batu')
      ? 'stone'
      : name.includes('plaster') || name.includes('wall') || name.includes('dinding')
        ? 'plaster'
        : name.includes('timber') || name.includes('wood') || name.includes('kayu') || name.includes('floor') || name.includes('lantai') || name.includes('rotan')
          ? (name.includes('floor') || name.includes('lantai') ? 'floor' : 'wood')
          : null;
  if (!family) return;

  const colors: Record<typeof family, [number, number, number]> = {
    wood: [126, 78, 43],
    floor: [139, 91, 53],
    roof: [139, 64, 43],
    stone: [157, 148, 130],
    plaster: [195, 183, 160],
  };
  const base = colors[family];
  const bytes = new Uint8Array(size * size * 4);
  const wrap01 = (value: number) => value - Math.floor(value);
  const periodicNoise = (x: number, y: number) => {
    const u = (x % size) / size * Math.PI * 2;
    const v = (y % size) / size * Math.PI * 2;
    const value = Math.sin(Math.sin(u) * 127.1 + Math.cos(v) * 311.7) * 43758.5453;
    return wrap01(value);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const noise = (periodicNoise(x + size, y + size) - 0.5) * (family === 'plaster' ? 17 : 13);
      let detail = 0;
      if (family === 'wood' || family === 'floor') {
        const grain = Math.sin(v * Math.PI * 28 + Math.sin(u * Math.PI * 6) * 1.8) * 10
          + Math.sin(v * Math.PI * 66 + Math.sin(u * Math.PI * 14)) * 4;
        detail += grain;
        if (family === 'floor') {
          const plankSeam = y % 32 < 2 ? -24 : 0;
          const staggeredSeam = (Math.floor(y / 32) % 2 === 0 ? x : (x + 16) % size) % 64 < 2 ? -18 : 0;
          detail += plankSeam + staggeredSeam;
        }
      } else if (family === 'roof') {
        const row = Math.floor(y / 24);
        const tileX = (x + (row % 2) * 20) % 40;
        detail += (y % 24 < 2 || tileX < 2) ? -32 : Math.sin((x % 40) / 40 * Math.PI) * -5;
      } else if (family === 'stone') {
        detail += (periodicNoise(Math.floor(x / 8) + size, Math.floor(y / 8) + size) - 0.5) * 25;
      } else {
        detail += (periodicNoise(Math.floor(x / 4) + size, Math.floor(y / 4) + size) - 0.5) * 9;
      }
      const offset = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        bytes[offset + channel] = THREE.MathUtils.clamp(Math.round(base[channel] + noise + detail), 0, 255);
      }
      bytes[offset + 3] = 255;
    }
  }

  const texture = new THREE.DataTexture(bytes, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `Generated_${family}_${material.name}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(family === 'stone' || family === 'plaster' ? 2 : 3, family === 'roof' ? 2 : 3);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  material.map = texture;
  if (!material.roughnessMap) {
    const roughness = new Uint8Array(size * size * 4);
    const roughnessBase = family === 'roof' ? 218 : family === 'stone' ? 235 : family === 'plaster' ? 229 : family === 'floor' ? 190 : 210;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const value = THREE.MathUtils.clamp(Math.round(roughnessBase + (periodicNoise(x + size, y + size) - 0.5) * 20), 0, 255);
        const offset = (y * size + x) * 4;
        roughness[offset] = value;
        roughness[offset + 1] = value;
        roughness[offset + 2] = value;
        roughness[offset + 3] = 255;
      }
    }
    const roughnessTexture = new THREE.DataTexture(roughness, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
    roughnessTexture.name = `Generated_Roughness_${material.name}`;
    roughnessTexture.wrapS = THREE.RepeatWrapping;
    roughnessTexture.wrapT = THREE.RepeatWrapping;
    roughnessTexture.repeat.copy(texture.repeat);
    roughnessTexture.magFilter = THREE.LinearFilter;
    roughnessTexture.minFilter = THREE.LinearMipmapLinearFilter;
    roughnessTexture.generateMipmaps = true;
    roughnessTexture.anisotropy = 4;
    roughnessTexture.needsUpdate = true;
    material.roughnessMap = roughnessTexture;
  }
  material.needsUpdate = true;
}

function addRaisedSupportsAndGroundStep(root: THREE.Group, supportNodes: THREE.Mesh[]): THREE.Mesh | null {
  // The authored posts end 0.35m above local ground. Discrete stone pads close
  // that small gap after the whole building is lifted, while keeping the
  // underside exposed and the structure visibly supported.
  const pierMaterial = new THREE.MeshStandardMaterial({ color: 0x746d60, roughness: 0.94 });
  pierMaterial.name = 'Generated_Stone_Support_Piers';
  pierMaterial.userData.disposeMaterial = true;
  root.updateMatrixWorld(true);
  for (const support of supportNodes) {
    const supportBounds = new THREE.Box3().setFromObject(support);
    if (supportBounds.isEmpty()) continue;
    const pierTop = supportBounds.min.y;
    if (pierTop <= 0.03) continue;
    const pierHeight = pierTop;
    const centerWorld = new THREE.Vector3(
      (supportBounds.min.x + supportBounds.max.x) * 0.5,
      pierHeight * 0.5,
      (supportBounds.min.z + supportBounds.max.z) * 0.5,
    );
    const pier = new THREE.Mesh(new THREE.BoxGeometry(0.36, pierHeight, 0.36), pierMaterial);
    pier.name = `Pondasi_Tiang_${support.name}`;
    pier.position.copy(root.worldToLocal(centerWorld));
    pier.castShadow = true;
    pier.receiveShadow = true;
    pier.userData.disposeMaterial = true;
    root.add(pier);
  }

  // Extend the last stair tread down to the park grade so the entrance remains
  // accessible after elevating the model.
  const thickness = BUILDING_CONFIG.elevationY;
  if (thickness <= 0) return null;
  const stepMaterial = new THREE.MeshStandardMaterial({ color: 0x888174, roughness: 0.92 });
  stepMaterial.name = 'Generated_Stone_Entry_Tread';
  stepMaterial.userData.disposeMaterial = true;
  const step = new THREE.Mesh(new THREE.BoxGeometry(3.25, thickness, 0.5), stepMaterial);
  step.name = 'Anak_Tangga_Sambungan_Tanah';
  step.position.set(0, -thickness * 0.5, 9.02);
  step.castShadow = true;
  step.receiveShadow = true;
  step.userData.walkableSurface = true;
  step.userData.disposeMaterial = true;
  root.add(step);
  return step;
}
