import * as THREE from 'three';
import { resolvePlayerCollision, type CollisionWorld } from './Collision';

export interface MovementInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  analogX?: number;
  analogZ?: number;
}

export class MovementSystem {
  public readonly walkSpeed = 4.6;
  public readonly sprintSpeed = 7.4;
  public readonly playerRadius = 0.46;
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
  ): { moved: boolean; stepped: boolean; speedRatio: number } {
    const moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + (input.analogZ ?? 0);
    const moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.analogX ?? 0);

    let moved = false;
    let speedRatio = 0;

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

      const resolved = resolvePlayerCollision(
        position.x + this.moveVec.x,
        position.z + this.moveVec.z,
        this.playerRadius,
        world,
        position.y,
      );

      const dx = resolved.x - position.x;
      const dz = resolved.z - position.z;
      const stepDist = Math.hypot(dx, dz);

      position.x = resolved.x;
      position.z = resolved.z;

      this.distanceTraveled += stepDist;
      this.stepAccumulator += stepDist;
      moved = stepDist > 0.001;
    }

    // Simple gravity & floor snapping
    const targetGround = world.getGroundHeight(position.x, position.z);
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

    return { moved, stepped, speedRatio };
  }
}
