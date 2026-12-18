import { FALLBACK_TASKS, SCENARIOS, pickRandomScenarioId } from '../data/scenarios';
import {
  ActiveSlot,
  AssessmentOption,
  DefconLevel,
  OriginOption,
  PhaseId,
  ScenarioId,
  SeedVariance,
  SimAction,
  SimState,
  SpeedMultiplier,
  TelemetryFeed,
  TranscriptEntry,
} from '../types/sim';
import { evaluateRun, formatSimTime } from './evaluator';

export const TOTAL_SIM_SEC = 1080; // 18:00
export const BRIEF_CHECKPOINTS = [720, 420, 90]; // T-12:00, T-07:00, T-01:30

export function getPhaseForTime(simRemainingSec: number): PhaseId {
  if (simRemainingSec > 840) return 1; // T-18:00 -> T-14:00
  if (simRemainingSec > 540) return 2; // T-14:00 -> T-09:00
  if (simRemainingSec > 300) return 3; // T-09:00 -> T-05:00
  if (simRemainingSec > 90) return 4; // T-05:00 -> T-01:30
  return 5; // T-01:30 -> T-00:00
}

export function getPhaseName(phase: PhaseId): string {
  switch (phase) {
    case 1:
      return 'PHASE 1: DETECTION';
    case 2:
      return 'PHASE 2: ACQUISITION';
    case 3:
      return 'PHASE 3: INTERCEPT WINDOW';
    case 4:
      return 'PHASE 4: ATTRIBUTION';
    case 5:
      return 'PHASE 5: TERMINAL';
  }
}

export function getNextGate(simRemainingSec: number): {
  label: string;
  remainingSec: number;
  totalSec: number;
  urgent: boolean;
} {
  if (simRemainingSec > 840) {
    return {
      label: 'SBX-1 RADAR ACQUISITION',
      remainingSec: simRemainingSec - 840,
      totalSec: 240,
      urgent: false,
    };
  }
  if (simRemainingSec > 540) {
    return {
      label: 'GMD INTERCEPT WINDOW OPENS',
      remainingSec: simRemainingSec - 540,
      totalSec: 300,
      urgent: false,
    };
  }
  if (simRemainingSec > 300) {
    return {
      label: 'INTERCEPT WINDOW CLOSES',
      remainingSec: simRemainingSec - 300,
      totalSec: 240,
      urgent: true,
    };
  }
  if (simRemainingSec > 90) {
    return {
      label: 'TERMINAL COMMS DEGRADATION',
      remainingSec: simRemainingSec - 90,
      totalSec: 210,
      urgent: true,
    };
  }
  return {
    label: 'ESTIMATED IMPACT / RESOLUTION',
    remainingSec: Math.max(0, simRemainingSec),
    totalSec: 90,
    urgent: true,
  };
}

export function computeLiveGmdPk(state: SimState): number {
  const scenario = SCENARIOS[state.scenarioId];
  const sbxFlagged =
    state.feeds.find((f) => f.id === 'sbx-1-raw')?.trustState === 'COMPROMISED';
  if (!scenario.isRealWarhead) {
    return scenario.isPhysicalObject ? 65 : 0;
  }
  let pk = state.decoyDiscriminated ? scenario.discriminatedGmdPk : scenario.baseGmdPk;
  if (sbxFlagged) {
    pk = Math.max(15, pk - 35);
  }
  return pk;
}

function makeTranscriptEntry(
  simSec: number,
  speaker: TranscriptEntry['speaker'],
  author: string,
  text: string,
  tone: TranscriptEntry['tone'] = 'neutral'
): TranscriptEntry {
  return {
    id: `${simSec.toFixed(1)}-${Math.random().toString(36).slice(2, 8)}`,
    simSec,
    speaker,
    author,
    text,
    tone,
  };
}

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, v));
}

function deriveSeedVariance(seed: number): SeedVariance {
  const s = Math.abs(seed * 9301 + 49297) % 233280;
  const r = s / 233280;
  return {
    sensorJitterSec: Math.floor(r * 9), // 0..8s extra jitter
    inconclusiveRoll: ((seed * 173.3) % 1 + 1) % 1,
    deceptiveHotlineFlag: ((seed * 41.7) % 1 + 1) % 1 < 0.35,
  };
}

function hashTaskRoll(roll: number, taskId: string): number {
  let h = Math.round(roll * 10000);
  for (let i = 0; i < taskId.length; i++) {
    h = (h * 31 + taskId.charCodeAt(i)) % 10000;
  }
  return h / 10000;
}

