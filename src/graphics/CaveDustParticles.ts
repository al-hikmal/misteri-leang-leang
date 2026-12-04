import * as THREE from 'three';

const DUST_VERTEX_SHADER = `
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aScale;
  varying float vAlpha;
  varying vec3 vWorldPos;

  uniform float uTime;
  uniform float uPointScale;

  void main() {
    vec3 pos = position;
    // Gentle Brownian thermal drift completely on GPU (0 CPU buffer uploads per frame)
    pos.x += sin(uTime * aSpeed + aPhase) * 0.42;
    pos.y += mod(uTime * aSpeed * 0.22 + aPhase, 2.2) - 1.1;
    pos.z += cos(uTime * aSpeed * 0.85 + aPhase * 1.37) * 0.42;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;

    vec4 mvPos = viewMatrix * worldPos;
    float dist = max(0.8, -mvPos.z);
    gl_PointSize = clamp((aScale * uPointScale) / dist, 1.5, 16.0);

    // Subtle shimmer per particle
    vAlpha = 0.55 + 0.45 * sin(uTime * 1.4 + aPhase * 2.1);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DUST_FRAGMENT_SHADER = `
  uniform sampler2D uSprite;
  uniform vec3 uFlashPos;
  uniform vec3 uFlashDir;
  uniform float uFlashCosAngle;
  uniform float uFlashRange;
  uniform float uFlashActive;
  uniform float uCaveFactor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;

  varying float vAlpha;
  varying vec3 vWorldPos;

  void main() {
    vec4 tex = texture2D(uSprite, gl_PointCoord);
    if (tex.a < 0.04) discard;

    // Base ambient visibility: subtle dust motes in cave/valley air
    float baseAlpha = mix(0.14, 0.12, uCaveFactor) * vAlpha;
    vec3 baseColor = mix(vec3(0.84, 0.80, 0.70), vec3(0.45, 0.44, 0.42), uCaveFactor);

    // Real-time SpotLight cone scatter illumination on floating dust particles
    float beamBoost = 0.0;
    if (uFlashActive > 0.5) {
      vec3 toParticle = vWorldPos - uFlashPos;
      float d = length(toParticle);
      if (d > 0.15 && d < uFlashRange) {
        vec3 dir = toParticle / d;
        float alignment = dot(dir, uFlashDir);
        float cone = smoothstep(uFlashCosAngle - 0.10, uFlashCosAngle + 0.06, alignment);
        float atten = 1.0 - smoothstep(1.5, uFlashRange, d);
        beamBoost = cone * atten * 1.12;
      }
    }

    vec3 litColor = mix(baseColor, vec3(1.0, 0.90, 0.68), clamp(beamBoost * 1.35, 0.0, 1.0));
    float finalAlpha = clamp((baseAlpha + beamBoost * 0.82) * tex.a, 0.0, 0.95);

    // Match scene FogExp2 attenuation
    float camDist = length(vWorldPos - uFlashPos);
    float fogFactor = 1.0 - exp(-uFogDensity * uFogDensity * camDist * camDist);
    vec3 fogged = mix(litColor, uFogColor, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(fogged, finalAlpha * (1.0 - clamp(fogFactor * 0.75, 0.0, 0.85)));
  }
`;

function createSoftDustTexture(): THREE.Texture {
  if (typeof document === 'undefined') {
    return new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.35, 'rgba(255, 248, 232, 0.68)');
    grad.addColorStop(1, 'rgba(255, 248, 232, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface DustDistributionConfig {
  levelId: number;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  caveAnchors: Array<{ x: number; z: number }>;
  isSoftwareGl: boolean;
}

/**
 * Single-draw-call GPU-animated dust particle system that responds dynamically
 * to the player's SpotLight cone, cave proximity, and scene FogExp2.
 */
export class CaveDustParticles {
  public readonly points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly spriteTex: THREE.Texture;
  private readonly uniforms: Record<string, THREE.IUniform>;

  constructor() {
    this.spriteTex = createSoftDustTexture();

    this.uniforms = {
      uTime: { value: 0 },
      uPointScale: { value: 22 },
      uSprite: { value: this.spriteTex },
      uFlashPos: { value: new THREE.Vector3() },
      uFlashDir: { value: new THREE.Vector3(0, 0, -1) },
      uFlashCosAngle: { value: Math.cos(Math.PI / 5.6) },
      uFlashRange: { value: 24 },
      uFlashActive: { value: 0 },
      uCaveFactor: { value: 0 },
      uFogColor: { value: new THREE.Color(0xc2d3db) },
      uFogDensity: { value: 0.011 },
    };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(new Float32Array(1), 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(new Float32Array(1), 1));
    geo.setAttribute('aScale', new THREE.BufferAttribute(new Float32Array(1), 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: DUST_VERTEX_SHADER,
      fragmentShader: DUST_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
  }

  public configureForLevel(cfg: DustDistributionConfig): void {
    const count = cfg.levelId === 0 ? 75 : cfg.isSoftwareGl ? 115 : 220;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);
    const speeds = new Float32Array(count);
    const scales = new Float32Array(count);

    // Deterministic seeded PRNG for consistent cave/valley dust layout
    let seed = 1337 + cfg.levelId * 97;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const caveCount = cfg.caveAnchors.length > 0 ? Math.floor(count * 0.45) : 0;

    for (let i = 0; i < count; i++) {
      let px: number;
      let py: number;
      let pz: number;

      if (i < caveCount) {
        // Dense atmospheric cave dust suspended inside cave alcoves
        const anchor = cfg.caveAnchors[i % cfg.caveAnchors.length];
        const ang = nextRand() * Math.PI * 2;
        const rad = nextRand() * 3.4;
        px = anchor.x + Math.cos(ang) * rad;
        py = 0.55 + nextRand() * 2.55;
        pz = anchor.z + Math.sin(ang) * rad;
      } else {
        const spanX = cfg.bounds.maxX - cfg.bounds.minX;
        const spanZ = cfg.bounds.maxZ - cfg.bounds.minZ;
        px = cfg.bounds.minX + nextRand() * spanX;
        py = cfg.levelId === 0 ? 0.5 + nextRand() * 2.6 : 0.65 + nextRand() * 3.6;
        pz = cfg.bounds.minZ + nextRand() * spanZ;
      }

      positions[i * 3] = px;
      positions[i * 3 + 1] = py;
      positions[i * 3 + 2] = pz;

      phases[i] = nextRand() * Math.PI * 2;
      speeds[i] = 0.28 + nextRand() * 0.52;
      scales[i] = cfg.levelId === 0 ? 0.7 + nextRand() * 0.7 : 0.85 + nextRand() * 1.15;
    }

    const geo = this.points.geometry;
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.computeBoundingSphere();
  }

  public update(
    elapsed: number,
    flashOrigin: THREE.Vector3,
    flashDir: THREE.Vector3,
    flashActive: boolean,
    flashAngleRad: number,
    caveFactor: number,
    fogColorHex: number,
    fogDensity: number,
  ): void {
    this.uniforms.uTime.value = elapsed;
    (this.uniforms.uFlashPos.value as THREE.Vector3).copy(flashOrigin);
    (this.uniforms.uFlashDir.value as THREE.Vector3).copy(flashDir);
    this.uniforms.uFlashCosAngle.value = Math.cos(flashAngleRad);
    this.uniforms.uFlashActive.value = flashActive ? 1 : 0;
    this.uniforms.uCaveFactor.value = caveFactor;
    (this.uniforms.uFogColor.value as THREE.Color).setHex(fogColorHex);
    this.uniforms.uFogDensity.value = fogDensity;
  }

  public dispose(): void {
    this.points.geometry.dispose();
    this.points.material.dispose();
    this.spriteTex.dispose();
  }
}
