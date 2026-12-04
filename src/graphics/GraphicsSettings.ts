import type {
  AntiAliasingMode,
  GraphicsPreset,
  GraphicsSettings,
  QualityTier,
  RenderScaleOption,
  ResolutionOption,
  ShadowQualityTier,
} from '../core/GameState';
import { GRAPHICS_PRESETS } from '../core/GameState';

export interface EffectiveRenderConfig {
  pixelRatio: number;
  maxAnisotropyCap: number;
  shadowMapSize: number;
  shadowsEnabled: boolean;
  fogMultiplier: number;
  farClip: number;
  useSMAA: boolean;
  useMSAA: boolean;
  ambientOcclusion: boolean;
  sharpness: number;
  virtualMaxWidth: number;
  virtualMaxHeight: number;
}

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function parseResolution(res: ResolutionOption): { width: number; height: number } {
  const [w, h] = res.split('x').map(Number);
  return { width: w || 1920, height: h || 1080 };
}

export function resolveEffectiveRenderConfig(
  settings: GraphicsSettings,
  isSoftwareGl: boolean,
  devicePixelRatio = 1,
  maxDeviceAnisotropy = 8,
): EffectiveRenderConfig {
  const { width: virtualMaxWidth, height: virtualMaxHeight } = parseResolution(settings.resolution);

  const shadowMapByTier: Record<ShadowQualityTier, number> = {
    low: 512,
    medium: 1024,
    high: 2048,
  };

  const anisotropyByTier: Record<QualityTier, number> = {
    low: 1,
    medium: 4,
    high: 8,
    ultra: 16,
  };

  const farByTier: Record<ShadowQualityTier, { far: number; fogMult: number }> = {
    low: { far: 130, fogMult: 1.35 },
    medium: { far: 210, fogMult: 1.0 },
    high: { far: 320, fogMult: 0.78 },
  };

  const view = farByTier[settings.viewDistance];

  if (isSoftwareGl) {
    return {
      pixelRatio: 1,
      maxAnisotropyCap: 1,
      shadowMapSize: 512,
      shadowsEnabled: false,
      fogMultiplier: view.fogMult,
      farClip: view.far,
      useSMAA: false,
      useMSAA: false,
      ambientOcclusion: false,
      sharpness: 0,
      virtualMaxWidth,
      virtualMaxHeight,
    };
  }

  const baseRatio = Math.min(devicePixelRatio, 2) * settings.renderScale;
  const pixelRatio = Math.max(0.5, Math.min(2.25, baseRatio));

  return {
    pixelRatio,
    maxAnisotropyCap: Math.min(maxDeviceAnisotropy, anisotropyByTier[settings.textureQuality]),
    shadowMapSize: shadowMapByTier[settings.shadowQuality],
    shadowsEnabled: true,
    fogMultiplier: view.fogMult,
    farClip: view.far,
    useSMAA: settings.antiAliasing === 'smaa',
    useMSAA: settings.antiAliasing === 'msaa',
    ambientOcclusion: settings.ambientOcclusion,
    sharpness: settings.sharpness,
    virtualMaxWidth,
    virtualMaxHeight,
  };
}

export function applyPresetToSettings(preset: GraphicsPreset): GraphicsSettings {
  return {
    preset,
    ...GRAPHICS_PRESETS[preset],
  };
}

export const RESOLUTION_OPTIONS: ResolutionOption[] = ['1280x720', '1920x1080', '2560x1440'];
export const RENDER_SCALE_OPTIONS: { value: RenderScaleOption; label: string }[] = [
  { value: 0.5, label: '50%' },
  { value: 0.75, label: '75%' },
  { value: 1.0, label: '100%' },
  { value: 1.25, label: '125%' },
];
export const TEXTURE_QUALITY_OPTIONS: QualityTier[] = ['low', 'medium', 'high', 'ultra'];
export const AA_OPTIONS: { value: AntiAliasingMode; label: string }[] = [
  { value: 'off', label: 'Off' },
  { value: 'msaa', label: 'MSAA' },
  { value: 'smaa', label: 'SMAA' },
];
export const SHADOW_OPTIONS: ShadowQualityTier[] = ['low', 'medium', 'high'];
