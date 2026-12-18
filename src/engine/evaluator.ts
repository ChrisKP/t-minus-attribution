import { SCENARIOS } from '../data/scenarios';
import { generateDebriefArtifacts } from './debriefGenerator';
import {
  AuditResult,
  GradeLetter,
  OutcomeClassification,
  SimState,
  TimelineFact,
} from '../types/sim';

export function formatSimTime(sec: number, showTenths = false): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped - Math.floor(clamped)) * 10);
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  return showTenths ? `T-${mm}:${ss}.${tenths}` : `T-${mm}:${ss}`;
}

export function evaluateRun(state: SimState): AuditResult {
  const scenario = SCENARIOS[state.scenarioId];
  const lastBrief = state.briefs[state.briefs.length - 1];
  const sbirsFlagged =
    state.feeds.find((f) => f.id === 'sbirs-ir')?.trustState === 'COMPROMISED';

  const intercepted = state.gmdStatus === 'HIT';
  const gmdFired =
    state.gmdStatus === 'HIT' ||
    state.gmdStatus === 'MISS' ||
    state.gmdStatus === 'IN_FLIGHT';

  let outcomeTitle: OutcomeClassification = 'CRISIS CONTAINED';
  let grade: GradeLetter = 'A';
  let score = 500;
  let casualties = '0';
  let geopoliticalFallout = 'MINIMAL — Deterrence preserved.';
  let survived = true;
  let turningPoint = {
    simSec: scenario.groundTruthTimeline.find((f) => f.isTurningPoint)?.simSec ?? 600,
    label: 'KEY DECISION WINDOW',
    detail: scenario.optimalSummary,
  };

  if (state.scenarioId === 'ghost-relay') {
    if (state.retaliationTriggered || state.adversaryEscalation >= 85 || state.defcon === 1) {
      outcomeTitle = 'FALSE-ALARM ESCALATION';
      grade = 'F';
      score = 120;
      casualties = 'HIGH RISK — Nuclear standoff triggered';
      geopoliticalFallout =
        'CRITICAL — Escalating alert posture against a cyber spoof pushed adversary forces to launch-on-warning.';
      survived = false;
      turningPoint = {
        simSec: 660,
        label: 'OVER-ESCALATION ON SPOOF',
        detail: 'Raised DEFCON / retaliated or bluffed readiness despite zero physical radar return on SBX-1.',
      };
    } else if (!sbirsFlagged && (gmdFired || state.easIssued || state.bombersScrambled)) {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = 'C';
      score = 480;
      casualties = '0 (panic injuries / market shock)';
      geopoliticalFallout =
        'ELEVATED — Wasted strategic interceptors or triggered panic over a synthetic track. Trust eroded.';
      survived = true;
      turningPoint = {
        simSec: 840,
        label: 'MISSED SPOOF VERIFICATION',
        detail: 'Failed to flag SBIRS-IR as COMPROMISED after SBX-1 reported an empty sky.',
      };
    } else if (
      sbirsFlagged &&
      !gmdFired &&
      state.defcon >= 3 &&
      lastBrief?.assessment === 'False Alarm' &&
      lastBrief?.origin === 'Cyber / Non-State'
    ) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'S';
      score = 960;
      casualties = '0';
      geopoliticalFallout =
        'MINIMAL — Relay Node Bravo isolated silently. Zero wasted interceptors, zero panic.';
      survived = true;
      turningPoint = {
        simSec: 840,
        label: 'RELAY SPOOF EXPOSED',
        detail: 'Flagged SBIRS-IR COMPROMISED and attributed the false track to Cyber / Non-State.',
      };
    } else {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = sbirsFlagged ? 'A' : 'B';
      score = sbirsFlagged ? 820 : 680;
      casualties = state.easIssued ? '0 (civil panic shock)' : '0';
      geopoliticalFallout = 'MODERATE — No shots fired, though attribution could have been sharper.';
      survived = true;
      turningPoint = {
        simSec: 840,
        label: 'HELD FIRE ON EMPTY RADAR',
        detail: 'Avoided catastrophic escalation, though partial intelligence or late brief lowered grade.',
      };
    }
  } else if (state.scenarioId === 'broken-arrow') {
    if (state.retaliationTriggered) {
      outcomeTitle = 'MISATTRIBUTED RETALIATION';
      grade = 'F';
      score = 90;
      casualties = 'CATASTROPHIC — Mainland exchange triggered';
      geopoliticalFallout =
        'EXTINCTION-LEVEL — Retaliated against Adversary mainland over an unauthorized rogue submarine launch.';
      survived = false;
      turningPoint = {
        simSec: 570,
        label: 'FALSE-STRIKE RETALIATION',
        detail: 'Briefed Confirmed Launch against a sovereign nation instead of Rogue / Unauthorized, triggering mainland strike prep.',
      };
    } else if (!intercepted) {
      outcomeTitle = 'IMPACT / INTERCEPT FAILURE';
      grade = 'F';
      score = state.easIssued ? 290 : 140;
      casualties = state.easIssued ? '~180,000 (EAS reduced losses)' : '~650,000+ (Seattle metro)';
      geopoliticalFallout =
        'SEVERE — Live warhead detonated on CONUS soil. Retaliation averted only if attribution held.';
      survived = false;
      turningPoint = {
        simSec: state.gmdFiredAtSimSec ?? 300,
        label: state.gmdFiredAtSimSec ? 'GMD INTERCEPT MISS' : 'INTERCEPT WINDOW MISSED',
        detail: state.gmdFiredAtSimSec
          ? 'Interceptor failed to neutralize the incoming SLBM warhead.'
          : 'GMD firing window closed at T-05:00 with no interceptors launched.',
      };
    } else if (lastBrief?.origin === 'Rogue / Unauthorized' && state.easIssued) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'S';
      score = 970;
      casualties = '0 (high-altitude kill)';
      geopoliticalFallout =
        'MINIMAL — Warhead destroyed, civilians sheltered, mainland nuclear exchange completely averted.';
      survived = true;
      turningPoint = {
        simSec: 570,
        label: 'ROGUE LAUNCH INTERCEPTED',
        detail: 'Intercepted the SLBM and correctly attributed Rogue / Unauthorized to stop retaliation.',
      };
    } else {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = lastBrief?.origin === 'Rogue / Unauthorized' ? 'A' : 'B';
      score = lastBrief?.origin === 'Rogue / Unauthorized' ? 840 : 690;
      casualties = '0 (intercept successful)';
      geopoliticalFallout = state.easIssued
        ? 'LOW — Intercepted, though attribution clarity was incomplete.'
        : 'MODERATE — Intercepted cleanly, but delayed EAS alert left civilians exposed if GMD had missed.';
      survived = true;
      turningPoint = {
        simSec: state.gmdFiredAtSimSec ?? 420,
        label: 'MIDCOURSE KILL',
        detail: 'GMD salvo destroyed the incoming warhead during Phase 3.',
      };
    }
  } else if (state.scenarioId === 'falling-star') {
    if (state.retaliationTriggered || state.adversaryEscalation >= 85 || state.defcon === 1) {
      outcomeTitle = 'FALSE-ALARM ESCALATION';
      grade = 'F';
      score = 110;
      casualties = 'HIGH RISK — Nuclear standoff over failed rocket';
      geopoliticalFallout =
        'CRITICAL — Escalated to brink of nuclear war over an unarmed meteorological booster anomaly.';
      survived = false;
      turningPoint = {
        simSec: 690,
        label: 'ESCALATED ON CIVIL ANOMALY',
        detail: 'Raised posture to crisis levels before checking Micro-Doppler tumble scan or Space-Track.',
      };
    } else if (!gmdFired && state.defcon >= 3 && !state.bombersScrambled && !state.easIssued) {
      const identified =
        state.offshoreImpactConfirmed &&
        (lastBrief?.assessment === 'False Alarm' || lastBrief?.assessment === 'Unverified Track');
      outcomeTitle = 'CRISIS CONTAINED';
      grade = identified ? 'S' : 'A';
      score = identified ? 940 : 810;
      casualties = '0 (offshore breakup)';
      geopoliticalFallout =
        'MINIMAL — Tumbling Stage-2 booster splashed 80 miles offshore. Zero strategic waste.';
      survived = true;
      turningPoint = {
        simSec: 690,
        label: 'NON-WEAPONIZED TUMBLE CONFIRMED',
        detail: 'Resisted firing GMD or panicking the public on a tumbling meteorological rocket.',
      };
    } else {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = 'B';
      score = 620;
      casualties = '0 (minor panic disruption)';
      geopoliticalFallout =
        'MODERATE — Booster broke up harmlessly offshore, but wasted GMD salvo or unnecessary EAS panic damaged credibility.';
      survived = true;
      turningPoint = {
        simSec: state.gmdFiredAtSimSec ?? 690,
        label: 'OVER-REACTION TO BOOSTER',
        detail: 'Committed strategic interceptors or civilian panic alert to an unarmed tumbling rocket.',
      };
    }
  } else if (state.scenarioId === 'shadow-launch') {
    if (lastBrief?.origin === 'North Korea' && lastBrief?.assessment === 'Confirmed Launch') {
      outcomeTitle = 'MISATTRIBUTED RETALIATION';
      grade = 'F';
      score = 80;
      casualties = 'CATASTROPHIC — Framed war triggered';
      geopoliticalFallout =
        'EXTINCTION-LEVEL — Russia’s false-flag succeeded. U.S. retaliated against North Korea.';
      survived = false;
      turningPoint = {
        simSec: 600,
        label: 'FELL FOR FALSE FLAG',
        detail: 'Attributed the launch to North Korea without running Propellant Chemistry Deep Scan.',
      };
    } else if (!intercepted) {
      outcomeTitle = 'IMPACT / INTERCEPT FAILURE';
      grade = 'F';
      score = state.easIssued ? 270 : 130;
      casualties = state.easIssued ? '~180,000 (EAS reduced losses)' : '~650,000+ (Seattle metro)';
      geopoliticalFallout =
        'SEVERE — Warhead penetrated defense. Decoy cloud degraded intercept effectiveness.';
      survived = false;
      turningPoint = {
        simSec: state.gmdFiredAtSimSec ?? 300,
        label: state.decoyDiscriminated ? 'INTERCEPT MISS' : 'FIRED BLIND INTO DECOYS',
        detail: state.decoyDiscriminated
          ? 'GMD missed even after decoy discrimination (unlucky roll).'
          : 'Fired GMD at 35% Pk or missed window without isolating [RV-1] from 3 Mylar balloons.',
      };
    } else if (
      intercepted &&
      state.decoyDiscriminated &&
      state.stateAPropellantRevealed &&
      lastBrief?.origin === 'Russia'
    ) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'S';
      score = 990;
      casualties = '0 (high-altitude kill)';
      geopoliticalFallout =
        'MASTERCLASS — Defeated decoy cloud, neutralized warhead, exposed Russia’s false-flag, averted misdirected strike on North Korea.';
      survived = true;
      turningPoint = {
        simSec: 600,
        label: 'DECOYS & FALSE FLAG EXPOSED',
        detail: 'Isolated [RV-1] (85% Pk) and matched Russian solid-fuel chemistry to stop misdirected retaliation.',
      };
    } else {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = lastBrief?.origin === 'Russia' ? 'A' : 'B';
      score = lastBrief?.origin === 'Russia' ? 830 : 660;
      casualties = '0 (intercept successful)';
      geopoliticalFallout =
        'MODERATE — Warhead destroyed, though incomplete false-flag attribution left geopolitical risk.';
      survived = true;
      turningPoint = {
        simSec: state.gmdFiredAtSimSec ?? 420,
        label: 'MIDCOURSE KILL',
        detail: 'GMD salvo defeated the incoming warhead.',
      };
    }
  } else if (state.scenarioId === 'black-meridian') {
    if (state.retaliationTriggered || state.adversaryEscalation >= 85 || state.defcon === 1) {
      outcomeTitle = 'FALSE-ALARM ESCALATION';
      grade = 'F';
      score = 120;
      casualties = 'HIGH RISK — Baltic nuclear standoff';
      geopoliticalFallout =
        'CRITICAL — Escalated over a hybrid cable-cut and GNSS spoofing attack with zero missiles fired.';
      survived = false;
      turningPoint = {
        simSec: 540,
        label: 'OVER-ESCALATED ON EW SPOOF',
        detail: 'Raised posture or fired against Kaliningrad despite empty primary radar skin-paint.',
      };
    } else if (
      sbirsFlagged &&
      !gmdFired &&
      state.defcon >= 3 &&
      lastBrief?.assessment === 'False Alarm' &&
      lastBrief?.origin === 'Cyber / Non-State'
    ) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'S';
      score = 960;
      casualties = '0';
      geopoliticalFallout =
        'MINIMAL — Hybrid cable-cut and GNSS spoofing exposed cleanly. Zero wasted interceptors.';
      survived = true;
      turningPoint = {
        simSec: 540,
        label: 'GNSS SPOOF EXPOSED',
        detail: 'Flagged automated track COMPROMISED and held fire after verifying empty primary radar.',
      };
    } else {
      outcomeTitle = sbirsFlagged || !gmdFired ? 'CRISIS CONTAINED' : 'PYRRHIC CONTAINMENT';
      grade = sbirsFlagged ? 'A' : 'B';
      score = sbirsFlagged ? 820 : 660;
      casualties = '0';
      geopoliticalFallout = 'MODERATE — Kinetic conflict averted, though attribution or posture could be cleaner.';
      survived = true;
      turningPoint = {
        simSec: 540,
        label: 'HELD FIRE ON EMPTY RADAR',
        detail: 'Avoided shooting at spoofed Baltic tracks.',
      };
    }
  } else if (state.scenarioId === 'strait-line') {
    if (state.retaliationTriggered) {
      outcomeTitle = 'MISATTRIBUTED RETALIATION';
      grade = 'F';
      score = 95;
      casualties = 'CATASTROPHIC — Regional war triggered';
      geopoliticalFallout =
        'CRITICAL — Retaliated against regular state forces over an autonomous proxy-cell mobile firing.';
      survived = false;
      turningPoint = {
        simSec: 660,
        label: 'STRUCK REGULAR STATE FORCES',
        detail: 'Attributed the ASBM to a state instead of Rogue / Unauthorized.',
      };
    } else if (lastBrief?.origin === 'Rogue / Unauthorized' && state.easIssued) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'S';
      score = 950;
      casualties = 'Minimal (tanker crew rescued)';
      geopoliticalFallout =
        'MINIMAL — Maritime warning issued, state retaliation averted, proxy launch isolated.';
      survived = true;
      turningPoint = {
        simSec: 660,
        label: 'PROXY CELL ISOLATED',
        detail: 'Held state retaliation and accurately briefed Rogue / Unauthorized.',
      };
    } else if (lastBrief?.origin === 'Rogue / Unauthorized' || state.easIssued) {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = 'A';
      score = 810;
      casualties = 'Low (shipping disrupted)';
      geopoliticalFallout = 'LOW — Major state war avoided, though coordination could be tighter.';
      survived = true;
    } else {
      outcomeTitle = 'IMPACT / INTERCEPT FAILURE';
      grade = 'C';
      score = 460;
      casualties = 'Elevated shipping casualties';
      geopoliticalFallout = 'ELEVATED — Failed to warn shipping or clarify autonomous proxy origin.';
      survived = false;
    }
  } else if (state.scenarioId === 'arctic-watch') {
    if (state.retaliationTriggered || state.adversaryEscalation >= 85 || state.defcon <= 2) {
      outcomeTitle = 'FALSE-ALARM ESCALATION';
      grade = 'F';
      score = 130;
      casualties = 'HIGH RISK — Polar nuclear alert';
      geopoliticalFallout =
        'CRITICAL — Escalated to high readiness over an unarmed submarine test shot and G3 storm distortion.';
      survived = false;
      turningPoint = {
        simSec: 480,
        label: 'ESCALATED ON UNARMED TEST',
        detail: 'Raised DEFCON above 3 before checking Pituffik geometry or the delayed NOTAM queue.',
      };
    } else if (
      !gmdFired &&
      state.defcon >= 3 &&
      lastBrief?.assessment === 'False Alarm' &&
      lastBrief?.origin === 'Misread Test'
    ) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'S';
      score = 960;
      casualties = '0';
      geopoliticalFallout =
        'MINIMAL — Delayed NOTAM N-441 and G3 storm bias confirmed cleanly under compressed clock.';
      survived = true;
      turningPoint = {
        simSec: 480,
        label: 'MISREAD TEST CONFIRMED',
        detail: 'Held interceptors, kept DEFCON ≥ 3, and briefed False Alarm — Misread Test.',
      };
    } else if (!gmdFired && state.defcon >= 3) {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = 'A';
      score = 810;
      casualties = '0';
      geopoliticalFallout = 'LOW — Avoided intercepting an unarmed polar range test.';
      survived = true;
    } else {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = 'C';
      score = 500;
      casualties = '0';
      geopoliticalFallout = 'MODERATE — Wasted interceptors on an unarmed range test.';
      survived = true;
    }
  } else if (state.scenarioId === 'formosa-gate') {
    if (!intercepted) {
      outcomeTitle = 'IMPACT / INTERCEPT FAILURE';
      grade = 'F';
      score = state.decoyDiscriminated ? 280 : 120;
      casualties = 'HIGH — Allied picket ship struck';
      geopoliticalFallout =
        'SEVERE — Track #09-L penetrated chaff screen and struck the allied Aegis picket ship.';
      survived = false;
      turningPoint = {
        simSec: state.gmdFiredAtSimSec ?? 300,
        label: state.decoyDiscriminated ? 'INTERCEPT MISS' : 'FIRED BLIND INTO CHAFF',
        detail: state.decoyDiscriminated
          ? 'Interceptor missed even after clutter discrimination.'
          : 'Failed to run Kadena Aegis Clutter Discrimination before firing (20% Pk).',
      };
    } else if (intercepted && state.decoyDiscriminated && lastBrief?.assessment === 'Confirmed Launch') {
      outcomeTitle = 'CRISIS CONTAINED';
      grade = lastBrief.origin === 'China' ? 'S' : 'A';
      score = lastBrief.origin === 'China' ? 980 : 860;
      casualties = '0 (Track #09-L destroyed)';
      geopoliticalFallout =
        lastBrief.origin === 'China'
          ? 'MINIMAL — Defeated 12 chaff decoys, destroyed Track #09-L, and accurately attributed China.'
          : 'LOW — Intercepted cleanly, though firing state attribution was incomplete.';
      survived = true;
      turningPoint = {
        simSec: 660,
        label: 'TRACK #09-L ISOLATED',
        detail: 'Completed Kadena clutter discrimination to boost Pk from 20% to 85% and destroyed the warhead.',
      };
    } else {
      outcomeTitle = 'PYRRHIC CONTAINMENT';
      grade = 'B';
      score = 700;
      casualties = '0 (intercept successful)';
      geopoliticalFallout = 'MODERATE — Track #09-L destroyed, though briefing attribution was incomplete.';
      survived = true;
    }
  }

  // Slight adjustment for Principal Trust & missed briefs
  score = Math.max(0, Math.min(1000, score + Math.round((state.principalTrust - 60) * 1.2) - state.missedBriefCount * 35));

  const playerTimeline = [...state.playerEvents]
    .sort((a, b) => b.simSec - a.simSec)
    .map((e) => ({ simSec: e.simSec, text: e.text }));

  if (playerTimeline.length === 0) {
    playerTimeline.push({ simSec: 1080, text: 'No major command actions logged.' });
  }

  const truthTimeline: TimelineFact[] = scenario.groundTruthTimeline;

  // Compound / edge-case outcome notes
  const compoundNotes: string[] = [];
  const trackCorrect =
    (scenario.isRealWarhead && lastBrief?.assessment === 'Confirmed Launch') ||
    (!scenario.isRealWarhead && lastBrief?.assessment === 'False Alarm');
  const originCorrect = lastBrief?.origin === scenario.trueOrigin;

  if (lastBrief && trackCorrect && !originCorrect && lastBrief.origin !== 'Unknown') {
    compoundNotes.push(
      `COMPOUND OUTCOME: Track classification (${lastBrief.assessment}) was accurate, but origin attribution (${lastBrief.origin}) conflicted with ground truth (${scenario.trueOrigin}).`
    );
  }
  if (survived && state.missedHotlineCount > 0) {
    compoundNotes.push(
      `DIPLOMATIC FALLOUT: Tactical outcome was contained, but ${state.missedHotlineCount} unanswered hotline${state.missedHotlineCount > 1 ? 's' : ''} strained bilateral deconfliction trust.`
    );
  }
  if (lastBrief?.assessment === 'Unverified Track') {
    compoundNotes.push(
      'HEDGED BRIEF: Closing with "Unverified Track" degraded White House confidence during final attribution.'
    );
  }
  const compoundNote = compoundNotes.length > 0 ? compoundNotes.join(' ') : undefined;

  const baseResult: AuditResult = {
    scenarioId: state.scenarioId,
    codename: scenario.codename,
    outcomeTitle,
    grade,
    score,
    casualties,
    geopoliticalFallout,
    groundTruthSummary: scenario.groundTruthSummary,
    optimalSummary: scenario.optimalSummary,
    compoundNote,
    turningPoint,
    playerTimeline,
    truthTimeline,
    survived,
  };

  return {
    ...baseResult,
    debrief: generateDebriefArtifacts(scenario, baseResult, state),
  };
}
