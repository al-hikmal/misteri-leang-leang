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
  lockedReason?: string;
  requiresFlashlight?: boolean;
  puzzleId?:
    | 'story_symbol_sequence'
    | 'story_acoustic_sequence'
    | 'story_altar_sequence'
    | 'puzzle_l0_desk_cipher'
    | 'puzzle_l1_gate_seal'
    | 'puzzle_l2_karst_synthesis'
    | 'puzzle_l3_lost_archive'
    | 'puzzle_l3_challenge_trial'
    | 'quiz_gate_lv1'
    | 'quiz_stone_garden'
    | 'quiz_pettakere'
    | 'quiz_pettae_final';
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
const _pointerNdc = new THREE.Vector2(0, 0);
const _camForward = new THREE.Vector3();
const _toObj = new THREE.Vector3();

export class InteractionSystem {
  private readonly raycaster = new THREE.Raycaster();
  private entries: InteractableEntry[] = [];
  private pointerCanvas: HTMLCanvasElement | null = null;
  private pointerHoverEntry: InteractableEntry | null = null;
  private pointerMoved = false;
  private pointerMoveHandler: ((event: PointerEvent) => void) | null = null;
  private pointerLeaveHandler: (() => void) | null = null;
  private pointerClickHandler: ((event: MouseEvent) => void) | null = null;
  public currentTarget: InteractableEntry | null = null;

  public attachPointer(canvas: HTMLCanvasElement, onSelect: (entry: InteractableEntry) => void): void {
    this.detachPointer();
    this.pointerCanvas = canvas;
    this.pointerMoveHandler = (event) => {
      if (document.pointerLockElement === canvas) return;
      const rect = canvas.getBoundingClientRect();
      _pointerNdc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      this.pointerMoved = true;
    };
    this.pointerLeaveHandler = () => {
      this.pointerMoved = false;
      this.pointerHoverEntry = null;
      canvas.style.cursor = '';
    };
    this.pointerClickHandler = (event) => {
      if (document.pointerLockElement === canvas || !this.pointerHoverEntry) return;
      event.preventDefault();
      onSelect(this.pointerHoverEntry);
    };
    canvas.addEventListener('pointermove', this.pointerMoveHandler);
    canvas.addEventListener('pointerleave', this.pointerLeaveHandler);
    canvas.addEventListener('click', this.pointerClickHandler);
  }

  public detachPointer(): void {
    if (this.pointerCanvas && this.pointerMoveHandler) {
      this.pointerCanvas.removeEventListener('pointermove', this.pointerMoveHandler);
    }
    if (this.pointerCanvas && this.pointerLeaveHandler) {
      this.pointerCanvas.removeEventListener('pointerleave', this.pointerLeaveHandler);
    }
    if (this.pointerCanvas && this.pointerClickHandler) {
      this.pointerCanvas.removeEventListener('click', this.pointerClickHandler);
      this.pointerCanvas.style.cursor = '';
    }
    this.pointerCanvas = null;
    this.pointerMoveHandler = null;
    this.pointerLeaveHandler = null;
    this.pointerClickHandler = null;
    this.pointerHoverEntry = null;
    this.pointerMoved = false;
  }

  public clear(): void {
    this.entries = [];
    this.currentTarget = null;
    this.pointerHoverEntry = null;
    if (this.pointerCanvas) this.pointerCanvas.style.cursor = '';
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

  public retainOnly(ids: readonly string[]): void {
    const allowed = new Set(ids);
    this.entries = this.entries.filter((entry) => allowed.has(entry.id));
    if (this.currentTarget && !allowed.has(this.currentTarget.id)) this.currentTarget = null;
    if (this.pointerHoverEntry && !allowed.has(this.pointerHoverEntry.id)) this.pointerHoverEntry = null;
  }

  public translateEntries(ids: readonly string[], offset: THREE.Vector3): void {
    const selected = new Set(ids);
    for (const entry of this.entries) {
      if (!selected.has(entry.id)) continue;
      entry.anchorWorldPos.add(offset);
      entry.inspectCamPos.add(offset);
      entry.inspectLookAt.add(offset);
    }
  }

  public rotateEntries(ids: readonly string[], origin: THREE.Vector3, rotationY: number): void {
    const selected = new Set(ids);
    const axis = new THREE.Vector3(0, 1, 0);
    for (const entry of this.entries) {
      if (!selected.has(entry.id)) continue;
      entry.anchorWorldPos.sub(origin).applyAxisAngle(axis, rotationY).add(origin);
      entry.inspectCamPos.sub(origin).applyAxisAngle(axis, rotationY).add(origin);
      entry.inspectLookAt.sub(origin).applyAxisAngle(axis, rotationY).add(origin);
    }
  }

  public scaleEntries(ids: readonly string[], origin: THREE.Vector3, scale: number): void {
    const selected = new Set(ids);
    for (const entry of this.entries) {
      if (!selected.has(entry.id)) continue;
      entry.anchorWorldPos.sub(origin).multiplyScalar(scale).add(origin);
      entry.inspectCamPos.sub(origin).multiplyScalar(scale).add(origin);
      entry.inspectLookAt.sub(origin).multiplyScalar(scale).add(origin);
    }
  }

  public getEntry(id: string): InteractableEntry | undefined {
    return this.entries.find((e) => e.id === id);
  }

  public update(camera: THREE.Camera, playerPos: THREE.Vector3): InteractableEntry | null {
    if (this.entries.length === 0) {
      this.currentTarget = null;
      this.pointerHoverEntry = null;
      if (this.pointerCanvas) this.pointerCanvas.style.cursor = '';
      return null;
    }

    const hitMeshes = this.entries.map((e) => e.hitMesh);
    const usePointer = this.pointerMoved && this.pointerCanvas && document.pointerLockElement !== this.pointerCanvas;
    this.pointerHoverEntry = null;
    this.raycaster.setFromCamera(usePointer ? _pointerNdc : _ndcCenter, camera);
    this.raycaster.near = 0.1;
    this.raycaster.far = 7.5;

    const hits = this.raycaster.intersectObjects(hitMeshes, false);
    if (hits.length > 0) {
      const hitObj = hits[0].object;
      const found = this.entries.find((e) => e.hitMesh === hitObj);
      if (found) {
        const distToPlayer = playerPos.distanceTo(found.anchorWorldPos);
        if (distToPlayer <= found.maxDistance) {
          this.pointerHoverEntry = usePointer ? found : null;
          if (this.pointerCanvas) this.pointerCanvas.style.cursor = this.pointerHoverEntry ? 'pointer' : '';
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
    this.pointerHoverEntry = null;
    if (this.pointerCanvas) this.pointerCanvas.style.cursor = '';
    return best;
  }
}
