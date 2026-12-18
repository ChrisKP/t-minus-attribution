import React, { useEffect, useRef } from 'react';
import { PhoneIncoming, PhoneCall, Radio, ChevronRight } from 'lucide-react';
import { formatSimTime } from '../engine/evaluator';
import { SimState } from '../types/sim';

interface CommsPanelProps {
  state: SimState;
  onAnswerHotline: () => void;
  onChooseStance: (stanceId: string) => void;
  onDismissHotline: () => void;
  onOpenBriefModal: () => void;
}

export const CommsPanel: React.FC<CommsPanelProps> = ({
  state,
  onAnswerHotline,
  onChooseStance,
  onDismissHotline,
  onOpenBriefModal,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.transcript.length]);

  const active = state.activeHotline;
  const lastBrief = state.briefs[state.briefs.length - 1];
  const briefCountdown =
    state.nextBriefDueSec !== null
      ? Math.max(0, state.simRemainingSec - state.nextBriefDueSec)
      : null;

  return (
    <section className="bunker-panel c2-frame flex flex-col min-h-0 bg-[#0E1319] border border-[#1E2936] overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-3 py-1.5 border-b border-[#1E2936] bg-[#0A0E13] flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-slate-200 uppercase">
          <Radio className="w-3.5 h-3.5 text-amber-400" />
          <span>// 03 COMMS &amp; NCA</span>
        </div>
        <span className="font-mono text-[9px] text-slate-400 uppercase tabular-nums tracking-wider">
          LOG [{state.transcript.length}]
        </span>
      </div>

      {/* Incoming / Active Hotline Box */}
      {active && (
        <div
          className={`shrink-0 p-2.5 border-b border-[#1F2937] ${
            active.status === 'ringing'
              ? 'bg-amber-950/35 border-b-amber-500/70'
              : 'bg-[#0D1520] border-b-cyan-500/50'
          }`}
        >
          {active.status === 'ringing' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-amber-300 animate-pulse">
                  <PhoneIncoming className="w-3.5 h-3.5" />
                  <span>INCOMING: {active.def.role}</span>
                </div>
                <span className="font-mono text-xs font-bold tabular-nums text-red-300">
                  {Math.ceil(active.ringRemainingSec)}s
                </span>
              </div>
              <div className="h-1 bg-[#080A0C] overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-100"
                  style={{ width: `${Math.min(100, (active.ringRemainingSec / 15) * 100)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={onAnswerHotline}
                className="w-full py-1.5 border border-amber-400 bg-amber-500/20 hover:bg-amber-500/35 font-mono text-[11px] font-bold tracking-widest text-amber-100 uppercase cursor-pointer"
              >
                Answer Line — {active.def.caller}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[10px] text-cyan-300 uppercase font-semibold">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>{active.def.caller} // {active.def.role}</span>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug italic">
                “{active.selectedStance ? active.selectedStance.responseText : active.def.openingLine}”
              </p>

              {!active.selectedStance ? (
                <div className="grid grid-cols-1 gap-1">
                  {active.def.stances.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onChooseStance(st.id)}
                      className="text-left px-2 py-1.5 border border-[#2C3748] hover:border-cyan-400 bg-[#080A0C] hover:bg-cyan-950/25 font-mono text-[10px] text-slate-200 transition-colors cursor-pointer"
                    >
                      ▸ {st.label}
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onDismissHotline}
                  className="w-full py-1 border border-[#2C3748] hover:border-slate-400 bg-[#080A0C] font-mono text-[10px] text-slate-300 uppercase tracking-wider cursor-pointer"
                >
                  Close Line
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Scrolling Room Transcript */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto bunker-scroll p-2.5 space-y-2"
      >
        {state.transcript.map((entry) => {
          const speakerColor =
            entry.tone === 'crimson'
              ? 'text-red-400'
              : entry.tone === 'amber'
              ? 'text-amber-300'
              : entry.tone === 'cyan'
              ? 'text-cyan-300'
              : 'text-slate-400';

          return (
            <div
              key={entry.id}
              className="border-l-2 border-[#253042] pl-2 py-0.5 text-[11px] leading-snug"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[9px] uppercase tracking-wider">
                <span className={`font-semibold ${speakerColor}`}>{entry.author}</span>
                <span className="text-slate-500 tabular-nums">{formatSimTime(entry.simSec)}</span>
              </div>
              <p className="text-slate-300 mt-0.5">{entry.text}</p>
            </div>
          );
        })}
      </div>

      {/* Pinned Red Line — Brief the Principal */}
      <div
        className={`shrink-0 p-2.5 border-t space-y-1.5 transition-colors ${
          briefCountdown !== null && briefCountdown <= 30
            ? 'border-amber-400 bg-amber-950/35'
            : 'border-red-500/40 bg-red-950/20'
        }`}
      >
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-widest">
          <span
            className={
              briefCountdown !== null && briefCountdown <= 30
                ? 'text-amber-300 font-bold'
                : 'text-red-300 font-semibold'
            }
          >
            Red Line — The Principal
          </span>
          <span
            className={`tabular-nums ${
              briefCountdown !== null && briefCountdown <= 30
                ? 'text-amber-200 font-bold animate-pulse'
                : 'text-amber-300'
            }`}
          >
            {briefCountdown !== null
              ? briefCountdown <= 30
                ? `BRIEF DUE IN ${formatSimTime(briefCountdown).slice(2)}`
                : `DUE: ${formatSimTime(briefCountdown).slice(2)}`
              : 'FINAL PHASE'}
          </span>
        </div>
        {lastBrief && (
          <div className="font-mono text-[10px] text-slate-300 truncate">
            Last: <span className="text-white font-semibold">{lastBrief.assessment}</span> — {lastBrief.origin}
          </div>
        )}
        <button
          type="button"
          onClick={onOpenBriefModal}
          className="w-full py-2 px-3 border border-red-500/80 bg-red-600/25 hover:bg-red-600/40 font-mono text-[11px] font-bold tracking-widest text-red-100 uppercase flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <span>Brief The Principal</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </section>
  );
};
