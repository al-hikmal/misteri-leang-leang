import React from 'react';
import type { FinalDecision, GameStateData, StoryEnding } from '../core/GameState';

const ENDING_COPY: Record<StoryEnding, { title: string; text: string }> = {
  guardian: { title: 'Penjaga Amanah', text: 'Tari menyegel kembali Relik Toala. Profesor Hadi selamat, Kalingga dan sindikatnya ditangkap, dan situs karst terlindungi.' },
  escape: { title: 'Jejak yang Tertimbun', text: 'Tari dan Profesor Hadi berhasil keluar. Tanpa ritual penyegelan, ruang altar runtuh dan Relik Toala terkubur bersama jejak Kalingga.' },
  karst_wrath: { title: 'Amarah Karst', text: 'Keserakahan memicu keruntuhan. Relik tetap tersembunyi, tetapi Tari dan Profesor Hadi terjebak di dalam bukit.' },
};

export function StoryEndingModal({ state, onChoose, onReplay, onMenu }: { state: GameStateData; onChoose: (decision: Exclude<FinalDecision, null>) => void; onReplay: () => void; onMenu: () => void }) {
  const ending = state.endingType;
  return <div className="fixed inset-0 z-[80] grid place-items-center bg-[#090b0e]/90 p-5 text-[#f4ead6] backdrop-blur-sm">
    <section className="w-full max-w-xl rounded-2xl border border-[#d3bc8e]/55 bg-[#171714]/95 p-6 shadow-2xl">
      <p className="text-xs tracking-[.22em] text-[#d9bd7d]">MISTERI LEANG-LEANG · BABAK 5</p>
      {ending ? <><h2 className="mt-3 font-display text-3xl text-[#f5cf74]">{ENDING_COPY[ending].title}</h2><p className="mt-4 leading-relaxed">{ENDING_COPY[ending].text}</p></> : <>
        <h2 className="mt-3 font-display text-3xl text-[#f5cf74]">Nasib Relik Toala</h2>
        <p className="mt-3 leading-relaxed">Profesor Hadi sudah diselamatkan. Kalingga menunggu celah untuk membawa relik keluar. Tentukan tindakan Tari.</p>
        <div className="mt-6 grid gap-3">
          <button onClick={() => onChoose('seal')} className="rounded-lg bg-[#8b6e3e] px-4 py-3 text-left font-semibold hover:bg-[#a58753]">Segel kembali relik dengan ritual Toala</button>
          <button onClick={() => onChoose('escape')} className="rounded-lg border border-[#d3bc8e]/45 px-4 py-3 text-left hover:bg-white/10">Bawa Profesor Hadi keluar sekarang</button>
          <button onClick={() => onChoose('take_relic')} className="rounded-lg border border-red-400/45 px-4 py-3 text-left hover:bg-red-950/40">Ambil Relik Toala untuk diri sendiri</button>
        </div>
      </>}
      {ending && <div className="mt-7 flex gap-3"><button onClick={onReplay} className="rounded-lg bg-[#8b6e3e] px-4 py-2 font-semibold">Main Lagi</button><button onClick={onMenu} className="rounded-lg border border-white/25 px-4 py-2">Menu Utama</button></div>}
    </section>
  </div>;
}
