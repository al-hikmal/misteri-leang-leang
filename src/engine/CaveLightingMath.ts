import type { ShadowQualityTier } from '../core/GameState';

export interface CaveZone {
  id: string;
  x: number;
  z: number;
  innerRadius: number;
  outerRadius: number;
}

export interface FlashlightParams {
  active: boolean;
  intensity: number;
  distance: number;
  angle: number;
  penumbra: number;
  decay: number;
  bounceIntensity: number;
  volumetricOpacity: number;
}

export interface LightingRigState {
  ambientIntensity: number;
  hemiIntensity: number;
  sunIntensity: number;
  fillIntensity: number;
  envIntensity: number;
  fogColorHex: number;
  fogDensity: number;
  castSunShadow: boolean;
  castFlashShadow: boolean;
  flashShadowSize: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColorHex(hexA: number, hexB: number, t: number): number {
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(lerpNum(rA, rB, t));
  const g = Math.round(lerpNum(gA, gB, t));
  const b = Math.round(lerpNum(bA, bB, t));
  return (r << 16) | (g << 8) | b;
}

/**
 * Returns 0 (full outdoor) to 1 (deep inside cave alcove) using smoothstep falloff.
 */
export function computeCaveProximityFactor(
  playerPos: { x: number; z: number },
  zones: readonly CaveZone[],
): number {
  let maxFactor = 0;
  for (const zone of zones) {
    const dist = Math.hypot(playerPos.x - zone.x, playerPos.z - zone.z);
    if (dist <= zone.innerRadius) {
      return 1;
    }
    if (dist < zone.outerRadius) {
      const span = Math.max(0.001, zone.outerRadius - zone.innerRadius);
      const raw = 1 - (dist - zone.innerRadius) / span;
      const smooth = raw * raw * (3 - 2 * raw);
      if (smooth > maxFactor) maxFactor = smooth;
    }
  }
  return clamp01(maxFactor);
}

/**
 * Computes physical SpotLight flashlight parameters + close bounce fill + subtle beam opacity.
 */
export function computeFlashlightParams(
  on: boolean,
  battery: number,
  flickerThreshold: number,
  elapsed: number,
): FlashlightParams {
  const active = on && battery > 0;
  if (!active) {
    return {
      active: false,
      intensity: 0,
      distance: 34,
      angle: Math.PI / 5.6,
      penumbra: 0.58,
      decay: 1.55,
      bounceIntensity: 0,
      volumetricOpacity: 0,
    };
  }

  const chargeRatio = clamp01(0.45 + (battery / 100) * 0.55);
  let intensity = 12.4 * chargeRatio;
  if (battery < flickerThreshold) {
    const wave = Math.sin(elapsed * 26) * Math.cos(elapsed * 41);
    if (wave > 0.42) {
      intensity *= 0.22;
    }
  }

  return {
    active: true,
    intensity,
    distance: 34,
    angle: Math.PI / 5.6,
    penumbra: 0.58,
    decay: 1.55,
    bounceIntensity: 1.15 * (intensity / 12.4),
    volumetricOpacity: 0.052 * (intensity / 12.4),
  };
}

/**
 * Computes low ambient, hemisphere, sun, FogExp2 density/color, and controlled shadow toggles.
 */
export function computeLightingRigState(
  levelId: number,
  caveFactor: number,
  fogMult: number,
  ambientOcclusion: boolean,
  shadowsEnabled: boolean,
  shadowQuality: ShadowQualityTier,
  flashlightActive: boolean,
  isSoftwareGl: boolean,
): LightingRigState {
  const c = clamp01(caveFactor);

  if (levelId === 0) {
    return {
      ambientIntensity: 0.04,
      hemiIntensity: ambientOcclusion ? 0.24 : 0.34,
      sunIntensity: 0.55,
      fillIntensity: 0.14,
      envIntensity: 0.24,
      fogColorHex: 0x16120e,
      fogDensity: 0.042 * fogMult,
      castSunShadow: shadowsEnabled && !isSoftwareGl,
      castFlashShadow: shadowsEnabled && !isSoftwareGl && flashlightActive && shadowQuality !== 'low',
      flashShadowSize: shadowQuality === 'high' ? 1024 : 512,
    };
  }

  // Subterranean Karst Sanctum (Level 3 — The Lost Archive)
  if (levelId === 3) {
    const allowShadows = shadowsEnabled && !isSoftwareGl;
    const castFlashShadow = allowShadows && flashlightActive && shadowQuality !== 'low';
    // Even deeper shadow floor when stepping inside western Hidden Route cavern
    const deepAmb = lerpNum(0.03, 0.012, c);
    const deepHemi = lerpNum(ambientOcclusion ? 0.11 : 0.16, 0.04, c);
    const deepSun = lerpNum(0.32, 0.04, c);
    return {
      ambientIntensity: deepAmb,
      hemiIntensity: deepHemi,
      sunIntensity: deepSun,
      fillIntensity: lerpNum(0.08, 0.015, c),
      envIntensity: lerpNum(0.11, 0.025, c),
      fogColorHex: lerpColorHex(0x16181c, 0x0e0f12, c),
      fogDensity: lerpNum(0.028, 0.048, c) * fogMult,
      castSunShadow: allowShadows && !castFlashShadow,
      castFlashShadow,
      flashShadowSize: shadowQuality === 'high' ? 1024 : 512,
    };
  }

  // Outdoor baseline (kept intentionally moody/natural so dark alcoves contrast clearly)
  const isLevel1 = levelId === 1;
  const outdoorAmbient = isLevel1 ? 0.08 : 0.06;
  const outdoorHemi = (isLevel1 ? 0.62 : 0.54) * (ambientOcclusion ? 0.9 : 1.04);
  const outdoorSun = isLevel1 ? 2.15 : 2.1;
  const outdoorFill = isLevel1 ? 0.38 : 0.34;
  const outdoorEnv = ambientOcclusion ? 0.42 : 0.54;
  const outdoorFogColor = isLevel1 ? 0xc2d3db : 0xcfbda4;
  const outdoorFogDensity = (isLevel1 ? 0.0115 : 0.0108) * fogMult;

  // Deep Cave Alcove target (very low ambient, dark damp FogExp2, sunlight occluded)
  const caveAmbient = 0.012;
  const caveHemi = 0.032;
  const caveSun = 0.025;
  const caveFill = 0.012;
  const caveEnv = 0.02;
  const caveFogColor = 0x131311;
  const caveFogDensity = 0.052 * fogMult;

  // Controlled shadow budget: avoid running two expensive shadow maps simultaneously when deep inside cave
  const allowShadows = shadowsEnabled && !isSoftwareGl;
  const castFlashShadow = allowShadows && flashlightActive && shadowQuality !== 'low';
  const castSunShadow = allowShadows && !(castFlashShadow && c > 0.72);

  return {
    ambientIntensity: lerpNum(outdoorAmbient, caveAmbient, c),
    hemiIntensity: lerpNum(outdoorHemi, caveHemi, c),
    sunIntensity: lerpNum(outdoorSun, caveSun, c),
    fillIntensity: lerpNum(outdoorFill, caveFill, c),
    envIntensity: lerpNum(outdoorEnv, caveEnv, c),
    fogColorHex: lerpColorHex(outdoorFogColor, caveFogColor, c),
    fogDensity: lerpNum(outdoorFogDensity, caveFogDensity, c),
    castSunShadow,
    castFlashShadow,
    flashShadowSize: shadowQuality === 'high' ? 1024 : 512,
  };
}
