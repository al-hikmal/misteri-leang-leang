import React from 'react';

interface LevelTransitionProps {
  title: string;
  subtitle: string;
  score: number;
  researchCount: number;
  onContinue: () => void;
}

export const LevelTransition: React.FC<LevelTransitionProps> = ({
  title,
  subtitle,
  score,
  researchCount,
  onContinue,
}) => {
  return (
    <div className="fixed inset-0 z-40 pointer-events-auto bg-[#0f0d0a]/96 flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-[#191611] border border-[#c89b4b]/55 rounded-lg p-7 text-center flex flex-col gap-5 shadow-2xl">
        <div className="text-xs tracking-[0.22em] text-[#d6b16a]">TRANSISI BAB EKSPEDISI</div>
        <h2 className="font-display text-2xl sm:text-3xl text-[#f6efe2]">{title}</h2>
        <p className="text-sm text-[#cfc4ae] leading-relaxed">{subtitle}</p>

        <div className="grid grid-cols-2 gap-3 bg-[#211d16] border border-[#8e7446]/30 rounded-md p-4">
          <div>
            <div className="text-[11px] text-[#b5aa94]">SKOR EKSPEDISI</div>
            <div className="text-xl font-bold text-[#e3b967] font-mono-tabular">{Math.round(score)}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#b5aa94]">DOKUMENTASI TERKUMPUL</div>
            <div className="text-xl font-bold text-[#f3ece0] font-mono-tabular">{researchCount}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onContinue}
          data-testid="transition-continue-btn"
          className="w-full py-3 px-5 bg-[#c89b4b] hover:bg-[#d8ac5c] text-[#17130d] font-semibold rounded-md text-sm transition-colors cursor-pointer"
        >
          Lanjutkan Perjalanan
        </button>
      </div>
    </div>
  );
};
