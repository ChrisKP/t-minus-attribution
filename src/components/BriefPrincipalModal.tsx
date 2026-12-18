import React, { useState } from 'react';
import { PhoneCall, X, AlertTriangle } from 'lucide-react';
import { formatSimTime } from '../engine/evaluator';
import { AssessmentOption, OriginOption, SimState } from '../types/sim';

interface BriefPrincipalModalProps {
  state: SimState;
  onClose: () => void;
  onSubmit: (assessment: AssessmentOption, origin: OriginOption) => void;
}

const ASSESSMENTS: AssessmentOption[] = [
  'False Alarm',
  'Unverified Track',
  'Probable Hostile',
  'Confirmed Launch',
];

const ORIGINS: OriginOption[] = [
  'Unknown',
  'Russia',
  'China',
  'North Korea',
  'Iran',
  'Rogue / Unauthorized',
  'Cyber / Non-State',
  'Misread Test',
];

const SOVEREIGN_STATES: OriginOption[] = ['Russia', 'China', 'North Korea', 'Iran'];

export const BriefPrincipalModal: React.FC<BriefPrincipalModalProps> = ({
  state,
  onClose,
  onSubmit,
}) => {
  const [assessment, setAssessment] = useState<AssessmentOption>('Unverified Track');
  const [origin, setOrigin] = useState<OriginOption>('Unknown');

  const isRetaliatoryRisk =
    assessment === 'Confirmed Launch' && SOVEREIGN_STATES.includes(origin);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg border border-red-500/70 bg-[#11161D] shadow-2xl">
        {/* Header with live clock */}
        <div className="px-4 py-3 border-b border-[#1F2937] bg-red-950/30 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-widest text-red-200 uppercase">
            <PhoneCall className="w-4 h-4 text-red-400" />
            <span>Red Line Transmission — Clock Active</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-bold tabular-nums text-red-300">
              {formatSimTime(state.simRemainingSec, true)}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Assessment */}
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              1. Formal Assessment
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ASSESSMENTS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAssessment(opt)}
                  className={`px-3 py-2 border font-mono text-[11px] font-semibold text-left transition-colors cursor-pointer ${
                    assessment === opt
                      ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200'
                      : 'border-[#253042] bg-[#0B0F14] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Suspected Origin */}
          <div className="space-y-1.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-slate-400">
              2. Suspected Origin
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {ORIGINS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setOrigin(opt)}
                  className={`px-2.5 py-2 border font-mono text-[10px] font-semibold text-left transition-colors cursor-pointer ${
                    origin === opt
                      ? 'border-amber-400 bg-amber-950/40 text-amber-200'
                      : 'border-[#253042] bg-[#0B0F14] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Posture preview */}
          <div
            className={`border px-3 py-2 text-[11px] font-mono flex items-start gap-2 ${
              isRetaliatoryRisk
                ? 'border-red-500/70 bg-red-950/30 text-red-200'
                : 'border-[#1F2937] bg-[#0B0F14] text-slate-300'
            }`}
          >
            {isRetaliatoryRisk && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />}
            <span>
              {isRetaliatoryRisk
                ? `WARNING: Declaring Confirmed Launch against ${origin} will trigger nuclear retaliatory preparation!`
                : assessment === 'False Alarm'
                ? 'Principal will hold launch authority pending quiet verification.'
                : assessment === 'Confirmed Launch' && origin === 'Rogue / Unauthorized'
                ? 'Principal will focus on midcourse intercept and hold mainland retaliation.'
                : 'Principal will adjust alert posture based on this call.'}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-[#2C3748] bg-[#0B0F14] font-mono text-[11px] text-slate-300 uppercase tracking-wider hover:border-slate-400 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSubmit(assessment, origin);
                onClose();
              }}
              className="px-4 py-2 border border-red-500 bg-red-600/35 hover:bg-red-600/55 font-mono text-[11px] font-bold text-red-100 uppercase tracking-widest cursor-pointer"
            >
              Transmit To Principal
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
