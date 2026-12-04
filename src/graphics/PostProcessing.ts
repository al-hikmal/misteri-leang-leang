import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import type { EffectiveRenderConfig } from './GraphicsSettings';

const SharpnessShader = {
  uniforms: {
    tDiffuse: { value: null },
    resolution: { value: new THREE.Vector2(1920, 1080) },
    amount: { value: 0.25 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 resolution;
    uniform float amount;
    varying vec2 vUv;
    void main() {
      vec2 texel = 1.0 / resolution;
      vec4 center = texture2D(tDiffuse, vUv);
      vec4 n = texture2D(tDiffuse, vUv + vec2(0.0, texel.y));
      vec4 s = texture2D(tDiffuse, vUv - vec2(0.0, texel.y));
      vec4 e = texture2D(tDiffuse, vUv + vec2(texel.x, 0.0));
      vec4 w = texture2D(tDiffuse, vUv - vec2(texel.x, 0.0));
      vec4 sharpened = center * (1.0 + 4.0 * amount) - (n + s + e + w) * amount;
      gl_FragColor = clamp(sharpened, 0.0, 1.0);
    }
  `,
};

export class PostProcessingPipeline {
  private composer: EffectComposer | null = null;
  private renderPass: RenderPass | null = null;
  private smaaPass: SMAAPass | null = null;
  private sharpnessPass: ShaderPass | null = null;
  private outputPass: OutputPass | null = null;
  private active = false;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
  ) {}

  public configure(width: number, height: number, config: EffectiveRenderConfig): void {
    const needsPipeline = config.useSMAA || config.sharpness > 0.05;
    if (!needsPipeline) {
      this.dispose();
      this.active = false;
      return;
    }

    if (!this.composer) {
      this.composer = new EffectComposer(this.renderer);
      this.renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(this.renderPass);

      this.smaaPass = new SMAAPass();
      this.composer.addPass(this.smaaPass);

      this.sharpnessPass = new ShaderPass(SharpnessShader);
      this.composer.addPass(this.sharpnessPass);

      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
    }

    if (this.smaaPass) {
      this.smaaPass.enabled = config.useSMAA;
    }
    if (this.sharpnessPass) {
      this.sharpnessPass.enabled = config.sharpness > 0.05;
      this.sharpnessPass.uniforms.amount.value = config.sharpness * 0.45;
      this.sharpnessPass.uniforms.resolution.value.set(
        Math.max(1, width * config.pixelRatio),
        Math.max(1, height * config.pixelRatio),
      );
    }

    this.composer.setPixelRatio(config.pixelRatio);
    this.composer.setSize(width, height);
    this.active = true;
  }

  public render(): void {
    if (this.active && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  public dispose(): void {
    this.composer?.dispose();
    this.renderPass?.dispose();
    this.smaaPass?.dispose();
    this.sharpnessPass?.dispose();
    this.outputPass?.dispose();
    this.composer = null;
    this.renderPass = null;
    this.smaaPass = null;
    this.sharpnessPass = null;
    this.outputPass = null;
    this.active = false;
  }
}
