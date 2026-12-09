import * as THREE from 'three';
import { resolveEffectiveGroundHeight, resolvePlayerCollision, type CollisionWorld } from './Collision';

export interface MovementInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  analogX?: number;
  analogZ?: number;
}

export interface MovementResult {
  moved: boolean;
  stepped: boolean;
  speedRatio: number;
  stairs: boolean;
  direction: { x: number; z: number } | null;
}

export class MovementSystem {
  public readonly walkSpeed = 4.6;
  public readonly sprintSpeed = 7.4;
  public readonly playerRadius = 0.34;
  public verticalVelocity = 0;
  public distanceTraveled = 0;
  public stepAccumulator = 0;

  private readonly moveVec = new THREE.Vector3();

  public update(
    dt: number,
    position: THREE.Vector3,
    yaw: number,
    input: MovementInput,
    sprintAllowed: boolean,
    world: CollisionWorld,
  ): MovementResult {
    const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + (input.analogZ ?? 0);
    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.analogX ?? 0);

    let moved = false;
    let speedRatio = 0;
    let stairs = false;
    let direction: MovementResult['direction'] = null;
    let groundProbeY = position.y;

    if (moveZ !== 0 || moveX !== 0) {
      const len = Math.hypot(moveX, moveZ);
      const nx = moveX / len;
      const nz = moveZ / len;
      const inputStrength = Math.min(1, len);

      const sinY = Math.sin(yaw);
      const cosY = Math.cos(yaw);

      // Forward is (-sinY, 0, -cosY); Right is (cosY, 0, -sinY)
      const worldX = -sinY * nz + cosY * nx;
      const worldZ = -cosY * nz - sinY * nx;

      const isSprinting = input.sprint && sprintAllowed;
      const speed = isSprinting ? this.sprintSpeed : this.walkSpeed;
      speedRatio = isSprinting ? 1.0 : 0.62;

      this.moveVec.set(worldX, 0, worldZ).multiplyScalar(speed * dt * inputStrength);

      const moveDistance = this.moveVec.length();
      const substeps = Math.max(1, Math.ceil(moveDistance / 0.16));
      const stepX = this.moveVec.x / substeps;
      const stepZ = this.moveVec.z / substeps;
      let resolvedX = position.x;
      let resolvedZ = position.z;
      let previousSampleGround = groundProbeY;
      for (let step = 0; step < substeps; step++) {
        const resolved = resolvePlayerCollision(
          resolvedX + stepX,
          resolvedZ + stepZ,
          this.playerRadius,
          world,
          groundProbeY,
        );
        resolvedX = resolved.x;
        resolvedZ = resolved.z;

        // Probe each short movement segment so a low frame rate cannot skip
        // several walkable stair treads before the vertical solver runs.
        const segmentBase = world.getGroundHeight(resolvedX, resolvedZ, groundProbeY);
        const segmentGround = resolveEffectiveGroundHeight(
          resolvedX,
          resolvedZ,
          groundProbeY,
          segmentBase,
          world.walkableMeshes,
        );
        const sampleRise = Math.abs(segmentGround - previousSampleGround);
        const sampleDistance = Math.hypot(stepX, stepZ);
        if (sampleDistance > 0 && sampleRise / sampleDistance > 0.16 && sampleRise >= 0.035) {
          stairs = true;
        }
        if (segmentGround <= groundProbeY + 0.48) groundProbeY = Math.max(groundProbeY, segmentGround);
        previousSampleGround = segmentGround;
      }

      const dx = resolvedX - position.x;
      const dz = resolvedZ - position.z;
      const stepDist = Math.hypot(dx, dz);
      if (stepDist > 0.001) direction = { x: dx / stepDist, z: dz / stepDist };

      position.x = resolvedX;
      position.z = resolvedZ;

      this.distanceTraveled += stepDist;
      this.stepAccumulator += stepDist;
      moved = stepDist > 0.001;
    }

    // Simple gravity & floor snapping
    const baseGroundY = world.getGroundHeight(position.x, position.z, position.y);
    const targetGround = resolveEffectiveGroundHeight(
      position.x,
      position.z,
      Math.max(position.y, baseGroundY, groundProbeY),
      baseGroundY,
      world.walkableMeshes,
    );
    if (position.y > targetGround + 0.01) {
      this.verticalVelocity -= 18 * dt;
      position.y += this.verticalVelocity * dt;
      if (position.y <= targetGround) {
        position.y = targetGround;
        this.verticalVelocity = 0;
      }
    } else {
      position.y = THREE.MathUtils.lerp(position.y, targetGround, 1 - Math.exp(-16 * dt));
      this.verticalVelocity = 0;
    }

    const stepInterval = 1.65;
    let stepped = false;
    if (this.stepAccumulator >= stepInterval) {
      this.stepAccumulator -= stepInterval;
      stepped = true;
    }

    return { moved, stepped, speedRatio, stairs, direction };
  }
}
