import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { BuiltLevel, LevelBuildContext } from './LevelTypes';
import { createInvisibleHitbox, disposeObjectTree } from './LevelTypes';
import { registerCollisionMeshes } from '../player/Collision';
import { ALTAR_SCENE_SCALE, ALTAR_WORLD_YAW } from '../environment/leang-leang/SiteLayoutConfig';

const ALTAR_MODEL_URL = '/models/AltarTerakhir.glb';
// GLB entrance bridge runs along local +Z. With north at world -Z and east at
// world +X, a +45° Three.js Y rotation points that doorway to SE (azimuth 135°).
const WALKABLE_NAME = /^(Altar_Base_Dais|Dais_Tengah_Undakan|Jembatan_Batu_Utama)$/i;
const SCENERY_NAME = /^(Ceruk_Gua|Tebing_Karst_Q[1-4]|Semak_Daun|Sulur_Rambat)$/i;

/** Build the playable final chamber, replacing its altar geometry with the authored GLB. */
export function buildAltarLevel(ctx: LevelBuildContext, levelId: 3 | 4): BuiltLevel {
  const root = new THREE.Group();
  root.name = levelId === 3 ? 'KalinggaAltarChamber' : 'ToalaRelicDecision';
  root.rotation.y = ALTAR_WORLD_YAW;
  // LevelManager places this root after the altar meshes are built. Keep the
  // registered world-space bounds in sync with that later translation.
  root.userData.dynamicCollisionBounds = true;
  const altarModelRoot = new THREE.Group();
  altarModelRoot.name = 'AltarTerakhir_Environment';
  altarModelRoot.scale.setScalar(ALTAR_SCENE_SCALE);
  root.add(altarModelRoot);
  const obstacles: THREE.Object3D[] = [];
  const meshObstacles: THREE.Mesh[] = [];
  const professor = new THREE.Group();
  professor.name = 'ProfesorHadi_Terikat';
  professor.userData.dynamicCollisionBounds = true;
  root.add(professor);
  obstacles.push(professor);
  const guard = new THREE.Group();
  guard.name = 'KalinggaGuard';
  guard.userData.dynamicCollisionBounds = true;
  root.add(guard);
  obstacles.push(guard);
  if (levelId === 3) {
    const distractionProp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x796144, roughness: 0.92 }));
    distractionProp.position.set(-7, 0.23, 1);
    distractionProp.castShadow = true;
    root.add(distractionProp);
  }

  let disposed = false;
  const altarTextures = new Set<THREE.Texture>();
  const walkableMeshes: THREE.Mesh[] = [];
  const ritualLights: THREE.PointLight[] = [];
  const materialCache = new Map<THREE.Material, THREE.Material>();
  const entryPathMaterial = new THREE.MeshStandardMaterial({
    color: 0xc1b9a8,
    map: ctx.textures.trailColor.clone(),
    normalMap: ctx.textures.trailNormal.clone(),
    roughness: 0.9,
  });
  entryPathMaterial.map!.wrapS = THREE.RepeatWrapping;
  entryPathMaterial.map!.wrapT = THREE.RepeatWrapping;
  entryPathMaterial.map!.repeat.set(1.2, 3.2);
  entryPathMaterial.map!.needsUpdate = true;
  entryPathMaterial.normalMap!.wrapS = THREE.RepeatWrapping;
  entryPathMaterial.normalMap!.wrapT = THREE.RepeatWrapping;
  entryPathMaterial.normalMap!.repeat.set(1.2, 3.2);
  entryPathMaterial.normalMap!.needsUpdate = true;
  altarTextures.add(entryPathMaterial.map!);
  altarTextures.add(entryPathMaterial.normalMap!);
  const entryPathGeometry = new THREE.BufferGeometry();
  entryPathGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -2.8, 1.0, 28,
    2.8, 1.0, 28,
    -3.2, 0, 36,
    3.2, 0, 36,
  ], 3));
  entryPathGeometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1.2, 0, 0, 2.2, 1.2, 2.2], 2));
  entryPathGeometry.setIndex([0, 2, 1, 2, 3, 1]);
  entryPathGeometry.computeVertexNormals();
  const entryPath = new THREE.Mesh(entryPathGeometry, entryPathMaterial);
  entryPath.name = 'Altar_Entry_Access_Path';
  entryPath.receiveShadow = true;
  entryPath.userData.walkableSurface = true;
  entryPath.userData.disposeMaterial = true;
  altarModelRoot.add(entryPath);
  walkableMeshes.push(entryPath);
  const loadAltarModel = async (): Promise<void> => {
    let model: THREE.Group;
    try {
      model = (await new GLTFLoader().loadAsync(ALTAR_MODEL_URL)).scene;
    } catch (error) {
      console.error(`Gagal memuat model altar (${ALTAR_MODEL_URL}).`, error);
      return;
    }
    if (disposed) {
      disposeGltfScene(model);
      return;
    }

    model.name = 'AltarTerakhir_Source';
    model.updateMatrixWorld(true);
    altarModelRoot.add(model);

    for (const name of ['Ceruk_Gua', 'Tebing_Karst_Q1', 'Tebing_Karst_Q2', 'Tebing_Karst_Q3', 'Tebing_Karst_Q4', 'Semak_Daun', 'Sulur_Rambat']) {
      const scenery = findNode(model, name);
      if (scenery) scenery.scale.setScalar(0.5);
    }

    const professorNode = findNode(model, 'NPC_ProfHadi');
    const guardNode = findNode(model, 'NPC_Kalingga');
    if (professorNode) attachActor(professorNode, professor, model, ALTAR_SCENE_SCALE, 1.85);
    if (guardNode) attachActor(guardNode, guard, model, ALTAR_SCENE_SCALE, 1.85);
    if (ctx.getState().rescuedProfessor) professor.position.set(-2, 0, 1);

    model.updateMatrixWorld(true);
    for (const group of [altarModelRoot, professor, guard]) {
      group.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh) return;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.disposeMaterial = true;

        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        const component = getComponentName(mesh);
        if (WALKABLE_NAME.test(component)) {
          mesh.userData.walkableSurface = true;
          walkableMeshes.push(mesh);
        } else if (SCENERY_NAME.test(component) || /^(Aura_BolaMistis|Semak_Daun|Sulur_Rambat)$/i.test(component)) {
          mesh.userData.collisionIgnore = true;
        }

        if (!mesh.geometry.getAttribute('uv')) ensureProjectedUv(mesh.geometry);
        const enhanced = materials.map((material) => enhanceAltarMaterial(material, ctx, altarTextures, materialCache));
        mesh.material = Array.isArray(mesh.material) ? enhanced : enhanced[0];
      });
    }

    root.updateMatrixWorld(true);
    meshObstacles.push(...registerCollisionMeshes([altarModelRoot, professor, guard]));
    const boundaryColliders = addCaveBoundaryColliders(altarModelRoot);
    meshObstacles.push(...registerCollisionMeshes(boundaryColliders));

    const fireNames = ['Anglo_Api_Ritual_01', 'Anglo_Api_Ritual_02', 'Anglo_Api_Ritual_03', 'Anglo_Api_Ritual_04', 'Prop_BolaMistis'];
    for (const [index, name] of fireNames.entries()) {
      const source = findNode(model, name);
      if (!source) continue;
      const bounds = new THREE.Box3().setFromObject(source);
      if (bounds.isEmpty()) continue;
      const light = new THREE.PointLight(0xffa34a, index === 4 ? 1.75 : 1.05, index === 4 ? 10 : 6, 1.8);
      light.name = index === 4 ? 'Altar_BolaMistis_Light' : `Altar_RitualFire_Light_${index + 1}`;
      light.position.copy(altarModelRoot.worldToLocal(bounds.getCenter(new THREE.Vector3())));
      light.position.y += index === 4 ? 0.1 : 0.45;
      altarModelRoot.add(light);
      ritualLights.push(light);
    }

    syncActorEntry(ctx, root, 'npc_kalingga', guard, 0.95);
    syncActorEntry(ctx, root, 'l3_professor_hadi', professor, 0.9);
    syncAltarEntry(ctx, root, levelId);
  };
  void loadAltarModel();

  const register = (id: string, title: string, position: THREE.Vector3, actionLabel: string, onTrigger?: () => void) => {
    const hit = createInvisibleHitbox(1.8, 1.8, 1.8);
    hit.position.copy(position);
    root.add(hit);
    ctx.interaction.register({ id, hitMesh: hit, anchorWorldPos: position.clone(), inspectCamPos: position.clone().add(new THREE.Vector3(0, 1, 3)), inspectLookAt: position.clone(), maxDistance: 4, payload: { id, title, category: 'Mekanisme Kuno', classification: 'Catatan Ekspedisi (Fiksi)', summary: title, detail: 'Periksa lingkungan dan pilih tindakan dengan hati-hati.', visualType: 'journal', actionLabel }, onTrigger });
  };
  if (levelId === 3) {
    register('l3_distraction', 'Tumpukan batu kecil', new THREE.Vector3(-7, 0.5, 1), 'Alihkan perhatian penjaga', () => {
      guard.position.set(9, 0, -8);
      syncActorEntry(ctx, root, 'npc_kalingga', guard, 0.95);
      ctx.getState().stealthAlert = 0;
    });
    register('npc_kalingga', 'Kalingga · Sindikat Pemburu Artefak', new THREE.Vector3(4, 1, -3), 'Dengarkan percakapan');
    register('l3_professor_hadi', 'Profesor Hadi', new THREE.Vector3(-4, 1, -3), 'Bebaskan Profesor', () => {
      professor.position.set(-2, 0, 1);
      syncActorEntry(ctx, root, 'l3_professor_hadi', professor, 0.9);
    });
    register('l3_altar_puzzle', 'Mekanisme Relik Toala', new THREE.Vector3(0, 4.55 * ALTAR_SCENE_SCALE, 0), 'Amankan altar', () => {
      // Story progression changes in place; the altar remains in this world.
    });
    const altarEntry = ctx.interaction.getEntry('l3_altar_puzzle');
    if (altarEntry) altarEntry.payload.puzzleId = 'story_altar_sequence';
  } else {
    register('l4_relic_decision', 'Relik Toala', new THREE.Vector3(0, 4.55 * ALTAR_SCENE_SCALE, 0), 'Tentukan nasib relik');
  }
  root.updateMatrixWorld(true);
  meshObstacles.push(...registerCollisionMeshes(obstacles));
  return {
    levelId, root, collisionWorld: { aabbs: [], cylinders: [], meshObstacles, walkableMeshes, bounds: { minX: -24, maxX: 24, minZ: -24, maxZ: 24 }, getGroundHeight: () => 0 },
    cameraObstacleMeshes: meshObstacles, caveZones: [{ id: 'altar_chamber', x: 0, z: 0, innerRadius: 12 * ALTAR_SCENE_SCALE, outerRadius: 24 * ALTAR_SCENE_SCALE }], titleFocusCenter: new THREE.Vector3(0, 3 * ALTAR_SCENE_SCALE, 0),
    update: (dt, elapsed, playerPos, state) => {
      ritualLights.forEach((light, index) => {
        light.intensity = (index === ritualLights.length - 1 ? 1.75 : 1.05) + Math.sin(elapsed * 7 + index * 1.9) * 0.12;
      });
      // A simple sight-radius stealth loop: remain behind cover/outside 5 m to keep alert low.
      if (levelId !== 3 || state.currentAct !== 4) return;
      const distance = playerPos.distanceTo(guard.position);
      state.stealthAlert = Math.max(0, Math.min(100, state.stealthAlert + (distance < 5 ? dt * 18 : -dt * 8)));
    },
    dispose: () => {
      disposed = true;
      disposeObjectTree(root);
      for (const texture of altarTextures) texture.dispose();
      altarTextures.clear();
      walkableMeshes.length = 0;
      ritualLights.length = 0;
    },
  };
}

