import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeCaveProximityFactor,
  computeFlashlightParams,
  computeLightingRigState,
  type CaveZone,
} from './CaveLightingMath';

const SAMPLE_ZONES: CaveZone[] = [
  { id: 'grotto_west', x: -8, z: 5, innerRadius: 2.3, outerRadius: 5.8 },
  { id: 'grotto_east', x: 10, z: -4, innerRadius: 2.5, outerRadius: 6.5 },
];

test('computeCaveProximityFactor returns 0 outside outerRadius, 1 inside innerRadius, and smooth gradient between', () => {
  assert.equal(computeCaveProximityFactor({ x: 0, z: 0 }, SAMPLE_ZONES), 0);
  assert.equal(computeCaveProximityFactor({ x: -8, z: 5 }, SAMPLE_ZONES), 1);
  assert.equal(computeCaveProximityFactor({ x: -7, z: 5 }, SAMPLE_ZONES), 1);

  const edgeMid = computeCaveProximityFactor({ x: -8 + 4.05, z: 5 }, SAMPLE_ZONES);
  assert.ok(edgeMid > 0.4 && edgeMid < 0.6, `Expected smooth midpoint around 0.5, got ${edgeMid}`);

  assert.equal(computeCaveProximityFactor({ x: 10, z: -4 }, []), 0);
});

test('computeFlashlightParams turns off completely when toggled off or battery depleted', () => {
  const off = computeFlashlightParams(false, 100, 18, 12.0);
  assert.equal(off.active, false);
  assert.equal(off.intensity, 0);
  assert.equal(off.bounceIntensity, 0);

  const dead = computeFlashlightParams(true, 0, 18, 12.0);
  assert.equal(dead.active, false);
  assert.equal(dead.intensity, 0);
});

test('computeFlashlightParams outputs tuned SpotLight range, cone angle, and low-battery flicker', () => {
  const full = computeFlashlightParams(true, 100, 18, 1.0);
  assert.equal(full.active, true);
  assert.ok(full.intensity > 8.5);
  assert.ok(full.distance >= 30);
  assert.ok(full.angle > 0.45 && full.angle < 0.7);
  assert.ok(full.penumbra >= 0.5);

  const half = computeFlashlightParams(true, 50, 18, 1.0);
  assert.ok(half.intensity < full.intensity && half.intensity > 5);

  // Verify flicker triggers at low battery when wave peaks (> 0.42)
  let sawFlickerDrop = false;
  for (let t = 0; t < 2.0; t += 0.03) {
    const low = computeFlashlightParams(true, 10, 20, t);
    if (low.intensity < 2.5) {
      sawFlickerDrop = true;
      break;
    }
  }
  assert.equal(sawFlickerDrop, true);
});

test('computeLightingRigState dims ambient/sun and thickens FogExp2 inside caves with controlled shadow budget', () => {
  const outdoor = computeLightingRigState(1, 0, 1, true, true, 'medium', true, false);
  const insideCave = computeLightingRigState(1, 1, 1, true, true, 'medium', true, false);

  assert.ok(outdoor.ambientIntensity <= 0.1, 'Outdoor ambient should stay controlled');
  assert.ok(insideCave.ambientIntensity <= 0.03, 'Cave ambient should be very low');
  assert.ok(insideCave.hemiIntensity < outdoor.hemiIntensity * 0.25);
  assert.ok(insideCave.sunIntensity < outdoor.sunIntensity * 0.15);
  assert.ok(insideCave.fogDensity > outdoor.fogDensity * 3, 'Cave FogExp2 density must thicken noticeably');
  assert.equal(insideCave.fogColorHex, 0x131311);

  // Controlled shadow budget: disable sun shadow pass when deep inside cave with flashlight shadows enabled
  assert.equal(outdoor.castSunShadow, true);
  assert.equal(outdoor.castFlashShadow, true);
  assert.equal(insideCave.castFlashShadow, true);
  assert.equal(insideCave.castSunShadow, false);
  assert.equal(insideCave.flashShadowSize, 512);

  // Software GL keeps shadows disabled for smooth FPS
  const swCave = computeLightingRigState(1, 1, 1, true, true, 'high', true, true);
  assert.equal(swCave.castFlashShadow, false);
  assert.equal(swCave.castSunShadow, false);

  // High shadow tier bumps flashlight shadow map to 1024 on hardware WebGL
  const highCave = computeLightingRigState(2, 1, 1, true, true, 'high', true, false);
  assert.equal(highCave.flashShadowSize, 1024);
});
