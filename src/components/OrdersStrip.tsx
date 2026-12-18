import React from 'react';
import { ShieldAlert, Crosshair, Megaphone, PlaneTakeoff, PowerOff } from 'lucide-react';
import { SCENARIOS } from '../data/scenarios';
import { computeLiveGmdPk } from '../engine/simReducer';
import { SimState } from '../types/sim';
import { TwoKeyButton } from './TwoKeyButton';

interface OrdersStripProps {
  state: SimState;
  onRaiseDefcon: () => void;
  onFireGmd: () => void;
  onIssueEas: () => void;
  onScrambleBombers: () => void;
  onStandDown: () => void;
  onHoldStart: () => void;
}

export const OrdersStrip: React.FC<OrdersStripProps> = ({
  state,
  onRaiseDefcon,
  onFireGmd,
  onIssueEas,
  onScrambleBombers,
  onStandDown,
  onHoldStart,
}) => {
  const scenario = SCENARIOS[state.scenarioId];
  const livePk = computeLiveGmdPk(state);
  const gmdReady = state.gmdStatus === 'READY';

  const gmdSublabel =
    state.gmdStatus === 'LOCKED_EARLY'
      ? 'OPENS AT T-09:00'
      : state.gmdStatus === 'WINDOW_CLOSED'
      ? 'WINDOW CLOSED'
      : state.gmdStatus === 'IN_FLIGHT'
      ? 'SALVO IN FLIGHT'
      : state.gmdStatus === 'HIT'
      ? 'INTERCEPT KILL'
      : state.gmdStatus === 'MISS'
      ? 'INTERCEPT MISS'
      : `HOLD 2.0S • Pk ${scenario.isRealWarhead ? `${livePk}%` : 'N/A'}`;

  const paused = state.isPaused;
  const defconNeedsTwoKey = state.defcon <= 3 && state.defcon > 1;
  const defconLabel =
    state.defcon === 1 ? 'MAX DEFCON 1' : `RAISE DEFCON ${state.defcon - 1}`;

  return (
    <footer className="bunker-panel c2-frame shrink-0 bg-[#0E1319] border-t border-[#1E2936] px-3 py-2">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {/* 1. RAISE DEFCON */}
        {defconNeedsTwoKey ? (
          <TwoKeyButton
            label={defconLabel}
            sublabel={paused ? 'PAUSED — RESUME TO ORDER' : `HOLD 2.0S • FROM ${state.defcon}`}
            disabled={paused}
            variant="crimson"
            icon={<ShieldAlert className="w-3.5 h-3.5" />}
            onConfirm={onRaiseDefcon}
            onHoldStart={onHoldStart}
          />
        ) : (
          <button
            type="button"
            disabled={paused || state.defcon <= 1}
            onClick={onRaiseDefcon}
            className="border border-amber-500/60 bg-amber-950/25 hover:bg-amber-950/45 disabled:border-[#1F2937] disabled:bg-[#0D1117] disabled:text-slate-500 px-3 py-2 text-left font-mono transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-amber-200">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>{defconLabel}</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {paused ? 'PAUSED — RESUME TO ORDER' : state.defcon <= 1 ? 'MAXIMUM POSTURE' : 'SINGLE KEY (4→3)'}
            </div>
          </button>
        )}

        {/* 2. FIRE GMD SALVO */}
        <TwoKeyButton
          label="FIRE GMD SALVO"
          sublabel={paused ? 'PAUSED — RESUME TO ORDER' : gmdSublabel}
          disabled={paused || !gmdReady}
          variant="crimson"
          icon={<Crosshair className="w-3.5 h-3.5" />}
          onConfirm={onFireGmd}
          onHoldStart={onHoldStart}
        />

        {/* 3. CIVILIAN EAS ALERT */}
        <TwoKeyButton
          label={state.easIssued ? 'EAS ACTIVE' : 'CIVILIAN EAS ALERT'}
          sublabel={paused ? 'PAUSED — RESUME TO ORDER' : state.easIssued ? 'WEST COAST WARNED' : 'HOLD 2.0S • SHELTER'}
          disabled={paused || state.easIssued}
          variant="amber"
          icon={<Megaphone className="w-3.5 h-3.5" />}
          onConfirm={onIssueEas}
          onHoldStart={onHoldStart}
        />

        {/* 4. SCRAMBLE BOMBERS */}
        <TwoKeyButton
          label={state.bombersScrambled ? 'BOMBERS AIRBORNE' : 'SCRAMBLE BOMBERS'}
          sublabel={paused ? 'PAUSED — RESUME TO ORDER' : state.bombersScrambled ? 'STRATCOM LAUNCHED' : 'HOLD 2.0S • HIGH ESC'}
          disabled={paused || state.bombersScrambled}
          variant="crimson"
          icon={<PlaneTakeoff className="w-3.5 h-3.5" />}
          onConfirm={onScrambleBombers}
          onHoldStart={onHoldStart}
        />

        {/* 5. STAND DOWN */}
        <button
          type="button"
          onClick={onStandDown}
          className="col-span-2 sm:col-span-1 border border-cyan-500/50 bg-cyan-950/20 hover:bg-cyan-950/40 px-3 py-2 text-left font-mono transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider uppercase text-cyan-200">
            <PowerOff className="w-3.5 h-3.5" />
            <span>STAND DOWN</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 truncate">
            {state.simRemainingSec <= 300 &&
            !scenario.isRealWarhead &&
            state.briefs[state.briefs.length - 1]?.assessment === 'False Alarm'
              ? 'CLOSE CRISIS LOG'
              : 'DE-ESCALATE POSTURE'}
          </div>
        </button>
      </div>
    </footer>
  );
};