function normalizeName(name: string): string {
  return name.replace(/\.\d{3}$/, '').replace(/_mesh$/i, '');
}

function findNode(root: THREE.Object3D, name: string): THREE.Object3D | null {
  let found: THREE.Object3D | null = null;
  root.traverse((object) => {
    if (!found && normalizeName(object.name).toLowerCase() === name.toLowerCase()) found = object;
  });
  return found;
}

function getComponentName(mesh: THREE.Mesh): string {
  for (let node: THREE.Object3D | null = mesh; node; node = node.parent) {
    const name = normalizeName(node.name);
    if (/^(Altar_Base_Dais|Dais_Tengah_Undakan|Jembatan_Batu_Utama|Ceruk_Gua|Tebing_Karst_Q[1-4]|Semak_Daun|Sulur_Rambat|Aura_BolaMistis)$/i.test(name)) return name;
  }
  return normalizeName(mesh.name);
}

function attachActor(
  node: THREE.Object3D,
  actor: THREE.Group,
  sourceRoot: THREE.Object3D,
  sceneScale: number,
  targetHeight: number,
): void {
  sourceRoot.updateMatrixWorld(true);
  const sourceInverse = sourceRoot.matrixWorld.clone().invert();
  const bounds = new THREE.Box3().setFromObject(node).applyMatrix4(sourceInverse);
  const anchor = new THREE.Vector3(
    (bounds.min.x + bounds.max.x) * 0.5,
    bounds.min.y,
    (bounds.min.z + bounds.max.z) * 0.5,
  );
  const authoredTransform = sourceInverse.multiply(node.matrixWorld.clone());
  node.removeFromParent();
  authoredTransform.decompose(node.position, node.quaternion, node.scale);

  const centering = new THREE.Group();
  centering.name = `${normalizeName(node.name)}_CenteredVisual`;
  centering.position.copy(anchor).negate();
  centering.add(node);
  actor.position.copy(anchor).multiplyScalar(sceneScale);
  const authoredHeight = Math.max(bounds.max.y - bounds.min.y, 0.01);
  actor.scale.setScalar(targetHeight / authoredHeight);
  actor.add(centering);
}

