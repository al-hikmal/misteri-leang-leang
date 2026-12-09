import * as THREE from 'three';
import { createArtifactPedestal } from '../engine/Environment';
import type { GameStateData } from '../core/GameState';
import { LeangPettae } from '../environment/leang-leang/LeangPettae';
import { SITE_FACILITIES, type FacilityConfig } from '../environment/leang-leang/SiteLayoutConfig';
import { registerCollisionMeshes } from '../player/Collision';
import { createInvisibleHitbox, disposeObjectTree, type BuiltLevel, type LevelBuildContext } from './LevelTypes';

/** Final mission built around the authored LeangPettae.glb; no fictional archive geometry. */
export function buildLevel03Cave(ctx: LevelBuildContext, levelId: number = 3): BuiltLevel {
  const root = new THREE.Group();
  root.name = `StoryLevel${levelId}_LeangPettae`;
  const { materials, interaction } = ctx;
  const obstacles: THREE.Object3D[] = [];
  const walkable: THREE.Mesh[] = [];
  const meshColliders: THREE.Object3D[] = [];
  const raycaster = new THREE.Raycaster();
  const config: FacilityConfig = {
    ...SITE_FACILITIES.leangPettae,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
  };
  const cave = new LeangPettae(config, (modelObstacles, floors) => {
    root.updateMatrixWorld(true);
    walkable.push(...floors);
    obstacles.push(...modelObstacles);
    meshColliders.push(...registerCollisionMeshes(modelObstacles, new Set(floors)));
  });
  root.add(cave.group);

  const register = (id: string, title: string, position: THREE.Vector3, detail: string, fyiActionLabel: string, onTrigger?: () => void) => {
    const hit = createInvisibleHitbox(1.8, 1.8, 1.8);
    hit.position.copy(position);
    root.add(hit);
    interaction.register({
      id,
      hitMesh: hit,
      anchorWorldPos: position.clone(),
      inspectCamPos: position.clone().add(new THREE.Vector3(0.4, 0.8, 2.2)),
      inspectLookAt: position.clone(),
      maxDistance: 4.8,
      payload: {
        id,
        title,
        category: 'Papan Informasi',
        classification: 'Fakta Arkeologi Terverifikasi',
        summary: detail,
        detail,
        visualType: 'hand_stencil',
        actionLabel: fyiActionLabel,
      },
      onTrigger,
    });
  };

  void cave.ready.then(() => {
    if (!root.parent && !root.children.length) return;
    root.updateMatrixWorld(true);
    const gatePosition = cave.getMarkerWorldPosition('Marker_Pintu_Masuk');
    const gateHit = cave.gateInteractionHitbox;
    if (gatePosition && gateHit) {
      interaction.register({
        id: 'leang_pettae_gate',
        hitMesh: gateHit,
        anchorWorldPos: gatePosition,
        inspectCamPos: gatePosition.clone().add(new THREE.Vector3(0, 1.2, 3.2)),
        inspectLookAt: gatePosition.clone().add(new THREE.Vector3(0, 1.3, 0)),
        maxDistance: 4.8,
        payload: {
          id: 'leang_pettae_gate',
          title: 'Pintu Pelindung Leang Pettae',
          category: 'Gerbang',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: 'Buka akses gua setelah pengarahan petugas situs.',
          detail: 'Pintu berengsel bergerak ketika dibuka. Jangan menyentuh permukaan lukisan di dalam gua.',
          visualType: 'gate',
          actionLabel: 'Buka / tutup pintu pelindung',
        },
        onTrigger: () => cave.toggleGate(),
      });
    }

    const artwork = cave.getMarkerWorldPosition('Marker_Info_Lukisan');
    if (!artwork) return;
    const artHit = cave.artworkInteractionHitbox;
    if (artHit) {
      interaction.register({
        id: 'l1_board_rockart',
        hitMesh: artHit,
        anchorWorldPos: artwork,
        inspectCamPos: artwork.clone().add(new THREE.Vector3(0, 0.5, 2.8)),
        inspectLookAt: artwork,
        maxDistance: 5.5,
        payload: {
          id: 'l1_board_rockart',
          title: 'Panel seni cadas & kerak mineral',
          category: 'Papan Informasi',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: 'Amati hubungan antara pigmen dan lapisan mineral dari jarak aman.',
          detail: 'Lapisan mineral di atas pigmen dapat membantu menetapkan batas usia minimum. Angka penanggalan tidak boleh dipindahkan antar gua.',
          visualType: 'hand_stencil',
          actionLabel: 'Catat pengamatan panel',
        },
      });
    }
    register('l1_uv_handprint', 'Cap Tangan Merah', artwork.clone().add(new THREE.Vector3(-2.4, 0, 0)), 'Sorot cap tangan dengan UV untuk menampakkan pola tersembunyi.', 'Pindai dengan UV');
    register('l1_symbol_mechanism', 'Mekanisme Simbol', artwork.clone().add(new THREE.Vector3(2.4, 0, 0)), 'Cocokkan urutan simbol pada catatan Profesor Hadi.', 'Periksa simbol');
    register('l1_hadi_camera', 'Kamera Profesor Hadi', artwork.clone().add(new THREE.Vector3(0, 0, 2.3)), 'Rekaman terakhir menunjukkan sosok menuju lorong bawah tanah.', 'Putar rekaman', () => {
      if (!ctx.getState().completedObjectives.includes('pettae_camera')) return;
      ctx.onTriggerTransition(2, 'LORONG SUNGAI BAWAH TANAH', 'Ikuti rekaman Profesor Hadi menuju Pettakere.');
    });
    const uvEntry = interaction.getEntry('l1_uv_handprint');
    if (uvEntry) uvEntry.payload.requiresFlashlight = true;
    const symbolEntry = interaction.getEntry('l1_symbol_mechanism');
    if (symbolEntry) symbolEntry.payload.puzzleId = 'story_symbol_sequence';
    interaction.retainOnly(['leang_pettae_gate', 'l1_board_rockart', 'l1_uv_handprint', 'l1_symbol_mechanism', 'l1_hadi_camera']);

    const artifacts = [
      { id: 'l3_artifact_mortar', motif: 'mortar' as const, pos: artwork.clone().add(new THREE.Vector3(-3.2, 0, 3.4)), title: 'Lesung pigmen oker' },
      { id: 'l3_artifact_speleothem', motif: 'speleothem' as const, pos: artwork.clone().add(new THREE.Vector3(3.2, 0, 3.4)), title: 'Sampel kerak kalsit' },
      { id: 'l3_artifact_codex', motif: 'archive_codex' as const, pos: artwork.clone().add(new THREE.Vector3(0, 0, 5)), title: 'Catatan sintesis ekspedisi' },
    ];
    for (const artifact of artifacts) {
      const pedestal = createArtifactPedestal(materials, artifact.motif);
      pedestal.group.position.copy(artifact.pos);
      root.add(pedestal.group);
      const hit = createInvisibleHitbox(1.4, 1.8, 1.4);
      hit.position.copy(artifact.pos).add(new THREE.Vector3(0, 1, 0));
      root.add(hit);
      interaction.register({
        id: artifact.id,
        hitMesh: hit,
        anchorWorldPos: hit.position.clone(),
        inspectCamPos: hit.position.clone().add(new THREE.Vector3(0, 0.6, 2.5)),
        inspectLookAt: hit.position.clone(),
        maxDistance: 4.5,
        payload: {
          id: artifact.id,
          title: artifact.title,
          category: 'Artefak Analisis',
          classification: 'Fakta Arkeologi Terverifikasi',
          summary: `Dokumentasikan ${artifact.title.toLowerCase()} sebagai temuan digital.`,
          detail: `Objek interpretatif untuk latihan analisis; amati tanpa mengambil material dari gua.`,
          visualType: 'photo',
          actionLabel: 'Dokumentasikan artefak',
        },
      });
    }
  });

  const collisionWorld: BuiltLevel['collisionWorld'] = {
    aabbs: [],
    cylinders: [],
    meshObstacles: meshColliders,
    walkableMeshes: walkable,
    bounds: { minX: -18, maxX: 18, minZ: -34, maxZ: 18 },
    getGroundHeight: (x, z, currentY = 0) => {
      root.updateMatrixWorld(true);
      raycaster.set(new THREE.Vector3(x, Math.max(40, currentY + 8), z), new THREE.Vector3(0, -1, 0));
      raycaster.far = 70;
      const hit = raycaster.intersectObjects(walkable, false).find((candidate) => candidate.point.y <= currentY + 0.75);
      return hit?.point.y ?? 0;
    },
  };

  return {
    levelId,
    root,
    collisionWorld,
    cameraObstacleMeshes: obstacles,
    caveZones: [{ id: 'leang_pettae_interior', x: 0, z: -14, innerRadius: 5, outerRadius: 12 }],
    titleFocusCenter: new THREE.Vector3(0, 2, -10),
    update: (dt: number) => cave.update(dt),
    dispose: () => {
      root.remove(cave.group);
      cave.dispose();
      disposeObjectTree(root);
    },
  };
}