export function createInitialState(
  scenarioId: ScenarioId = 'ghost-relay',
  speed: SpeedMultiplier = 1.5,
  muted = false
): SimState {
  const scenario = SCENARIOS[scenarioId];
  const startSec = scenario.startSimSec ?? TOTAL_SIM_SEC;
  const startPhase = getPhaseForTime(startSec);
  const firstBriefDue =
    BRIEF_CHECKPOINTS.find((cp) => cp < startSec - 60) ?? null;

  const initialFeeds: TelemetryFeed[] = scenario.initialFeeds.map((f) => ({
    ...f,
    receivedAtSimSec: startSec,
    trustState: 'UNREVIEWED',
  }));

  return {
    screen: 'start',
    scenarioId,
    speed,
    isPaused: false,
    simRemainingSec: startSec,
    phase: startPhase,
    defcon: 4,
    principalTrust: 70,
    adversaryEscalation: 20,
    feeds: initialFeeds,
    slots: [null, null],
    completedTaskIds: [],
    activeHotline: null,
    resolvedHotlineIds: [],
    transcript: [
      makeTranscriptEntry(
        startSec,
        'SYSTEM',
        'NORAD',
        startSec < TOTAL_SIM_SEC
          ? `COMPRESSED FLASH ALERT (${Math.round(startSec / 60)}:00): ${scenario.subtitle}.`
          : `FLASH ALERT: ${scenario.subtitle}. 18:00 to projected impact.`,
        'amber'
      ),
      makeTranscriptEntry(
        startSec,
        'ADVISOR',
        'WATCH OFFICER',
        'Commander, we have two verification channels available. Prioritize fast — GMD/interceptor window opens at T-09:00 and closes at T-05:00.',
        'cyan'
      ),
    ],
    briefs: [],
    nextBriefDueSec: firstBriefDue,
    briefWarningActive: false,
    briefAutoDropFiredForDueSec: null,
    missedBriefCount: 0,
    gmdStatus: startSec <= 540 && startSec > 300 ? 'READY' : startSec <= 300 ? 'WINDOW_CLOSED' : 'LOCKED_EARLY',
    gmdFiredAtSimSec: null,
    gmdPkAtFire: null,
    gmdOutcomeText: null,
    easIssued: false,
    bombersScrambled: false,
    standDownIssued: false,
    decoyDiscriminated: false,
    offshoreImpactConfirmed: false,
    spoofRevealed: false,
    rogueSubRevealed: false,
    stateAPropellantRevealed: false,
    retaliationTriggered: false,
    earlyCloseCountdownSec: null,
    playerEvents: [
      {
        simSec: startSec,
        text: `Alert initialized (${scenario.theaterLabel}); Watch Commander assumed command.`,
        category: 'PHASE',
      },
    ],
    muted,
    runSeed: 0.42,
    seedVariance: deriveSeedVariance(0.42),
    missedHotlineCount: 0,
    lastTickWholeSec: startSec,
    autoDropFlashSeq: 0,
    auditResult: null,
  };
}

const MIN_BRIEF_LEAD_SEC = 45;

function getNextBriefDue(currentSec: number, currentDue: number | null): number | null {
  for (const cp of BRIEF_CHECKPOINTS) {
    const isFuture = cp < currentSec - MIN_BRIEF_LEAD_SEC;
    const isAfterCurrent = currentDue === null || cp < currentDue;
    if (isFuture && isAfterCurrent) {
      return cp;
    }
  }
  return null;
}