function syncActorEntry(
  ctx: LevelBuildContext,
  root: THREE.Group,
  id: string,
  actor: THREE.Group,
  targetHeight: number,
): void {
  const entry = ctx.interaction.getEntry(id);
  if (!entry) return;
  const localTarget = actor.position.clone().add(new THREE.Vector3(0, targetHeight, 0));
  entry.hitMesh.position.copy(localTarget);
  entry.anchorWorldPos.copy(root.localToWorld(localTarget.clone()));
  entry.inspectLookAt.copy(entry.anchorWorldPos);
  entry.inspectCamPos.copy(root.localToWorld(localTarget.clone().add(new THREE.Vector3(0, 1.2, 3))));
}

function syncAltarEntry(ctx: LevelBuildContext, root: THREE.Group, levelId: number): void {
  const entry = ctx.interaction.getEntry(levelId === 3 ? 'l3_altar_puzzle' : 'l4_relic_decision');
  if (!entry) return;
  const localTarget = new THREE.Vector3(0, 4.55 * ALTAR_SCENE_SCALE, 0);
  entry.hitMesh.position.copy(localTarget);
  entry.anchorWorldPos.copy(root.localToWorld(localTarget.clone()));
  entry.inspectLookAt.copy(entry.anchorWorldPos);
  entry.inspectCamPos.copy(root.localToWorld(localTarget.clone().add(new THREE.Vector3(0, 1.2, 3))));
}

