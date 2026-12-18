import React from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { SCENARIOS } from '../data/scenarios';
import { SimState } from '../types/sim';

interface ContradictionStripProps {
  state: SimState;
}

export const ContradictionStrip: React.FC<ContradictionStripProps> = ({ state }) => {
  const scenario = SCENARIOS[state.scenarioId];

  const activeConflicts = scenario.contradictions.filter((rule) => {
    const allPresent = rule.requiredFeedIds.every((id) =>
      state.feeds.some((f) => f.id === id)
    );
    if (!allPresent) return false;
    if (
      rule.resolvedIfFlaggedFeedId &&
      state.feeds.find((f) => f.id === rule.resolvedIfFlaggedFeedId)?.trustState === 'COMPROMISED'
    ) {
      return false;
    }
    if (
      rule.resolvedIfTaskCompleted &&
      state.completedTaskIds.includes(rule.resolvedIfTaskCompleted)
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="bunker-panel c2-frame shrink-0 bg-[#0E1319] border border-[#1E2936] p-2.5 space-y-1.5">
      <div className="flex items-center justify-between font-mono text-[9px] font-bold uppercase tracking-[0.18em]">
        <span className="text-slate-400">// CORRELATION STATUS</span>
        <span
          className={
            activeConflicts.length > 0 ? 'text-amber-300 font-semibold' : 'text-cyan-400'
          }
        >
          {activeConflicts.length > 0 ? `CONTESTED [${activeConflicts.length}]` : 'NOMINAL'}
        </span>
      </div>

      {activeConflicts.length === 0 ? (
        <div className="flex items-center gap-2 border border-[#1F2937] bg-[#0B0F14] px-2.5 py-2 font-mono text-[11px] text-slate-400">
          <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>NO ACTIVE TELEMETRY CONTRADICTIONS DETECTED.</span>
        </div>
      ) : (
        activeConflicts.map((c) => (
          <div
            key={c.id}
            className={`flex items-start gap-2 border px-2.5 py-2 text-[11px] leading-snug ${
              c.severity === 'crimson'
                ? 'border-red-500/60 bg-red-950/25 text-red-200'
                : 'border-amber-500/60 bg-amber-950/25 text-amber-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span className="font-mono">{c.text}</span>
          </div>
        ))
      )}
    </div>
  );
};
