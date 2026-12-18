import {
  AuditResult,
  DebriefArtifacts,
  DispositionStamp,
  ScenarioDefinition,
  SimState,
} from '../types/sim';

function pickDisposition(grade: AuditResult['grade']): DispositionStamp {
  switch (grade) {
    case 'S':
    case 'A':
      return 'COMMENDED';
    case 'B':
      return 'RETAINED';
    case 'C':
      return 'UNDER REVIEW';
    case 'F':
    default:
      return 'RELIEVED OF WATCH';
  }
}

function getWireDateline(scenario: ScenarioDefinition): string {
  switch (scenario.id) {
    case 'black-meridian':
      return 'STOCKHOLM (WIRE) —';
    case 'strait-line':
      return 'DOHA (WIRE) —';
    case 'arctic-watch':
      return 'OSLO (WIRE) —';
    case 'formosa-gate':
      return 'TOKYO (WIRE) —';
    default:
      return 'WASHINGTON (WIRE) —';
  }
}

export function generateDebriefArtifacts(
  scenario: ScenarioDefinition,
  outcome: Omit<AuditResult, 'debrief'>,
  state: SimState
): DebriefArtifacts {
  const disposition = pickDisposition(outcome.grade);
  const lastBrief = state.briefs[state.briefs.length - 1];
  const gmdFired =
    state.gmdStatus === 'HIT' ||
    state.gmdStatus === 'MISS' ||
    state.gmdStatus === 'IN_FLIGHT';
  const intercepted = state.gmdStatus === 'HIT';
  const sbirsFlagged =
    state.feeds.find((f) => f.id === 'sbirs-ir')?.trustState === 'COMPROMISED';

  const docNum = String(100 + ((outcome.score * 7 + scenario.archetypeNumber * 31) % 899));
  const docId = `NMCC-2026-INC0${scenario.archetypeNumber}-${docNum}`;

  // --- NSC Memorandum Paragraphs ---
  const attributionMatched =
    lastBrief?.origin === scenario.trueOrigin ||
    (scenario.id === 'falling-star' &&
      (lastBrief?.assessment === 'False Alarm' || lastBrief?.assessment === 'Unverified Track'));

  const p1 = `On the watch of the Duty Commander during incident ${scenario.codename} (${scenario.theaterLabel}), post-event forensics established the following ground truth: ${scenario.groundTruthSummary} ${
    lastBrief
      ? attributionMatched
        ? `The Watch Commander's final Red Line transmission (${lastBrief.assessment} — ${lastBrief.origin}) correctly aligned with verified intelligence.`
        : `The Watch Commander's final Red Line transmission (${lastBrief.assessment} — ${lastBrief.origin}) diverged from confirmed post-incident attribution (${scenario.trueOrigin}).`
      : 'No formal Red Line assessment was transmitted prior to incident closeout.'
  }`;

  const opsNotes: string[] = [];
  if (gmdFired) {
    if (scenario.decoySplitAtSimSec !== undefined && !state.decoyDiscriminated) {
      opsNotes.push(
        `Interceptors were released BLIND prior to decoy/chaff discrimination (degraded Pk ${state.gmdPkAtFire ?? scenario.baseGmdPk}%).`
      );
    } else if (!scenario.isRealWarhead) {
      opsNotes.push(
        'Strategic interceptors were expended against a non-warhead or spoofed track.'
      );
    } else if (intercepted) {
      opsNotes.push(
        `Midcourse/terminal intercept achieved a confirmed kill (Pk ${state.gmdPkAtFire ?? scenario.discriminatedGmdPk}%).`
      );
    } else {
      opsNotes.push(
        `Interceptor salvo failed to neutralize the target (Pk ${state.gmdPkAtFire ?? scenario.baseGmdPk}%).`
      );
    }
  } else if (scenario.isRealWarhead && scenario.id !== 'strait-line') {
    opsNotes.push(
      'The intercept window elapsed without launching defensive interceptors.'
    );
  } else if (!scenario.isRealWarhead) {
    opsNotes.push('Defensive interceptor fire was properly withheld.');
  }

  if (state.defcon <= 2) {
    opsNotes.push(`Alert posture peaked at DEFCON ${state.defcon}, elevating adversary counter-alert risk.`);
  } else {
    opsNotes.push(`Alert posture remained disciplined at DEFCON ${state.defcon}.`);
  }

  if (state.bombersScrambled) {
    opsNotes.push('Strategic bomber wings were scrambled, generating visible theater escalation.');
  }

  if (state.easIssued) {
    opsNotes.push(
      scenario.isRealWarhead
        ? 'Civilian/maritime EAS alert was timely and materially reduced exposure.'
        : 'Civilian EAS alert triggered unnecessary public panic and market disruption.'
    );
  }

  if (!scenario.isPhysicalObject && sbirsFlagged) {
    opsNotes.push('Primary automated/IR track was appropriately flagged COMPROMISED.');
  }

  if (state.missedBriefCount > 0) {
    opsNotes.push(
      `WATCH FAILURE: ${state.missedBriefCount} Red Line briefing checkpoint${state.missedBriefCount > 1 ? 's were' : ' was'} missed.`
    );
  }

  if (state.missedHotlineCount > 0) {
    opsNotes.push(
      `COMMS FALLOUT: ${state.missedHotlineCount} diplomatic hotline${state.missedHotlineCount > 1 ? 's' : ''} went unanswered, creating secondary bilateral friction.`
    );
  }

  if (outcome.compoundNote) {
    opsNotes.push(outcome.compoundNote);
  }

  const p2 = `Operational Review: ${opsNotes.join(' ')}`;

  const p3 =
    disposition === 'COMMENDED'
      ? `Finding: ${outcome.outcomeTitle}. Watch performance preserved strategic stability and met command standards under severe time compression. Recommend formal commendation and retention as senior watch lead.`
      : disposition === 'RETAINED'
      ? `Finding: ${outcome.outcomeTitle}. Watch contained the immediate threat despite avoidable friction or incomplete attribution. Officer is retained pending supplemental verification-desk training.`
      : disposition === 'UNDER REVIEW'
      ? `Finding: ${outcome.outcomeTitle}. Significant procedural lapses occurred during the crisis window. Officer is placed under formal command review pending board findings.`
      : `Finding: ${outcome.outcomeTitle}. Catastrophic failure of attribution, escalation control, or intercept execution. Officer is immediately relieved of watch authority.`;

  // --- Public Wire Dispatch ---
  const dateline = getWireDateline(scenario);
  let headline = '';
  let body = '';
  let tickers: DebriefArtifacts['wire']['tickers'] = [];

  if (outcome.outcomeTitle === 'MISATTRIBUTED RETALIATION') {
    headline = 'GLOBAL MARKETS HALTED AS RETALIATORY STRIKES SPARK MAJOR WAR';
    body = `Governments ordered emergency shelter protocols and suspended equity trading after retaliatory orders were triggered against the wrong origin during ${scenario.theaterLabel} alerts. Defense officials declined to comment on conflicting early-warning telemetry as diplomatic channels went dark.`;
    tickers = [
      { label: 'S&P 500', value: '-9.4% (HALT)', tone: 'down' },
      { label: 'BRENT CRUDE', value: '+38.2%', tone: 'warn' },
      { label: 'ALERT STATUS', value: 'GLOBAL RED', tone: 'warn' },
    ];
  } else if (outcome.outcomeTitle === 'FALSE-ALARM ESCALATION') {
    headline = 'HEIGHTENED NUCLEAR POSTURE OVER FALSE ALARM RATTLES MARKETS';
    body = `Global capitals scrambled overnight after military alert levels surged over what officials later admitted was a non-hostile anomaly in the ${scenario.theaterLabel} sector. Equities plunged sharply on rumors of imminent conflict before deconfliction lines stabilized tensions.`;
    tickers = [
      { label: 'S&P 500', value: '-6.8%', tone: 'down' },
      { label: 'BRENT CRUDE', value: '+19.5%', tone: 'warn' },
      { label: 'VIX INDEX', value: '64.2 (+182%)', tone: 'warn' },
    ];
  } else if (outcome.outcomeTitle === 'IMPACT / INTERCEPT FAILURE') {
    headline = 'DEADLY MISSILE STRIKE HITS TARGET; DEFENSE INTERCEPT FAILS';
    body = `Emergency crews are responding to severe damage following a confirmed ballistic impact linked to the ${scenario.theaterLabel} incident. World leaders convened urgent security sessions as aviation and shipping lanes across the theater closed indefinitely.`;
    tickers = [
      { label: 'S&P 500', value: '-7.6%', tone: 'down' },
      { label: 'BRENT CRUDE', value: '+27.4%', tone: 'warn' },
      { label: 'THEATER AIR', value: 'CLOSED', tone: 'warn' },
    ];
  } else if (outcome.outcomeTitle === 'PYRRHIC CONTAINMENT') {
    headline = 'OFFICIALS CONFIRM CRISIS CONTAINED AFTER TENSE ALERT WINDOW';
    body = `Authorities announced the ${scenario.theaterLabel} emergency has passed with minimal casualties, though ${
      state.easIssued
        ? 'emergency shelter alerts triggered widespread disruption and traffic gridlock.'
        : 'elevated military posture and interceptor activity briefly rattled global markets.'
    } Independent analysts are calling for tighter sensor verification protocols.`;
    tickers = [
      { label: 'S&P 500', value: '-2.1%', tone: 'down' },
      { label: 'BRENT CRUDE', value: '+4.8%', tone: 'warn' },
      { label: 'ALERT STATUS', value: 'AMBER / EAS', tone: 'warn' },
    ];
  } else {
    headline = scenario.isRealWarhead
      ? 'DEFENSES NEUTRALIZE INCOMING THREAT; WIDESPREAD WAR AVERTED'
      : 'BRIEF SENSOR ANOMALY RESOLVED QUIETLY WITH NO PUBLIC DISRUPTION';
    body = scenario.isRealWarhead
      ? `Defense officials confirmed a successful intercept ended the ${scenario.theaterLabel} threat before reaching its target, averting catastrophic casualties. Diplomats credited disciplined attribution with preventing wider escalation.`
      : `A brief early-warning alert in the ${scenario.theaterLabel} theater was resolved internally without missile launches or emergency shelter orders. Global markets barely flinched as officials confirmed zero threat to civilians.`;
    tickers = [
      { label: 'S&P 500', value: scenario.isRealWarhead ? '-0.9%' : '-0.4%', tone: scenario.isRealWarhead ? 'down' : 'up' },
      { label: 'BRENT CRUDE', value: scenario.isRealWarhead ? '+2.6%' : '+0.3%', tone: 'up' },
      { label: 'ALERT STATUS', value: 'CONTAINED', tone: 'up' },
    ];
  }

  return {
    memo: {
      docId,
      classification: 'TOP SECRET // NOFORN // DECLASSIFIED',
      to: 'The President / National Security Advisor',
      from: 'Director, National Military Command Center',
      subject: `POST-INCIDENT ASSESSMENT — ${scenario.codename} (${scenario.theaterLabel})`,
      dateLabel: new Date().toISOString().slice(0, 10),
      paragraphs: [p1, p2, p3],
      disposition,
    },
    wire: {
      agency: 'GLOBAL WIRE SERVICE',
      dateline,
      headline,
      body,
      tickers,
    },
  };
}