function enhanceAltarMaterial(
  source: THREE.Material,
  ctx: LevelBuildContext,
  ownedTextures: Set<THREE.Texture>,
  cache: Map<THREE.Material, THREE.Material>,
): THREE.Material {
  const existing = cache.get(source);
  if (existing) return existing;

  const pbr = source.clone() as THREE.MeshStandardMaterial;
  const name = normalizeName(pbr.name);
  const installMap = (map: THREE.Texture, repeats: number): THREE.Texture => {
    const texture = map.clone();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeats, repeats);
    texture.needsUpdate = true;
    ownedTextures.add(texture);
    return texture;
  };
  const addStoneMaps = (tint: number, repeats: number): void => {
    if (!pbr.map) pbr.map = installMap(ctx.textures.karstColor, repeats);
    pbr.color.setHex(tint);
    if (!pbr.normalMap) pbr.normalMap = installMap(ctx.textures.karstNormal, repeats);
    if (!pbr.roughnessMap) pbr.roughnessMap = installMap(ctx.textures.karstRoughness, repeats);
    pbr.roughness = Math.max(pbr.roughness, 0.92);
    pbr.metalness = 0;
    pbr.normalScale.set(0.8, 0.8);
  };

  if (name === 'Akar_Tua') {
    if (!pbr.map) pbr.map = installMap(ctx.textures.barkColor, 4);
    if (!pbr.normalMap) pbr.normalMap = installMap(ctx.textures.barkNormal, 4);
    pbr.color.setHex(0xf0dfc2);
    pbr.roughness = Math.max(pbr.roughness, 0.94);
    pbr.metalness = 0;
  } else if (name === 'Kayu_Ukir') {
    if (!pbr.map) pbr.map = installMap(ctx.textures.woodColor, 3);
    if (!pbr.normalMap) pbr.normalMap = installMap(ctx.textures.woodNormal, 3);
    pbr.color.setHex(0xe3d1b3);
    pbr.roughness = Math.max(pbr.roughness, 0.88);
    pbr.metalness = 0;
  } else if (name === 'Ceruk_Gelap') {
    addStoneMaps(0x8f806c, 1);
  } else if (name === 'Batu_Pelataran' || name === 'Batu_Karst_Tebing') {
    addStoneMaps(0xf0e7d7, 4);
  } else if (name === 'Batu_Ukir_Pilar_A' || name === 'Batu_Ukir_Pilar_B') {
    addStoneMaps(0xf1e6d2, 3);
  } else if (name === 'Daun_Semak') {
    if (!pbr.map) pbr.map = installMap(ctx.textures.grassColor, 3);
    if (!pbr.normalMap) pbr.normalMap = installMap(ctx.textures.grassNormal, 3);
    pbr.color.setHex(0x9bae72);
    pbr.roughness = 0.94;
  } else if (name === 'Sulur_Rambat') {
    if (!pbr.map) pbr.map = installMap(ctx.textures.barkColor, 3);
    if (!pbr.normalMap) pbr.normalMap = installMap(ctx.textures.barkNormal, 3);
    pbr.color.setHex(0x77804c);
    pbr.roughness = 0.96;
  } else if (name === 'Kain_Cokelat_Tua') {
    pbr.color.setHex(0x654633);
    pbr.roughness = 0.95;
  } else if (name === 'Kain_Cokelat_Muda') {
    pbr.color.setHex(0xb18156);
    pbr.roughness = 0.92;
  } else if (name === 'Kain_Hijau_Zaitun') {
    pbr.color.setHex(0x58623b);
    pbr.roughness = 0.94;
  } else if (name === 'Tas_Kanvas') {
    pbr.color.setHex(0x806142);
    pbr.roughness = 0.97;
  } else if (name === 'Bara_Api' || name === 'Api_Nyala' || name === 'Aura_Emisi' || name === 'Bola_Mistis') {
    pbr.emissiveIntensity = Math.max(pbr.emissiveIntensity, name === 'Bola_Mistis' ? 1.25 : 1.1);
  }

  const textureValues = Object.values(pbr);
  for (const value of textureValues) {
    const texture = value as THREE.Texture | null;
    if (texture?.isTexture) {
      if (texture === pbr.map || texture === pbr.emissiveMap) texture.colorSpace = THREE.SRGBColorSpace;
      ownedTextures.add(texture);
    }
  }
  pbr.needsUpdate = true;
  cache.set(source, pbr);
  return pbr;
}

