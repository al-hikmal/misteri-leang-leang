import React, { useEffect, useRef, useState } from 'react';
import type { StoryPuzzleId } from '../systems/StoryPuzzles';

const OPTIONS: Record<StoryPuzzleId, Array<{ id: string; label: string }>> = {
  story_symbol_sequence: [{ id: 'hand', label: 'Cap tangan' }, { id: 'boar', label: 'Babi rusa' }, { id: 'sun', label: 'Matahari' }, { id: 'wave', label: 'Aliran air' }],
  story_acoustic_sequence: [{ id: 'drop', label: 'Tetes air' }, { id: 'low', label: 'Nada rendah' }, { id: 'high', label: 'Nada tinggi' }, { id: 'echo', label: 'Gema' }],
  story_altar_sequence: [{ id: 'sun', label: 'Fajar' }, { id: 'hand', label: 'Cap tangan' }, { id: 'water', label: 'Air' }, { id: 'boar', label: 'Babi rusa' }],
};

export function StoryPuzzleModal({ puzzleId, onSubmit, onClose, onTimeout }: { puzzleId: StoryPuzzleId; onSubmit: (sequence: string[]) => boolean; onClose: () => void; onTimeout?: () => void }) {
  const [sequence, setSequence] = useState<string[]>([]);
  const [feedback, setFeedback] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(45);
  const timeoutRef = useRef(onTimeout);
  timeoutRef.current = onTimeout;
  useEffect(() => {
    if (puzzleId !== 'story_altar_sequence') return;
    const timer = window.setInterval(() => setSecondsLeft((seconds) => {
      if (seconds <= 1) { window.clearInterval(timer); timeoutRef.current?.(); return 0; }
      return seconds - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [puzzleId]);
  const symbols = OPTIONS[puzzleId];
  const title = puzzleId === 'story_symbol_sequence' ? 'Urutan Cap Tangan Merah' : puzzleId === 'story_acoustic_sequence' ? 'Gema Stalaktit' : 'Ritual Penyegelan Relik';
  const choose = (symbol: string) => setSequence((current) => current.length >= 4 ? [symbol] : [...current, symbol]);
  const submit = () => {
    if (onSubmit(sequence)) setFeedback('Urutannya selaras dengan petunjuk. Mekanisme bergerak.');
    else { setFeedback('Pola belum tepat. Amati kembali petunjuk dan coba lagi.'); setSequence([]); }
  };
  return <div className="fixed inset-0 z-[70] grid place-items-center bg-black/75 p-4 backdrop-blur-sm"><section className="w-full max-w-lg rounded-2xl border border-[#d3bc8e]/50 bg-[#191916] p-6 text-[#f5eddd] shadow-2xl">
    <p className="text-xs tracking-[.2em] text-[#d9bd7d]">PUZZLE CERITA</p><h2 className="mt-2 font-display text-2xl text-[#f5cf74]">{title}</h2>
    <p className="mt-3 text-sm">{puzzleId === 'story_symbol_sequence' ? 'Catatan Hadi: “Tangan penjaga, babi rusa melintas, tangan kembali pada batu, lalu fajar.”' : puzzleId === 'story_acoustic_sequence' ? 'Dengarkan pola aliran: tetes, gema rendah, pantulan tinggi, gema rendah.' : 'Mural ritual menunjukkan urutan fajar, tangan penjaga, aliran air, lalu babi rusa.'}</p>
    {puzzleId === 'story_altar_sequence' && <p className="mt-2 font-mono text-sm text-[#ef9c75]">WAKTU RITUAL: {secondsLeft} detik</p>}
    <div className="mt-5 flex min-h-10 gap-2">{sequence.map((item, index) => <span key={`${item}-${index}`} className="rounded border border-[#d3bc8e]/40 px-2 py-1 text-xs">{symbols.find((option) => option.id === item)?.label}</span>)}</div>
    <div className="mt-4 grid grid-cols-2 gap-2">{symbols.map((option) => <button key={option.id} onClick={() => choose(option.id)} className="rounded-lg border border-[#d3bc8e]/35 px-3 py-3 hover:bg-[#76603b]/45">{option.label}</button>)}</div>
    {feedback && <p className="mt-3 text-sm text-[#e8cb8d]" role="status">{feedback}</p>}
    <div className="mt-5 flex justify-end gap-2"><button onClick={onClose} className="rounded-lg border border-white/20 px-4 py-2">Tutup</button><button disabled={sequence.length !== 4} onClick={submit} className="rounded-lg bg-[#8b6e3e] px-4 py-2 font-semibold disabled:opacity-40">Periksa urutan</button></div>
  </section></div>;
}
