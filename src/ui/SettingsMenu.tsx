import React from 'react';
import type {
  AudioSettings,
  GraphicsPreset,
  GraphicsSettings,
  ShadowQualityTier,
  DeviceMode,
} from '../core/GameState';
import {
  AA_OPTIONS,
  applyPresetToSettings,
  RENDER_SCALE_OPTIONS,
  RESOLUTION_OPTIONS,
  SHADOW_OPTIONS,
  TEXTURE_QUALITY_OPTIONS,
} from '../graphics/GraphicsSettings';

interface SettingsMenuProps {
  graphicsSettings: GraphicsSettings;
  audioSettings: AudioSettings;
  cameraMode: 'firstPerson' | 'thirdPerson';
  deviceMode: DeviceMode;
  onUpdateGraphics: (g: GraphicsSettings) => void;
  onUpdateAudio: (a: AudioSettings) => void;
  onChangeCameraMode: (m: 'firstPerson' | 'thirdPerson') => void;
  onChangeDeviceMode: (mode: DeviceMode) => void;
  onClose: () => void;
}

export const SettingsMenu: React.FC<SettingsMenuProps> = ({
  graphicsSettings,
  audioSettings,
  cameraMode,
  deviceMode,
  onUpdateGraphics,
  onUpdateAudio,
  onChangeCameraMode,
  onChangeDeviceMode,
  onClose,
}) => {
  const updateG = <K extends keyof GraphicsSettings>(key: K, value: GraphicsSettings[K]) => {
    onUpdateGraphics({ ...graphicsSettings, [key]: value });
  };

  const updateA = <K extends keyof AudioSettings>(key: K, value: AudioSettings[K]) => {
    onUpdateAudio({ ...audioSettings, [key]: value });
  };

  return (
    <div className="fixed inset-0 z-40 pointer-events-auto bg-[#0c0b09]/85 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl bg-[#191611] border border-[#c89b4b]/45 rounded-lg p-6 max-h-[88vh] flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-[#8e7446]/30 pb-3">
          <div>
            <h2 className="font-display text-xl text-[#f3ece0]">Pengaturan Perangkat, Grafis & Audio</h2>
            <p className="text-xs text-[#b5aa94]">
              Resolusi internal menyesuaikan viewport browser dan kemampuan perangkat Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] rounded cursor-pointer whitespace-nowrap shrink-0"
          >
            Simpan & Tutup
          </button>
        </div>

        <div className="overflow-y-auto archaeo-scroll pr-2 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
          {/* Graphics Section */}
          <div className="flex flex-col gap-3.5">
            <h3 className="text-xs font-semibold tracking-wider text-[#d6b16a]">KUALITAS GRAFIS</h3>

            <label className="flex flex-col gap-1">
              <span className="text-xs text-[#c7bca7]">Preset Grafis</span>
              <div className="grid grid-cols-4 gap-1.5">
                {(['performance', 'balanced', 'quality', 'ultra'] as GraphicsPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onUpdateGraphics(applyPresetToSettings(p))}
                    className={`py-1.5 text-xs rounded border capitalize cursor-pointer ${
                      graphicsSettings.preset === p
                        ? 'bg-[#c89b4b] text-[#17130d] border-[#e3b967] font-semibold'
                        : 'bg-[#221e17] text-[#d6cbb6] border-[#8e7446]/30'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">Target Resolusi Buffer</span>
              <select
                value={graphicsSettings.resolution}
                onChange={(e) => updateG('resolution', e.target.value as GraphicsSettings['resolution'])}
                className="bg-[#221e17] border border-[#8e7446]/40 rounded px-2.5 py-1.5 text-xs text-[#f3ece0]"
              >
                {RESOLUTION_OPTIONS.map((res) => (
                  <option key={res} value={res}>
                    {res}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">Render Scale</span>
              <select
                value={graphicsSettings.renderScale}
                onChange={(e) => updateG('renderScale', Number(e.target.value) as GraphicsSettings['renderScale'])}
                className="bg-[#221e17] border border-[#8e7446]/40 rounded px-2.5 py-1.5 text-xs text-[#f3ece0]"
              >
                {RENDER_SCALE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">Texture Quality</span>
              <select
                value={graphicsSettings.textureQuality}
                onChange={(e) => updateG('textureQuality', e.target.value as GraphicsSettings['textureQuality'])}
                className="bg-[#221e17] border border-[#8e7446]/40 rounded px-2.5 py-1.5 text-xs text-[#f3ece0] capitalize"
              >
                {TEXTURE_QUALITY_OPTIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">Anti-Aliasing</span>
              <select
                value={graphicsSettings.antiAliasing}
                onChange={(e) => updateG('antiAliasing', e.target.value as GraphicsSettings['antiAliasing'])}
                className="bg-[#221e17] border border-[#8e7446]/40 rounded px-2.5 py-1.5 text-xs text-[#f3ece0]"
              >
                {AA_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">Shadow Quality</span>
              <select
                value={graphicsSettings.shadowQuality}
                onChange={(e) => updateG('shadowQuality', e.target.value as ShadowQualityTier)}
                className="bg-[#221e17] border border-[#8e7446]/40 rounded px-2.5 py-1.5 text-xs text-[#f3ece0] capitalize"
              >
                {SHADOW_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">View Distance</span>
              <select
                value={graphicsSettings.viewDistance}
                onChange={(e) => updateG('viewDistance', e.target.value as ShadowQualityTier)}
                className="bg-[#221e17] border border-[#8e7446]/40 rounded px-2.5 py-1.5 text-xs text-[#f3ece0] capitalize"
              >
                {SHADOW_OPTIONS.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#c7bca7]">Ambient Occlusion</span>
              <input
                type="checkbox"
                checked={graphicsSettings.ambientOcclusion}
                onChange={(e) => updateG('ambientOcclusion', e.target.checked)}
                className="accent-[#c89b4b] w-4 h-4"
              />
            </label>

            <label className="flex flex-col gap-1">
              <div className="flex justify-between text-xs text-[#c7bca7]">
                <span>Sharpness</span>
                <span className="font-mono-tabular">{Math.round(graphicsSettings.sharpness * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={graphicsSettings.sharpness}
                onChange={(e) => updateG('sharpness', Number(e.target.value))}
                className="accent-[#c89b4b]"
              />
            </label>
          </div>

          {/* Camera & Audio Section */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5">
              <h3 className="text-xs font-semibold tracking-wider text-[#d6b16a]">PERANGKAT & KONTROL</h3>
              <p className="text-xs text-[#b5aa94]">Pilih perangkat untuk menampilkan kontrol yang sesuai. Mode otomatis mendeteksi layar sentuh.</p>
              <div className="grid grid-cols-3 gap-2">
                {([
                  ['auto', 'Otomatis'],
                  ['computer', 'Komputer'],
                  ['mobile', 'HP / Tablet'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeDeviceMode(mode)}
                    aria-pressed={deviceMode === mode}
                    className={`py-2 px-2 text-xs rounded border cursor-pointer ${
                      deviceMode === mode
                        ? 'bg-[#c89b4b] text-[#17130d] border-[#e3b967] font-semibold'
                        : 'bg-[#221e17] text-[#d6cbb6] border-[#8e7446]/30'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#8f846f]">Komputer tetap menggunakan WASD dan mouse.</span>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-xs font-semibold tracking-wider text-[#d6b16a]">PERSPEKTIF KAMERA</h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeCameraMode('firstPerson')}
                  className={`py-2 text-xs rounded border cursor-pointer ${
                    cameraMode === 'firstPerson'
                      ? 'bg-[#c89b4b] text-[#17130d] border-[#e3b967] font-semibold'
                      : 'bg-[#221e17] text-[#d6cbb6] border-[#8e7446]/30'
                  }`}
                >
                  Orang Pertama (FPV)
                </button>
                <button
                  type="button"
                  onClick={() => onChangeCameraMode('thirdPerson')}
                  className={`py-2 text-xs rounded border cursor-pointer ${
                    cameraMode === 'thirdPerson'
                      ? 'bg-[#c89b4b] text-[#17130d] border-[#e3b967] font-semibold'
                      : 'bg-[#221e17] text-[#d6cbb6] border-[#8e7446]/30'
                  }`}
                >
                  Orang Ketiga (TPV)
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-3 pt-2 border-t border-[#8e7446]/25">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold tracking-wider text-[#d6b16a]">VOLUME AUDIO</h3>
                <label className="flex items-center gap-2 text-xs text-[#c7bca7] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={audioSettings.muted}
                    onChange={(e) => updateA('muted', e.target.checked)}
                    className="accent-[#c89b4b]"
                  />
                  Bisukan Semua
                </label>
              </div>

              {(
                [
                  ['masterVolume', 'Master Volume'],
                  ['musicVolume', 'Music Volume'],
                  ['sfxVolume', 'Sound Effect Volume'],
                  ['ambientVolume', 'Ambient Volume'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex flex-col gap-1">
                  <div className="flex justify-between text-xs text-[#c7bca7]">
                    <span>{label}</span>
                    <span className="font-mono-tabular">{Math.round(audioSettings[key] * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={audioSettings[key]}
                    onChange={(e) => updateA(key, Number(e.target.value))}
                    className="accent-[#c89b4b]"
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