function ensureProjectedUv(geometry: THREE.BufferGeometry): void {
  const positions = geometry.getAttribute('position');
  if (!positions) return;
  if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
  const normals = geometry.getAttribute('normal');
  const uv = new Float32Array(positions.count * 2);
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const nx = Math.abs(normals.getX(i));
    const ny = Math.abs(normals.getY(i));
    const nz = Math.abs(normals.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = x / 4;
      uv[i * 2 + 1] = z / 4;
    } else if (nx >= nz) {
      uv[i * 2] = z / 4;
      uv[i * 2 + 1] = y / 4;
    } else {
      uv[i * 2] = x / 4;
      uv[i * 2 + 1] = y / 4;
    }
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

function addCaveBoundaryColliders(root: THREE.Group): THREE.Mesh[] {
  const colliders: THREE.Mesh[] = [];
  const add = (name: string, width: number, height: number, depth: number, x: number, z: number): void => {
    const material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.name = name;
    mesh.position.set(x, height / 2, z);
    mesh.userData.disposeMaterial = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    root.add(mesh);
    colliders.push(mesh);
  };
  add('Altar_CaveBoundary_West', 0.8, 15, 40, -21, 0);
  add('Altar_CaveBoundary_East', 0.8, 15, 40, 21, 0);
  add('Altar_CaveBoundary_South', 42, 15, 0.8, 0, -21);
  add('Altar_CaveBoundary_NorthWest', 14, 15, 0.8, -14, 21);
  add('Altar_CaveBoundary_NorthEast', 14, 15, 0.8, 14, 21);
  return colliders;
}

function disposeGltfScene(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    geometries.add(mesh.geometry);
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        const texture = value as THREE.Texture | null;
        if (texture?.isTexture) textures.add(texture);
      }
    }
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
  textures.forEach((texture) => texture.dispose());
  root.clear();
}
