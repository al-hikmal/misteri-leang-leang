import * as THREE from 'three';
import type { CollisionWorld } from './Collision';
import { MovementSystem, type MovementInput } from './Movement';
import { PlayerAvatar, type PlayerAnimationState } from './PlayerAvatar';

const CHARACTER_ANIMATION_MAP = {
  idle: 'Idle',
  walking: 'NlaTrack.003',
  running: 'NlaTrack.004',
  stairs: 'NlaTrack.005',
} as const satisfies Record<PlayerAnimationState, string>;

export interface PlayerActionsCallbacks {
  onInteract: () => void;
  onToggleFlashlight: () => void;
  onRechargeFlashlight: () => void;
  onUseHint: () => void;
  onToggleNavigation: () => void;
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
  private avatarYaw = 0;
  private touchMoveX = 0;
  private touchMoveZ = 0;
  private stairsAnimationHold = 0;

  public readonly avatar: PlayerAvatar;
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
    private callbacks: PlayerActionsCallbacks,
  ) {
    this.avatar = new PlayerAvatar(CHARACTER_ANIMATION_MAP);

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
    this.avatarYaw = yaw;
    this.pitch = -0.04;
    this.avatar.root.position.copy(this.position);
    this.avatar.root.rotation.y = this.avatarYaw;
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
      else if (code === 'KeyN') this.callbacks.onToggleNavigation();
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
      this.syncAvatarTransform();
      this.avatar.update(dt, 'idle');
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

    if (result.direction) {
      // The model's +Z-facing rest pose is corrected by the avatar's PI pivot.
      // Keep player.yaw exclusively for the camera and navigation compass.
      const targetAvatarYaw = Math.atan2(-result.direction.x, -result.direction.z);
      const shortestDelta = Math.atan2(
        Math.sin(targetAvatarYaw - this.avatarYaw),
        Math.cos(targetAvatarYaw - this.avatarYaw),
      );
      const turnAlpha = 1 - Math.exp(-12 * dt);
      this.avatarYaw = Math.atan2(
        Math.sin(this.avatarYaw + shortestDelta * turnAlpha),
        Math.cos(this.avatarYaw + shortestDelta * turnAlpha),
      );
    }
    this.syncAvatarTransform();
    this.stairsAnimationHold = result.stairs ? 0.22 : Math.max(0, this.stairsAnimationHold - dt);
    const isSprinting = input.sprint && sprintAllowed;
    const animationState: PlayerAnimationState = !result.moved
      ? 'idle'
      : this.stairsAnimationHold > 0
        ? 'stairs'
        : isSprinting
          ? 'running'
          : 'walking';
    this.avatar.update(dt, animationState);

    const headBobY = result.moved ? Math.sin(this.movement.distanceTraveled * 4.8) * 0.035 : 0;
    return { headBobY };
  }

  private syncAvatarTransform(): void {
    this.avatar.root.position.copy(this.position);
    this.avatar.root.rotation.y = this.avatarYaw;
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
    this.avatar.dispose();
  }
}

