import * as THREE from 'three';
import type { GameStateData } from '../core/GameState';
import { buildingPointToWorld } from '../environment/leang-leang/BuildingConfig';
import { ALTAR_SCENE_SCALE, ALTAR_WORLD_POSITION, ALTAR_WORLD_YAW } from '../environment/leang-leang/SiteLayoutConfig';
import { computeLevel1GroundHeight } from '../player/Collision';
import { STORY_OBJECTIVES } from './StoryProgression';

export interface MissionGuidance {
  objectiveId: string;
  title: string;
  location: string;
  action: string;
  actionKey: 'E' | 'F' | 'H';
  target: THREE.Vector3;
  interactionId?: string;
  hintStages: string[];
}

const campTarget = (x: number, y: number, z: number) => buildingPointToWorld(new THREE.Vector3(x, y, z));
const altarBase = new THREE.Vector3(...ALTAR_WORLD_POSITION);
altarBase.y = computeLevel1GroundHeight(altarBase.x, altarBase.z);
const altarTarget = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z)
    .multiplyScalar(ALTAR_SCENE_SCALE)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), ALTAR_WORLD_YAW)
    .add(altarBase);

const GUIDANCE: Record<string, Omit<MissionGuidance, 'objectiveId'>> = {
  camp_notebook: { title: 'Periksa buku catatan Profesor Hadi', location: 'Pos Daeng Baco', action: 'Periksa buku catatan', actionKey: 'E', target: campTarget(-0.78, 2.15, -0.26), interactionId: 'l0_journal', hintStages: ['Periksa meja penelitian di dalam pos.', 'Buku catatan berada di sisi kiri meja.'] },
  camp_compass: { title: 'Temukan kompas tua', location: 'Pos Daeng Baco', action: 'Periksa kompas tua', actionKey: 'E', target: campTarget(0.25, 2.16, -0.07), interactionId: 'l0_compass', hintStages: ['Cari benda kecil di atas meja penelitian.', 'Kompas berada di sebelah kanan jurnal.'] },
  camp_map: { title: 'Ambil peta topografi', location: 'Pos Daeng Baco', action: 'Ambil peta topografi', actionKey: 'E', target: campTarget(-0.22, 2.11, -0.45), interactionId: 'l0_photo_map', hintStages: ['Cari lembar peta di atas meja.', 'Peta berada dekat kompas tua.'] },
  camp_uv: { title: 'Temukan senter UV', location: 'Pos Daeng Baco', action: 'Ambil senter UV', actionKey: 'E', target: campTarget(0.97, 2.12, -0.03), interactionId: 'l0_uv_flashlight', hintStages: ['Periksa perlengkapan di atas meja.', 'Senter UV berada di sisi kanan meja.'] },
  camp_red_hand: { title: 'Baca catatan Cap Tangan Merah', location: 'Pos Daeng Baco', action: 'Baca catatan', actionKey: 'E', target: campTarget(0.8, 2.1, -0.46), interactionId: 'l0_red_hand_note', hintStages: ['Cari catatan kecil di dekat perlengkapan.', 'Catatan merah ada di bagian depan meja.'] },
  camp_baco_permit: { title: 'Temui Daeng Baco', location: 'Pos Daeng Baco', action: 'Bicara dengan Daeng Baco', actionKey: 'E', target: campTarget(0, 2.25, -1.147), interactionId: 'npc_dr_ratna', hintStages: ['Cari penjaga kawasan di dalam pos.', 'Daeng Baco berada di dekat pintu masuk pos.'] },
  pettae_pig: { title: 'Amati lukisan babi rusa', location: 'Leang Pettae', action: 'Periksa lukisan', actionKey: 'E', target: new THREE.Vector3(38.5, 2.5, -40), interactionId: 'leang_pettae_artwork', hintStages: ['Ikuti jalur menuju mulut Leang Pettae.', 'Lukisan berada di bagian dalam gua; hormati pembatas situs.'] },
  pettae_uv_scan: { title: 'Pindai cap tangan dengan senter UV', location: 'Leang Pettae', action: 'Nyalakan senter UV, lalu pindai', actionKey: 'F', target: new THREE.Vector3(38.5, 2.5, -40), interactionId: 'leang_pettae_artwork', hintStages: ['Aktifkan senter dengan [F] saat berdiri dekat lukisan.', 'Arahkan pandangan ke panel lukisan lalu tekan [E].'] },
  pettae_symbols: { title: 'Cocokkan simbol pada catatan', location: 'Leang Pettae', action: 'Cocokkan simbol', actionKey: 'E', target: new THREE.Vector3(38.5, 1.8, -39), interactionId: 'l1_symbol_mechanism', hintStages: ['Periksa catatan simbol di dekat area lukisan.', 'Gunakan pola yang dicatat di jurnal Profesor Hadi.'] },
  pettae_camera: { title: 'Periksa rekaman kamera Profesor Hadi', location: 'Leang Pettae', action: 'Periksa kamera', actionKey: 'E', target: new THREE.Vector3(40.5, 1.2, -38), interactionId: 'l1_hadi_camera', hintStages: ['Periksa barang ekspedisi di dekat mulut gua.', 'Kamera terakhir berada di sisi kanan jalur masuk.'] },
  river_torches: { title: 'Nyalakan obor damar', location: 'Lorong sungai · Leang Pettakere', action: 'Nyalakan obor', actionKey: 'E', target: new THREE.Vector3(40, 1.4, -84), interactionId: 'l2_torch_1', hintStages: ['Ikuti jalur menuju lorong sungai bawah tanah.', 'Cari obor kayu di dekat pintu masuk lorong.'] },
  river_acoustic: { title: 'Pecahkan teka-teki gema stalaktit', location: 'Lorong sungai · Leang Pettakere', action: 'Ketuk stalaktit', actionKey: 'E', target: new THREE.Vector3(39.2, 2.7, -91), interactionId: 'l2_stalactite_1', hintStages: ['Dengarkan perbedaan nada yang dihasilkan stalaktit.', 'Ulangi pola gema: rendah, rendah, tinggi, rendah setelah nada dasar.'] },
  toala_vision: { title: 'Saksikan visi ritual Toala', location: 'Lorong sungai bawah tanah', action: 'Amati visi', actionKey: 'E', target: new THREE.Vector3(41, 1.5, -92), hintStages: ['Pintu batu telah terbuka.', 'Berhenti sejenak dan amati rekaman visi yang muncul.'] },
  altar_rescue: { title: 'Selamatkan Profesor Hadi', location: 'Ruang altar', action: 'Bebaskan Profesor Hadi', actionKey: 'E', target: altarTarget(-4.43, 3, 7.4), interactionId: 'l3_professor_hadi', hintStages: ['Ikuti jalur masuk tenggara menuju ruang altar.', 'Profesor Hadi berada di sisi barat altar.'] },
  altar_final_puzzle: { title: 'Pulihkan segel Relik Toala', location: 'Ruang altar', action: 'Susun pola ritual', actionKey: 'E', target: altarTarget(0, 4.55, 0), interactionId: 'l3_altar_puzzle', hintStages: ['Ikuti jalur masuk tenggara menuju ruang altar.', 'Periksa mekanisme di tengah ruang altar.'] },
  final_decision: { title: 'Tentukan nasib Relik Toala', location: 'Ruang altar', action: 'Periksa Relik Toala', actionKey: 'E', target: altarTarget(0, 4.55, 0), interactionId: 'l3_altar_puzzle', hintStages: ['Dekati altar melalui pintu masuk dari tenggara.', 'Pertimbangkan keselamatan Profesor Hadi dan warisan situs.'] },
};

export function getObjectivesForInteraction(interactionId: string): string[] {
  return Object.entries(GUIDANCE).filter(([, guidance]) => guidance.interactionId === interactionId).map(([objectiveId]) => objectiveId);
}

export function getActiveMissionGuidance(state: GameStateData): MissionGuidance | null {
  const objective = STORY_OBJECTIVES.find((item) =>
    item.act === state.currentAct &&
    !state.completedObjectives.includes(item.id) &&
    item.requires.every((required) => state.completedObjectives.includes(required)),
  );
  if (!objective) return null;
  const details = GUIDANCE[objective.id];
  return details ? { objectiveId: objective.id, ...details } : null;
}

export function getContextualMissionHint(state: GameStateData): string {
  const guidance = getActiveMissionGuidance(state);
  if (!guidance) return 'Jelajahi kawasan atau periksa Jurnal [J] untuk meninjau temuan yang sudah dicatat.';
  const index = Math.max(0, state.hintsUsed) % guidance.hintStages.length;
  return guidance.hintStages[index] ?? guidance.hintStages[0];
}
