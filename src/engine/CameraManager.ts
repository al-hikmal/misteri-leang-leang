import * as THREE from 'three';
import type { CameraMode } from '../core/GameState';

const _desiredPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _cameraRight = new THREE.Vector3();
const _cameraUp = new THREE.Vector3(0, 1, 0);
const _zeroOffset = new THREE.Vector3();
const _rightOffset = new THREE.Vector3();
const _leftOffset = new THREE.Vector3();
const _upOffset = new THREE.Vector3();
const _downOffset = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();

export interface InspectionCameraTarget {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

export class CameraManager {
  public mode: CameraMode = 'firstPerson';
  public pitch = -0.04;
  public yaw = 0;

  private currentThirdPersonDist = 4.2;
  private inspectionTarget: InspectionCameraTarget | null = null;
  private titleTime = 0;

  constructor(public readonly camera: THREE.PerspectiveCamera) {}

  public setMode(mode: CameraMode): void {
    this.mode = mode;
  }

  public togglePerspective(): CameraMode {
    this.mode = this.mode === 'firstPerson' ? 'thirdPerson' : 'firstPerson';
    return this.mode;
  }

  public beginInspection(target: InspectionCameraTarget): void {
    this.inspectionTarget = target;
    this.mode = 'inspection';
  }

  public endInspection(restoreMode: 'firstPerson' | 'thirdPerson'): void {
    this.inspectionTarget = null;
    this.mode = restoreMode;
  }

  public snapToPlayer(playerPos: THREE.Vector3, yaw: number, pitch: number): void {
    this.yaw = yaw;
    this.pitch = pitch;
    if (this.mode === 'firstPerson') {
      this.camera.position.set(playerPos.x, playerPos.y + 1.65, playerPos.z);
      const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
    } else {
      const dist = 4.2;
      this.camera.position.set(
        playerPos.x + Math.sin(this.yaw) * dist,
        playerPos.y + 2.25,
        playerPos.z + Math.cos(this.yaw) * dist,
      );
      this.camera.lookAt(playerPos.x, playerPos.y + 1.45, playerPos.z);
    }
  }

  public updateTitleOrbit(dt: number, focusCenter: THREE.Vector3): void {
    this.titleTime += dt;
    const angle = this.titleTime * 0.14;
    const radius = 19.5;
    _desiredPos.set(
      focusCenter.x + Math.sin(angle) * radius,
      focusCenter.y + 5.6 + Math.sin(this.titleTime * 0.35) * 0.8,
      focusCenter.z + Math.cos(angle) * radius,
    );
    const alpha = 1 - Math.exp(-3.5 * dt);
    this.camera.position.lerp(_desiredPos, alpha);
    _lookTarget.set(focusCenter.x, focusCenter.y + 2.8, focusCenter.z);
    this.camera.lookAt(_lookTarget);
  }

  public updateGameplay(
    dt: number,
    playerPos: THREE.Vector3,
    yaw: number,
    pitch: number,
    headBobY: number,
    wallMeshes: THREE.Object3D[],
  ): void {
    this.yaw = yaw;
    this.pitch = pitch;

    if (this.mode === 'inspection' && this.inspectionTarget) {
      const alpha = 1 - Math.exp(-7.5 * dt);
      this.camera.position.lerp(this.inspectionTarget.position, alpha);
      this.camera.lookAt(this.inspectionTarget.lookAt);
      return;
    }

    if (this.mode === 'topDown') {
      _desiredPos.set(0, 130, -55);
      const alpha = 1 - Math.exp(-6.0 * dt);
      this.camera.position.lerp(_desiredPos, alpha);
      _lookTarget.set(0, 0, -55);
      this.camera.lookAt(_lookTarget);
      return;
    }

    if (this.mode === 'firstPerson') {
      this.camera.position.set(playerPos.x, playerPos.y + 1.65 + headBobY, playerPos.z);
      const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
      this.camera.quaternion.setFromEuler(euler);
      return;
    }

    // Third Person Camera with slight right-shoulder framing, wall pull-in & exponential damping
    const anchorY = playerPos.y + 1.52;
    const rightX = Math.cos(this.yaw) * 0.55;
    const rightZ = -Math.sin(this.yaw) * 0.55;
    _lookTarget.set(playerPos.x + rightX * 0.6, anchorY, playerPos.z + rightZ * 0.6);

    const cosP = Math.cos(this.pitch * 0.65);
    const sinP = Math.sin(this.pitch * 0.65);
    const desiredDist = 4.0;

    _desiredPos.set(
      playerPos.x + rightX + Math.sin(this.yaw) * cosP * desiredDist,
      anchorY + 0.72 - sinP * desiredDist * 0.65,
      playerPos.z + rightZ + Math.cos(this.yaw) * cosP * desiredDist,
    );

    let clampedDist = desiredDist;
    if (wallMeshes.length > 0) {
      _rayDir.subVectors(_desiredPos, _lookTarget);
      const fullLen = _rayDir.length();
      if (fullLen > 0.01) {
        _rayDir.divideScalar(fullLen);
        _cameraRight.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
        _rightOffset.copy(_cameraRight).multiplyScalar(0.2);
        _leftOffset.copy(_cameraRight).multiplyScalar(-0.2);
        _upOffset.copy(_cameraUp).multiplyScalar(0.2);
        _downOffset.copy(_cameraUp).multiplyScalar(-0.2);
        const rayOffsets = [
          _zeroOffset,
          _rightOffset,
          _leftOffset,
          _upOffset,
          _downOffset,
        ];
        _raycaster.near = 0.05;
        _raycaster.far = fullLen;
        for (const offset of rayOffsets) {
          _rayOrigin.copy(_lookTarget).add(offset);
          _raycaster.set(_rayOrigin, _rayDir);
          const hit = _raycaster.intersectObjects(wallMeshes, true)[0];
          if (hit) clampedDist = Math.min(clampedDist, Math.max(0.18, hit.distance - 0.28));
        }
      }
    }

    const alpha = 1 - Math.exp(-10 * dt);
    this.currentThirdPersonDist = THREE.MathUtils.lerp(this.currentThirdPersonDist, clampedDist, alpha);

    _desiredPos.set(
      playerPos.x + rightX + Math.sin(this.yaw) * cosP * this.currentThirdPersonDist,
      Math.max(playerPos.y + 0.65, anchorY + 0.72 - sinP * this.currentThirdPersonDist * 0.65),
      playerPos.z + rightZ + Math.cos(this.yaw) * cosP * this.currentThirdPersonDist,
    );

    this.camera.position.lerp(_desiredPos, Math.min(1, alpha * 1.4));
    this.camera.lookAt(_lookTarget);
  }
}
