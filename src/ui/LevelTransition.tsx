import React from 'react';

interface LevelTransitionProps {
  title: string;
  subtitle: string;
  targetLevel?: number;
  score: number;
  researchCount: number;
  onContinue: () => void;
}

export const LevelTransition: React.FC<LevelTransitionProps> = ({
  title,
  subtitle,
  targetLevel = 1,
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

        <div className="text-left bg-[#211d16] border border-[#8e7446]/30 rounded-md p-4">
          <div className="text-[10px] tracking-[0.16em] text-[#d6b16a]">CATATAN LAPANGAN</div>
          <p className="text-xs text-[#d8cdb8] leading-relaxed mt-1">
            Penelitian Oktaviana dan rekan (2024) melaporkan seni cadas berusia minimum 51.200 tahun di Leang
            Karampuang, Maros-Pangkep. Angka ini merujuk pada situs tersebut, bukan penanggalan lukisan di Leang
            Pettae.{' '}
            <a href="https://www.nature.com/articles/s41586-024-07541-7" target="_blank" rel="noreferrer" className="underline text-[#e3b967]">Baca publikasi Nature</a>.
          </p>
          <div className="flex gap-1 mt-3" aria-label={`Progres babak ${targetLevel} dari 3`}>
            {[1, 2, 3].map((level) => (
              <div key={level} className={`h-1.5 flex-1 rounded ${level <= targetLevel ? 'bg-[#d6b16a]' : 'bg-[#554a36]'}`} />
            ))}
          </div>
          <div className="text-[10px] text-[#a89d86] mt-1">BABAK {targetLevel} DARI 3 · RUTE BERLANJUT KE LEANG PETTAE</div>
        </div>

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
