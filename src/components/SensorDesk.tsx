import React, { useState } from 'react';
import { Radar, CheckCircle2, AlertTriangle, Plus, X, ShieldCheck, ShieldOff } from 'lucide-react';
import { FALLBACK_TASKS, SCENARIOS } from '../data/scenarios';
import { ConfidenceLevel, FeedTrustState, SimState } from '../types/sim';

interface SensorDeskProps {
  state: SimState;
  onStartTask: (slotIndex: 0 | 1, taskId: string, mode?: 'initial' | 'reverify' | 'fallback') => void;
  onSetFeedTrust: (feedId: string, trustState: FeedTrustState) => void;
}

function formatAge(currentSimSec: number, receivedAtSimSec: number): string {
  const age = Math.max(0, Math.floor(receivedAtSimSec - currentSimSec));
  const m = Math.floor(age / 60);
  const s = age % 60;
  return `T-${m}m${String(s).padStart(2, '0')}s ago`;
}

function confidenceBadge(conf: ConfidenceLevel): string {
  switch (conf) {
    case 'HIGH':
      return 'border-cyan-500/50 bg-cyan-950/40 text-cyan-300';
    case 'CONTESTED':
      return 'border-amber-500/60 bg-amber-950/40 text-amber-300';
    case 'UNVERIFIED':
      return 'border-slate-500/50 bg-slate-900 text-slate-300';
    case 'DEGRADED':
      return 'border-red-500/60 bg-red-950/40 text-red-300';
  }
}

function signalBars(conf: ConfidenceLevel, compromised: boolean) {
  const filled = compromised ? 1 : conf === 'HIGH' ? 4 : conf === 'CONTESTED' ? 3 : conf === 'UNVERIFIED' ? 2 : 1;
  const barColor = compromised
    ? 'bg-red-500'
    : conf === 'HIGH'
    ? 'bg-cyan-400'
    : conf === 'CONTESTED'
    ? 'bg-amber-400'
    : conf === 'DEGRADED'
    ? 'bg-red-400'
    : 'bg-slate-400';

  return (
    <span className="inline-flex items-end gap-[2px] h-2.5" title={`Signal Quality: ${compromised ? 'COMPROMISED' : conf}`}>
      {[1, 2, 3, 4].map((lvl) => (
        <span
          key={lvl}
          className={`w-[3px] ${
            lvl <= filled ? barColor : 'bg-[#1F2937]'
          }`}
          style={{ height: `${lvl * 25}%` }}
        />
      ))}
    </span>
  );
}

