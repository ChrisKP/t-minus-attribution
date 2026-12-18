export type ScenarioId =
  | 'ghost-relay'
  | 'broken-arrow'
  | 'falling-star'
  | 'shadow-launch'
  | 'black-meridian'
  | 'strait-line'
  | 'arctic-watch'
  | 'formosa-gate';

export type PhaseId = 1 | 2 | 3 | 4 | 5;

export type ConfidenceLevel = 'HIGH' | 'CONTESTED' | 'UNVERIFIED' | 'DEGRADED';

export type FeedTrustState = 'UNREVIEWED' | 'TRUSTED' | 'COMPROMISED';

export type AssessmentOption =
  | 'False Alarm'
  | 'Unverified Track'
  | 'Probable Hostile'
  | 'Confirmed Launch';

export type OriginOption =
  | 'Unknown'
  | 'Russia'
  | 'China'
  | 'North Korea'
  | 'Iran'
  | 'Rogue / Unauthorized'
  | 'Cyber / Non-State'
  | 'Misread Test';

export type StationKind = 'target' | 'interceptor' | 'radar' | 'sea';

export interface MapStation {
  id: string;
  label: string;
  coords: [number, number];
  kind: StationKind;
  labelOffset?: [number, number];
  textAnchor?: 'start' | 'middle' | 'end';
}

export interface MapViewConfig {
  title: string;
  rotate: [number, number];
  fitBounds: [number, number][];
  stations: MapStation[];
  origin: [number, number];
  target: [number, number];
  offshoreTarget?: [number, number];
  offshoreLabel?: string;
  interceptorSite?: [number, number];
  interceptorRingRadius?: number;
  trackLabel?: string;
  targetLabel?: string;
  decoyCount?: number;
  decoyTag?: string;
}

export type DefconLevel = 4 | 3 | 2 | 1;

export type SpeedMultiplier = 1 | 1.5 | 2 | 4 | 5 | 10;

export type GmdStatus =
  | 'LOCKED_EARLY'
  | 'READY'
  | 'IN_FLIGHT'
  | 'HIT'
  | 'MISS'
  | 'WINDOW_CLOSED';

export interface TelemetryFeed {
  id: string;
  source: string;
  title: string;
  readout: string;
  confidence: ConfidenceLevel;
  revealAtSimSec: number;
  receivedAtSimSec: number;
  trustState: FeedTrustState;
  isKeyClue?: boolean;
  compromisedComment?: string;
  trustedComment?: string;
}

export interface VerificationTaskDef {
  id: string;
  name: string;
  source: string;
  durationSec: number;
  availableFromSimSec: number;
  description: string;
  resultFeed: {
    id: string;
    source: string;
    title: string;
    readout: string;
    confidence: ConfidenceLevel;
    isKeyClue?: boolean;
    compromisedComment?: string;
    trustedComment?: string;
  };
  unlocksDecoyDiscrimination?: boolean;
  shiftsOffshoreImpact?: boolean;
  revealsSpoof?: boolean;
  revealsRogueSub?: boolean;
  revealsStateAPropellant?: boolean;
  advisorComment: string;
}

export interface HotlineStance {
  id: string;
  label: string;
  tone: 'press' | 'share' | 'bluff' | 'deescalate';
  responseText: string;
  escalationDelta: number;
  trustDelta: number;
  transcriptSummary: string;
  unlocksIntel?: string;
}

export interface HotlineDef {
  id: string;
  caller: string;
  role: string;
  triggerAtSimSec: number;
  openingLine: string;
  stances: [HotlineStance, HotlineStance, HotlineStance];
  missedEscalationDelta: number;
  missedTranscript: string;
}

export interface ActiveHotlineState {
  def: HotlineDef;
  status: 'ringing' | 'answered';
  ringRemainingSec: number;
  selectedStance?: HotlineStance;
}

export interface ContradictionRule {
  id: string;
  text: string;
  requiredFeedIds: string[];
  resolvedIfFlaggedFeedId?: string;
  resolvedIfTaskCompleted?: string;
  severity: 'amber' | 'crimson';
}

export interface TimelineFact {
  simSec: number;
  text: string;
  isTurningPoint?: boolean;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  codename: string;
  archetypeNumber: number;
  theaterLabel: string;
  startSimSec?: number;
  subtitle: string;
  groundTruthSummary: string;
  isRealWarhead: boolean;
  isPhysicalObject: boolean;
  trueOrigin: OriginOption;
  baseGmdPk: number;
  discriminatedGmdPk: number;
  decoySplitAtSimSec?: number;
  launchCoords: { x: number; y: number };
  launchLonLat: [number, number];
  originLabel: string;
  originConeAngle: number;
  mapView: MapViewConfig;
  initialFeeds: Omit<TelemetryFeed, 'receivedAtSimSec' | 'trustState'>[];
  timedFeeds: Omit<TelemetryFeed, 'receivedAtSimSec' | 'trustState'>[];
  verificationTasks: VerificationTaskDef[];
  hotlines: HotlineDef[];
  contradictions: ContradictionRule[];
  groundTruthTimeline: TimelineFact[];
  optimalSummary: string;
}

export interface ActiveSlot {
  taskId: string;
  taskName: string;
  source: string;
  totalDurationSec: number;
  elapsedSimSec: number;
  mode?: 'initial' | 'reverify' | 'fallback';
}

