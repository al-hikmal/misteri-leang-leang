import * as THREE from 'three';
import { createArchaeologistAvatar, type EnvironmentMaterials } from '../engine/Environment';
import { disposeObjectTree } from '../levels/LevelTypes';
import type { CollisionWorld } from './Collision';
import { MovementSystem, type MovementInput } from './Movement';

export interface PlayerActionsCallbacks {
  onInteract: () => void;
  onToggleFlashlight: () => void;
  onRechargeFlashlight: () => void;
  onUseHint: () => void;
  onToggleResearch: () => void;
  onToggleInventory: () => void;
  onToggleJournal: () => void;
  onToggleMap: () => void;
  onToggleCamera: () => void;
  onToggleTopDown?: () => void;
  onTogglePause: () => void;
  onFootstep: () => void;
}

export class PlayerController {
  public readonly position = new THREE.Vector3(0, 0, 24);
  public yaw = 0;
  public pitch = -0.03;
  public readonly movement = new MovementSystem();
  private touchMoveX = 0;
  private touchMoveZ = 0;

  public readonly avatar: ReturnType<typeof createArchaeologistAvatar>;
  private keys = new Set<string>();
  private draggingLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  public isPointerLocked = false;
  public inputActive = false;

  private readonly onKeyDownBound: (e: KeyboardEvent) => void;
  private readonly onKeyUpBound: (e: KeyboardEvent) => void;
  private readonly onMouseMoveBound: (e: MouseEvent) => void;
  private readonly onMouseDownBound: (e: MouseEvent) => void;
  private readonly onMouseUpBound: () => void;
  private readonly onPointerLockChangeBound: () => void;
  private readonly onBlurBound: () => void;

  constructor(
    private domElement: HTMLElement,
    mats: EnvironmentMaterials,
    private callbacks: PlayerActionsCallbacks,
  ) {
    this.avatar = createArchaeologistAvatar(mats);
    this.avatar.root.visible = false;

    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => this.handleKeyUp(e);
    this.onMouseMoveBound = (e) => this.handleMouseMove(e);
    this.onMouseDownBound = (e) => this.handleMouseDown(e);
    this.onMouseUpBound = () => {
      this.draggingLook = false;
    };
    this.onPointerLockChangeBound = () => {
      this.isPointerLocked = document.pointerLockElement === this.domElement;
    };
    this.onBlurBound = () => this.clearInputs();

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    this.domElement.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.addEventListener('blur', this.onBlurBound);
    document.addEventListener('visibilitychange', this.onBlurBound);
  }

  public setSpawn(x: number, y: number, z: number, yaw: number): void {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.pitch = -0.04;
    this.avatar.root.position.copy(this.position);
    this.avatar.root.rotation.y = this.yaw;
  }

