import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/soundEngine';

interface TwoKeyButtonProps {
  label: string;
  sublabel?: string;
  disabled?: boolean;
  onConfirm: () => void;
  onHoldStart?: () => void;
  holdDurationMs?: number;
  variant?: 'crimson' | 'amber' | 'cyan';
  icon?: React.ReactNode;
  className?: string;
}

export const TwoKeyButton: React.FC<TwoKeyButtonProps> = ({
  label,
  sublabel,
  disabled = false,
  onConfirm,
  onHoldStart,
  holdDurationMs = 2000,
  variant = 'crimson',
  icon,
  className = '',
}) => {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const stopHold = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (holding) {
      soundEngine.stopHoldHum();
    }
    setHolding(false);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      soundEngine.stopHoldHum();
    };
  }, []);

  useEffect(() => {
    if (disabled && holding) {
      stopHold();
    }
  }, [disabled, holding]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    soundEngine.init();
    onHoldStart?.();
    firedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();
    soundEngine.startHoldHum();

    const step = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);
      if (pct >= 1 && !firedRef.current) {
        firedRef.current = true;
        setHolding(false);
        setProgress(0);
        soundEngine.playClunk();
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  };

  const borderClasses = {
    crimson: disabled
      ? 'border-[#1F2937] text-slate-500 bg-[#0D1117]'
      : 'border-red-500/70 text-red-200 bg-red-950/25 hover:bg-red-950/45',
    amber: disabled
      ? 'border-[#1F2937] text-slate-500 bg-[#0D1117]'
      : 'border-amber-500/70 text-amber-200 bg-amber-950/25 hover:bg-amber-950/45',
    cyan: disabled
      ? 'border-[#1F2937] text-slate-500 bg-[#0D1117]'
      : 'border-cyan-500/70 text-cyan-200 bg-cyan-950/25 hover:bg-cyan-950/45',
  }[variant];

  const fillColor = {
    crimson: 'bg-red-600/50',
    amber: 'bg-amber-500/45',
    cyan: 'bg-cyan-500/40',
  }[variant];

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={handlePointerDown}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onContextMenu={(e) => e.preventDefault()}
      className={`relative overflow-hidden select-none touch-none border px-3 py-2 text-left transition-colors font-mono cursor-pointer disabled:cursor-not-allowed ${borderClasses} ${className}`}
    >
      {/* Hold fill bar */}
      <div
        className={`absolute inset-y-0 left-0 ${fillColor} pointer-events-none transition-none`}
        style={{ width: `${progress * 100}%` }}
      />
      <div className="relative z-10 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase truncate">
            {icon}
            <span>{label}</span>
          </div>
          <div className="text-[10px] text-slate-400 tabular-nums mt-0.5 truncate">
            {holding ? `HOLD ${(Math.max(0, (holdDurationMs * (1 - progress)) / 1000)).toFixed(1)}S — KEY ENGAGED` : sublabel ?? 'HOLD 2.0S (TWO-KEY)'}
          </div>
        </div>
      </div>
    </button>
  );
};
