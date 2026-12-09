import * as THREE from 'three';
import type { InteractionSystem } from './Interaction';
import type { NpcId } from './DialogueSystem';

interface NpcPlacement {
  id: NpcId;
  position: [number, number, number];
  color: number;
}

export const NPC_LEVEL_PLACEMENTS: Record<number, NpcPlacement[]> = {
  // This placement follows NPC_DaengBaco in BangunanDepan.glb (the GLB root
  // sits 1.25m below the authored floor at runtime).
  0: [{ id: 'dr_ratna', position: [0, 1.25, -1.147], color: 0x557c8a }],
  1: [],
  2: [
    { id: 'daeng_rannu', position: [0, 0, 22], color: 0x8d573a },
    { id: 'ardi', position: [-5, 0, 10], color: 0x658451 },
  ],
  3: [
    { id: 'daeng_rannu', position: [0, 0, 4.5], color: 0x8d573a },
    { id: 'dr_ratna', position: [2.5, 0, -14], color: 0x557c8a },
  ],
};

export function getNpcPlacements(levelId: number): readonly NpcPlacement[] {
  return NPC_LEVEL_PLACEMENTS[levelId] ?? [];
}

const NPC_LABELS: Record<NpcId, { name: string; role: string }> = {
  daeng_rannu: { name: 'Daeng Rannu', role: 'Juru Pelihara Situs' },
  dr_ratna: { name: 'Daeng Baco', role: 'Penjaga Kawasan' },
  ardi: { name: 'Ardi', role: 'Pemandu Muda Desa' },
  kalingga: { name: 'Kalingga', role: 'Kolektor Artefak Ilegal' },
};

/** Adds lightweight, non-blocking low-poly NPCs and raycastable interaction anchors. */
export function addNpcsForLevel(
  levelId: number,
  root: THREE.Group,
  interaction: InteractionSystem,
  options: { visualsHandledByModel?: ReadonlySet<NpcId> } = {},
): void {
  for (const placement of getNpcPlacements(levelId)) {
    const npcRoot = new THREE.Group();
    npcRoot.name = `NPC_${placement.id}`;
    npcRoot.position.set(...placement.position);
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.28, 1.05, 7),
      new THREE.MeshStandardMaterial({ color: placement.color, roughness: 0.88 }),
    );
    body.position.y = 0.74;
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.disposeMaterial = true;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x9b6749, roughness: 0.9 }),
    );
    head.position.y = 1.42;
    head.castShadow = true;
    head.userData.disposeMaterial = true;
    if (!options.visualsHandledByModel?.has(placement.id)) {
      npcRoot.add(body, head);
      root.add(npcRoot);
    } else {
      body.geometry.dispose();
      (body.material as THREE.Material).dispose();
      head.geometry.dispose();
      (head.material as THREE.Material).dispose();
    }

    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 1.9, 0.9),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hitMesh.name = `NPC_Interaction_${placement.id}`;
    hitMesh.userData.disposeMaterial = true;
    hitMesh.position.set(placement.position[0], placement.position[1] + 0.95, placement.position[2]);
    root.add(hitMesh);
    const anchor = new THREE.Vector3(placement.position[0], placement.position[1] + 1, placement.position[2]);
    const copy = NPC_LABELS[placement.id];
    interaction.register({
      id: `npc_${placement.id}`,
      hitMesh,
      anchorWorldPos: anchor,
      inspectCamPos: anchor.clone().add(new THREE.Vector3(0.3, 0.2, 2.1)),
      inspectLookAt: anchor.clone(),
      maxDistance: 3.8,
      payload: {
        id: `npc_${placement.id}`,
        title: `${copy.name} · ${copy.role}`,
        category: 'Pos Penjaga',
        classification: 'Catatan Ekspedisi (Fiksi)',
        summary: `Berbicara dengan ${copy.name}.`,
        detail: 'Tekan E untuk memulai percakapan.',
        visualType: 'karst_info',
        actionLabel: 'Bicara',
      },
    });
  }
}
