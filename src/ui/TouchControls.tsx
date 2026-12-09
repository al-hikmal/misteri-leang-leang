import React, { useRef, useState } from 'react';

interface TouchControlsProps {
  enabled: boolean;
  canInteract: boolean;
  onMove: (x: number, forward: number) => void;
  onLook: (deltaX: number, deltaY: number) => void;
  onInteract: () => void;
  onUseHint: () => void;
  onToggleFlashlight: () => void;
  onToggleNavigation: () => void;
  navigationEnabled: boolean;
  interactionLabel?: string;
}

export const TouchControls: React.FC<TouchControlsProps> = ({
  enabled,
  canInteract,
  onMove,
  onLook,
  onInteract,
  onUseHint,
  onToggleFlashlight,
  onToggleNavigation,
  navigationEnabled,
  interactionLabel,
}) => {
  const movePointer = useRef<number | null>(null);
  const lookPointer = useRef<number | null>(null);
  const lastLook = useRef({ x: 0, y: 0 });
  const [stick, setStick] = useState({ x: 0, y: 0 });

  if (!enabled) return null;

  const updateStick = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * 0.34;
    let dx = (event.clientX - (rect.left + rect.width / 2)) / radius;
    let dy = (event.clientY - (rect.top + rect.height / 2)) / radius;
    const magnitude = Math.hypot(dx, dy);
    if (magnitude > 1) {
      dx /= magnitude;
      dy /= magnitude;
    }
    if (Math.hypot(dx, dy) < 0.12) {
      dx = 0;
      dy = 0;
    }
    setStick({ x: dx, y: dy });
    onMove(dx, -dy);
  };

  const stopMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (movePointer.current !== event.pointerId) return;
    movePointer.current = null;
    setStick({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const stopLook = (event: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointer.current !== event.pointerId) return;
    lookPointer.current = null;
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none" aria-label="Kontrol layar sentuh">
      {/* Large right-side drag zone keeps camera movement easy without covering the top HUD. */}
      <div
        className="pointer-events-auto absolute right-0 top-[30%] bottom-32 w-[48vw] touch-none"
        style={{ touchAction: 'none' }}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          lookPointer.current = event.pointerId;
          lastLook.current = { x: event.clientX, y: event.clientY };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (lookPointer.current !== event.pointerId) return;
          event.preventDefault();
          const dx = event.clientX - lastLook.current.x;
          const dy = event.clientY - lastLook.current.y;
          lastLook.current = { x: event.clientX, y: event.clientY };
          onLook(dx, dy);
        }}
        onPointerUp={stopLook}
        onPointerCancel={stopLook}
        aria-label="Geser untuk menggerakkan kamera"
      >
        <div className="absolute right-5 bottom-4 flex items-center gap-2 rounded-full border border-[#d6b16a]/35 bg-[#161410]/45 px-3 py-1.5 text-[10px] tracking-widest text-[#f3ece0]/70">
          <span className="text-[#e3b967]">↔</span> KAMERA
        </div>
      </div>

      {/* 360-degree virtual stick: forward/back and left/right movement. */}
      <div
        className="pointer-events-auto absolute left-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] h-36 w-36 touch-none rounded-full border border-[#e3b967]/60 bg-[#161410]/50 shadow-[0_8px_28px_rgba(0,0,0,0.35)] backdrop-blur-sm"
        style={{ touchAction: 'none' }}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          movePointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          updateStick(event);
        }}
        onPointerMove={(event) => {
          if (movePointer.current === event.pointerId) updateStick(event);
        }}
        onPointerUp={stopMove}
        onPointerCancel={stopMove}
        aria-label="Joystick gerak 360 derajat"
      >
        <span className="absolute left-1/2 top-2 -translate-x-1/2 text-[9px] text-[#f3ece0]/70">MAJU</span>
        <span className="absolute left-1/2 bottom-2 -translate-x-1/2 text-[9px] text-[#f3ece0]/70">MUNDUR</span>
        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[9px] text-[#f3ece0]/65">◀</span>
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9px] text-[#f3ece0]/65">▶</span>
        <div
          className="absolute left-1/2 top-1/2 h-[3.65rem] w-[3.65rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#f3ece0]/70 bg-[#c89b4b]/90 shadow-lg"
          style={{ transform: `translate(calc(-50% + ${stick.x * 36}px), calc(-50% + ${stick.y * 36}px))` }}
        >
          <div className="absolute inset-0 m-auto h-2 w-2 rounded-full bg-[#f3ece0]/80" />
        </div>
      </div>

      <button
        type="button"
        disabled={!canInteract}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onInteract();
        }}
        aria-label={canInteract ? 'Berinteraksi (E)' : 'Dekati objek untuk berinteraksi'}
        className={`pointer-events-auto absolute right-4 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] flex h-[4.4rem] w-[4.4rem] flex-col items-center justify-center rounded-full border-2 shadow-xl backdrop-blur-sm transition active:scale-95 disabled:cursor-not-allowed ${
          canInteract
            ? 'border-[#f4d28a] bg-[#c89b4b]/95 text-[#17130d]'
            : 'border-[#d6b16a]/45 bg-[#161410]/70 text-[#c7bca7]/65'
        }`}
      >
        <span className="font-display text-2xl font-bold leading-none">E</span>
        <span className="mt-1 text-[8px] font-bold tracking-wider">INTERAKSI</span>
      </button>

      <div className="pointer-events-auto absolute right-3 bottom-[calc(6.4rem+env(safe-area-inset-bottom))] flex gap-2">
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onToggleFlashlight(); }} aria-label="Senter (F)" className="flex h-11 w-11 flex-col items-center justify-center rounded-full border border-[#d6b16a]/65 bg-[#161410]/85 text-[10px] font-bold text-[#f3e3b8]">☼<span>F</span></button>
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onUseHint(); }} aria-label="Petunjuk (H)" className="flex h-11 w-11 flex-col items-center justify-center rounded-full border border-[#d6b16a]/65 bg-[#161410]/85 text-[10px] font-bold text-[#f3e3b8]">?<span>H</span></button>
        <button type="button" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.preventDefault(); event.stopPropagation(); onToggleNavigation(); }} aria-label="Jalur navigasi (N)" aria-pressed={navigationEnabled} className={`flex h-11 w-11 flex-col items-center justify-center rounded-full border text-[10px] font-bold text-[#f3e3b8] ${navigationEnabled ? 'border-[#55d7cb] bg-[#164d4a]/90' : 'border-[#d6b16a]/65 bg-[#161410]/85'}`}>↝<span>N</span></button>
      </div>
      {canInteract && interactionLabel && <div className="pointer-events-none absolute right-3 bottom-[calc(6.15rem+env(safe-area-inset-bottom))] max-w-48 -translate-y-12 rounded-lg border border-[#d3bc8e]/55 bg-[#161410]/85 px-2.5 py-1 text-right text-[10px] font-semibold text-[#f3ece0]">[E] {interactionLabel}</div>}

      {!canInteract && (
        <div className="pointer-events-none absolute bottom-[calc(6.5rem+env(safe-area-inset-bottom))] right-2 max-w-28 text-center text-[9px] text-[#f3ece0]/70 drop-shadow">
          Dekati objek untuk berinteraksi
        </div>
      )}
    </div>
  );
};