export const SensorDesk: React.FC<SensorDeskProps> = ({
  state,
  onStartTask,
  onSetFeedTrust,
}) => {
  const [pickerSlot, setPickerSlot] = useState<0 | 1 | null>(null);
  const scenario = SCENARIOS[state.scenarioId];

  const activeCount = state.slots.filter(Boolean).length;
  const availableTasks = scenario.verificationTasks.filter((t) => {
    const completed = state.completedTaskIds.includes(t.id);
    const running = state.slots.some((s) => s?.taskId === t.id);
    return !completed && !running;
  });
  const corePoolExhausted =
    state.completedTaskIds.length >= scenario.verificationTasks.length;
  const reverifyTasks = scenario.verificationTasks.filter(
    (t) =>
      state.completedTaskIds.includes(t.id) &&
      !state.slots.some((s) => s?.taskId === t.id)
  );
  const availableFallbacks = FALLBACK_TASKS.filter(
    (f) => !state.slots.some((s) => s?.taskId === f.id)
  );

  // Sort newest feeds first
  const orderedFeeds = [...state.feeds].sort((a, b) => a.receivedAtSimSec - b.receivedAtSimSec);

  return (
    <section className="bunker-panel c2-frame flex flex-col min-h-0 bg-[#0E1319] border border-[#1E2936] overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-3 py-1.5 border-b border-[#1E2936] bg-[#0A0E13] flex items-center justify-between">
        <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.18em] text-slate-200 uppercase">
          <Radar className="w-3.5 h-3.5 text-cyan-400" />
          <span>// 01 SENSOR TASKING</span>
        </div>
        <span className="font-mono text-[10px] tabular-nums text-cyan-300 font-semibold">
          CH {activeCount}/2
        </span>
      </div>

      {/* 2 Verification Slots (Bandwidth Bottleneck) */}
      <div className="shrink-0 p-2.5 border-b border-[#1F2937] bg-[#0C1016] space-y-2">
        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-widest text-slate-500">
          <span>Active Verification Channels (Max 2)</span>
          {corePoolExhausted ? (
            <span className="px-1.5 py-0.5 border border-amber-500/50 bg-amber-950/30 text-amber-300 font-semibold">
              POOL EXHAUSTED
            </span>
          ) : (
            <span>{state.completedTaskIds.length}/{scenario.verificationTasks.length} Done</span>
          )}
        </div>

        {([0, 1] as const).map((slotIdx) => {
          const slot = state.slots[slotIdx];
          if (slot) {
            const pct = Math.min(100, (slot.elapsedSimSec / slot.totalDurationSec) * 100);
            const rem = Math.max(0, Math.ceil(slot.totalDurationSec - slot.elapsedSimSec));
            return (
              <div
                key={slotIdx}
                className="border border-cyan-500/40 bg-cyan-950/15 px-2.5 py-2 font-mono"
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="text-cyan-300 font-semibold truncate">
                    CH-{slotIdx + 1}: {slot.taskName}
                  </span>
                  <span className="text-cyan-200 tabular-nums shrink-0">{rem}s</span>
                </div>
                <div className="mt-1.5 h-1.5 bg-[#080A0C] border border-[#1F2937] overflow-hidden">
                  <div
                    className="h-full bg-[#22D3EE] transition-all duration-100"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          }

          return (
            <button
              key={slotIdx}
              type="button"
              onClick={() => setPickerSlot(pickerSlot === slotIdx ? null : slotIdx)}
              className="w-full border border-dashed border-[#2C3748] hover:border-cyan-500/60 bg-[#080A0C] hover:bg-cyan-950/15 px-2.5 py-2 flex items-center justify-between text-slate-400 hover:text-cyan-200 font-mono text-[10px] tracking-wider uppercase transition-colors cursor-pointer"
            >
              <span>CH-{slotIdx + 1}: IDLE — ASSIGN CHECK</span>
              <Plus className="w-3.5 h-3.5" />
            </button>
          );
        })}

        {/* Task Picker Drawer */}
        {pickerSlot !== null && (
          <div className="border border-cyan-500/50 bg-[#080A0C] p-2 space-y-2 max-h-56 overflow-y-auto bunker-scroll">
            <div className="flex items-center justify-between pb-1 border-b border-[#1F2937] font-mono text-[10px] text-cyan-300 uppercase">
              <div className="flex items-center gap-1.5">
                <span>Select Task → CH-{pickerSlot + 1}</span>
                {corePoolExhausted && (
                  <span className="px-1 py-0.2 border border-amber-500/60 bg-amber-950/40 text-amber-300 text-[8px] font-bold">
                    POOL EXHAUSTED
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPickerSlot(null)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {availableTasks.length > 0 && (
              <div className="space-y-1">
                {availableTasks.map((task) => {
                  const locked = state.simRemainingSec > task.availableFromSimSec;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      disabled={locked}
                      onClick={() => {
                        onStartTask(pickerSlot, task.id, 'initial');
                        setPickerSlot(null);
                      }}
                      className="w-full text-left border border-[#1F2937] hover:border-cyan-500/50 bg-[#11161D] hover:bg-cyan-950/20 disabled:opacity-45 disabled:hover:border-[#1F2937] px-2 py-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="font-semibold text-slate-200 truncate">{task.name}</span>
                        <span className="text-amber-300 tabular-nums shrink-0">
                          {locked
                            ? `LOCKED T-${Math.floor(task.availableFromSimSec / 60)}:00`
                            : `${task.durationSec}s`}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 leading-snug mt-0.5">
                        {task.description}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {corePoolExhausted && availableFallbacks.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-[#1F2937]">
                <div className="font-mono text-[9px] text-amber-300 uppercase tracking-widest">
                  Background Fallback Checks
                </div>
                {availableFallbacks.map((fb) => (
                  <button
                    key={fb.id}
                    type="button"
                    onClick={() => {
                      onStartTask(pickerSlot, fb.id, 'fallback');
                      setPickerSlot(null);
                    }}
                    className="w-full text-left border border-amber-500/35 hover:border-amber-400 bg-[#11161D] hover:bg-amber-950/20 px-2 py-1.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                      <span className="font-semibold text-amber-100 truncate">{fb.name}</span>
                      <span className="text-amber-300 tabular-nums shrink-0">{fb.durationSec}s</span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug mt-0.5">
                      {fb.description}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {reverifyTasks.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-[#1F2937]">
                <div className="font-mono text-[9px] text-cyan-400 uppercase tracking-widest">
                  Re-Verify Completed (Refresh Age)
                </div>
                {reverifyTasks.map((task) => {
                  const reDur = Math.max(15, Math.round(task.durationSec * 0.7));
                  return (
                    <button
                      key={`rev-${task.id}`}
                      type="button"
                      onClick={() => {
                        onStartTask(pickerSlot, task.id, 'reverify');
                        setPickerSlot(null);
                      }}
                      className="w-full text-left border border-[#1F2937] hover:border-cyan-500/50 bg-[#0D1117] hover:bg-cyan-950/15 px-2 py-1 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                        <span className="text-slate-300 truncate">
                          <span className="text-cyan-400 mr-1">[RE-VERIFY]</span>
                          {task.name}
                        </span>
                        <span className="text-cyan-300 tabular-nums shrink-0">{reDur}s</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Live Telemetry Feed Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto bunker-scroll p-2.5 space-y-2">
        {orderedFeeds.map((feed) => {
          const isCompromised = feed.trustState === 'COMPROMISED';
          const isTrusted = feed.trustState === 'TRUSTED';

          return (
            <article
              key={feed.id}
              className={`border p-2.5 transition-colors ${
                isCompromised
                  ? 'border-red-500/60 bg-red-950/15'
                  : isTrusted
                  ? 'border-cyan-500/40 bg-[#0D141C]'
                  : 'border-[#1F2937] bg-[#0B0F14]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-[9px] tracking-widest text-slate-400 uppercase flex items-center gap-1.5">
                    <span className="truncate">{feed.source}</span>
                    {feed.isKeyClue && (
                      <AlertTriangle className="w-2.5 h-2.5 text-amber-400 shrink-0" />
                    )}
                  </div>
                  <h4
                    className={`font-mono text-[11px] font-semibold mt-0.5 leading-tight ${
                      isCompromised ? 'text-red-300 line-through decoration-red-500/70' : 'text-slate-100'
                    }`}
                  >
                    {feed.title}
                  </h4>
                </div>
                <span
                  className={`shrink-0 px-1.5 py-0.5 border font-mono text-[9px] font-semibold tracking-wider uppercase ${confidenceBadge(
                    feed.confidence
                  )}`}
                >
                  {feed.confidence}
                </span>
              </div>

              <p className="text-[11px] text-slate-300 leading-relaxed mt-1.5">
                {feed.readout}
              </p>

              <div className="mt-2 pt-1.5 border-t border-[#1F2937]/80 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[9px] tabular-nums text-slate-500">
                  {signalBars(feed.confidence, isCompromised)}
                  <span>{formatAge(state.simRemainingSec, feed.receivedAtSimSec)}</span>
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSetFeedTrust(feed.id, 'TRUSTED')}
                    className={`px-1.5 py-0.5 border font-mono text-[9px] font-semibold tracking-wider uppercase flex items-center gap-1 transition-colors cursor-pointer ${
                      isTrusted
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-[#253042] text-slate-400 hover:border-cyan-500/50 hover:text-cyan-200'
                    }`}
                  >
                    {isTrusted ? <CheckCircle2 className="w-2.5 h-2.5" /> : <ShieldCheck className="w-2.5 h-2.5" />}
                    TRUST
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetFeedTrust(feed.id, 'COMPROMISED')}
                    className={`px-1.5 py-0.5 border font-mono text-[9px] font-semibold tracking-wider uppercase flex items-center gap-1 transition-colors cursor-pointer ${
                      isCompromised
                        ? 'border-red-500 bg-red-500/25 text-red-200'
                        : 'border-[#253042] text-slate-400 hover:border-red-500/50 hover:text-red-300'
                    }`}
                  >
                    <ShieldOff className="w-2.5 h-2.5" />
                    FLAG
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
