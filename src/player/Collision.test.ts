import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLevel1GroundHeight,
  computeLevel2GroundHeight,
  resolvePlayerCollision,
  type CollisionWorld,
} from './Collision';

const testWorld: Pick<CollisionWorld, 'aabbs' | 'cylinders' | 'bounds'> = {
  aabbs: [
    { id: 'wall', minX: -4, maxX: 4, minZ: -2, maxZ: -1 },
  ],
  cylinders: [
    { id: 'pillar', x: 8, z: 8, radius: 1.5 },
  ],
  bounds: { minX: -20, maxX: 20, minZ: -20, maxZ: 20 },
};

test('resolvePlayerCollision pushes player out of AABB wall and prevents tunneling', () => {
  const resolved = resolvePlayerCollision(0, -0.8, 0.5, testWorld);
  assert.ok(resolved.z >= -0.5, `Expected z >= -0.5, got ${resolved.z}`);
});

test('resolvePlayerCollision pushes player out of cylindrical karst pillar', () => {
  const resolved = resolvePlayerCollision(8.5, 8.0, 0.5, testWorld);
  const dist = Math.hypot(resolved.x - 8, resolved.z - 8);
  assert.ok(dist >= 1.99, `Expected distance >= 2.0, got ${dist}`);
});

test('resolvePlayerCollision clamps player within world bounds', () => {
  const resolved = resolvePlayerCollision(25, -25, 0.5, testWorld);
  assert.equal(resolved.x, 19.5);
  assert.equal(resolved.z, -19.5);
});

test('ground height functions keep central trails smooth and level', () => {
  assert.equal(computeLevel1GroundHeight(0, 10), 0);
  assert.ok(Math.abs(computeLevel2GroundHeight(0, 10)) <= 0.06);
});

test('pedestal collider inside alcove prevents player overlap while leaving approach walkable', () => {
  const alcoveWorld: Pick<CollisionWorld, 'aabbs' | 'cylinders' | 'bounds'> = {
    aabbs: [{ id: 'north_wall', minX: -14, maxX: -9, minZ: -10.5, maxZ: -9.5 }],
    cylinders: [{ id: 'l2_hr_ped_col', x: -11.7, z: -7.2, radius: 0.65 }],
    bounds: { minX: -20, maxX: 20, minZ: -25, maxZ: 25 },
  };
  const pushed = resolvePlayerCollision(-11.7, -7.0, 0.45, alcoveWorld);
  const dist = Math.hypot(pushed.x - -11.7, pushed.z - -7.2);
  assert.ok(dist >= 1.09, `Expected player pushed outside 1.1m combined radius, got ${dist}`);

  const clear = resolvePlayerCollision(-9.5, -7.2, 0.45, alcoveWorld);
  assert.equal(clear.x, -9.5);
  assert.equal(clear.z, -7.2);
});
