import * as THREE from 'three';

export interface InteractablePayload {
  id: string;
  title: string;
  category:
    | 'Papan Informasi'
    | 'Peta Penelitian'
    | 'Jurnal'
    | 'Gerbang'
    | 'Pos Penjaga'
    | 'Benda Penelitian'
    | 'Mekanisme Kuno'
    | 'Perbekalan'
    | 'Artefak Analisis'
    | 'Jalur Rahasia'
    | 'Ujian Presisi';
  classification: 'Fakta Arkeologi Terverifikasi' | 'Catatan Ekspedisi (Fiksi)';
  summary: string;
  detail: string;
  visualType: 'map' | 'hand_stencil' | 'karst_info' | 'gate' | 'journal' | 'photo' | 'flora';
  actionLabel?: string;
  alreadyCollected?: boolean;
  requiresFlashlight?: boolean;
  puzzleId?:
    | 'puzzle_l0_desk_cipher'
    | 'puzzle_l1_gate_seal'
    | 'puzzle_l2_karst_synthesis'
    | 'puzzle_l3_lost_archive'
    | 'puzzle_l3_challenge_trial';
  validationTarget?:
    | 'puzzle_l0_desk_cipher'
    | 'l0_depart_door'
    | 'puzzle_l1_gate_seal'
    | 'l1_gate_pass'
    | 'puzzle_l2_karst_synthesis'
    | 'puzzle_l3_lost_archive'
    | 'puzzle_l3_challenge_trial';
}

export interface InteractableEntry {
  id: string;
  hitMesh: THREE.Object3D;
  anchorWorldPos: THREE.Vector3;
  inspectCamPos: THREE.Vector3;
  inspectLookAt: THREE.Vector3;
  maxDistance: number;
  payload: InteractablePayload;
  onTrigger?: () => void;
}

const _ndcCenter = new THREE.Vector2(0, 0);
const _camForward = new THREE.Vector3();
const _toObj = new THREE.Vector3();

export class InteractionSystem {
  private readonly raycaster = new THREE.Raycaster();
  private entries: InteractableEntry[] = [];
  public currentTarget: InteractableEntry | null = null;

  public clear(): void {
    this.entries = [];
    this.currentTarget = null;
  }

  public register(entry: InteractableEntry): void {
    this.entries.push(entry);
  }

  public unregister(id: string): void {
    this.entries = this.entries.filter((e) => e.id !== id);
    if (this.currentTarget?.id === id) {
      this.currentTarget = null;
    }
  }

  public getEntry(id: string): InteractableEntry | undefined {
    return this.entries.find((e) => e.id === id);
  }

  public update(camera: THREE.Camera, playerPos: THREE.Vector3): InteractableEntry | null {
    if (this.entries.length === 0) {
      this.currentTarget = null;
      return null;
    }

    const hitMeshes = this.entries.map((e) => e.hitMesh);
    this.raycaster.setFromCamera(_ndcCenter, camera);
    this.raycaster.near = 0.1;
    this.raycaster.far = 7.5;

    const hits = this.raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const found = this.entries.find((e) => e.hitMesh === hitObj);
      if (found) {
        const distToPlayer = playerPos.distanceTo(found.anchorWorldPos);
        if (distToPlayer <= found.maxDistance) {
          this.currentTarget = found;
          return found;
        }
      }
    }

    // Gentle proximity cone fallback (helps when standing right beside a desk item in 3rd person)
    camera.getWorldDirection(_camForward);
    let best: InteractableEntry | null = null;
    let bestScore = -1;

    for (const entry of this.entries) {
      const dist = playerPos.distanceTo(entry.anchorWorldPos);
      if (dist > Math.min(3.2, entry.maxDistance)) continue;
      _toObj.subVectors(entry.anchorWorldPos, camera.position).normalize();
      const dot = _camForward.dot(_toObj);
      if (dot > 0.86 && dot > bestScore) {
        bestScore = dot;
        best = entry;
      }
    }

    this.currentTarget = best;
    return best;
  }
}
