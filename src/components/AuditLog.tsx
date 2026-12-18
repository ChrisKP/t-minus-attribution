import React, { useState } from 'react';
import { RotateCcw, Home, ShieldCheck, AlertTriangle, FileText, Newspaper, GitCompare } from 'lucide-react';
import { SCENARIO_LIST } from '../data/scenarios';
import { formatSimTime } from '../engine/evaluator';
import { getSurvivedMap } from '../engine/storage';
import { AuditResult, RunHistoryEntry } from '../types/sim';

interface AuditLogProps {
  result: AuditResult;
  history: RunHistoryEntry[];
  onPlayAgain: () => void;
  onReturnToTitle: () => void;
}

export const AuditLog: React.FC<AuditLogProps> = ({
  result,
  history,
  onPlayAgain,
  onReturnToTitle,
}) => {
  const [activeTab, setActiveTab] = useState<'memo' | 'wire' | 'timeline'>('memo');
  const survivedMap = getSurvivedMap(history);
  const survivedCount = Object.values(survivedMap).filter(Boolean).length;
  const debrief = result.debrief;

  const stampStyle =
    debrief?.memo.disposition === 'COMMENDED'
      ? 'border-cyan-400 text-cyan-300 bg-cyan-950/30'
      : debrief?.memo.disposition === 'RETAINED'
      ? 'border-slate-300 text-slate-200 bg-slate-800/40'
      : debrief?.memo.disposition === 'UNDER REVIEW'
      ? 'border-amber-400 text-amber-300 bg-amber-950/30'
      : 'border-red-500 text-red-400 bg-red-950/40';

  const isGood = result.outcomeTitle === 'CRISIS CONTAINED';
  const isMixed = result.outcomeTitle === 'PYRRHIC CONTAINMENT';

  const bannerStyle = isGood
    ? 'border-cyan-500/70 bg-cyan-950/25 text-cyan-200'
    : isMixed
    ? 'border-amber-500/70 bg-amber-950/25 text-amber-200'
    : 'border-red-500/70 bg-red-950/30 text-red-200';

  return (
    <div className="contain-scroll h-[100dvh] w-full bg-[#080A0C] text-slate-100 p-4 sm:p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Top Banner */}
        <header className={`border p-5 ${bannerStyle}`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] tracking-[0.25em] uppercase opacity-80">
                Declassified After-Action Report // {result.codename}
              </div>
              <h1 className="font-mono text-2xl sm:text-4xl font-bold tracking-tight mt-1">
                {result.outcomeTitle}
              </h1>
            </div>
            <div className="flex items-center gap-4 font-mono">
              <div className="text-right">
                <div className="text-[10px] uppercase opacity-75">Score</div>
                <div className="text-2xl font-bold tabular-nums">{result.score}</div>
              </div>
              <div className="w-14 h-14 border border-current flex items-center justify-center text-3xl font-bold">
                {result.grade}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 pt-4 border-t border-current/20 text-xs">
            <div>
              <span className="font-mono text-[10px] uppercase opacity-75 block">
                Casualties / Impact
              </span>
              <span className="font-semibold">{result.casualties}</span>
            </div>
            <div>
              <span className="font-mono text-[10px] uppercase opacity-75 block">
                Geopolitical Fallout
              </span>
              <span className="font-semibold">{result.geopoliticalFallout}</span>
            </div>
          </div>
        </header>

        {/* Ground Truth & Turning Point */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2 border border-[#1F2937] bg-[#11161D] p-4 space-y-2">
            <h2 className="font-mono text-[11px] font-bold tracking-widest text-cyan-400 uppercase">
              Ground Truth Reveal
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">
              {result.groundTruthSummary}
            </p>
            <div className="pt-2 border-t border-[#1F2937] text-xs text-slate-400">
              <span className="font-mono text-[10px] uppercase text-slate-300">Optimal Line: </span>
              {result.optimalSummary}
            </div>
            {result.compoundNote && (
              <div className="mt-2 border border-amber-500/45 bg-amber-950/20 px-2.5 py-2 text-[11px] font-mono text-amber-200 leading-snug">
                {result.compoundNote}
              </div>
            )}
          </div>

          <div className="border border-amber-500/50 bg-amber-950/15 p-4 space-y-2">
            <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-widest text-amber-300 uppercase">
              <AlertTriangle className="w-3.5 h-3.5" />
              Turning Point
            </div>
            <div className="font-mono text-xs text-amber-200 font-semibold">
              {formatSimTime(result.turningPoint.simSec)} — {result.turningPoint.label}
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {result.turningPoint.detail}
            </p>
          </div>
        </div>

        {/* Toggleable Declassified Artifacts */}
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 border-b border-[#1F2937] pb-2 font-mono text-[11px]">
            <button
              type="button"
              onClick={() => setActiveTab('memo')}
              className={`px-3 py-1.5 border flex items-center gap-1.5 uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === 'memo'
                  ? 'border-cyan-400 bg-cyan-950/35 text-cyan-200 font-bold'
                  : 'border-[#1F2937] bg-[#11161D] text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              NSC Memorandum
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wire')}
              className={`px-3 py-1.5 border flex items-center gap-1.5 uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === 'wire'
                  ? 'border-amber-400 bg-amber-950/35 text-amber-200 font-bold'
                  : 'border-[#1F2937] bg-[#11161D] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              Wire Dispatch
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`px-3 py-1.5 border flex items-center gap-1.5 uppercase tracking-wider cursor-pointer transition-colors ${
                activeTab === 'timeline'
                  ? 'border-slate-300 bg-slate-800/60 text-white font-bold'
                  : 'border-[#1F2937] bg-[#11161D] text-slate-400 hover:text-slate-200'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              Side-by-Side Timeline
            </button>
          </div>

          {/* Tab 1: NSC Post-Incident Memorandum */}
          {activeTab === 'memo' && debrief && (
            <article className="relative border border-[#334155] bg-[#0E1217] p-5 sm:p-6 font-mono text-xs space-y-4 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#334155] pb-2 text-[10px] tracking-[0.2em] text-red-400 font-bold uppercase">
                <span>{debrief.memo.classification}</span>
                <span className="text-slate-400">DOC ID: {debrief.memo.docId}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-y-1 text-[11px] border-b border-[#1F2937] pb-3">
                <span className="text-slate-500 uppercase">Date:</span>
                <span className="text-slate-200">{debrief.memo.dateLabel}</span>
                <span className="text-slate-500 uppercase">Memorandum For:</span>
                <span className="text-slate-100 font-semibold">{debrief.memo.to}</span>
                <span className="text-slate-500 uppercase">From:</span>
                <span className="text-slate-200">{debrief.memo.from}</span>
                <span className="text-slate-500 uppercase">Subject:</span>
                <span className="text-cyan-300 font-semibold">{debrief.memo.subject}</span>
              </div>

              <div className="space-y-3 text-slate-200 leading-relaxed font-sans text-[13px]">
                {debrief.memo.paragraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>

              <div className="pt-3 border-t border-[#1F2937] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest">
                  Personnel / Watch Disposition
                </span>
                <span
                  className={`px-3 py-1.5 border-2 font-mono text-xs font-bold tracking-[0.22em] uppercase -rotate-1 ${stampStyle}`}
                >
                  {debrief.memo.disposition}
                </span>
              </div>
            </article>
          )}

          {/* Tab 2: Public Wire Dispatch ("The Morning After") */}
          {activeTab === 'wire' && debrief && (
            <article className="border border-[#2C3748] bg-[#13171D] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#2C3748] pb-2 font-mono text-[10px] uppercase tracking-[0.2em]">
                <span className="text-amber-300 font-bold">{debrief.wire.agency}</span>
                <span className="text-slate-400">MORNING-AFTER DISPATCH</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-tight">
                {debrief.wire.headline}
              </h3>

              <p className="text-sm text-slate-300 leading-relaxed">
                <span className="font-mono text-xs font-bold text-slate-100 mr-1.5">
                  {debrief.wire.dateline}
                </span>
                {debrief.wire.body}
              </p>

              {/* Market / Alert Ticker Strip */}
              <div className="pt-3 border-t border-[#2C3748] flex flex-wrap gap-3 font-mono text-[11px]">
                {debrief.wire.tickers.map((t) => (
                  <div
                    key={t.label}
                    className="px-2.5 py-1.5 border border-[#1F2937] bg-[#0B0E12] flex items-center gap-2 tabular-nums"
                  >
                    <span className="text-slate-500 text-[10px] uppercase">{t.label}</span>
                    <span
                      className={
                        t.tone === 'down'
                          ? 'text-red-400 font-bold'
                          : t.tone === 'warn'
                          ? 'text-amber-300 font-bold'
                          : 'text-cyan-300 font-bold'
                      }
                    >
                      {t.value}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          )}

          {/* Tab 3: Side-by-Side Timeline */}
          {activeTab === 'timeline' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-[#1F2937] bg-[#11161D] p-4 space-y-2.5">
                <h3 className="font-mono text-[11px] font-bold tracking-widest text-slate-300 uppercase border-b border-[#1F2937] pb-2">
                  What Your Room Believed
                </h3>
                <div className="space-y-2">
                  {result.playerTimeline.map((item, i) => (
                    <div key={i} className="flex gap-2.5 text-xs">
                      <span className="font-mono text-[10px] text-cyan-400 tabular-nums shrink-0 pt-0.5">
                        {formatSimTime(item.simSec)}
                      </span>
                      <span className="text-slate-300 leading-snug">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border border-[#1F2937] bg-[#11161D] p-4 space-y-2.5">
                <h3 className="font-mono text-[11px] font-bold tracking-widest text-slate-300 uppercase border-b border-[#1F2937] pb-2">
                  What Actually Happened
                </h3>
                <div className="space-y-2">
                  {result.truthTimeline.map((item, i) => (
                    <div
                      key={i}
                      className={`flex gap-2.5 text-xs ${
                        item.isTurningPoint
                          ? 'border-l-2 border-amber-400 pl-2 bg-amber-950/15 py-1'
                          : ''
                      }`}
                    >
                      <span className="font-mono text-[10px] text-amber-300 tabular-nums shrink-0 pt-0.5">
                        {formatSimTime(item.simSec)}
                      </span>
                      <span className="text-slate-200 leading-snug">{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Archetypes survived + Actions */}
        <div className="border border-[#1F2937] bg-[#11161D] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              Incidents Survived ({survivedCount}/{SCENARIO_LIST.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {SCENARIO_LIST.map((sc) => {
                const rec = survivedMap[sc.id];
                const num = String(sc.archetypeNumber).padStart(2, '0');
                return (
                  <span
                    key={sc.id}
                    className={`px-2 py-1 border font-mono text-[10px] flex items-center gap-1 ${
                      rec
                        ? 'border-cyan-500/50 bg-cyan-950/25 text-cyan-200'
                        : 'border-[#1F2937] bg-[#0B0F14] text-slate-500'
                    }`}
                  >
                    {rec && <ShieldCheck className="w-3 h-3 text-cyan-400" />}
                    {rec ? sc.codename : `INC-${num}`}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReturnToTitle}
              className="px-4 py-2.5 border border-[#2C3748] bg-[#0B0F14] hover:border-slate-400 font-mono text-xs text-slate-300 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              Title
            </button>
            <button
              type="button"
              onClick={onPlayAgain}
              className="px-5 py-2.5 border border-cyan-400 bg-cyan-500/20 hover:bg-cyan-500/35 font-mono text-xs font-bold text-cyan-100 uppercase tracking-widest flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Play Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