export interface TranscriptEntry {
  id: string;
  simSec: number;
  speaker: 'SYSTEM' | 'ADVISOR' | 'HOTLINE' | 'PRINCIPAL' | 'ORDER';
  author: string;
  text: string;
  tone?: 'neutral' | 'cyan' | 'amber' | 'crimson';
}

export interface BriefRecord {
  simSec: number;
  assessment: AssessmentOption;
  origin: OriginOption;
  principalReaction: string;
}

export interface PlayerEvent {
  simSec: number;
  text: string;
  category: 'ORDER' | 'INTEL' | 'FLAG' | 'HOTLINE' | 'BRIEF' | 'PHASE';
}

export type OutcomeClassification =
  | 'CRISIS CONTAINED'
  | 'PYRRHIC CONTAINMENT'
  | 'FALSE-ALARM ESCALATION'
  | 'MISATTRIBUTED RETALIATION'
  | 'IMPACT / INTERCEPT FAILURE';

export type GradeLetter = 'S' | 'A' | 'B' | 'C' | 'F';

export type DispositionStamp =
  | 'COMMENDED'
  | 'RETAINED'
  | 'UNDER REVIEW'
  | 'RELIEVED OF WATCH';

export interface DebriefArtifacts {
  memo: {
    docId: string;
    classification: string;
    to: string;
    from: string;
    subject: string;
    dateLabel: string;
    paragraphs: string[];
    disposition: DispositionStamp;
  };
  wire: {
    agency: string;
    dateline: string;
    headline: string;
    body: string;
    tickers: { label: string; value: string; tone: 'up' | 'down' | 'warn' }[];
  };
}

export interface SeedVariance {
  sensorJitterSec: number;
  inconclusiveRoll: number;
  deceptiveHotlineFlag: boolean;
}

export interface AuditResult {
  scenarioId: ScenarioId;
  codename: string;
  outcomeTitle: OutcomeClassification;
  grade: GradeLetter;
  score: number;
  casualties: string;
  geopoliticalFallout: string;
  groundTruthSummary: string;
  optimalSummary: string;
  compoundNote?: string;
  turningPoint: {
    simSec: number;
    label: string;
    detail: string;
  };
  playerTimeline: { simSec: number; text: string }[];
  truthTimeline: TimelineFact[];
  survived: boolean;
  debrief?: DebriefArtifacts;
}

export interface RunHistoryEntry {
  id: string;
  scenarioId: ScenarioId;
  codename: string;
  archetypeNumber: number;
  outcomeTitle: OutcomeClassification;
  grade: GradeLetter;
  score: number;
  survived: boolean;
  timestamp: number;
}

export interface SimState {
  screen: 'start' | 'playing' | 'audit';
  scenarioId: ScenarioId;
  speed: SpeedMultiplier;
  isPaused: boolean;
  simRemainingSec: number;
  phase: PhaseId;
  defcon: DefconLevel;
  principalTrust: number; // 0..100
  adversaryEscalation: number; // 0..100
  feeds: TelemetryFeed[];
  slots: [ActiveSlot | null, ActiveSlot | null];
  completedTaskIds: string[];
  activeHotline: ActiveHotlineState | null;
  resolvedHotlineIds: string[];
  transcript: TranscriptEntry[];
  briefs: BriefRecord[];
  nextBriefDueSec: number | null;
  briefWarningActive: boolean;
  briefAutoDropFiredForDueSec: number | null;
  missedBriefCount: number;
  gmdStatus: GmdStatus;
  gmdFiredAtSimSec: number | null;
  gmdPkAtFire: number | null;
  gmdOutcomeText: string | null;
  easIssued: boolean;
  bombersScrambled: boolean;
  standDownIssued: boolean;
  decoyDiscriminated: boolean;
  offshoreImpactConfirmed: boolean;
  spoofRevealed: boolean;
  rogueSubRevealed: boolean;
  stateAPropellantRevealed: boolean;
  retaliationTriggered: boolean;
  earlyCloseCountdownSec: number | null;
  playerEvents: PlayerEvent[];
  muted: boolean;
  runSeed: number;
  seedVariance: SeedVariance;
  missedHotlineCount: number;
  lastTickWholeSec: number;
  autoDropFlashSeq: number;
  auditResult: AuditResult | null;
}

export type SimAction =
  | { type: 'START_RUN'; scenarioId?: ScenarioId; speed: SpeedMultiplier; seed: number }
  | { type: 'TICK'; deltaSimSec: number; deltaRealSec: number }
  | { type: 'SET_SPEED'; speed: SpeedMultiplier }
  | { type: 'TOGGLE_PAUSE' }
  | { type: 'AUTO_DROP_SPEED' }
  | { type: 'START_TASK'; slotIndex: 0 | 1; taskId: string; mode?: 'initial' | 'reverify' | 'fallback' }
  | { type: 'SET_FEED_TRUST'; feedId: string; trustState: FeedTrustState }
  | { type: 'ANSWER_HOTLINE' }
  | { type: 'CHOOSE_STANCE'; stanceId: string }
  | { type: 'DISMISS_HOTLINE' }
  | { type: 'SUBMIT_BRIEF'; assessment: AssessmentOption; origin: OriginOption }
  | { type: 'RAISE_DEFCON' }
  | { type: 'FIRE_GMD' }
  | { type: 'ISSUE_EAS' }
  | { type: 'SCRAMBLE_BOMBERS' }
  | { type: 'STAND_DOWN' }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'RETURN_TO_TITLE' };