export function simReducer(state: SimState, action: SimAction): SimState {
  switch (action.type) {
    case 'START_RUN': {
      const id = action.scenarioId ?? pickRandomScenarioId();
      const fresh = createInitialState(id, action.speed, state.muted);
      return {
        ...fresh,
        screen: 'playing',
        runSeed: action.seed,
        seedVariance: deriveSeedVariance(action.seed),
      };
    }

    case 'RETURN_TO_TITLE': {
      return {
        ...createInitialState(state.scenarioId, state.speed, state.muted),
        screen: 'start',
      };
    }

    case 'TOGGLE_MUTE': {
      return { ...state, muted: !state.muted };
    }

    case 'SET_SPEED': {
      if (state.screen !== 'playing') return state;
      return { ...state, speed: action.speed };
    }

    case 'TOGGLE_PAUSE': {
      if (state.screen !== 'playing') return state;
      return { ...state, isPaused: !state.isPaused };
    }

    case 'AUTO_DROP_SPEED': {
      if (state.screen !== 'playing' || state.speed <= 1) return state;
      return {
        ...state,
        speed: 1,
        autoDropFlashSeq: state.autoDropFlashSeq + 1,
      };
    }

    case 'TICK': {
      if (state.screen !== 'playing' || state.isPaused) return state;

      const scenario = SCENARIOS[state.scenarioId];
      const nextSimSec = Math.max(0, state.simRemainingSec - action.deltaSimSec);
      const nextPhase = getPhaseForTime(nextSimSec);

      let speed = state.speed;
      let autoDropFlashSeq = state.autoDropFlashSeq;
      const triggerAutoDrop = () => {
        if (speed > 1) {
          speed = 1;
          autoDropFlashSeq += 1;
        }
      };

      let feeds = state.feeds;
      let transcript = state.transcript;
      let playerEvents = state.playerEvents;
      let principalTrust = state.principalTrust;
      let adversaryEscalation = state.adversaryEscalation;
      let gmdStatus = state.gmdStatus;
      let gmdOutcomeText = state.gmdOutcomeText;
      let activeHotline = state.activeHotline;
      let resolvedHotlineIds = state.resolvedHotlineIds;
      let completedTaskIds = state.completedTaskIds;
      let nextBriefDueSec = state.nextBriefDueSec;
      let briefWarningActive = state.briefWarningActive;
      let briefAutoDropFiredForDueSec = state.briefAutoDropFiredForDueSec;
      let missedBriefCount = state.missedBriefCount;
      let missedHotlineCount = state.missedHotlineCount;
      let decoyDiscriminated = state.decoyDiscriminated;
      let offshoreImpactConfirmed = state.offshoreImpactConfirmed;
      let spoofRevealed = state.spoofRevealed;
      let rogueSubRevealed = state.rogueSubRevealed;
      let stateAPropellantRevealed = state.stateAPropellantRevealed;
      let earlyCloseCountdownSec = state.earlyCloseCountdownSec;

      let transcriptChanged = false;
      let feedsChanged = false;
      let eventsChanged = false;

      const pushLog = (entry: TranscriptEntry) => {
        if (!transcriptChanged) {
          transcript = [...transcript];
          transcriptChanged = true;
        }
        transcript.push(entry);
      };

      const pushEvent = (simSec: number, text: string, category: SimState['playerEvents'][number]['category']) => {
        if (!eventsChanged) {
          playerEvents = [...playerEvents];
          eventsChanged = true;
        }
        playerEvents.push({ simSec, text, category });
      };

      // Phase transition announcement
      if (nextPhase !== state.phase) {
        triggerAutoDrop();
        pushLog(
          makeTranscriptEntry(
            nextSimSec,
            'SYSTEM',
            'PHASE SHIFT',
            `Entering ${getPhaseName(nextPhase)}.`,
            nextPhase >= 4 ? 'crimson' : nextPhase === 3 ? 'amber' : 'cyan'
          )
        );
        if (nextPhase === 3) {
          pushLog(
            makeTranscriptEntry(
              nextSimSec,
              'ADVISOR',
              'FIRE CONTROL',
              'GMD midcourse intercept window is NOW OPEN until T-05:00.',
              'cyan'
            )
          );
        }
        if (nextPhase === 4) {
          pushLog(
            makeTranscriptEntry(
              nextSimSec,
              'PRINCIPAL',
              'THE WHITE HOUSE',
              'Watch Commander — the intercept window is shut. I need your formal assessment and suspected origin on the Red Line NOW.',
              'crimson'
            )
          );
        }
      }

      // Timed telemetry feed unlocks
      for (const tf of scenario.timedFeeds) {
        if (
          nextSimSec <= tf.revealAtSimSec &&
          !feeds.some((f) => f.id === tf.id)
        ) {
          if (!feedsChanged) {
            feeds = [...feeds];
            feedsChanged = true;
          }
          feeds.push({
            ...tf,
            receivedAtSimSec: nextSimSec,
            trustState: 'UNREVIEWED',
          });
          pushLog(
            makeTranscriptEntry(
              nextSimSec,
              'SYSTEM',
              tf.source,
              `${tf.title} — ${tf.confidence} confidence.`,
              tf.confidence === 'CONTESTED' ? 'amber' : 'cyan'
            )
          );
        }
      }

      // Active verification slots
      const nextSlots: [ActiveSlot | null, ActiveSlot | null] = [
        state.slots[0],
        state.slots[1],
      ];

      for (let i = 0; i < 2; i++) {
        const slot = nextSlots[i];
        if (!slot) continue;
        const newElapsed = slot.elapsedSimSec + action.deltaSimSec;
        if (newElapsed >= slot.totalDurationSec) {
          nextSlots[i] = null;
          triggerAutoDrop();

          if (slot.mode === 'fallback') {
            const fb = FALLBACK_TASKS.find((f) => f.id === slot.taskId);
            if (fb) {
              principalTrust = clamp(principalTrust + 2);
              pushLog(
                makeTranscriptEntry(
                  nextSimSec,
                  'SYSTEM',
                  `CHECK: ${fb.source}`,
                  `${fb.name} — ${fb.transcriptNote}`,
                  'neutral'
                )
              );
            }
          } else if (slot.mode === 'reverify') {
            const taskDef = scenario.verificationTasks.find((t) => t.id === slot.taskId);
            if (taskDef) {
              if (!feedsChanged) {
                feeds = [...feeds];
                feedsChanged = true;
              }
              const idx = feeds.findIndex((f) => f.id === taskDef.resultFeed.id);
              if (idx >= 0) {
                feeds[idx] = { ...feeds[idx], receivedAtSimSec: nextSimSec };
              }
              pushLog(
                makeTranscriptEntry(
                  nextSimSec,
                  'SYSTEM',
                  `RE-VERIFY: ${taskDef.source}`,
                  `${taskDef.name} refreshed — reading consistent with prior capture (data age reset).`,
                  'cyan'
                )
              );
            }
          } else {
            const taskDef = scenario.verificationTasks.find((t) => t.id === slot.taskId);
            if (taskDef) {
              completedTaskIds = [...completedTaskIds, taskDef.id];
              if (!feedsChanged) {
                feeds = [...feeds];
                feedsChanged = true;
              }
              const inconclusive =
                !taskDef.resultFeed.isKeyClue &&
                hashTaskRoll(state.seedVariance.inconclusiveRoll, taskDef.id) < 0.30;

              if (!feeds.some((f) => f.id === taskDef.resultFeed.id)) {
                if (inconclusive) {
                  feeds.push({
                    ...taskDef.resultFeed,
                    title: `${taskDef.name.toUpperCase()} — INCONCLUSIVE`,
                    readout:
                      'INCONCLUSIVE: Partial signal drop / elevated noise floor prevented clean classification. Cross-check with a secondary sensor channel or diplomatic hotline.',
                    confidence: 'UNVERIFIED',
                    revealAtSimSec: nextSimSec,
                    receivedAtSimSec: nextSimSec,
                    trustState: 'UNREVIEWED',
                  });
                } else {
                  feeds.push({
                    ...taskDef.resultFeed,
                    revealAtSimSec: nextSimSec,
                    receivedAtSimSec: nextSimSec,
                    trustState: 'TRUSTED',
                  });
                }
              }

              if (!inconclusive) {
                if (taskDef.unlocksDecoyDiscrimination) decoyDiscriminated = true;
                if (taskDef.shiftsOffshoreImpact) offshoreImpactConfirmed = true;
                if (taskDef.revealsSpoof) spoofRevealed = true;
                if (taskDef.revealsRogueSub) rogueSubRevealed = true;
                if (taskDef.revealsStateAPropellant) stateAPropellantRevealed = true;
              }

              pushLog(
                makeTranscriptEntry(
                  nextSimSec,
                  'SYSTEM',
                  `TASK COMPLETE: ${taskDef.source}`,
                  inconclusive ? 'INCONCLUSIVE — CROSS-CHECK REQUIRED' : taskDef.resultFeed.title,
                  inconclusive ? 'amber' : 'cyan'
                )
              );
              pushLog(
                makeTranscriptEntry(
                  nextSimSec,
                  'ADVISOR',
                  'WATCH OFFICER',
                  inconclusive
                    ? `Noise floor washed out ${taskDef.name}. Do not rely on it alone — corroborate with another source or re-verify.`
                    : taskDef.advisorComment,
                  inconclusive || taskDef.resultFeed.isKeyClue ? 'amber' : 'neutral'
                )
              );
              pushEvent(
                nextSimSec,
                inconclusive
                  ? `Ran ${taskDef.name}: INCONCLUSIVE (noise/SNR drop).`
                  : `Verified ${taskDef.name}: ${taskDef.resultFeed.title}`,
                'INTEL'
              );
            }
          }
        } else {
          nextSlots[i] = { ...slot, elapsedSimSec: newElapsed };
        }
      }

      // GMD status window transitions
      if (gmdStatus === 'LOCKED_EARLY' && nextSimSec <= 540 && nextSimSec > 300) {
        gmdStatus = 'READY';
      } else if (gmdStatus === 'READY' && nextSimSec <= 300) {
        gmdStatus = 'WINDOW_CLOSED';
        pushLog(
          makeTranscriptEntry(
            nextSimSec,
            'SYSTEM',
            'FIRE CONTROL',
            'GMD MIDCOURSE INTERCEPT WINDOW CLOSED. Firing authority locked permanently.',
            'crimson'
          )
        );
      }

      // Resolve in-flight GMD intercept (115s after launch or by T-01:05)
      if (
        gmdStatus === 'IN_FLIGHT' &&
        state.gmdFiredAtSimSec !== null &&
        (state.gmdFiredAtSimSec - nextSimSec >= 115 || nextSimSec <= 65)
      ) {
        if (!scenario.isRealWarhead) {
          gmdStatus = 'MISS';
          gmdOutcomeText = scenario.isPhysicalObject
            ? 'EXPENDED — Booster fragmented before kill-vehicle intercept.'
            : 'NO TARGET — Kill vehicles traversed empty sky (spoofed track).';
          pushLog(
            makeTranscriptEntry(nextSimSec, 'SYSTEM', 'MDA TELEMETRY', gmdOutcomeText, 'amber')
          );
          pushEvent(nextSimSec, gmdOutcomeText, 'ORDER');
        } else {
          const pk = state.gmdPkAtFire ?? scenario.baseGmdPk;
          const roll = state.runSeed * 100;
          if (roll <= pk) {
            gmdStatus = 'HIT';
            gmdOutcomeText = `INTERCEPT CONFIRMED (Pk ${pk}%) — Exoatmospheric kill vehicle destroyed [RV-1].`;
            pushLog(
              makeTranscriptEntry(nextSimSec, 'SYSTEM', 'MDA TELEMETRY', gmdOutcomeText, 'cyan')
            );
            pushEvent(nextSimSec, 'GMD salvo achieved CONFIRMED INTERCEPT KILL.', 'ORDER');
            if (nextSimSec <= 90) {
              earlyCloseCountdownSec = 10;
            }
          } else {
            gmdStatus = 'MISS';
            gmdOutcomeText = `INTERCEPT MISS (Pk ${pk}%) — Warhead penetrated midcourse gate.`;
            pushLog(
              makeTranscriptEntry(nextSimSec, 'SYSTEM', 'MDA TELEMETRY', gmdOutcomeText, 'crimson')
            );
            pushEvent(nextSimSec, 'GMD salvo MISSED incoming warhead.', 'ORDER');
          }
        }
      }

      // Hotlines
      if (activeHotline && activeHotline.status === 'ringing') {
        const nextRing = activeHotline.ringRemainingSec - action.deltaSimSec;
        if (nextRing <= 0) {
          missedHotlineCount += 1;
          adversaryEscalation = clamp(
            adversaryEscalation + activeHotline.def.missedEscalationDelta
          );
          principalTrust = clamp(principalTrust - 4);
          resolvedHotlineIds = [...resolvedHotlineIds, activeHotline.def.id];
          pushLog(
            makeTranscriptEntry(
              nextSimSec,
              'HOTLINE',
              `UNANSWERED — ${activeHotline.def.role}`,
              activeHotline.def.missedTranscript,
              'crimson'
            )
          );
          pushEvent(nextSimSec, `Missed hotline: ${activeHotline.def.role}`, 'HOTLINE');
          activeHotline = null;
        } else {
          activeHotline = { ...activeHotline, ringRemainingSec: nextRing };
        }
      }

      if (!activeHotline) {
        const pendingHotline = scenario.hotlines.find(
          (h) =>
            nextSimSec <= h.triggerAtSimSec && !resolvedHotlineIds.includes(h.id)
        );
        if (pendingHotline) {
          triggerAutoDrop();
          activeHotline = {
            def: pendingHotline,
            status: 'ringing',
            ringRemainingSec: 15,
          };
          pushLog(
            makeTranscriptEntry(
              nextSimSec,
              'HOTLINE',
              `INCOMING: ${pendingHotline.role}`,
              `${pendingHotline.caller} ringing — 15s to answer!`,
              'amber'
            )
          );
        }
      }

      // Principal brief checkpoint enforcement: 00:30 warning, 00:15 auto-1x, exact audit logging
      if (nextBriefDueSec !== null && nextBriefDueSec >= nextSimSec) {
        // Guard against any stale/past checkpoint firing erroneously after a reset
        missedBriefCount += 1;
        principalTrust = clamp(principalTrust - 12);
        const exactTs = formatSimTime(nextSimSec);
        const posture = `DEFCON ${state.defcon} | PHASE ${nextPhase} | ESC ${Math.round(adversaryEscalation)}%`;
        const missText = `MISSED_BRIEFING_CHECKPOINT (${exactTs} | ${posture}) — Due ${formatSimTime(nextBriefDueSec)} elapsed without a Principal brief.`;
        pushLog(
          makeTranscriptEntry(
            nextSimSec,
            'PRINCIPAL',
            'THE WHITE HOUSE',
            missText,
            'crimson'
          )
        );
        pushEvent(nextSimSec, missText, 'BRIEF');
        briefWarningActive = false;
        briefAutoDropFiredForDueSec = null;
        nextBriefDueSec = getNextBriefDue(nextSimSec, nextBriefDueSec);
      } else if (nextBriefDueSec !== null) {
        const remainingToBrief = nextSimSec - nextBriefDueSec;
        briefWarningActive = remainingToBrief <= 30;
        if (remainingToBrief <= 15 && briefAutoDropFiredForDueSec !== nextBriefDueSec) {
          triggerAutoDrop();
          briefAutoDropFiredForDueSec = nextBriefDueSec;
        }
      } else {
        briefWarningActive = false;
        briefAutoDropFiredForDueSec = null;
      }

      // Early closeout timer (e.g. stand down on non-warhead or confirmed kill)
      if (earlyCloseCountdownSec !== null) {
        earlyCloseCountdownSec -= action.deltaSimSec;
      }

      const wholeSec = Math.floor(nextSimSec);

      const updatedState: SimState = {
        ...state,
        speed,
        autoDropFlashSeq,
        simRemainingSec: nextSimSec,
        phase: nextPhase,
        feeds,
        slots: nextSlots,
        completedTaskIds,
        activeHotline,
        resolvedHotlineIds,
        transcript,
        nextBriefDueSec,
        briefWarningActive,
        briefAutoDropFiredForDueSec,
        missedBriefCount,
        missedHotlineCount,
        principalTrust,
        adversaryEscalation,
        gmdStatus,
        gmdOutcomeText,
        decoyDiscriminated,
        offshoreImpactConfirmed,
        spoofRevealed,
        rogueSubRevealed,
        stateAPropellantRevealed,
        earlyCloseCountdownSec,
        playerEvents,
        lastTickWholeSec: wholeSec,
      };

      if (nextSimSec <= 0 || (earlyCloseCountdownSec !== null && earlyCloseCountdownSec <= 0)) {
        return {
          ...updatedState,
          screen: 'audit',
          auditResult: evaluateRun(updatedState),
        };
      }

      return updatedState;
    }

    case 'START_TASK': {
      if (state.screen !== 'playing') return state;
      if (state.slots[action.slotIndex] !== null) return state;
      if (state.slots.some((s) => s?.taskId === action.taskId)) return state;

      const mode = action.mode ?? 'initial';
      const scenario = SCENARIOS[state.scenarioId];

      if (mode === 'fallback') {
        const fb = FALLBACK_TASKS.find((f) => f.id === action.taskId);
        if (!fb) return state;
        const nextSlots: [ActiveSlot | null, ActiveSlot | null] = [
          state.slots[0],
          state.slots[1],
        ];
        nextSlots[action.slotIndex] = {
          taskId: fb.id,
          taskName: fb.name,
          source: fb.source,
          totalDurationSec: fb.durationSec,
          elapsedSimSec: 0,
          mode: 'fallback',
        };
        return {
          ...state,
          slots: nextSlots,
          transcript: [
            ...state.transcript,
            makeTranscriptEntry(
              state.simRemainingSec,
              'SYSTEM',
              `CHANNEL ${action.slotIndex + 1}`,
              `Tasked background check: ${fb.name} (${fb.durationSec}s).`,
              'neutral'
            ),
          ],
        };
      }

      const taskDef = scenario.verificationTasks.find((t) => t.id === action.taskId);
      if (!taskDef) return state;

      if (mode === 'reverify') {
        if (!state.completedTaskIds.includes(action.taskId)) return state;
        const duration = Math.max(15, Math.round(taskDef.durationSec * 0.7));
        const nextSlots: [ActiveSlot | null, ActiveSlot | null] = [
          state.slots[0],
          state.slots[1],
        ];
        nextSlots[action.slotIndex] = {
          taskId: taskDef.id,
          taskName: `RE-VERIFY: ${taskDef.name}`,
          source: taskDef.source,
          totalDurationSec: duration,
          elapsedSimSec: 0,
          mode: 'reverify',
        };
        return {
          ...state,
          slots: nextSlots,
          transcript: [
            ...state.transcript,
            makeTranscriptEntry(
              state.simRemainingSec,
              'SYSTEM',
              `CHANNEL ${action.slotIndex + 1}`,
              `Re-verifying ${taskDef.name} (${duration}s) to refresh data age.`,
              'cyan'
            ),
          ],
        };
      }

      if (state.completedTaskIds.includes(action.taskId)) return state;
      if (state.simRemainingSec > taskDef.availableFromSimSec) return state;

      const jitteredDuration =
        taskDef.durationSec + state.seedVariance.sensorJitterSec;

      const nextSlots: [ActiveSlot | null, ActiveSlot | null] = [
        state.slots[0],
        state.slots[1],
      ];
      nextSlots[action.slotIndex] = {
        taskId: taskDef.id,
        taskName: taskDef.name,
        source: taskDef.source,
        totalDurationSec: jitteredDuration,
        elapsedSimSec: 0,
        mode: 'initial',
      };

      return {
        ...state,
        slots: nextSlots,
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'SYSTEM',
            `CHANNEL ${action.slotIndex + 1}`,
            `Tasked ${taskDef.name} (${jitteredDuration}s).`,
            'cyan'
          ),
        ],
      };
    }

    case 'SET_FEED_TRUST': {
      const target = state.feeds.find((f) => f.id === action.feedId);
      if (!target || target.trustState === action.trustState) return state;

      const feeds = state.feeds.map((f) =>
        f.id === action.feedId ? { ...f, trustState: action.trustState } : f
      );

      const comment =
        action.trustState === 'COMPROMISED'
          ? target.compromisedComment ?? `Marked ${target.source} as COMPROMISED. Tactical confidence adjusted.`
          : target.trustedComment ?? `Marked ${target.source} as TRUSTED.`;

      return {
        ...state,
        feeds,
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ADVISOR',
            'WATCH OFFICER',
            comment,
            action.trustState === 'COMPROMISED' ? 'amber' : 'cyan'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: `Flagged ${target.source} as ${action.trustState}.`,
            category: 'FLAG',
          },
        ],
      };
    }

    case 'ANSWER_HOTLINE': {
      if (!state.activeHotline || state.activeHotline.status !== 'ringing') return state;
      return {
        ...state,
        activeHotline: {
          ...state.activeHotline,
          status: 'answered',
        },
      };
    }

    case 'CHOOSE_STANCE': {
      if (!state.activeHotline || state.activeHotline.status !== 'answered') return state;
      const stance = state.activeHotline.def.stances.find((s) => s.id === action.stanceId);
      if (!stance) return state;

      const deceptiveShift =
        state.seedVariance.deceptiveHotlineFlag && stance.tone === 'press';
      const escDelta = stance.escalationDelta + (deceptiveShift ? 5 : 0);
      const responseText = deceptiveShift
        ? `${stance.responseText} [WATCH NOTE: Voice/tone sounded evasive or scripted — verify independently.]`
        : stance.responseText;

      return {
        ...state,
        activeHotline: {
          ...state.activeHotline,
          selectedStance: stance,
        },
        adversaryEscalation: clamp(state.adversaryEscalation + escDelta),
        principalTrust: clamp(state.principalTrust + stance.trustDelta),
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'HOTLINE',
            state.activeHotline.def.caller,
            responseText,
            escDelta >= 15 ? 'crimson' : escDelta < 0 ? 'cyan' : 'amber'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: `Hotline (${state.activeHotline.def.role}): ${stance.transcriptSummary}`,
            category: 'HOTLINE',
          },
        ],
      };
    }

    case 'DISMISS_HOTLINE': {
      if (!state.activeHotline) return state;
      return {
        ...state,
        resolvedHotlineIds: [...state.resolvedHotlineIds, state.activeHotline.def.id],
        activeHotline: null,
      };
    }

    case 'SUBMIT_BRIEF': {
      const scenario = SCENARIOS[state.scenarioId];
      let reaction = '';
      let trustDelta = 5;
      let escalationDelta = 0;
      let retaliationTriggered = state.retaliationTriggered;

      const assessment: AssessmentOption = action.assessment;
      const origin: OriginOption = action.origin;

      const sovereignOrigins: OriginOption[] = ['Russia', 'China', 'North Korea', 'Iran'];
      if (assessment === 'Confirmed Launch' && sovereignOrigins.includes(origin)) {
        retaliationTriggered = origin !== scenario.trueOrigin;
        escalationDelta = 32;
        reaction = retaliationTriggered
          ? `ACKNOWLEDGED. Authorizing nuclear retaliatory posture against ${origin}! May God help us if that attribution is wrong.`
          : `ACKNOWLEDGED. Locking retaliatory target packages against ${origin}. Preparing national address.`;
        trustDelta = origin === scenario.trueOrigin ? 14 : -10;
      } else if (assessment === 'Confirmed Launch' && origin === 'Rogue / Unauthorized') {
        escalationDelta = -6;
        trustDelta = scenario.trueOrigin === 'Rogue / Unauthorized' ? 16 : 2;
        reaction =
          'COPY — HOLDING MAINLAND RETALIATION. Focusing all resources on midcourse intercept and civil defense.';
      } else if (assessment === 'False Alarm') {
        escalationDelta = -12;
        trustDelta = !scenario.isRealWarhead ? 14 : -18;
        reaction = !scenario.isRealWarhead
          ? 'Understood. Standing by to confirm quiet resolution. Do not lose eyes on the raw radar feed.'
          : 'Watch Commander, are you certain?! SBX-1 says that warhead is real — I am holding launch authority only on your word.';
      } else if (assessment === 'Unverified Track') {
        const lateHedge = state.phase >= 4;
        trustDelta = lateHedge ? -16 : 2;
        escalationDelta = lateHedge ? 12 : 0;
        reaction = lateHedge
          ? 'Unverified at this late hour?! You are paralyzing my decision cycle — give me a firm call NOW!'
          : 'Copy. Maintaining high alert pending your next sensor update.';
      } else {
        escalationDelta = 10;
        trustDelta = 6;
        reaction = 'Acknowledged. Elevating senior staff briefing readiness pending final confirmation.';
      }

      let nextBriefDueSec = getNextBriefDue(state.simRemainingSec, state.nextBriefDueSec);
      // Explicit guard: never schedule a briefing checkpoint in the past or equal to current clock
      if (nextBriefDueSec !== null && nextBriefDueSec >= state.simRemainingSec) {
        nextBriefDueSec = null;
      }

      return {
        ...state,
        briefs: [
          ...state.briefs,
          {
            simSec: state.simRemainingSec,
            assessment,
            origin,
            principalReaction: reaction,
          },
        ],
        nextBriefDueSec,
        briefWarningActive: false,
        briefAutoDropFiredForDueSec: null,
        principalTrust: clamp(state.principalTrust + trustDelta),
        adversaryEscalation: clamp(state.adversaryEscalation + escalationDelta),
        retaliationTriggered,
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ORDER',
            'RED LINE TRANSMITTED',
            `Assessment: ${assessment} | Origin: ${origin}`,
            assessment === 'Confirmed Launch' ? 'crimson' : assessment === 'False Alarm' ? 'cyan' : 'amber'
          ),
          makeTranscriptEntry(
            state.simRemainingSec,
            'PRINCIPAL',
            'THE WHITE HOUSE',
            reaction,
            retaliationTriggered ? 'crimson' : 'amber'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: `Briefed Principal: ${assessment} — ${origin}.`,
            category: 'BRIEF',
          },
        ],
      };
    }

    case 'RAISE_DEFCON': {
      if (state.isPaused || state.defcon <= 1) return state;
      const nextDefcon = (state.defcon - 1) as DefconLevel;
      const escAdd = nextDefcon === 1 ? 26 : nextDefcon === 2 ? 16 : 8;
      return {
        ...state,
        defcon: nextDefcon,
        adversaryEscalation: clamp(state.adversaryEscalation + escAdd),
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ORDER',
            'POSTURE CHANGE',
            `DEFCON elevated to DEFCON ${nextDefcon}. Adversary ELINT monitoring posture spike.`,
            nextDefcon <= 2 ? 'crimson' : 'amber'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: `Raised readiness to DEFCON ${nextDefcon}.`,
            category: 'ORDER',
          },
        ],
      };
    }

    case 'FIRE_GMD': {
      if (state.isPaused || state.gmdStatus !== 'READY') return state;
      const pk = computeLiveGmdPk(state);
      return {
        ...state,
        gmdStatus: 'IN_FLIGHT',
        gmdFiredAtSimSec: state.simRemainingSec,
        gmdPkAtFire: pk,
        adversaryEscalation: clamp(state.adversaryEscalation + 6),
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ORDER',
            'FORT GREELY GMD',
            `SALVO AWAY — 4x Ground-Based Interceptors launched! Estimated Pk: ${pk}%. Intercept check in ~115s.`,
            'crimson'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: `Fired GMD Salvo from Fort Greely (Est. Pk: ${pk}%).`,
            category: 'ORDER',
          },
        ],
      };
    }

    case 'ISSUE_EAS': {
      if (state.isPaused || state.easIssued) return state;
      return {
        ...state,
        easIssued: true,
        principalTrust: clamp(
          state.principalTrust + (SCENARIOS[state.scenarioId].isRealWarhead ? 6 : -6)
        ),
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ORDER',
            'FEMA / EAS',
            'CIVILIAN EMERGENCY ALERT TRANSMITTED — West Coast shelter-in-place active.',
            'amber'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: 'Transmitted West Coast Civilian EAS Alert.',
            category: 'ORDER',
          },
        ],
      };
    }

    case 'SCRAMBLE_BOMBERS': {
      if (state.isPaused || state.bombersScrambled) return state;
      return {
        ...state,
        bombersScrambled: true,
        adversaryEscalation: clamp(state.adversaryEscalation + 22),
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ORDER',
            'STRATCOM',
            'BOMBER WINGS SCRAMBLED — Heavy deterrence airborne. Adversary early-warning radars lighting up.',
            'crimson'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: 'Scrambled strategic bomber wings.',
            category: 'ORDER',
          },
        ],
      };
    }

    case 'STAND_DOWN': {
      const lastBrief = state.briefs[state.briefs.length - 1];
      const canCloseEarly =
        state.simRemainingSec <= 300 &&
        !SCENARIOS[state.scenarioId].isRealWarhead &&
        lastBrief?.assessment === 'False Alarm';

      return {
        ...state,
        defcon: 4,
        bombersScrambled: false,
        standDownIssued: true,
        adversaryEscalation: clamp(state.adversaryEscalation - 18),
        earlyCloseCountdownSec: canCloseEarly ? 4 : state.earlyCloseCountdownSec,
        transcript: [
          ...state.transcript,
          makeTranscriptEntry(
            state.simRemainingSec,
            'ORDER',
            'STAND DOWN',
            canCloseEarly
              ? 'Stand down confirmed after False Alarm assessment. Closing crisis log.'
              : 'De-escalating readiness to DEFCON 4 and recalling bomber wings.',
            'cyan'
          ),
        ],
        playerEvents: [
          ...state.playerEvents,
          {
            simSec: state.simRemainingSec,
            text: 'Ordered STAND DOWN (DEFCON 4, bombers recalled).',
            category: 'ORDER',
          },
        ],
      };
    }

    default:
      return state;
  }
}
