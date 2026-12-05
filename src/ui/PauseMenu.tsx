import React from 'react';
import type { AudioSettings, DeviceMode, GraphicsSettings } from '../core/GameState';
import { SettingsMenu } from './SettingsMenu';

interface PauseMenuProps {
  showSettings: boolean;
  onToggleSettings: (open: boolean) => void;
  graphicsSettings: GraphicsSettings;
  audioSettings: AudioSettings;
  cameraMode: 'firstPerson' | 'thirdPerson';
  deviceMode: DeviceMode;
  onUpdateGraphics: (g: GraphicsSettings) => void;
  onUpdateAudio: (a: AudioSettings) => void;
  onUpdateDeviceMode: (mode: DeviceMode) => void;
  onChangeCameraMode: (m: 'firstPerson' | 'thirdPerson') => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseMenu: React.FC<PauseMenuProps> = ({
  showSettings,
  onToggleSettings,
  graphicsSettings,
  audioSettings,
  cameraMode,
  deviceMode,
  onUpdateGraphics,
  onUpdateAudio,
  onUpdateDeviceMode,
  onChangeCameraMode,
  onResume,
  onRestart,
  onReturnTitle,
}) => {
  if (showSettings) {
    return (
      <SettingsMenu
        graphicsSettings={graphicsSettings}
        audioSettings={audioSettings}
        cameraMode={cameraMode}
        deviceMode={deviceMode}
        onUpdateGraphics={onUpdateGraphics}
        onUpdateAudio={onUpdateAudio}
        onChangeDeviceMode={onUpdateDeviceMode}
        onChangeCameraMode={onChangeCameraMode}
        onClose={() => onToggleSettings(false)}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-30 pointer-events-auto bg-[#0c0b09]/80 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#191611] border border-[#c89b4b]/45 rounded-lg p-6 flex flex-col gap-3 shadow-2xl">
        <div className="border-b border-[#8e7446]/30 pb-3">
          <div className="text-xs tracking-[0.18em] text-[#d6b16a]">EKSPEDISI DIJEDA</div>
          <h2 className="font-display text-2xl text-[#f3ece0] mt-0.5">Pause Menu</h2>
        </div>

        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 px-4 bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded text-sm cursor-pointer"
        >
          Lanjutkan Ekspedisi [Esc]
        </button>
        <button
          type="button"
          onClick={() => onToggleSettings(true)}
          className="w-full py-2.5 px-4 bg-[#242018] hover:bg-[#312b20] text-[#f3ece0] border border-[#8e7446]/35 rounded text-sm cursor-pointer"
        >
          Pengaturan Perangkat, Grafis & Audio
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full py-2.5 px-4 bg-[#242018] hover:bg-[#312b20] text-[#f3ece0] border border-[#8e7446]/35 rounded text-sm cursor-pointer"
        >
          Ulangi Level Ini
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full py-2.5 px-4 bg-[#1c1812] hover:bg-[#2a231a] text-[#d6cbb6] border border-[#8e7446]/25 rounded text-sm cursor-pointer"
        >
          Kembali ke Menu Utama
        </button>
      </div>
    </div>
  );
};
