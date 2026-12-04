import React from 'react';

export const LoadingScreen: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 bg-[#12110e] flex flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="font-display text-2xl tracking-wider text-[#f3ece0]">MISTERI LEANG-LEANG</div>
      <div className="text-xs tracking-[0.18em] text-[#d6b16a]">MENYIAPKAN LINGKUNGAN KARST 3D...</div>
    </div>
  );
};
