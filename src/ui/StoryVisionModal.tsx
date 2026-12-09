import React from 'react';

export function StoryVisionModal({ onContinue }: { onContinue: () => void }) {
  return <div className="fixed inset-0 z-[75] grid place-items-center overflow-hidden bg-[#061018]/95 p-5 text-[#f4ead6]">
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_65%,rgba(184,43,31,.32),transparent_40%),linear-gradient(180deg,#07111a,#19140f)] animate-pulse" />
    <div className="relative flex h-52 items-end gap-5 opacity-75" aria-hidden="true">
      {[0, 1, 2].map((person) => <div key={person} className="relative h-40 w-12 animate-[vision-sway_3s_ease-in-out_infinite]" style={{ animationDelay: `${person * 0.35}s` }}>
        <div className="absolute left-1/2 top-0 h-9 w-9 -translate-x-1/2 rounded-full bg-[#d85742] shadow-[0_0_22px_#bd3d30]" />
        <div className="absolute bottom-0 left-1/2 h-28 w-12 -translate-x-1/2 rounded-t-[45%] bg-[#100d0b] shadow-[0_0_20px_rgba(223,91,60,.25)]" />
      </div>)}
      <div className="absolute bottom-2 left-1/2 h-36 w-36 -translate-x-1/2 rounded-full border border-red-300/40 shadow-[0_0_70px_rgba(209,55,43,.55)]" />
    </div>
    <section className="relative mt-5 max-w-2xl text-center">
      <p className="text-xs tracking-[.25em] text-[#e6a27d]">VISI TOALA · INGATAN YANG TERTINGGAL</p>
      <h2 className="mt-3 font-display text-3xl text-[#f1d6a0]">Relik bukan milik siapa pun</h2>
      <p className="mt-4 leading-relaxed text-[#e6dccb]">Di dalam cahaya oker, Tari melihat manusia Toala menutup relung batu dengan cap tangan. Mereka menjaga relik agar keseimbangan bukit dan air tetap utuh. Bayangan itu menunjuk ke altar di jantung karst.</p>
      <button onClick={onContinue} className="mt-7 rounded-lg bg-[#8b4b37] px-6 py-3 font-semibold hover:bg-[#a05b44]">Simpan visi dan lanjutkan</button>
    </section>
    <style>{'@keyframes vision-sway { 0%,100% { transform:translateY(0) } 50% { transform:translateY(-7px) } }'}</style>
  </div>;
}