  public requestPointerLock(): void {
    try {
      const maybePromise = this.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Fallback drag-look remains active if PointerLock is rejected
        });
      }
    } catch {
      // Fallback drag-look remains active if PointerLock is blocked
    }
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore if document is no longer locked or inactive
      }
    }
    this.isPointerLocked = false;
    this.draggingLook = false;
  }

  public clearInputs(): void {
    this.keys.clear();
    this.draggingLook = false;
    this.touchMoveX = 0;
    this.touchMoveZ = 0;
  }

  public setTouchMovement(x: number, forward: number): void {
    if (!this.inputActive) {
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      return;
    }
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveZ = THREE.MathUtils.clamp(forward, -1, 1);
  }

  public applyTouchLook(deltaX: number, deltaY: number): void {
    if (!this.inputActive) return;
    const sensitivity = 0.004;
    this.yaw -= deltaX * sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - deltaY * sensitivity, -1.15, 1.05);
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    const code = e.code;
    const isRepeat = e.repeat;

    if (code === 'Escape') {
      if (!isRepeat && !e.defaultPrevented) this.callbacks.onTogglePause();
      return;
    }

    if (!this.inputActive) return;

    if (!isRepeat) {
      if (code === 'KeyE') this.callbacks.onInteract();
      else if (code === 'KeyF') this.callbacks.onToggleFlashlight();
      else if (code === 'KeyR') this.callbacks.onRechargeFlashlight();
      else if (code === 'KeyH') this.callbacks.onUseHint();
      else if (code === 'KeyN') this.callbacks.onToggleResearch();
      else if (code === 'KeyI') this.callbacks.onToggleInventory();
      else if (code === 'KeyJ') this.callbacks.onToggleJournal();
      else if (code === 'KeyM') this.callbacks.onToggleMap();
      else if (code === 'KeyC') this.callbacks.onToggleCamera();
      else if (code === 'KeyT') this.callbacks.onToggleTopDown?.();
    }

    this.keys.add(code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (!this.inputActive) return;
    if (e.button === 0) {
      this.draggingLook = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      if (!this.isPointerLocked) {
        this.requestPointerLock();
      }
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (!this.inputActive) return;
    let dx = 0;
    let dy = 0;

    if (this.isPointerLocked) {
      dx = e.movementX;
      dy = e.movementY;
    } else if (this.draggingLook) {
      dx = e.clientX - this.lastMouseX;
      dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    } else {
      return;
    }

    const sensitivity = 0.0023;
    this.yaw -= dx * sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sensitivity, -1.15, 1.05);
  }

  public update(
    dt: number,
    sprintAllowed: boolean,
    world: CollisionWorld,
    showAvatar: boolean,
  ): { headBobY: number } {
    this.avatar.root.visible = showAvatar;

    if (!this.inputActive) {
      return { headBobY: 0 };
    }

    // Also allow ArrowLeft / ArrowRight for gentle camera turning when keyboard-only
    if (this.keys.has('ArrowLeft')) this.yaw += 1.9 * dt;
    if (this.keys.has('ArrowRight')) this.yaw -= 1.9 * dt;

    const input: MovementInput = {
      forward: this.keys.has('KeyW') || this.keys.has('ArrowUp'),
      backward: this.keys.has('KeyS') || this.keys.has('ArrowDown'),
      left: this.keys.has('KeyA'),
      right: this.keys.has('KeyD'),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      analogX: this.touchMoveX,
      analogZ: this.touchMoveZ,
    };

    const result = this.movement.update(dt, this.position, this.yaw, input, sprintAllowed, world);
    if (result.stepped) {
      this.callbacks.onFootstep();
    }

    // Update 3rd-person avatar transform & distance-synced limb swing
    this.avatar.root.position.copy(this.position);
    this.avatar.root.rotation.y = this.yaw;

    const swing = result.moved ? Math.sin(this.movement.distanceTraveled * 2.4) * 0.55 : 0;
    const dampAlpha = 1 - Math.exp(-14 * dt);
    this.avatar.leftLeg.rotation.x = THREE.MathUtils.lerp(this.avatar.leftLeg.rotation.x, swing, dampAlpha);
    this.avatar.rightLeg.rotation.x = THREE.MathUtils.lerp(this.avatar.rightLeg.rotation.x, -swing, dampAlpha);
    this.avatar.leftArm.rotation.x = THREE.MathUtils.lerp(this.avatar.leftArm.rotation.x, -swing * 0.75, dampAlpha);
    this.avatar.rightArm.rotation.x = THREE.MathUtils.lerp(this.avatar.rightArm.rotation.x, swing * 0.75, dampAlpha);

    const headBobY = result.moved ? Math.sin(this.movement.distanceTraveled * 4.8) * 0.035 : 0;
    return { headBobY };
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    this.domElement.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    window.removeEventListener('blur', this.onBlurBound);
    document.removeEventListener('visibilitychange', this.onBlurBound);
    disposeObjectTree(this.avatar.root);
  }
}

