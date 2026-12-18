import React from 'react';
import { Volume2, VolumeX, ShieldAlert, Activity, Pause, Play, RotateCw } from 'lucide-react';
import { formatSimTime } from '../engine/evaluator';
import { getNextGate, getPhaseName } from '../engine/simReducer';
import { SimState, SpeedMultiplier } from '../types/sim';

interface TopBarProps {
  state: SimState;
  themeMode: 'ops' | 'red';
  onToggleTheme: () => void;
  onToggleMute: () => void;
  onSetSpeed: (speed: SpeedMultiplier) => void;
  onTogglePause: () => void;
  onReload: () => void;
}

const SPEED_OPTIONS: SpeedMultiplier[] = [1, 5, 10];

export const TopBar: React.FC<TopBarProps> = ({
  state,
  themeMode,
  onToggleTheme,
  onToggleMute,
  onSetSpeed,
  onTogglePause,
  onReload,
}) => {
  const gate = getNextGate(state.simRemainingSec);
  const gatePct = Math.max(0, Math.min(100, (gate.remainingSec / gate.totalSec) * 100));

  const clockColor =
    state.simRemainingSec < 300
      ? 'text-[#EF4444] animate-pulse-crimson'
      : state.simRemainingSec < 540
      ? 'text-[#F59E0B]'
      : 'text-[#22D3EE]';

  const defconStyle =
    state.defcon === 1
      ? 'bg-red-600/30 border-red-500 text-red-200 animate-pulse-crimson'
      : state.defcon === 2
      ? 'bg-red-950/50 border-red-500/70 text-red-300'
      : state.defcon === 3
      ? 'bg-amber-950/40 border-amber-500/70 text-amber-300'
      : 'bg-cyan-950/30 border-cyan-500/50 text-cyan-300';

  const trustColor =
    state.principalTrust < 35
      ? 'bg-red-500'
      : state.principalTrust < 60
      ? 'bg-amber-500'
      : 'bg-cyan-400';

  return (
    <header className="bunker-panel c2-frame shrink-0 bg-[#0E1319] border-b border-[#1E2936] px-3 py-2 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
      {/* Left: Brand & Relentless Clock */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="hidden sm:flex flex-col leading-none">
          <span className="font-mono text-[10px] tracking-[0.22em] text-slate-500 uppercase">
            NORAD // SECTOR 4
          </span>
          <span className="font-mono text-xs font-bold tracking-[0.14em] text-slate-200 mt-0.5">
            T-MINUS: ATTRIBUTION
          </span>
          <span className="font-mono text-[9px] tracking-[0.16em] text-amber-400/90 uppercase mt-0.5">
            ACTIVE TRACK: UNCLASSIFIED
          </span>
        </div>

        <div className="h-8 w-px bg-[#1F2937] hidden sm:block" />

        <div className="flex items-center gap-2.5">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight tabular-nums leading-none transition-opacity ${
                state.isPaused ? 'opacity-50' : ''
              } ${clockColor}`}
            >
              {formatSimTime(state.simRemainingSec, true)}
            </span>
            {state.speed > 1 && !state.isPaused && (
              <span
                className={`font-mono text-sm font-bold tracking-tighter animate-pulse select-none ${
                  state.speed >= 10 ? 'text-red-400' : 'text-[#F59E0B]'
                }`}
                title={`Time compression active (${state.speed}x)`}
              >
                &gt;&gt;
              </span>
            )}
          </div>

          <div
            key={state.autoDropFlashSeq}
            className={`inline-flex border border-[#1F2937] bg-[#080A0C] p-0.5 font-mono text-[10px] ${
              state.autoDropFlashSeq > 0 ? 'animate-speed-flash' : ''
            }`}
            role="group"
            aria-label="Time compression speed"
            title="Time Compression (Keys: 1=1x, 2=5x, 3=10x, Space toggles 1x/10x)"
          >
            {SPEED_OPTIONS.map((spd) => {
              const active = state.speed === spd;
              const isMax = spd >= 10;
              const isCompressed = spd > 1;
              return (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onSetSpeed(spd)}
                  className={`px-1.5 py-0.5 font-semibold tabular-nums transition-colors cursor-pointer ${
                    active
                      ? isMax
                        ? 'bg-red-950/60 text-amber-200 border border-red-500/80'
                        : isCompressed
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-500/80'
                        : 'bg-cyan-950/50 text-cyan-200 border border-cyan-500/70'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {spd}x
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onTogglePause}
            title="Pause / Resume Simulation (Key: P)"
            className={`inline-flex items-center gap-1 px-2 py-1 border font-mono text-[10px] font-bold tracking-wider uppercase transition-colors cursor-pointer ${
              state.isPaused
                ? 'border-amber-400 bg-amber-500/25 text-amber-200'
                : 'border-[#1F2937] bg-[#080A0C] text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            {state.isPaused ? (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Center: Phase Badge & Next Irreversible Gate */}
      <div className="flex-1 min-w-[210px] max-w-md flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
          <span
            className={`px-1.5 py-0.5 border font-semibold tracking-wider uppercase ${
              state.phase >= 4
                ? 'border-red-500/60 bg-red-950/40 text-red-300'
                : state.phase === 3
                ? 'border-amber-500/60 bg-amber-950/40 text-amber-300'
                : 'border-cyan-500/40 bg-cyan-950/30 text-cyan-300'
            }`}
          >
            {getPhaseName(state.phase)}
          </span>
          <span
            className={`tabular-nums tracking-wider truncate ${
              gate.urgent ? 'text-red-400 font-semibold' : 'text-slate-400'
            }`}
          >
            {gate.label}: {formatSimTime(gate.remainingSec).slice(2)}
          </span>
        </div>
        <div className="h-1.5 w-full bg-[#080A0C] border border-[#1F2937] overflow-hidden">
          <div
            className={`h-full transition-all duration-150 ${
              gate.urgent ? 'bg-[#EF4444]' : 'bg-[#22D3EE]'
            }`}
            style={{ width: `${gatePct}%` }}
          />
        </div>
      </div>

      {/* Right: DEFCON, Principal Trust, Escalation, Mute */}
      <div className="flex items-center gap-3">
        <div
          className={`px-2.5 py-1 border font-mono text-xs font-bold tracking-widest flex items-center gap-1.5 ${defconStyle}`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          DEFCON {state.defcon}
        </div>

        <div className="hidden sm:flex flex-col w-28 gap-0.5">
          <div className="flex items-center justify-between font-mono text-[9px] text-slate-400 uppercase tracking-wider">
            <span>Principal Trust</span>
            <span className="tabular-nums text-slate-200">{Math.round(state.principalTrust)}%</span>
          </div>
          <div className="h-1.5 bg-[#080A0C] border border-[#1F2937] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${trustColor}`}
              style={{ width: `${state.principalTrust}%` }}
            />
          </div>
        </div>

        <div className="hidden md:flex flex-col w-24 gap-0.5" title="Adversary Suspicion / Escalation">
          <div className="flex items-center justify-between font-mono text-[9px] text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1">
              <Activity className="w-2.5 h-2.5 text-amber-400" />
              ESC
            </span>
            <span
              className={`tabular-nums ${
                state.adversaryEscalation >= 70 ? 'text-red-400 font-bold' : 'text-slate-200'
              }`}
            >
              {Math.round(state.adversaryEscalation)}%
            </span>
          </div>
          <div className="h-1.5 bg-[#080A0C] border border-[#1F2937] overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                state.adversaryEscalation >= 70
                  ? 'bg-[#EF4444]'
                  : state.adversaryEscalation >= 45
                  ? 'bg-[#F59E0B]'
                  : 'bg-slate-400'
              }`}
              style={{ width: `${state.adversaryEscalation}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title="Toggle OPS / RED-LIGHT Bunker Mode"
          className={`px-2 py-1 border font-mono text-[10px] font-bold tracking-[0.16em] uppercase transition-colors cursor-pointer ${
            themeMode === 'red'
              ? 'border-red-500 bg-red-950/60 text-red-200'
              : 'border-[#1E2936] bg-[#080B0F] text-cyan-300 hover:border-slate-500'
          }`}
        >
          {themeMode === 'red' ? 'RED' : 'OPS'}
        </button>

        <button
          type="button"
          onClick={onReload}
          title="Reload App (Run history is preserved)"
          className="p-1.5 border border-[#1F2937] bg-[#0B0E12] hover:border-slate-500 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          title={state.muted ? 'Unmute Audio' : 'Mute Audio'}
          className="p-1.5 border border-[#1F2937] bg-[#0B0E12] hover:border-slate-500 text-slate-300 hover:text-white transition-colors cursor-pointer"
        >
          {state.muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-cyan-400" />}
        </button>
      </div>
    </header>
  );
};
