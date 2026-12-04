import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GraphicsSettings } from '../core/GameState';
import {
  detectSoftwareWebGL,
  resolveEffectiveRenderConfig,
  type EffectiveRenderConfig,
} from '../graphics/GraphicsSettings';
import { PostProcessingPipeline } from '../graphics/PostProcessing';

export class RendererManager {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly isSoftwareGl: boolean;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly postProcessing: PostProcessingPipeline;
  public effectiveConfig: EffectiveRenderConfig;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private resizeObserver: ResizeObserver | null = null;
  public onAfterResize: (() => void) | null = null;

  constructor(
    private container: HTMLElement,
    initialGraphics: GraphicsSettings,
  ) {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.effectiveConfig = resolveEffectiveRenderConfig(
      initialGraphics,
      this.isSoftwareGl,
      typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      8,
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialGraphics.antiAliasing === 'msaa',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = this.effectiveConfig.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.12, this.effectiveConfig.farClip);

    // Mandatory studio/outdoor PBR reflection environment
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.6;
    pmrem.dispose();

    this.postProcessing = new PostProcessingPipeline(this.renderer, this.scene, this.camera);

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.applyGraphicsSettings(initialGraphics);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);
  }

  public applyGraphicsSettings(settings: GraphicsSettings): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.effectiveConfig = resolveEffectiveRenderConfig(
      settings,
      this.isSoftwareGl,
      typeof window !== 'undefined' ? window.devicePixelRatio : 1,
      maxAniso,
    );

    this.renderer.shadowMap.enabled = this.effectiveConfig.shadowsEnabled;
    this.camera.far = this.effectiveConfig.farClip;
    this.camera.updateProjectionMatrix();

    this.handleResize();
  }

  public handleResize(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    const targetRatio = this.effectiveConfig.pixelRatio;
    const capScale = Math.min(
      1,
      this.effectiveConfig.virtualMaxWidth / Math.max(1, width * targetRatio),
      this.effectiveConfig.virtualMaxHeight / Math.max(1, height * targetRatio),
    );
    const effectiveRatio = Math.max(0.5, targetRatio * capScale);
    const clampedConfig =
      Math.abs(effectiveRatio - targetRatio) < 0.01
        ? this.effectiveConfig
        : { ...this.effectiveConfig, pixelRatio: effectiveRatio };

    this.renderer.setPixelRatio(effectiveRatio);
    this.renderer.setSize(width, height, false);
    this.postProcessing.configure(width, height, clampedConfig);
    this.onAfterResize?.();
  }

  public prewarmShaders(): void {
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  public render(): void {
    this.postProcessing.render();
  }

  public dispose(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.postProcessing.dispose();
    this.envRenderTarget?.dispose();
    this.envRenderTarget = null;
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
