import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import type { ShadowQualityTier } from '../core/GameState';
import {
  computeCaveProximityFactor,
  computeFlashlightParams,
  computeLightingRigState,
  type CaveZone,
} from './CaveLightingMath';

const _camForward = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _beamMid = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _flipXQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI);

export class LightingRig {
  public readonly ambientLight: THREE.AmbientLight;
  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly fillLight: THREE.DirectionalLight;
  public readonly flashlight: THREE.SpotLight;
  public readonly flashlightTarget: THREE.Object3D;
  public readonly flashlightBounce: THREE.PointLight;

  private readonly beamCone: THREE.Mesh<THREE.ConeGeometry, THREE.ShaderMaterial>;
  private readonly sky: Sky;
  private levelLights: THREE.Light[] = [];

  public currentCaveFactor = 0;
  public currentFogColorHex = 0xc2d3db;
  public currentFogDensity = 0.0115;
  public readonly currentFlashOrigin = new THREE.Vector3();
  public readonly currentFlashDir = new THREE.Vector3(0, 0, -1);
  public currentFlashActive = false;

  constructor(private scene: THREE.Scene) {
    // Procedural physical Sky dome for outdoor Sulawesi karst atmosphere
    this.sky = new Sky();
    this.sky.scale.setScalar(4500);
    this.sky.visible = false;
    this.scene.add(this.sky);

    // Intentionally low ambient floor so cave alcoves and shadowed reliefs preserve depth
    this.ambientLight = new THREE.AmbientLight(0xd9d2c5, 0.06);
    this.scene.add(this.ambientLight);

    // Warm tropical directional key light
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
    this.sunLight.position.set(26, 38, 22);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 32;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.026;
    this.sunLight.shadow.radius = 2.4;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Cool sky / warm tropical earth hemisphere fill
    this.hemiLight = new THREE.HemisphereLight(0x9ec9eb, 0x463d2c, 0.62);
    this.scene.add(this.hemiLight);

    // Subtle cool sky-bounce fill light from opposite azimuth
    this.fillLight = new THREE.DirectionalLight(0xc2d8ee, 0.38);
    this.fillLight.position.set(-22, 18, -20);
    this.scene.add(this.fillLight);

    // Player real-3D SpotLight flashlight (follows camera with controlled shadows)
    this.flashlight = new THREE.SpotLight(0xfff0cf, 0, 34, Math.PI / 5.6, 0.58, 1.55);
    this.flashlight.castShadow = false;
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.camera.near = 0.35;
    this.flashlight.shadow.camera.far = 32;
    this.flashlight.shadow.focus = 0.9;
    this.flashlight.shadow.bias = -0.00045;
    this.flashlight.shadow.normalBias = 0.025;
    this.flashlightTarget = new THREE.Object3D();
    this.scene.add(this.flashlight);
    this.scene.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Close-range handheld bounce spill (no shadow pass, 0 FPS penalty)
    this.flashlightBounce = new THREE.PointLight(0xffe4b3, 0, 5.5, 1.8);
    this.scene.add(this.flashlightBounce);

    // Subtle Fresnel-softened volumetric light cone (no sharp polygon edge in FPV)
    const beamLen = 9.0;
    const beamRadius = Math.tan(Math.PI / 5.6) * beamLen * 0.72;
    const beamGeo = new THREE.ConeGeometry(beamRadius, beamLen, 24, 1, true);
    const beamMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(0xfff0c8) },
        uOpacity: { value: 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying float vViewDist;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewDist = -mvPos.z;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying float vViewDist;
        void main() {
          float fresnel = pow(abs(vNormalView.z), 2.8);
          float axialFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.25, 1.0 - vUv.y);
          float nearFade = smoothstep(0.9, 3.2, vViewDist);
          float alpha = uOpacity * fresnel * axialFade * nearFade;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.beamCone = new THREE.Mesh(beamGeo, beamMat);
    this.beamCone.visible = false;
    this.beamCone.frustumCulled = false;
    this.beamCone.renderOrder = 3;
    this.scene.add(this.beamCone);
  }

  private setSunFromAngles(elevationDeg: number, azimuthDeg: number, distance = 48): void {
    const phi = THREE.MathUtils.degToRad(90 - elevationDeg);
    const theta = THREE.MathUtils.degToRad(azimuthDeg);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);

    const uniforms = this.sky.material.uniforms;
    uniforms['sunPosition'].value.copy(sunDir);

