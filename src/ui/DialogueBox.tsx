import type { NpcDialogue } from '../systems/DialogueSystem';

interface DialogueBoxProps {
  dialogue: NpcDialogue;
  onChoose: (optionId: string) => void;
  onClose: () => void;
}

export function DialogueBox({ dialogue, onChoose, onClose }: DialogueBoxProps) {
  return (
    <div className="fixed inset-0 z-40 pointer-events-auto bg-black/45 flex items-end justify-center p-3 sm:p-6" role="presentation">
      <section role="dialog" aria-modal="true" aria-label={`Dialog ${dialogue.name}`} className="w-full max-w-2xl rounded-lg bg-[#191611] border border-[#c89b4b]/60 shadow-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xs tracking-[0.15em] text-[#d6b16a]">{dialogue.role.toUpperCase()}</div>
            <h2 className="font-display text-xl text-[#f6efe2] mt-1">{dialogue.name}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup dialog" className="px-3 py-1.5 rounded border border-[#a88243]/40 text-xs text-[#e7decb] hover:bg-[#30291d]">Tutup [Esc]</button>
        </div>
        <p className="text-sm text-[#d8cdb8] leading-relaxed mt-4">{dialogue.text}</p>
        <div className="flex flex-wrap gap-2 mt-5">
          {dialogue.options.map((option) => (
            <button key={option.id} type="button" onClick={() => onChoose(option.id)} className="px-3.5 py-2 rounded bg-[#c89b4b] hover:bg-[#d8ac5c] text-xs font-semibold text-[#17130d]">{option.label}</button>
          ))}
        </div>
      </section>
    </div>
  );
}
