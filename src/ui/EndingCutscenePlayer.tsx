import { useEffect, useRef, useState } from 'react';
import type { GameStateData, StoryEnding } from '../core/GameState';

const endingInfo: Record<StoryEnding, { title: string; video: string; text: string }> = {
  guardian: { title: 'ENDING 1 — PENJAGA WARISAN', video: '/videos/ending_1_penjaga_warisan.mp4', text: 'Seluruh fragmen sejarah terpecahkan dan relik berhasil disegel kembali melalui ritual cap tangan. Kalingga diamankan pihak berwajib, Prof. Hadi selamat, dan Taman Prasejarah Leang-Leang ditetapkan sebagai zona lindung ketat.' },
  escape: { title: 'ENDING 2 — PELARIAN DI AMBANG RUNTUH', video: '/videos/ending_2_pelarian_runtuh.mp4', text: 'Profesor Hadi berhasil diselamatkan tepat waktu sebelum altar runtuh. Meski keduanya selamat keluar dari gua, lorong rahasia tersebut terkubur selamanya bersama relik dan Kalingga di dalamnya.' },
  karst_wrath: { title: 'ENDING 3 — AMARAH KARST', video: '/videos/ending_3_amarah_karst.mp4', text: 'Segel waktu gagal dipertahankan. Amarah pegunungan karst meruntuhkan jalur keluar dan mengurung Tari beserta Profesor Hadi dalam kegelapan abadi di bawah tanah Leang-Leang.' },
};

export function EndingCutscenePlayer({ ending, state, onOther, onMenu }: { ending: StoryEnding; state: GameStateData; onOther: () => void; onMenu: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [done, setDone] = useState(false);
  const [canSkip, setCanSkip] = useState(false);
  const info = endingInfo[ending];
  useEffect(() => {
    if (document.pointerLockElement) document.exitPointerLock?.();
    const timer = window.setTimeout(() => setCanSkip(true), 3000);
    void video.current?.play().catch(() => setCanSkip(true));
    return () => window.clearTimeout(timer);
  }, [ending]);
  const time = `${Math.floor(state.playTime / 60)}m ${Math.floor(state.playTime % 60)}d`;
  return <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black text-white" role="dialog" aria-modal="true">
    {!done ? <><video ref={video} src={info.video} autoPlay playsInline className="max-h-full max-w-full object-contain" onEnded={() => setDone(true)} onError={() => setDone(true)} />
      <div className="pointer-events-none absolute inset-x-8 bottom-8 text-xl tracking-[.18em] drop-shadow-lg">{info.title}</div>
      {canSkip && <button onClick={() => { if (video.current) video.current.currentTime = video.current.duration || 0; setDone(true); }} className="absolute right-6 top-6 rounded-lg border border-white/50 bg-black/60 px-4 py-3">Lewati Cutscene (Skip)</button>}
    </> : <section className="max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border border-amber-200/40 bg-[#171714] p-8">
      <h1 className="text-3xl font-bold text-amber-200">{info.title}</h1><p className="mt-5 leading-relaxed">{info.text}</p>
      <p className="mt-5 text-sm text-amber-100/80">Skor akhir: {Math.round(state.score)} · Fragmen: {state.collectedHistoryFragments.length}/3 · Waktu eksplorasi: {time}</p>
      <div className="mt-8 flex flex-wrap gap-3"><button onClick={() => { setDone(false); if (video.current) { video.current.currentTime = 0; void video.current.play(); } }} className="rounded bg-amber-700 px-4 py-3">Putar Ulang Cutscene</button><button onClick={onOther} className="rounded border border-white/30 px-4 py-3">Coba Ending Lain (Kembali ke Checkpoint Altar)</button><button onClick={onMenu} className="rounded border border-white/30 px-4 py-3">Kembali ke Menu Utama</button></div>
    </section>}
  </div>;
}
