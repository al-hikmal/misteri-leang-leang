import React from 'react';
import type { InteractablePayload } from '../systems/Interaction';

interface InspectionModalProps {
  item: InteractablePayload;
  onConfirm: () => void;
  onClose: () => void;
}

const ArtifactIllustration: React.FC<{ visualType: InteractablePayload['visualType'] }> = ({ visualType }) => {
  if (visualType === 'hand_stencil') {
    return (
      <svg viewBox="0 0 180 120" className="w-full h-36 rounded border border-[#a88243]/30 bg-[#8a7861]">
        <defs>
          <radialGradient id="ochreGlow" cx="50%" cy="55%" r="48%">
            <stop offset="0%" stopColor="#8a2a1b" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#7a2d1d" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#8a7861" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="180" height="120" fill="url(#ochreGlow)" />
        <g fill="#bfb097">
          <ellipse cx="90" cy="78" rx="16" ry="20" />
          <rect x="65" y="54" width="7" height="24" rx="3.5" transform="rotate(-24 68 66)" />
          <rect x="76" y="34" width="7" height="28" rx="3.5" transform="rotate(-8 79 48)" />
          <rect x="88" y="30" width="7" height="31" rx="3.5" />
          <rect x="100" y="35" width="7" height="28" rx="3.5" transform="rotate(10 103 49)" />
          <rect x="111" y="45" width="6.5" height="23" rx="3" transform="rotate(20 114 56)" />
        </g>
      </svg>
    );
  }

  if (visualType === 'map') {
    return (
      <svg viewBox="0 0 180 120" className="w-full h-36 rounded border border-[#a88243]/30 bg-[#d8c7a2]">
        <ellipse cx="58" cy="56" rx="30" ry="20" fill="none" stroke="#85653b" strokeWidth="1.3" />
        <ellipse cx="58" cy="56" rx="18" ry="12" fill="none" stroke="#85653b" strokeWidth="1.3" />
        <ellipse cx="126" cy="72" rx="26" ry="18" fill="none" stroke="#85653b" strokeWidth="1.3" />
        <path
          d="M28 102 Q75 74 92 52 T146 22"
          fill="none"
          stroke="#9c3b28"
          strokeWidth="2.5"
          strokeDasharray="5 3"
        />
        <circle cx="146" cy="22" r="4" fill="#9c3b28" />
        <text x="14" y="18" fill="#3a2b1c" fontSize="9" fontWeight="bold">
          KARST MAROS-PANGKEP
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 180 120" className="w-full h-36 rounded border border-[#a88243]/30 bg-[#232018]">
      <path d="M10 105 L44 38 L72 68 L98 24 L132 62 L170 105 Z" fill="#464035" />
      <rect x="74" y="76" width="32" height="29" fill="#2c2419" stroke="#c89b4b" strokeWidth="1.5" />
      <circle cx="144" cy="28" r="10" fill="#d6b16a" opacity="0.8" />
    </svg>
  );
};

export const InspectionModal: React.FC<InspectionModalProps> = ({ item, onConfirm, onClose }) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex items-end md:items-center justify-end p-4 md:p-8">
      <div className="pointer-events-auto w-full max-w-md max-h-[90vh] overflow-y-auto archaeo-scroll bg-[#181510]/96 border border-[#c89b4b]/50 rounded-lg p-5 shadow-2xl flex flex-col gap-3.5">
        <div className="text-xs text-[#d6b16a] tracking-wide">
          {item.category} · {item.classification}
        </div>
        <h2 className="font-display text-xl text-[#f6efe2] leading-snug">{item.title}</h2>
        <ArtifactIllustration visualType={item.visualType} />
        <p className="text-sm text-[#e3d9c6] leading-relaxed">{item.detail}</p>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#8e7446]/25">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs bg-[#262119] hover:bg-[#332c21] text-[#d6cbb6] rounded cursor-pointer"
          >
            Tutup [Esc]
          </button>
          <button
            type="button"
            onClick={onConfirm}
            data-testid="inspect-confirm-btn"
            className="px-4 py-2 text-xs font-semibold bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] rounded cursor-pointer"
          >
            {item.actionLabel ?? 'Simpan & Lanjutkan [E]'}
          </button>
        </div>
      </div>
    </div>
  );
};