    this.sunLight.position.copy(sunDir).multiplyScalar(distance);
    this.fillLight.position.set(-sunDir.x * 28, Math.max(12, sunDir.y * 22), -sunDir.z * 28);
  }

  public configureForLevel(
    levelId: number,
    shadowMapSize: number,
    shadowsEnabled: boolean,
    fogMult: number,
    ambientOcclusion = true,
  ): void {
    this.clearLevelLights();
    this.currentCaveFactor = 0;

    this.sunLight.castShadow = shadowsEnabled;
    if (this.sunLight.shadow.mapSize.x !== shadowMapSize) {
      this.sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      this.sunLight.shadow.map?.dispose();
      this.sunLight.shadow.map = null;
    }

    const initialRig = computeLightingRigState(
      levelId,
      0,
      fogMult,
      ambientOcclusion,
      shadowsEnabled,
      shadowMapSize >= 2048 ? 'high' : shadowMapSize >= 1024 ? 'medium' : 'low',
      false,
      !shadowsEnabled,
    );

    this.ambientLight.intensity = initialRig.ambientIntensity;
    this.hemiLight.intensity = initialRig.hemiIntensity;
    this.sunLight.intensity = initialRig.sunIntensity;
    this.fillLight.intensity = initialRig.fillIntensity;
    this.scene.environmentIntensity = initialRig.envIntensity;
    this.currentFogColorHex = initialRig.fogColorHex;
    this.currentFogDensity = initialRig.fogDensity;

    if (levelId === 0) {
      this.sky.visible = false;
      this.scene.background = new THREE.Color(initialRig.fogColorHex);
      this.scene.fog = new THREE.FogExp2(initialRig.fogColorHex, initialRig.fogDensity);
      this.sunLight.color.setHex(0xffd79d);
      this.sunLight.position.set(4, 7, 5);
      this.hemiLight.color.setHex(0xe8d5b7);
      this.hemiLight.groundColor.setHex(0x2a1f16);

      const deskLamp = new THREE.PointLight(0xffb869, 3.0, 8.5, 1.8);
      deskLamp.position.set(0.75, 1.75, -0.35);
      this.scene.add(deskLamp);
      this.levelLights.push(deskLamp);
    } else if (levelId === 1) {
      this.sky.visible = true;
      const uniforms = this.sky.material.uniforms;
      uniforms['turbidity'].value = 4.6;
      uniforms['rayleigh'].value = 1.65;
      uniforms['mieCoefficient'].value = 0.0048;
      uniforms['mieDirectionalG'].value = 0.82;
      this.setSunFromAngles(26, 138, 52);

      this.scene.background = new THREE.Color(initialRig.fogColorHex);
      this.scene.fog = new THREE.FogExp2(initialRig.fogColorHex, initialRig.fogDensity);

      this.sunLight.color.setHex(0xffefcf);
      this.hemiLight.color.setHex(0xa3cce9);
      this.hemiLight.groundColor.setHex(0x453d2c);
      this.fillLight.color.setHex(0xbcd5ec);

      const postLight = new THREE.PointLight(0xffca7a, 1.65, 6.2, 1.8);
      postLight.position.set(-7.2, 2.7, 9.8);
      this.scene.add(postLight);
      this.levelLights.push(postLight);
    } else if (levelId === 3) {
      this.sky.visible = false;
      this.scene.background = new THREE.Color(initialRig.fogColorHex);
      this.scene.fog = new THREE.FogExp2(initialRig.fogColorHex, initialRig.fogDensity);

      // Subtle cool zenith oculus shaft through karst ceiling opening
      this.sunLight.color.setHex(0x9dc2d9);
      this.sunLight.position.set(3, 28, -2);
      this.hemiLight.color.setHex(0x637d94);
      this.hemiLight.groundColor.setHex(0x1f1912);
      this.fillLight.color.setHex(0x88a4bd);

      // Warm amber sanctum braziers flanking central dais & north terrace (no shadows for high FPS)
      const altarGlow = new THREE.PointLight(0xffae52, 2.4, 11.5, 1.6);
      altarGlow.position.set(0, 2.6, -2.5);
      const challengeGlow = new THREE.PointLight(0x8bc7d6, 1.4, 9.5, 1.7);
      challengeGlow.position.set(0, 2.5, -16.5);
      const brazierE = new THREE.PointLight(0xff9f45, 1.3, 8.5, 1.8);
      brazierE.position.set(7.8, 2.2, 6.5);
      const brazierW = new THREE.PointLight(0xff9f45, 1.3, 8.5, 1.8);
      brazierW.position.set(-7.8, 2.2, 6.5);

      this.scene.add(altarGlow, challengeGlow, brazierE, brazierW);
      this.levelLights.push(altarGlow, challengeGlow, brazierE, brazierW);
    } else {
      this.sky.visible = true;
      const uniforms = this.sky.material.uniforms;
      uniforms['turbidity'].value = 6.2;
      uniforms['rayleigh'].value = 2.1;
      uniforms['mieCoefficient'].value = 0.006;
      uniforms['mieDirectionalG'].value = 0.85;
      this.setSunFromAngles(17, -124, 52);

      this.scene.background = new THREE.Color(initialRig.fogColorHex);
      this.scene.fog = new THREE.FogExp2(initialRig.fogColorHex, initialRig.fogDensity);

      this.sunLight.color.setHex(0xffe0ad);
      this.hemiLight.color.setHex(0xc2d2de);
      this.hemiLight.groundColor.setHex(0x4a492e);
      this.fillLight.color.setHex(0xc4d4e3);
    }
  }

  public updateAtmosphere(
    levelId: number,
    playerPos: THREE.Vector3,
    caveZones: readonly CaveZone[],
    fogMult: number,
    ambientOcclusion: boolean,
    shadowsEnabled: boolean,
    shadowQuality: ShadowQualityTier,
    isSoftwareGl: boolean,
    dt: number,
  ): void {
    const targetCave = computeCaveProximityFactor(playerPos, caveZones);
    const alpha = 1 - Math.exp(-5.5 * Math.max(0.001, dt));
    this.currentCaveFactor = THREE.MathUtils.lerp(this.currentCaveFactor, targetCave, alpha);

    const rig = computeLightingRigState(
      levelId,
      this.currentCaveFactor,
      fogMult,
      ambientOcclusion,
      shadowsEnabled,
      shadowQuality,
      this.currentFlashActive,
      isSoftwareGl,
    );

    this.ambientLight.intensity = rig.ambientIntensity;
    this.hemiLight.intensity = rig.hemiIntensity;
    this.sunLight.intensity = rig.sunIntensity;
    this.fillLight.intensity = rig.fillIntensity;
    this.scene.environmentIntensity = rig.envIntensity;

    this.currentFogColorHex = rig.fogColorHex;
    this.currentFogDensity = rig.fogDensity;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(rig.fogColorHex);
      this.scene.fog.density = rig.fogDensity;
    }
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.setHex(rig.fogColorHex);
    }

    // Controlled shadow budget
    this.sunLight.castShadow = rig.castSunShadow;
    this.flashlight.castShadow = rig.castFlashShadow;
    if (rig.castFlashShadow && this.flashlight.shadow.mapSize.x !== rig.flashShadowSize) {
      this.flashlight.shadow.mapSize.set(rig.flashShadowSize, rig.flashShadowSize);
      this.flashlight.shadow.map?.dispose();
      this.flashlight.shadow.map = null;
    }
  }

  public updateFlashlightFromCamera(
    on: boolean,
    battery: number,
    camera: THREE.Camera,
    elapsed: number,
    flickerThreshold: number,
    isFirstPerson: boolean,
    levelId: number,
  ): void {
    const params = computeFlashlightParams(on, battery, flickerThreshold, elapsed);
    this.currentFlashActive = params.active;

    camera.getWorldDirection(_camForward);

    // Slight right-hand offset in FPV so shadows and beam parallax look natural
    _camOffset.set(isFirstPerson ? 0.14 : 0.2, -0.12, -0.15).applyQuaternion(camera.quaternion);
    this.currentFlashOrigin.copy(camera.position).add(_camOffset);
    this.currentFlashDir.copy(_camForward);

    this.flashlight.intensity = params.intensity;
    this.flashlight.distance = params.distance;
    this.flashlight.angle = params.angle;
    this.flashlight.penumbra = params.penumbra;
    this.flashlight.decay = params.decay;
    this.flashlightBounce.intensity = params.bounceIntensity;

    if (params.active) {
      this.flashlight.position.copy(this.currentFlashOrigin);
      this.flashlightTarget.position.copy(this.currentFlashOrigin).addScaledVector(_camForward, 12);
      this.flashlightBounce.position.copy(this.currentFlashOrigin).addScaledVector(_camForward, 0.85);

      const showBeam = levelId === 0 || this.currentCaveFactor > 0.12;
      this.beamCone.visible = showBeam;
      if (showBeam) {
        const beamLen = 9.0;
        _beamMid.copy(this.currentFlashOrigin).addScaledVector(_camForward, beamLen * 0.5);
        this.beamCone.position.copy(_beamMid);
        this.beamCone.quaternion.setFromUnitVectors(_upAxis, _camForward).multiply(_flipXQuat);
        const beamGain = levelId === 0 ? 0.65 : Math.min(1, this.currentCaveFactor * 1.15);
        this.beamCone.material.uniforms.uOpacity.value = params.volumetricOpacity * beamGain;
      }
    } else {
      this.flashlight.castShadow = false;
      this.beamCone.visible = false;
    }
  }

  public updateFlashlightOff(): void {
    this.currentFlashActive = false;
    this.flashlight.intensity = 0;
    this.flashlight.castShadow = false;
    this.flashlightBounce.intensity = 0;
    this.beamCone.visible = false;
  }

  private clearLevelLights(): void {
    for (const light of this.levelLights) {
      this.scene.remove(light);
    }
    this.levelLights = [];
  }

  public dispose(): void {
    this.clearLevelLights();
    this.sunLight.shadow.map?.dispose();
    this.flashlight.shadow.map?.dispose();
    this.sunLight.dispose();
    this.flashlight.dispose();
    this.flashlightBounce.dispose();
    this.fillLight.dispose();
    this.hemiLight.dispose();
    this.ambientLight.dispose();
    this.scene.remove(
      this.ambientLight,
      this.hemiLight,
      this.sunLight,
      this.sunLight.target,
      this.fillLight,
      this.flashlight,
      this.flashlightTarget,
      this.flashlightBounce,
      this.sky,
      this.beamCone,
    );
    this.sky.geometry.dispose();
    this.sky.material.dispose();
    this.beamCone.geometry.dispose();
    this.beamCone.material.dispose();
  }
}
