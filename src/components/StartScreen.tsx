import React, { useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, Radio } from 'lucide-react';
import { SCENARIO_LIST } from '../data/scenarios';
import { getSurvivedMap } from '../engine/storage';
import { RunHistoryEntry, ScenarioId, SpeedMultiplier } from '../types/sim';

interface StartScreenProps {
  history: RunHistoryEntry[];
  defaultSpeed: SpeedMultiplier;
  onStart: (speed: SpeedMultiplier, scenarioId?: ScenarioId) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  history,
  defaultSpeed,
  onStart,
}) => {
  const [speed, setSpeed] = useState<SpeedMultiplier>(defaultSpeed);
  const [showSelector, setShowSelector] = useState(false);
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId | 'random'>('random');

  const survivedMap = getSurvivedMap(history);
  const survivedCount = Object.values(survivedMap).filter(Boolean).length;

  return (
    <div className="min-h-screen w-full bg-[#080A0C] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="scanlines fixed inset-0 z-0" />

      <main className="relative z-10 w-full max-w-2xl border border-[#1F2937] bg-[#11161D] shadow-2xl">
        {/* Top stripe */}
        <div className="px-6 py-3 border-b border-[#1F2937] bg-[#0D1117] flex items-center justify-between font-mono text-[10px] tracking-[0.2em] text-slate-400 uppercase">
          <span className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-cyan-400" />
            CHEYENNE MOUNTAIN // WATCH COMMAND
          </span>
          <span className="text-red-400 font-semibold">CLASSIFICATION: TOP SECRET</span>
        </div>

        <div className="p-6 sm:p-8 space-y-6">
          {/* Title */}
          <div>
            <p className="font-mono text-xs tracking-[0.25em] text-cyan-400 uppercase">
              18-Minute Crisis Simulation
            </p>
            <h1 className="font-mono text-3xl sm:text-5xl font-bold tracking-tight text-white mt-2">
              T-MINUS: <span className="text-cyan-400">ATTRIBUTION</span>
            </h1>
            <p className="text-sm text-slate-300 mt-3 leading-relaxed max-w-xl">
              You are the Watch Commander during an unannounced North Pacific ballistic launch alert.
              Two verification channels. Eighteen minutes to Seattle. Zero pause button.
              Determine what is actually in the sky before the firing window locks at{' '}
              <span className="font-mono text-red-400">T-05:00</span>.
            </p>
          </div>

          {/* Pacing selector */}
          <div className="flex flex-wrap items-center justify-between gap-4 border border-[#1F2937] bg-[#0B0F14] px-4 py-3">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
                Simulation Pacing
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                No pause during active crisis. 1.5x runs ~12 real minutes.
              </div>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-xs">
              {([1, 1.5, 2] as SpeedMultiplier[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpeed(s)}
                  className={`px-3 py-1.5 border font-semibold transition-colors cursor-pointer ${
                    speed === s
                      ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200'
                      : 'border-[#253042] bg-[#11161D] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          {/* CTA */}
          <button
            type="button"
            onClick={() =>
              onStart(speed, selectedScenario === 'random' ? undefined : selectedScenario)
            }
            className="w-full py-4 border border-cyan-400 bg-cyan-500/20 hover:bg-cyan-500/35 font-mono text-sm font-bold tracking-[0.22em] text-cyan-100 uppercase transition-colors cursor-pointer"
          >
            Start Crisis
          </button>

          {/* Archetype Survival Badges */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400">
              <span>Hidden Scenario Archetypes Survived</span>
              <span className="text-cyan-300 tabular-nums">{survivedCount} / {SCENARIO_LIST.length}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SCENARIO_LIST.map((sc) => {
                const record = survivedMap[sc.id];
                const num = String(sc.archetypeNumber).padStart(2, '0');
                return (
                  <div
                    key={sc.id}
                    className={`border px-2.5 py-2 font-mono text-[10px] ${
                      record
                        ? 'border-cyan-500/50 bg-cyan-950/20 text-cyan-200'
                        : 'border-[#1F2937] bg-[#0B0F14] text-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>INC-{num}</span>
                      {record && <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />}
                    </div>
                    <div className="text-[9px] mt-1 truncate">
                      {record ? `${sc.codename} (${record.grade})` : sc.theaterLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Scenario Selector (Playtest) */}
          <div className="border-t border-[#1F2937] pt-3">
            <button
              type="button"
              onClick={() => setShowSelector(!showSelector)}
              className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              {showSelector ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              Scenario Selector (Playtest)
            </button>
            {showSelector && (
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 font-mono text-[10px]">
                <button
                  type="button"
                  onClick={() => setSelectedScenario('random')}
                  className={`px-2 py-1.5 border text-left cursor-pointer ${
                    selectedScenario === 'random'
                      ? 'border-cyan-400 bg-cyan-950/30 text-cyan-200'
                      : 'border-[#1F2937] bg-[#0B0F14] text-slate-400'
                  }`}
                >
                  Random (Hidden Seed)
                </button>
                {SCENARIO_LIST.map((sc) => {
                  const num = String(sc.archetypeNumber).padStart(2, '0');
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedScenario(sc.id)}
                      className={`px-2 py-1.5 border text-left truncate cursor-pointer ${
                        selectedScenario === sc.id
                          ? 'border-amber-400 bg-amber-950/30 text-amber-200'
                          : 'border-[#1F2937] bg-[#0B0F14] text-slate-400'
                      }`}
                    >
                      INCIDENT {num} — {sc.theaterLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
