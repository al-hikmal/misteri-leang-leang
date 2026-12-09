import type { FyiCard } from '../data/fyiData';

interface FYICardModalProps {
  card: FyiCard;
  index: number;
  total: number;
  onContinue: () => void;
  onClose: () => void;
}

export function FYICardModal({ card, index, total, onContinue, onClose }: FYICardModalProps) {
  return (
    <div className="fixed inset-0 z-50 pointer-events-auto bg-[#080705]/75 flex items-center justify-center p-4">
      <section role="dialog" aria-modal="true" aria-label={`Kartu FYI: ${card.title}`} className="w-full max-w-lg bg-[#191611] border border-[#c89b4b]/60 rounded-lg p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 text-[10px] tracking-[0.16em] text-[#d6b16a]">
          <span>KARTU FYI · {card.mission.toUpperCase()}</span>
          <span>{index}/{total} · {card.category.toUpperCase()}</span>
        </div>
        <h2 className="font-display text-2xl text-[#f6efe2] mt-3">{card.title}</h2>
        <p className="text-sm text-[#d8cdb8] leading-relaxed mt-3">{card.summary}</p>
        <div className="mt-4 rounded border border-[#8e7446]/25 bg-[#211d16] p-3">
          <div className="text-[10px] tracking-widest text-[#d6b16a]">UNTUK DIINGAT</div>
          <p className="text-xs text-[#eee4d1] mt-1">{card.quizHint}</p>
          <div className="text-[10px] text-[#a89d86] mt-2">Sumber: {card.sourceLabel}</div>
          {card.sourceUrl && <a href={card.sourceUrl} target="_blank" rel="noreferrer" className="text-[10px] text-[#e3b967] underline mt-1 inline-block">Buka rujukan</a>}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button type="button" onClick={onClose} className="px-3 py-2 border border-[#8e7446]/40 text-xs text-[#ded4c2] rounded">Tutup</button>
          <button type="button" onClick={onContinue} className="px-4 py-2 bg-[#c89b4b] hover:bg-[#d8ac5c] text-xs font-semibold text-[#17130d] rounded">{index < total ? 'Kartu berikutnya' : 'Lanjutkan'}</button>
        </div>
      </section>
    </div>
  );
}
