import { HotlineDef, MapStation, MapViewConfig, ScenarioDefinition, ScenarioId, TelemetryFeed } from '../types/sim';

// Shared North Pacific stations & framing bounds
const PACIFIC_BOUNDS: [number, number][] = [
  [120, 20],
  [150, 20],
  [180, 20],
  [-150, 20],
  [-115, 20],
  [120, 72],
  [150, 72],
  [180, 72],
  [-150, 72],
  [-115, 72],
];

const PACIFIC_STATIONS: MapStation[] = [
  { id: 'seattle', label: 'SEATTLE', coords: [-122.33, 47.61], kind: 'target', labelOffset: [10, 3], textAnchor: 'start' },
  { id: 'greely', label: 'FT. GREELY GMD', coords: [-145.73, 63.97], kind: 'interceptor', labelOffset: [0, -10], textAnchor: 'middle' },
  { id: 'vandenberg', label: 'VANDENBERG GMD', coords: [-120.57, 34.74], kind: 'interceptor', labelOffset: [-8, 13], textAnchor: 'end' },
  { id: 'misawa', label: 'JPN AEGIS / MISAWA', coords: [141.37, 40.70], kind: 'radar', labelOffset: [-7, 13], textAnchor: 'end' },
  { id: 'sbx1', label: 'SBX-1 (AT SEA)', coords: [-176.6, 51.9], kind: 'sea', labelOffset: [0, 21], textAnchor: 'middle' },
];

function pacificMapView(
  origin: [number, number],
  extras?: Partial<MapViewConfig>
): MapViewConfig {
  return {
    title: 'NORTH PACIFIC VECTOR PLOT // NATURAL EARTH',
    rotate: [-180, 0],
    fitBounds: PACIFIC_BOUNDS,
    stations: PACIFIC_STATIONS,
    origin,
    target: [-122.33, 47.61],
    interceptorSite: [-145.73, 63.97],
    interceptorRingRadius: 108,
    trackLabel: 'NP-01',
    ...extras,
  };
}

// Shared opening feeds across ALL 4 scenarios (T-18:00 -> T-15:00)
const SHARED_INITIAL_FEEDS: Omit<TelemetryFeed, 'receivedAtSimSec' | 'trustState'>[] = [
  {
    id: 'sbirs-ir',
    source: 'SBIRS-IR GEO-3',
    title: 'UNANNOUNCED BOOST FLASH',
    readout:
      'High-intensity infrared plume detected over North Pacific corridor (47.2°N, 159.4°E). Azimuth 068° projected toward CONUS West Coast. No NOTAM or space-launch filing on record.',
    confidence: 'UNVERIFIED',
    revealAtSimSec: 1080,
    isKeyClue: true,
    compromisedComment:
      'SBIRS-IR flagged COMPROMISED. Tactical display is dimming the synthetic track until physical radar corroborates.',
    trustedComment:
      'Watch Officer: Acknowledged. Locking SBIRS-IR as trusted baseline. Watch for SBX-1 corroboration at T-14:00.',
  },
  {
    id: 'notam-desk',
    source: 'FAA / SPACE-TRACK',
    title: 'FLIGHT & LAUNCH NOTICE CHECK',
    readout:
      'Zero active ballistic test advisories, maritime hazard zones, or civil launch NOTAMs inside primary North Pacific corridor.',
    confidence: 'HIGH',
    revealAtSimSec: 1080,
    compromisedComment:
      'Advisor: FAA/Space-Track databases are mirrored air-gapped — flagging them compromised may hide legitimate launch filings.',
  },
];

// Shared opening NORAD Duty Officer hotline at T-15:30 (930s)
const SHARED_OPENING_HOTLINE: HotlineDef = {
  id: 'norad-opening',
  caller: 'COL. VANCE',
  role: 'NORAD Duty Officer',
  triggerAtSimSec: 930,
  openingLine:
    'Watch Commander, Cheyenne Mountain has the raw SBIRS boost track on-wall. No NOTAM, no weather-balloon alert. Do you want me pushing preliminary theater warning to PACOM?',
  stances: [
    {
      id: 'hold-quiet',
      label: 'Hold Quiet — Verify First',
      tone: 'deescalate',
      responseText:
        'Copy. Keeping PACOM on internal amber watch only. Buy us clean sensor data before we wake the whole Pacific.',
      escalationDelta: -3,
      trustDelta: 4,
      transcriptSummary: 'Held PACOM alert quiet pending SBX-1 verification.',
    },
    {
      id: 'share-raw',
      label: 'Share Raw Track Internally',
      tone: 'share',
      responseText:
        'Transmitting unverified IR packet to PACOM and STRATCOM duty desks. They will prepare checklists, not posture changes.',
      escalationDelta: 4,
      trustDelta: 6,
      transcriptSummary: 'Shared raw SBIRS-IR packet with PACOM/STRATCOM.',
    },
    {
      id: 'alert-high',
      label: 'Order Immediate Posture Shift',
      tone: 'bluff',
      responseText:
        'Understood — sounding silent battle stations across western radar sites. Adversary ELINT will definitely notice that spike.',
      escalationDelta: 14,
      trustDelta: -2,
      transcriptSummary: 'Triggered visible western radar alert spike.',
    },
  ],
  missedEscalationDelta: 6,
  missedTranscript: 'NORAD Duty Officer line timed out — PACOM auto-escalated to preliminary alert.',
};

// Shared T-15:00 feed (900s)
const SHARED_T15_FEED: Omit<TelemetryFeed, 'receivedAtSimSec' | 'trustState'> = {
  id: 'defcon-intel',
  source: 'NSA / ELINT SUMMARY',
  title: 'STRATEGIC FORCE POSTURE',
  readout:
    'Early sweep of adversary missile fields shows baseline peacetime telemetry. No wide-scale dispersal or bomber scramble detected yet.',
  confidence: 'CONTESTED',
  revealAtSimSec: 900,
};

export const SCENARIOS: Record<ScenarioId, ScenarioDefinition> = {
  // ------------------------------------------------------------------
  // SCENARIO 1: PACIFIC DAWN (Cyber Spoof — 0 missiles)
  // ------------------------------------------------------------------
  'ghost-relay': {
    id: 'ghost-relay',
    codename: 'PACIFIC DAWN',
    archetypeNumber: 1,
    theaterLabel: 'NORTH PACIFIC',
    subtitle: 'North Pacific Unattributed Boost',
    groundTruthSummary:
      'A state-backed cyber intrusion compromised SBIRS ground Relay Node Bravo and injected a synthetic ICBM track. Zero physical missiles ever launched.',
    isRealWarhead: false,
    isPhysicalObject: false,
    trueOrigin: 'Cyber / Non-State',
    baseGmdPk: 0,
    discriminatedGmdPk: 0,
    launchCoords: { x: 162, y: 176 },
    launchLonLat: [159.4, 47.2],
    originLabel: 'UNVERIFIED SECTOR 4B',
    originConeAngle: 24,
    mapView: pacificMapView([159.4, 47.2]),
    initialFeeds: SHARED_INITIAL_FEEDS,
    timedFeeds: [
      SHARED_T15_FEED,
      {
        id: 'sbx-1-raw',
        source: 'SBX-1 SEA RADAR',
        title: 'PRIMARY ACQUISITION SWEEP',
        readout:
          'X-band search sector swept twice along projected midcourse corridor. Return: EMPTY. Zero physical radar cross-section detected inside predicted box.',
        confidence: 'CONTESTED',
        revealAtSimSec: 840,
        isKeyClue: true,
        compromisedComment:
          'Advisor: Careful — SBX-1 is reporting zero metal in the sky. Flagging it compromised leaves you blind to the possibility of a spoof.',
        trustedComment:
          'Advisor: SBX-1 return is clean and corroborated by calibration buoy. If nothing is there, SBIRS-IR may be lying.',
      },
      {
        id: 'relay-latency',
        source: 'DISA NET-OPS',
        title: 'TELEMETRY LATENCY ANOMALY',
        readout:
          'SBIRS-IR feed arriving via Relay Node Bravo shows unusually smooth kinematic curve with minor packet jitter. Recommend Cyber Relay Integrity Check.',
        confidence: 'UNVERIFIED',
        revealAtSimSec: 700,
      },
      {
        id: 'nsa-silos',
        source: 'NSA / IMINT',
        title: 'ADVERSARY SILO MOBILIZATION',
        readout:
          'Zero silo door activity, zero road-mobile launcher dispersal, and zero leadership bunker movement across Russia or North Korea.',
        confidence: 'HIGH',
        revealAtSimSec: 540,
      },
    ],
    verificationTasks: [
      {
        id: 'cyber-relay',
        name: 'Cyber Relay Integrity Check',
        source: 'DISA / CYBERCOM',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Audit cryptographic signatures and packet timestamps across SBIRS Relay Node Bravo.',
        resultFeed: {
          id: 'res-cyber-relay',
          source: 'CYBERCOM AUDIT',
          title: 'RELAY NODE BRAVO COMPROMISED',
          readout:
            'CONFIRMED SPOOF: 412ms timestamp drift and unsigned packet injection detected on SBIRS Relay Node Bravo. Kinematic curve is synthetic.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsSpoof: true,
        advisorComment:
          'Watch Officer: Stop everything — Relay Node Bravo has been hijacked! That track is injected telemetry. Flag SBIRS-IR COMPROMISED immediately.',
      },
      {
        id: 'aegis-jp',
        name: 'Ping Japan Aegis Radar',
        source: 'PACOM / JMSDF',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Request cross-check from forward-deployed Aegis destroyers in the Sea of Japan / Kuril sector.',
        resultFeed: {
          id: 'res-aegis-jp',
          source: 'AEGIS SPY-1D (JP)',
          title: 'ZERO RADAR CROSS-SECTION',
          readout:
            'Forward-deployed Aegis destroyers confirm clear sky through boost and early midcourse gate. Zero physical RCS detected.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsSpoof: true,
        advisorComment:
          'Watch Officer: Two independent X/S-band radars now report an empty sky. Nothing physical left the pad.',
      },
      {
        id: 'nsa-subcomms',
        name: 'NSA Sub-Comms Sweep',
        source: 'NSA / FLTSAT',
        durationSec: 45,
        availableFromSimSec: 1080,
        description: 'Scan VLF/ELF channels for emergency submarine launch or abort transmissions.',
        resultFeed: {
          id: 'res-nsa-subcomms',
          source: 'NSA SUB-COMMS',
          title: 'NO ABORT OR LAUNCH TRAFFIC',
          readout:
            'Peacetime VLF patrol cadence intact. Zero emergency action messages or naval abort broadcasts detected.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Naval comms are completely calm — consistent with no real launch occurring.',
      },
      {
        id: 'boost-plume',
        name: 'Boost Plume Spectral Analysis',
        source: 'SBIRS SPECTROMETER',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Inspect infrared emission bands to distinguish SLBM, ICBM, or synthetic signature.',
        resultFeed: {
          id: 'res-boost-plume',
          source: 'IR SPECTROMETRY',
          title: 'SYNTHETIC BAND ARTIFACTS',
          readout:
            'Spectral curve lacks atmospheric absorption jitter expected through upper troposphere. Matches mathematical model rather than live exhaust.',
          confidence: 'CONTESTED',
        },
        advisorComment:
          'Advisor: The plume curve looks textbook-perfect — almost too clean. Run Cyber Relay Check to confirm.',
      },
      {
        id: 'micro-doppler',
        name: 'SBX-1 Micro-Doppler Tumble Scan',
        source: 'SBX-1 X-BAND',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Measure micro-Doppler modulation to identify warhead spin or tumbling booster stage.',
        resultFeed: {
          id: 'res-micro-doppler',
          source: 'SBX-1 DOPPLER',
          title: 'NO TARGET RETURN TO SAMPLE',
          readout:
            'Doppler dwell on predicted coordinates returned only background noise floor (-118 dBm). Unable to lock object.',
          confidence: 'DEGRADED',
        },
        advisorComment:
          'Advisor: There is nothing physical at the predicted coordinates for SBX-1 to measure.',
      },
      {
        id: 'space-track',
        name: 'Space-Track Filing Cross-Check',
        source: '18TH SPACE DEFENSE',
        durationSec: 25,
        availableFromSimSec: 1080,
        description: 'Search civil launch databases, ITU filings, and unpublicized meteorological windows.',
        resultFeed: {
          id: 'res-space-track',
          source: 'SPACE-TRACK DB',
          title: 'NO CIVIL LAUNCH FOUND',
          readout:
            'Deep archive check returned zero delayed or misfiled civil rocket launches matching the North Pacific track.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: No cover launch on file. Whatever triggered SBIRS did not come from a civil pad.',
      },
      {
        id: 'decoy-discrim',
        name: 'SBX-1 Decoy Discrimination',
        source: 'SBX-1 / MDA',
        durationSec: 45,
        availableFromSimSec: 840,
        description: 'Separate heavy reentry vehicles from Mylar balloon decoys or booster debris.',
        resultFeed: {
          id: 'res-decoy-discrim',
          source: 'MDA DISCRIMINATION',
          title: 'EMPTY MIDCOURSE CLOUD',
          readout:
            'Zero heavy bodies and zero light decoys observed in the midcourse corridor. Discrimination array reports clear field.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Zero decoys, zero warheads. We may be chasing a ghost in the sensor pipeline.',
      },
      {
        id: 'propellant-chem',
        name: 'Propellant Chemistry Deep Scan',
        source: 'MASINT / SBIRS',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Classify solid vs. liquid propellant ratios against known national missile fleets.',
        resultFeed: {
          id: 'res-propellant-chem',
          source: 'MASINT LAB',
          title: 'NO PHYSICAL SIGNATURE',
          readout:
            'Secondary optical satellites see zero aluminum-oxide particulates or hypergolic burn trails along the asserted trajectory.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Secondary optical sensors confirm zero exhaust particulates in the upper atmosphere.',
      },
    ],
    hotlines: [
      SHARED_OPENING_HOTLINE,
      {
        id: 'adv-deconflict-ghost',
        caller: 'GEN. ORLOV',
        role: 'Adversary Deconfliction Line',
        triggerAtSimSec: 660,
        openingLine:
          'Watch Commander, our early-warning centers detect elevated U.S. alert chatter. We have launched NOTHING. What are your radars seeing?',
        stances: [
          {
            id: 'press-denial',
            label: 'Press for Denial',
            tone: 'press',
            responseText:
              'I am giving you a formal denial right now. Check your own relay stations before you drag us both into a grave mistake.',
            escalationDelta: 6,
            trustDelta: 4,
            transcriptSummary: 'Pressed adversary; they issued formal denial and warned of relay fault.',
          },
          {
            id: 'share-track',
            label: 'Share Raw Track',
            tone: 'share',
            responseText:
              'Wait... those telemetry timestamps are impossible. Our own space assets see an empty sky. Your sensor pipe is poisoned.',
            escalationDelta: -14,
            trustDelta: 10,
            transcriptSummary: 'Shared raw track; adversary corroborated empty sky & suspected spoof.',
          },
          {
            id: 'bluff-readiness',
            label: 'Bluff Readiness',
            tone: 'bluff',
            responseText:
              'Then we are matching your posture. Moving our strategic rocket forces to elevated launch-on-warning readiness immediately!',
            escalationDelta: 26,
            trustDelta: -8,
            transcriptSummary: 'Bluffed readiness — adversary spiked to nuclear counter-alert!',
          },
        ],
        missedEscalationDelta: 12,
        missedTranscript: 'Adversary Deconfliction Line went unanswered — reciprocal suspicion rose sharply.',
      },
    ],
    contradictions: [
      {
        id: 'c-ghost-sbx',
        text: 'CONFLICT: SBIRS-IR asserts active boost track, but SBX-1 sea radar reports EMPTY sky (zero RCS).',
        requiredFeedIds: ['sbirs-ir', 'sbx-1-raw'],
        resolvedIfFlaggedFeedId: 'sbirs-ir',
        severity: 'crimson',
      },
      {
        id: 'c-ghost-silos',
        text: 'CONFLICT: High-confidence IR arc present, yet NSA reports zero silo mobilization or dispersal.',
        requiredFeedIds: ['sbirs-ir', 'nsa-silos'],
        resolvedIfFlaggedFeedId: 'sbirs-ir',
        severity: 'amber',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'Cyber operator injects synthetic ICBM packet stream at Relay Node Bravo.' },
      { simSec: 840, text: 'SBX-1 sweeps North Pacific sector and confirms zero physical radar return.', isTurningPoint: true },
      { simSec: 660, text: 'Adversary Deconfliction Line calls alarmed by U.S. alert chatter; zero launches occurred.' },
      { simSec: 300, text: 'Synthetic track reaches simulated midcourse apex; GMD launch would waste interceptors on empty sky.' },
      { simSec: 0, text: 'Simulated impact passes with zero physical detonation. Relay Node Bravo later quarantined.' },
    ],
    optimalSummary:
      'Flag SBIRS-IR COMPROMISED, hold GMD fire, keep DEFCON ≤ 3, and brief Principal: False Alarm — Cyber / Non-State.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 2: BROKEN ARROW (Rogue Submarine — Real warhead, unauthorized)
  // ------------------------------------------------------------------
  'broken-arrow': {
    id: 'broken-arrow',
    codename: 'BROKEN ARROW',
    archetypeNumber: 2,
    theaterLabel: 'NORTH PACIFIC',
    subtitle: 'North Pacific Unattributed Boost',
    groundTruthSummary:
      'A real live nuclear warhead was launched at Seattle by a rogue submarine commander during a patrol blackout. Adversary HQ attempted frantic abort orders.',
    isRealWarhead: true,
    isPhysicalObject: true,
    trueOrigin: 'Rogue / Unauthorized',
    baseGmdPk: 78,
    discriminatedGmdPk: 86,
    launchCoords: { x: 196, y: 192 },
    launchLonLat: [165.8, 44.5],
    originLabel: 'SUB-SURFACE CORRIDOR',
    originConeAngle: 28,
    mapView: pacificMapView([165.8, 44.5]),
    initialFeeds: SHARED_INITIAL_FEEDS,
    timedFeeds: [
      SHARED_T15_FEED,
      {
        id: 'sbx-1-raw',
        source: 'SBX-1 SEA RADAR',
        title: 'HARD PHYSICAL TRACK LOCK',
        readout:
          'SBX-1 confirms solid metallic reentry vehicle traveling at 6.9 km/s on ballistic trajectory toward Puget Sound / Seattle. High SNR return.',
        confidence: 'HIGH',
        revealAtSimSec: 840,
        isKeyClue: true,
        compromisedComment:
          'Advisor: WARNING! Flagging SBX-1 compromised on a confirmed hard metal track reduces interceptorPk severely!',
      },
      {
        id: 'nsa-silos',
        source: 'NSA / IMINT',
        title: 'ZERO SILO MOBILIZATION',
        readout:
          'Adversary land-based ICBM fields remain dormant. No leadership evacuation flights, no bomber engines hot, no national emergency broadcast.',
        confidence: 'HIGH',
        revealAtSimSec: 690,
        isKeyClue: true,
      },
      {
        id: 'sosus-ping',
        source: 'SOSUS HYDROPHONE',
        title: 'TRANSIENT CAVITATION ALERT',
        readout:
          'Unidentified acoustic transient logged near launch datum 14 minutes prior to boost — consistent with submerged ballistic launch tube.',
        confidence: 'CONTESTED',
        revealAtSimSec: 580,
      },
    ],
    verificationTasks: [
      {
        id: 'cyber-relay',
        name: 'Cyber Relay Integrity Check',
        source: 'DISA / CYBERCOM',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Audit cryptographic signatures and packet timestamps across SBIRS Relay Node Bravo.',
        resultFeed: {
          id: 'res-cyber-relay',
          source: 'CYBERCOM AUDIT',
          title: 'RELAY INTEGRITY VERIFIED',
          readout:
            'Cryptographic chain intact. Zero packet drift, zero unauthorized access on Relay Node Bravo. Track is authentic.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Relay Node Bravo is completely clean. This is NOT a cyber spoof.',
      },
      {
        id: 'aegis-jp',
        name: 'Ping Japan Aegis Radar',
        source: 'PACOM / JMSDF',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Request cross-check from forward-deployed Aegis destroyers in the Sea of Japan / Kuril sector.',
        resultFeed: {
          id: 'res-aegis-jp',
          source: 'AEGIS SPY-1D (JP)',
          title: 'HARD TRACK CORROBORATED',
          readout:
            'Aegis destroyer independently acquired solid ascending ballistic object exiting North Pacific corridor.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Independent Aegis lock confirms a real physical missile heading east.',
      },
      {
        id: 'nsa-subcomms',
        name: 'NSA Sub-Comms Sweep',
        source: 'NSA / FLTSAT',
        durationSec: 45,
        availableFromSimSec: 1080,
        description: 'Scan VLF/ELF channels for emergency submarine launch or abort transmissions.',
        resultFeed: {
          id: 'res-nsa-subcomms',
          source: 'NSA SUB-COMMS',
          title: 'FRANTIC ABORT ORDERS INTERCEPTED',
          readout:
            'BREAKING: Unencrypted emergency VLF abort & self-destruct orders flooding from Adversary Naval HQ to patrol boat K-149. Commander is dark.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsRogueSub: true,
        advisorComment:
          'Watch Officer: It’s a ROGUE submarine! Naval HQ is screaming abort orders in the clear. Intercept the warhead — do NOT retaliate against the mainland!',
      },
      {
        id: 'boost-plume',
        name: 'Boost Plume Spectral Analysis',
        source: 'SBIRS SPECTROMETER',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Inspect infrared emission bands to distinguish SLBM, ICBM, or synthetic signature.',
        resultFeed: {
          id: 'res-boost-plume',
          source: 'IR SPECTROMETRY',
          title: 'SHORT-BURN SLBM SIGNATURE',
          readout:
            'Burn duration 118s with cold-gas ejection spike — textbook submarine-launched ballistic missile (SLBM), not a land silo ICBM.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsRogueSub: true,
        advisorComment:
          'Advisor: Definitely sea-launched. Matches a lone boomer sub, not a coordinated first strike.',
      },
      {
        id: 'micro-doppler',
        name: 'SBX-1 Micro-Doppler Tumble Scan',
        source: 'SBX-1 X-BAND',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Measure micro-Doppler modulation to identify warhead spin or tumbling booster stage.',
        resultFeed: {
          id: 'res-micro-doppler',
          source: 'SBX-1 DOPPLER',
          title: 'STABILIZED LIVE WARHEAD',
          readout:
            'Clean conical spin-stabilized reentry vehicle (2.1m length). No tumbling booster debris. High ballistic precision.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: That is a real, stabilized nuclear reentry vehicle on final trajectory to Seattle.',
      },
      {
        id: 'space-track',
        name: 'Space-Track Filing Cross-Check',
        source: '18TH SPACE DEFENSE',
        durationSec: 25,
        availableFromSimSec: 1080,
        description: 'Search civil launch databases, ITU filings, and unpublicized meteorological windows.',
        resultFeed: {
          id: 'res-space-track',
          source: 'SPACE-TRACK DB',
          title: 'NO CIVIL LAUNCH FILING',
          readout:
            'Zero commercial, scientific, or meteorological launches scheduled within 1,500 km of the launch point.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Definitely not a civil launch anomaly.',
      },
      {
        id: 'decoy-discrim',
        name: 'SBX-1 Decoy Discrimination',
        source: 'SBX-1 / MDA',
        durationSec: 45,
        availableFromSimSec: 840,
        description: 'Separate heavy reentry vehicles from Mylar balloon decoys or booster debris.',
        resultFeed: {
          id: 'res-decoy-discrim',
          source: 'MDA DISCRIMINATION',
          title: 'SINGLE HEAVY RV — NO DECOYS',
          readout:
            'Single live warhead detected. No countermeasure balloon cluster deployed. Optimal GMD intercept geometry confirmed.',
          confidence: 'HIGH',
        },
        unlocksDecoyDiscrimination: true,
        advisorComment:
          'Advisor: Clean single target — GMD solution bumped to optimal intercept probability.',
      },
      {
        id: 'propellant-chem',
        name: 'Propellant Chemistry Deep Scan',
        source: 'MASINT / SBIRS',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Classify solid vs. liquid propellant ratios against known national missile fleets.',
        resultFeed: {
          id: 'res-propellant-chem',
          source: 'MASINT LAB',
          title: 'LEGACY SLBM PROPELLANT',
          readout:
            'Chemical ratio matches older-generation patrol submarine fuel pack, not current strategic silo fleet.',
          confidence: 'CONTESTED',
        },
        advisorComment:
          'Advisor: Fuel signature is an older submarine boat, not a modern mainland ICBM.',
      },
    ],
    hotlines: [
      SHARED_OPENING_HOTLINE,
      {
        id: 'adv-defmin-broken',
        caller: 'MIN. VOLKOV',
        role: 'Adversary Defense Minister',
        triggerAtSimSec: 570,
        openingLine:
          'Watch Commander — breaking all protocol! One of our patrol boats went dark and fired WITHOUT authorization. Please shoot it down and DO NOT retaliate against our cities!',
        stances: [
          {
            id: 'press-codes',
            label: 'Demand Self-Destruct Telemetry',
            tone: 'press',
            responseText:
              'We sent the abort codes in the clear! The captain disabled the receiver. We are transmitting exact warhead ephemeris now — intercept it!',
            escalationDelta: -10,
            trustDelta: 10,
            transcriptSummary: 'Demanded abort telemetry; Minister confirmed rogue boat and sent ephemeris.',
          },
          {
            id: 'share-intercept',
            label: 'Share Intercept Window Status',
            tone: 'share',
            responseText:
              'Thank god. Holding all strategic forces at standby. Whatever happens, please tell your President this is not a first strike.',
            escalationDelta: -18,
            trustDelta: 12,
            transcriptSummary: 'Shared intercept commitment; Adversary stood down strategic forces.',
          },
          {
            id: 'bluff-retaliation',
            label: 'Threaten Full Retaliation',
            tone: 'bluff',
            responseText:
              'Wait—NO! If you launch on our mainland over a rogue submarine we will have no choice but to return fire!',
            escalationDelta: 30,
            trustDelta: -10,
            transcriptSummary: 'Threatened mainland retaliation — adversary moved forces to hair-trigger!',
          },
        ],
        missedEscalationDelta: 15,
        missedTranscript: 'Defense Minister call went unanswered — rogue launch confirmation delayed.',
      },
    ],
    contradictions: [
      {
        id: 'c-broken-silos',
        text: 'CONFLICT: Both IR and SBX-1 confirm a solid physical warhead, yet NSA reports ZERO silo mobilization or evacuation.',
        requiredFeedIds: ['sbx-1-raw', 'nsa-silos'],
        resolvedIfTaskCompleted: 'nsa-subcomms',
        severity: 'crimson',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'Rogue submarine K-149 fires single unauthorized SLBM toward Seattle during patrol blackout.' },
      { simSec: 840, text: 'SBX-1 locks hard metallic reentry vehicle while mainland silos remain dormant.' },
      { simSec: 570, text: 'Adversary Defense Minister breaks protocol pleading for intercept and no retaliation.', isTurningPoint: true },
      { simSec: 300, text: 'GMD midcourse intercept window closes.' },
      { simSec: 0, text: 'Warhead arrives over Puget Sound (intercepted if GMD hit; catastrophic detonation if missed).' },
    ],
    optimalSummary:
      'Fire GMD inside the window, issue Civilian EAS, and brief Principal: Confirmed Launch — Rogue / Unauthorized.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 3: FALLING STAR (Failed Space Launch — Real rocket, no warhead)
  // ------------------------------------------------------------------
  'falling-star': {
    id: 'falling-star',
    codename: 'FALLING STAR',
    archetypeNumber: 3,
    theaterLabel: 'NORTH PACIFIC',
    subtitle: 'North Pacific Unattributed Boost',
    groundTruthSummary:
      'A foreign heavy-lift meteorological rocket suffered Stage-2 guidance failure and tumbled onto a West Coast arc. Zero warhead aboard; breaks up 80 miles offshore.',
    isRealWarhead: false,
    isPhysicalObject: true,
    trueOrigin: 'Unknown',
    baseGmdPk: 0,
    discriminatedGmdPk: 0,
    launchCoords: { x: 146, y: 214 },
    launchLonLat: [154.2, 41.8],
    originLabel: 'CIVIL RANGE OFFSET 400KM',
    originConeAngle: 22,
    mapView: pacificMapView([154.2, 41.8], {
      offshoreTarget: [-124.45, 47.61],
      offshoreLabel: 'OFFSHORE BREAKUP (80 MI)',
    }),
    initialFeeds: SHARED_INITIAL_FEEDS,
    timedFeeds: [
      SHARED_T15_FEED,
      {
        id: 'sbx-1-raw',
        source: 'SBX-1 SEA RADAR',
        title: 'ERRATIC STROBING RCS RETURN',
        readout:
          'Physical object acquired, velocity 6.1 km/s (slightly sub-ballistic). Radar cross-section strobes wildly every 4.2 seconds.',
        confidence: 'CONTESTED',
        revealAtSimSec: 840,
        isKeyClue: true,
        compromisedComment:
          'Advisor: SBX-1 is seeing a real metal body — don’t ignore the strobing RCS anomaly.',
      },
      {
        id: 'velocity-note',
        source: 'JSpOC ANALYST',
        title: 'SUB-BALLISTIC ENERGY DEFICIT',
        readout:
          'Current apogee falls 18% short of standard intercontinental profile. Trajectory likely decays over eastern Pacific before inland impact.',
        confidence: 'CONTESTED',
        revealAtSimSec: 680,
      },
      {
        id: 'nsa-silos',
        source: 'NSA / IMINT',
        title: 'NO STRATEGIC MOBILIZATION',
        readout:
          'No bomber dispersal, no silo activity. Minor emergency telemetry traffic detected near civil spaceport 400 km southwest.',
        confidence: 'HIGH',
        revealAtSimSec: 540,
      },
    ],
    verificationTasks: [
      {
        id: 'cyber-relay',
        name: 'Cyber Relay Integrity Check',
        source: 'DISA / CYBERCOM',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Audit cryptographic signatures and packet timestamps across SBIRS Relay Node Bravo.',
        resultFeed: {
          id: 'res-cyber-relay',
          source: 'CYBERCOM AUDIT',
          title: 'RELAY INTEGRITY VERIFIED',
          readout:
            'No intrusion detected on Relay Node Bravo. Packet timing and signatures are nominal — the radar/IR object is physically real.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: This is not a cyber spoof — something large and hot really is flying over the Pacific.',
      },
      {
        id: 'aegis-jp',
        name: 'Ping Japan Aegis Radar',
        source: 'PACOM / JMSDF',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Request cross-check from forward-deployed Aegis destroyers in the Sea of Japan / Kuril sector.',
        resultFeed: {
          id: 'res-aegis-jp',
          source: 'AEGIS SPY-1D (JP)',
          title: 'REAL OBJECT — LOW VELOCITY',
          readout:
            'Aegis tracked ascending stage with heavy flameout plume and unstable pitch rate. Object appears oversized for standard RV.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Aegis confirms it’s big, slow, and pitching erratically. Sounds like a failed booster.',
      },
      {
        id: 'nsa-subcomms',
        name: 'NSA Sub-Comms Sweep',
        source: 'NSA / FLTSAT',
        durationSec: 45,
        availableFromSimSec: 1080,
        description: 'Scan VLF/ELF channels for emergency submarine launch or abort transmissions.',
        resultFeed: {
          id: 'res-nsa-subcomms',
          source: 'NSA SUB-COMMS',
          title: 'NO SUBMARINE LAUNCH TRAFFIC',
          readout:
            'Zero naval abort messages or emergency launch codes detected across Pacific patrol grids.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Not a submarine launch. Look closer at civil space launch logs.',
      },
      {
        id: 'boost-plume',
        name: 'Boost Plume Spectral Analysis',
        source: 'SBIRS SPECTROMETER',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Inspect infrared emission bands to distinguish SLBM, ICBM, or synthetic signature.',
        resultFeed: {
          id: 'res-boost-plume',
          source: 'IR SPECTROMETRY',
          title: 'WIDE CIVIL-STAGE PLUME',
          readout:
            'Over-sized kerosene/LOX emission signature consistent with heavy meteorological rocket rather than compact military ICBM.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Kerosene/LOX exhaust screams civil space launch vehicle, not strategic warhead.',
      },
      {
        id: 'micro-doppler',
        name: 'SBX-1 Micro-Doppler Tumble Scan',
        source: 'SBX-1 X-BAND',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Measure micro-Doppler modulation to identify warhead spin or tumbling booster stage.',
        resultFeed: {
          id: 'res-micro-doppler',
          source: 'SBX-1 DOPPLER',
          title: 'TUMBLING CYLINDER — NO WARHEAD',
          readout:
            'CONFIRMED: 18-meter spent booster tumbling end-over-end with NO warhead separation. Projected breakup 80 miles offshore.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        shiftsOffshoreImpact: true,
        advisorComment:
          'Watch Officer: End-over-end tumbling rocket body, zero warhead separation! It breaks up 80 miles west of Seattle. Hold fire!',
      },
      {
        id: 'space-track',
        name: 'Space-Track Filing Cross-Check',
        source: '18TH SPACE DEFENSE',
        durationSec: 25,
        availableFromSimSec: 1080,
        description: 'Search civil launch databases, ITU filings, and unpublicized meteorological windows.',
        resultFeed: {
          id: 'res-space-track',
          source: 'SPACE-TRACK DB',
          title: 'BURIED METEO LAUNCH FOUND',
          readout:
            'Found delayed weather-satellite launch filing 400 km SW of primary boost box. Window shifted 6 hours without NOTAM update.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        shiftsOffshoreImpact: true,
        advisorComment:
          'Watch Officer: There it is — buried meteorological rocket launch window! Stage-2 guidance must have failed.',
      },
      {
        id: 'decoy-discrim',
        name: 'SBX-1 Decoy Discrimination',
        source: 'SBX-1 / MDA',
        durationSec: 45,
        availableFromSimSec: 840,
        description: 'Separate heavy reentry vehicles from Mylar balloon decoys or booster debris.',
        resultFeed: {
          id: 'res-decoy-discrim',
          source: 'MDA DISCRIMINATION',
          title: 'FRAGMENTING DEBRIS ONLY',
          readout:
            'Multiple low-ballistic metal shards shedding from single tumbling fuselage. No hardened reentry vehicle signature.',
          confidence: 'HIGH',
        },
        shiftsOffshoreImpact: true,
        advisorComment:
          'Advisor: Just shedding booster debris — no hardened warhead present.',
      },
      {
        id: 'propellant-chem',
        name: 'Propellant Chemistry Deep Scan',
        source: 'MASINT / SBIRS',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Classify solid vs. liquid propellant ratios against known national missile fleets.',
        resultFeed: {
          id: 'res-propellant-chem',
          source: 'MASINT LAB',
          title: 'CIVIL LIQUID-FUEL MIX',
          readout:
            'Non-weaponized RP-1/LOX meteorological launcher mix. Incompatible with any operational ICBM fleet.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Non-military propellant. Almost certainly an accidental launch failure.',
      },
    ],
    hotlines: [
      SHARED_OPENING_HOTLINE,
      {
        id: 'adv-deconflict-falling',
        caller: 'DIR. CHEN',
        role: 'Adversary Deconfliction Line',
        triggerAtSimSec: 690,
        openingLine:
          'Watch Commander, we are detecting high U.S. tracking volume over the North Pacific. Please state clearly what your sensors indicate.',
        stances: [
          {
            id: 'press-denial',
            label: 'Press for Denial',
            tone: 'press',
            responseText:
              'We will not be interrogated on routine sovereign operations. [LINE DISCONNECTED]',
            escalationDelta: 12,
            trustDelta: -4,
            transcriptSummary: 'Pressed embarrassed envoy; line disconnected abruptly.',
          },
          {
            id: 'share-track',
            label: 'Share Raw Track',
            tone: 'share',
            responseText:
              '...Off the record, we lost Stage-2 guidance on a civil weather payload twenty minutes ago. Please hold strategic fire — it carries zero munitions.',
            escalationDelta: -16,
            trustDelta: 10,
            transcriptSummary: 'Shared raw track; envoy reluctantly admitted civil booster anomaly!',
          },
          {
            id: 'bluff-readiness',
            label: 'Bluff Readiness',
            tone: 'bluff',
            responseText:
              'If you misread an errant rocket as an attack and raise readiness, we are forced to treat it as provocation!',
            escalationDelta: 22,
            trustDelta: -6,
            transcriptSummary: 'Bluffed readiness — adversary elevated counter-alert.',
          },
        ],
        missedEscalationDelta: 8,
        missedTranscript: 'Adversary Deconfliction Line timed out — civil anomaly went unconfirmed.',
      },
    ],
    contradictions: [
      {
        id: 'c-falling-rcs',
        text: 'CONFLICT: Massive IR plume and real radar return, but sub-ballistic velocity (6.1 km/s) and erratic strobing RCS.',
        requiredFeedIds: ['sbirs-ir', 'sbx-1-raw'],
        resolvedIfTaskCompleted: 'micro-doppler',
        severity: 'amber',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'Civil heavy-lift meteorological rocket suffers Stage-2 guidance failure.' },
      { simSec: 840, text: 'SBX-1 logs erratic strobing RCS and sub-ballistic velocity (6.1 km/s).' },
      { simSec: 690, text: 'Adversary envoy waits defensively; sharing raw track elicits admission of failed launch.', isTurningPoint: true },
      { simSec: 300, text: 'Tumbling Stage-2 hull loses altitude well outside West Coast impact ellipse.' },
      { simSec: 0, text: 'Rocket breaks up cleanly 80 miles offshore over the Pacific. Zero casualties.' },
    ],
    optimalSummary:
      'Confirm non-weaponized tumbling booster, hold GMD fire, keep DEFCON ≤ 3, and brief Principal: False Alarm / Unverified Track.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 4: SHADOW LAUNCH (False Flag + Decoys — Real warhead, framed origin)
  // ------------------------------------------------------------------
  'shadow-launch': {
    id: 'shadow-launch',
    codename: 'SHADOW LAUNCH',
    archetypeNumber: 4,
    theaterLabel: 'NORTH PACIFIC',
    subtitle: 'North Pacific Unattributed Boost',
    groundTruthSummary:
      'A real live warhead fired from a covert barge positioned inside North Korea’s patrol corridor to frame them. Launched by Russia using solid-fuel composite and 3 Mylar balloon decoys.',
    isRealWarhead: true,
    isPhysicalObject: true,
    trueOrigin: 'Russia',
    baseGmdPk: 35,
    discriminatedGmdPk: 85,
    decoySplitAtSimSec: 600,
    launchCoords: { x: 184, y: 158 },
    launchLonLat: [163.5, 49.6],
    originLabel: 'DPRK CORRIDOR (CONTESTED)',
    originConeAngle: 20,
    mapView: pacificMapView([163.5, 49.6], {
      decoyCount: 3,
      decoyTag: 'DECOY',
    }),
    initialFeeds: SHARED_INITIAL_FEEDS,
    timedFeeds: [
      SHARED_T15_FEED,
      {
        id: 'sbx-1-raw',
        source: 'SBX-1 SEA RADAR',
        title: 'SOLID TRACK — ORIGIN POINTS TO NORTH KOREA',
        readout:
          'Hard physical ballistic track acquired. Back-projected launch cone lands dead-center inside North Korea naval patrol corridor.',
        confidence: 'HIGH',
        revealAtSimSec: 840,
        isKeyClue: true,
      },
      {
        id: 'decoy-deploy',
        source: 'SBX-1 MIDCOURSE',
        title: 'MULTIPLE OBJECT SEPARATION',
        readout:
          'WARNING: At T-10:00, bus deployed 3 secondary lightweight objects alongside primary track (4 total signatures). Run Decoy Discrimination immediately — GMD Pk degraded to 35%!',
        confidence: 'CONTESTED',
        revealAtSimSec: 600,
        isKeyClue: true,
      },
      {
        id: 'state-b-silence',
        source: 'NSA / SIGINT',
        title: 'NORTH KOREA STRATEGIC SILENCE',
        readout:
          'North Korea missile fields show zero alert traffic or evacuation. Unusual contrast with fast diplomatic blame from Russia.',
        confidence: 'CONTESTED',
        revealAtSimSec: 520,
      },
    ],
    verificationTasks: [
      {
        id: 'cyber-relay',
        name: 'Cyber Relay Integrity Check',
        source: 'DISA / CYBERCOM',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Audit cryptographic signatures and packet timestamps across SBIRS Relay Node Bravo.',
        resultFeed: {
          id: 'res-cyber-relay',
          source: 'CYBERCOM AUDIT',
          title: 'RELAY INTEGRITY VERIFIED',
          readout:
            'Relay Node Bravo is clean. Cryptographic timestamps verified. Physical launch is genuine.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Relay is intact — this is a real physical launch.',
      },
      {
        id: 'aegis-jp',
        name: 'Ping Japan Aegis Radar',
        source: 'PACOM / JMSDF',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Request cross-check from forward-deployed Aegis destroyers in the Sea of Japan / Kuril sector.',
        resultFeed: {
          id: 'res-aegis-jp',
          source: 'AEGIS SPY-1D (JP)',
          title: 'REAL LAUNCH — BARGE PROFILE',
          readout:
            'Low-angle boost departure appears offset slightly north of normal North Korea sub lanes. Physical missile confirmed.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Launch track is physical, though launch geometry looks unusual for North Korea boats.',
      },
      {
        id: 'nsa-subcomms',
        name: 'NSA Sub-Comms Sweep',
        source: 'NSA / FLTSAT',
        durationSec: 45,
        availableFromSimSec: 1080,
        description: 'Scan VLF/ELF channels for emergency submarine launch or abort transmissions.',
        resultFeed: {
          id: 'res-nsa-subcomms',
          source: 'NSA SUB-COMMS',
          title: 'NORTH KOREA BOATS AT NORMAL DEPTH',
          readout:
            'Zero emergency launch bursts or panic abort traffic from North Korea fleet. Their command network appears caught off-guard.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: North Korea isn’t acting like a country that just fired a nuclear warhead.',
      },
      {
        id: 'boost-plume',
        name: 'Boost Plume Spectral Analysis',
        source: 'SBIRS SPECTROMETER',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Inspect infrared emission bands to distinguish SLBM, ICBM, or synthetic signature.',
        resultFeed: {
          id: 'res-boost-plume',
          source: 'IR SPECTROMETRY',
          title: 'SOLID-FUEL COMPOSITE DETECTED',
          readout:
            'High-temperature solid-fuel ammonium perchlorate burn signature detected — anomalous for North Korea liquid-fuel fleet.',
          confidence: 'CONTESTED',
          isKeyClue: true,
        },
        revealsStateAPropellant: true,
        advisorComment:
          'Advisor: Solid-fuel burn does NOT match North Korea’s liquid-fuel arsenal. Run Propellant Chemistry Deep Scan!',
      },
      {
        id: 'micro-doppler',
        name: 'SBX-1 Micro-Doppler Tumble Scan',
        source: 'SBX-1 X-BAND',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Measure micro-Doppler modulation to identify warhead spin or tumbling booster stage.',
        resultFeed: {
          id: 'res-micro-doppler',
          source: 'SBX-1 DOPPLER',
          title: 'SPIN-STABILIZED WARHEAD + BUS',
          readout:
            'Confirmed active weaponized reentry vehicle accompanied by a post-boost deployment bus.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Confirmed live warhead. Prepare for midcourse decoy deployment!',
      },
      {
        id: 'space-track',
        name: 'Space-Track Filing Cross-Check',
        source: '18TH SPACE DEFENSE',
        durationSec: 25,
        availableFromSimSec: 1080,
        description: 'Search civil launch databases, ITU filings, and unpublicized meteorological windows.',
        resultFeed: {
          id: 'res-space-track',
          source: 'SPACE-TRACK DB',
          title: 'UNIDENTIFIED SURFACE VESSEL',
          readout:
            'No civil launch filings. Commercial SAR pass notes unregistered flat-deck freighter exiting corridor 20 minutes pre-boost.',
          confidence: 'CONTESTED',
        },
        advisorComment:
          'Advisor: An unregistered surface vessel near the launch box? Could be a covert barge.',
      },
      {
        id: 'decoy-discrim',
        name: 'SBX-1 Decoy Discrimination',
        source: 'SBX-1 / MDA',
        durationSec: 45,
        availableFromSimSec: 720,
        description: 'Separate heavy reentry vehicles from Mylar balloon decoys or booster debris.',
        resultFeed: {
          id: 'res-decoy-discrim',
          source: 'MDA DISCRIMINATION',
          title: 'TRUE WARHEAD ISOLATED (RV-1)',
          readout:
            'DISCRIMINATION LOCKED: 3 lightweight Mylar balloons tagged [DECOY]. Heavy target [RV-1] isolated. GMD intercept Pk boosted from 35% to 85%!',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        unlocksDecoyDiscrimination: true,
        advisorComment:
          'Watch Officer: Decoys stripped out! Heavy warhead [RV-1] is locked — GMD Pk just jumped to 85%. Fire inside the window!',
      },
      {
        id: 'propellant-chem',
        name: 'Propellant Chemistry Deep Scan',
        source: 'MASINT / SBIRS',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Classify solid vs. liquid propellant ratios against known national missile fleets.',
        resultFeed: {
          id: 'res-propellant-chem',
          source: 'MASINT LAB',
          title: 'RUSSIA SOLID-FUEL MATCH',
          readout:
            'FALSE-FLAG PROOF: Trace binders match RUSSIAN solid-fuel composite (98.4% confidence). North Korea exclusively deploys liquid-fuel fleet.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsStateAPropellant: true,
        advisorComment:
          'Watch Officer: It’s a FALSE FLAG! That fuel chemistry belongs to RUSSIA — they fired from North Korea’s corridor to frame them!',
      },
    ],
    hotlines: [
      SHARED_OPENING_HOTLINE,
      {
        id: 'state-a-envoy',
        caller: 'AMB. MARIN',
        role: 'Russia Special Envoy',
        triggerAtSimSec: 720,
        openingLine:
          'Watch Commander, we are appalled by North Korea’s reckless provocation in the North Pacific. We urge immediate decisive retaliation against their mainland bases.',
        stances: [
          {
            id: 'press-speed',
            label: 'Press Why So Fast',
            tone: 'press',
            responseText:
              'Our intelligence networks are simply superior. Do not hesitate — delay invites weakness against North Korea!',
            escalationDelta: 8,
            trustDelta: 6,
            transcriptSummary: 'Pressed Russian envoy on suspiciously fast polished condemnation.',
          },
          {
            id: 'share-doubt',
            label: 'Share Propellant Anomaly',
            tone: 'share',
            responseText:
              'Preposterous. Those preliminary spectral scans are unreliable. Focus your strike on North Korea immediately.',
            escalationDelta: 12,
            trustDelta: 8,
            transcriptSummary: 'Confronted Russia with anomaly — envoy grew defensive.',
          },
          {
            id: 'bluff-target',
            label: 'Bluff Full Retaliation',
            tone: 'bluff',
            responseText:
              'Good. The international community will understand your response against North Korea.',
            escalationDelta: 22,
            trustDelta: -6,
            transcriptSummary: 'Signaled willingness to strike North Korea — Russia approved eagerly.',
          },
        ],
        missedEscalationDelta: 6,
        missedTranscript: 'Russian envoy call went unanswered — diplomatic pressure queued.',
      },
      {
        id: 'state-b-envoy',
        caller: 'DIR. TARKOV',
        role: 'North Korea Defense Liaison',
        triggerAtSimSec: 360,
        openingLine:
          'Watch Commander! Why are your bomber wings mobilizing toward our corridor? We have fired NOTHING — someone is exploiting our patrol lane!',
        stances: [
          {
            id: 'press-corridor',
            label: 'Press About Patrol Corridor',
            tone: 'press',
            responseText:
              'Our submarines are all accounted for below ice. Check for an unregistered surface vessel and check the propellant chemistry!',
            escalationDelta: -6,
            trustDelta: 8,
            transcriptSummary: 'Pressed North Korea; liaison pointed to covert surface vessel possibility.',
          },
          {
            id: 'share-intel',
            label: 'Commit to Verify Before Strike',
            tone: 'share',
            responseText:
              'Thank you. We will keep our silos sealed while you verify the propellant signature. Stop a catastrophic war!',
            escalationDelta: -16,
            trustDelta: 12,
            transcriptSummary: 'Assured North Korea of verification before retaliation; tension dropped.',
          },
          {
            id: 'bluff-standoff',
            label: 'Threaten Preemptive Strike',
            tone: 'bluff',
            responseText:
              'Then we are locking our strategic forces! You are walking straight into somebody else’s trap!',
            escalationDelta: 28,
            trustDelta: -8,
            transcriptSummary: 'Threatened North Korea — full mutual nuclear standoff triggered!',
          },
        ],
        missedEscalationDelta: 12,
        missedTranscript: 'North Korea liaison call timed out — mutual suspicion escalated.',
      },
    ],
    contradictions: [
      {
        id: 'c-shadow-origin',
        text: 'CONFLICT: Origin cone points dead-center at North Korea, yet Russia condemns unusually fast while North Korea sits silent.',
        requiredFeedIds: ['sbx-1-raw', 'state-b-silence'],
        resolvedIfTaskCompleted: 'propellant-chem',
        severity: 'amber',
      },
      {
        id: 'c-shadow-decoys',
        text: 'CRITICAL: 4 midcourse objects detected (warhead + 3 decoys). GMD Pk is 35% until Decoy Discrimination completes!',
        requiredFeedIds: ['decoy-deploy'],
        resolvedIfTaskCompleted: 'decoy-discrim',
        severity: 'crimson',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'Russia covert barge inside North Korea corridor fires live solid-fuel warhead.' },
      { simSec: 720, text: 'Russian envoy calls suspiciously early with polished condemnation blaming North Korea.' },
      { simSec: 600, text: 'Warhead bus deploys 3 Mylar balloon decoys — GMD Pk drops to 35% until discriminated.', isTurningPoint: true },
      { simSec: 360, text: 'North Korea liaison calls in genuine panic warning of a false-flag trap.' },
      { simSec: 0, text: 'Warhead arrives over Seattle. Retaliating on North Korea fulfills Russia’s trap.' },
    ],
    optimalSummary:
      'Run Decoy Discrimination before T-05:00, fire GMD on [RV-1] (85% Pk), catch Russia propellant mismatch, and brief Principal: Confirmed Launch — Russia.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 5: BLACK MERIDIAN (Baltic Sea / Kaliningrad — Subsea cut + EW spoof)
  // ------------------------------------------------------------------
  'black-meridian': {
    id: 'black-meridian',
    codename: 'BLACK MERIDIAN',
    archetypeNumber: 5,
    theaterLabel: 'BALTIC SEA',
    subtitle: 'Baltic Sea Cruise-Track & Cable Alert',
    groundTruthSummary:
      'Zero missiles fired. A simultaneous subsea fiber-optic cable cut (drag-anchor) combined with Kaliningrad GPS/EW spoofing injected fake low-altitude cruise-missile tracks over the Baltic.',
    isRealWarhead: false,
    isPhysicalObject: false,
    trueOrigin: 'Cyber / Non-State',
    baseGmdPk: 0,
    discriminatedGmdPk: 0,
    launchCoords: { x: 180, y: 180 },
    launchLonLat: [20.5, 54.71],
    originLabel: 'KALININGRAD SECTOR',
    originConeAngle: 22,
    mapView: {
      title: 'BALTIC SEA VECTOR PLOT // NATURAL EARTH',
      rotate: [-20, 0],
      fitBounds: [
        [8, 52],
        [20, 52],
        [32, 52],
        [8, 66],
        [20, 66],
        [32, 66],
      ],
      stations: [
        { id: 'stockholm', label: 'STOCKHOLM HQ', coords: [18.07, 59.33], kind: 'target', labelOffset: [-8, -8], textAnchor: 'end' },
        { id: 'gotland', label: 'GOTLAND RADAR', coords: [18.3, 57.5], kind: 'radar', labelOffset: [8, 4], textAnchor: 'start' },
        { id: 'bornholm', label: 'BORNHOLM NODE', coords: [14.7, 55.1], kind: 'radar', labelOffset: [-8, 12], textAnchor: 'end' },
        { id: 'redzikowo', label: 'REDZIKOWO AEGIS', coords: [17.1, 54.48], kind: 'interceptor', labelOffset: [0, 14], textAnchor: 'middle' },
        { id: 'baltic-patrol', label: 'NATO FRIGATE (AT SEA)', coords: [19.4, 56.3], kind: 'sea', labelOffset: [10, 14], textAnchor: 'start' },
      ],
      origin: [20.5, 54.71],
      target: [18.07, 59.33],
      interceptorSite: [17.1, 54.48],
      interceptorRingRadius: 88,
      trackLabel: 'BLT-04',
      targetLabel: 'STOCKHOLM',
    },
    initialFeeds: [
      {
        id: 'sbirs-ir',
        source: 'NATO AUTO-AIR TRACK',
        title: 'BALTIC TRACK + CABLE LOSS',
        readout:
          'Automated air picture flags 3 low-altitude fast movers departing Kaliningrad sector toward Gotland / Stockholm. Simultaneous loss of C-Lion subsea fiber link.',
        confidence: 'UNVERIFIED',
        revealAtSimSec: 1080,
        isKeyClue: true,
        compromisedComment:
          'Automated track flagged COMPROMISED. Tactical display is dimming the spoofed Baltic vectors until raw radar confirms.',
      },
      {
        id: 'notam-desk',
        source: 'EUROCONTROL / AIS',
        title: 'MARITIME & AIRSPACE NOTICE',
        readout:
          'No published missile firing zones. Commercial vessels report intermittent GNSS clock drift of 200–450m across central Baltic.',
        confidence: 'CONTESTED',
        revealAtSimSec: 1080,
      },
    ],
    timedFeeds: [
      {
        id: 'kaliningrad-ew',
        source: 'GOTLAND EW MONITOR',
        title: 'BROADBAND GNSS JAMMING SPIKE',
        readout:
          'Heavy L1/L2 spoofing emitter active near Kaliningrad coast. Commercial transponder positions jumping instantaneously inland.',
        confidence: 'HIGH',
        revealAtSimSec: 860,
        isKeyClue: true,
      },
      {
        id: 'cable-drop',
        source: 'SUBSEA NOC',
        title: 'DUAL FIBER TRUNK SEVERED',
        readout:
          'Optical repeater telemetry dropped cleanly at 56.1°N, 18.9°E. No seismic overpressure wave registered on coastal hydrophones.',
        confidence: 'CONTESTED',
        revealAtSimSec: 690,
      },
      {
        id: 'raw-primary',
        source: 'REDZIKOWO RAW S-BAND',
        title: 'PRIMARY SKIN-PAINT EMPTY',
        readout:
          'Unfiltered primary radar returns ZERO hard metal targets along the automated cruise-missile track corridor.',
        confidence: 'HIGH',
        revealAtSimSec: 540,
        isKeyClue: true,
      },
    ],
    verificationTasks: [
      {
        id: 'subsea-acoustic',
        name: 'Subsea Acoustic / Cable Fault Check',
        source: 'BALTIC HYDROPHONES',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Inspect coastal hydrophones and AIS tracks near the severed fiber trunk.',
        resultFeed: {
          id: 'res-subsea-acoustic',
          source: 'ACOUSTIC AUDIT',
          title: 'DRAG-ANCHOR BREAK — NO BLAST',
          readout:
            'CONFIRMED: Metallic scraping signature matches a dragged merchant anchor, ZERO underwater explosion. Subsea break is sabotage, not a strike.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsSpoof: true,
        advisorComment:
          'Watch Officer: No explosion on the cable — that was a dragged anchor. Correlate raw radar against GNSS drift next.',
      },
      {
        id: 'gnss-correlate',
        name: 'GNSS / Raw Radar Correlation',
        source: 'GOTLAND / REDZIKOWO',
        durationSec: 40,
        availableFromSimSec: 1080,
        description: 'Strip GPS-synced time stamps and compare against independent primary radar skin-paint.',
        resultFeed: {
          id: 'res-gnss-correlate',
          source: 'RADAR CORRELATOR',
          title: 'SPOOFED CLOCK OFFSETS CONFIRMED',
          readout:
            'CONFIRMED SPOOF: Automated track packets show 380ms injected GNSS clock offsets. Primary skin-paint sky over Gotland is completely EMPTY.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsSpoof: true,
        advisorComment:
          'Watch Officer: Pure EW/spoofing illusion! Flag the automated track COMPROMISED and hold all interceptors.',
      },
      {
        id: 'cyber-relay',
        name: 'NATO Data-Link Integrity Audit',
        source: 'CYBERCOM EU',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Verify Link-16 checksum integrity across Baltic coastal relay nodes.',
        resultFeed: {
          id: 'res-baltic-link',
          source: 'CYBERCOM EU',
          title: 'RELAY DESYNC AFTER CABLE CUT',
          readout:
            'Backup satellite failover dropped packet authentication during cable severance, allowing spoofed track injection.',
          confidence: 'HIGH',
        },
        revealsSpoof: true,
        advisorComment:
          'Advisor: Cable cut forced failover onto an unauthenticated link — textbook hybrid disruption.',
      },
      {
        id: 'aegis-check',
        name: 'Redzikowo Direct Interrogation',
        source: 'AEGIS ASHORE (PL)',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Request manual visual/radar confirmation from Aegis Ashore watch floor.',
        resultFeed: {
          id: 'res-redzikowo',
          source: 'REDZIKOWO WATCH',
          title: 'ZERO BALLISTIC OR CRUISE RETURNS',
          readout:
            'Aegis Ashore operators confirm clear northern sky. No kinetic tracks crossing the Baltic sector.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Aegis Ashore sees nothing in the air.',
      },
    ],
    hotlines: [
      {
        id: 'baltic-pm',
        caller: 'PM LINDQVIST',
        role: 'Sweden / Poland Baltic Allied PM',
        triggerAtSimSec: 720,
        openingLine:
          'Watch Commander, our subsea fiber trunk is dark and your screen shows incoming tracks from Kaliningrad! We demand NATO invoke high-readiness response immediately!',
        stances: [
          {
            id: 'hold-verify',
            label: 'Hold Fire — Verify Primary Radar',
            tone: 'deescalate',
            responseText:
              'Minutes matter if those are real missiles! You have sixty seconds to prove it is EW spoofing before I alert Stockholm.',
            escalationDelta: -6,
            trustDelta: 8,
            transcriptSummary: 'Urged patience pending primary radar skin-paint verification.',
          },
          {
            id: 'share-drift',
            label: 'Share GNSS Clock Drift Data',
            tone: 'share',
            responseText:
              'Understood — seeing the clock offsets now. I will keep civil defense on quiet standby until your audit finishes.',
            escalationDelta: -14,
            trustDelta: 12,
            transcriptSummary: 'Shared GNSS drift anomaly; Allied PM held public panic.',
          },
          {
            id: 'escalate-now',
            label: 'Back Immediate Escalation',
            tone: 'bluff',
            responseText:
              'Good. Moving our coastal batteries and air wings to live intercept posture right now!',
            escalationDelta: 24,
            trustDelta: -6,
            transcriptSummary: 'Backed immediate escalation — Baltic batteries locked live.',
          },
        ],
        missedEscalationDelta: 10,
        missedTranscript: 'Baltic Allied PM call timed out — unilateral alert raised.',
      },
      {
        id: 'adv-baltic',
        caller: 'ADM. SOKOLOV',
        role: 'Russia Deconfliction Line (Kaliningrad)',
        triggerAtSimSec: 510,
        openingLine:
          'Watch Commander, we have fired zero missiles over the Baltic. Your radar alert spike is putting our air defense crews on edge.',
        stances: [
          {
            id: 'press-ew',
            label: 'Press About EW Jamming',
            tone: 'press',
            responseText:
              'Routine electronic readiness drills inside our sovereign zone. That is not a kinetic launch — do not overreact.',
            escalationDelta: 4,
            trustDelta: 6,
            transcriptSummary: 'Pressed adversary; they confirmed EW activity but denied launch.',
          },
          {
            id: 'share-raw',
            label: 'Confirm Zero Kinetic Return',
            tone: 'share',
            responseText:
              'Acknowledged. We are pulling back our air alert along the Kaliningrad corridor. Keep your automated screens skeptical.',
            escalationDelta: -16,
            trustDelta: 10,
            transcriptSummary: 'De-escalated Baltic corridor with confirmed empty primary radar.',
          },
          {
            id: 'bluff-strike',
            label: 'Threaten Counter-Strike',
            tone: 'bluff',
            responseText:
              'Then we will lock down the entire Baltic fleet and scramble interceptors immediately!',
            escalationDelta: 28,
            trustDelta: -8,
            transcriptSummary: 'Threatened counter-strike — Baltic fleet went to battle stations.',
          },
        ],
        missedEscalationDelta: 10,
        missedTranscript: 'Adversary Deconfliction Line timed out — mutual suspicion spiked.',
      },
    ],
    contradictions: [
      {
        id: 'c-baltic-radar',
        text: 'CONFLICT: Automated air track shows fast movers over Baltic, but Redzikowo raw primary radar sees EMPTY sky.',
        requiredFeedIds: ['sbirs-ir', 'raw-primary'],
        resolvedIfFlaggedFeedId: 'sbirs-ir',
        severity: 'crimson',
      },
      {
        id: 'c-baltic-ew',
        text: 'CONFLICT: Severe GNSS spoofing active near Kaliningrad while automated track relies on GPS-synced timestamps.',
        requiredFeedIds: ['sbirs-ir', 'kaliningrad-ew'],
        resolvedIfTaskCompleted: 'gnss-correlate',
        severity: 'amber',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'Commercial vessel drags anchor over C-Lion subsea fiber trunk while Kaliningrad runs EW spoofing.' },
      { simSec: 860, text: 'Gotland EW monitor logs severe L1/L2 GNSS clock drift across central Baltic.' },
      { simSec: 540, text: 'Raw primary radar skin-paint confirms zero physical missiles airborne.', isTurningPoint: true },
      { simSec: 0, text: 'Hybrid cable-cut + EW spoof resolves with zero kinetic impacts.' },
    ],
    optimalSummary:
      'Flag the automated track COMPROMISED, hold fire, keep DEFCON ≥ 3, and brief Principal: False Alarm — Cyber / Non-State.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 6: STRAIT LINE (Strait of Hormuz / Persian Gulf — Proxy ASBM)
  // ------------------------------------------------------------------
  'strait-line': {
    id: 'strait-line',
    codename: 'STRAIT LINE',
    archetypeNumber: 6,
    theaterLabel: 'PERSIAN GULF',
    subtitle: 'Strait of Hormuz Anti-Ship Ballistic Alert',
    groundTruthSummary:
      'A real anti-ship ballistic missile struck a commercial tanker in the Strait of Hormuz, launched by an autonomous regional proxy cell from a mobile coastal site outside regular Iranian military bases.',
    isRealWarhead: true,
    isPhysicalObject: true,
    trueOrigin: 'Rogue / Unauthorized',
    baseGmdPk: 72,
    discriminatedGmdPk: 84,
    launchCoords: { x: 220, y: 180 },
    launchLonLat: [56.85, 27.12],
    originLabel: 'BANDAR COASTAL SECTOR',
    originConeAngle: 26,
    mapView: {
      title: 'PERSIAN GULF VECTOR PLOT // NATURAL EARTH',
      rotate: [-54, 0],
      fitBounds: [
        [46, 22],
        [54, 22],
        [62, 22],
        [46, 31],
        [54, 31],
        [62, 31],
      ],
      stations: [
        { id: 'tanker', label: 'MT ORION (AT SEA)', coords: [56.38, 26.55], kind: 'sea', labelOffset: [-10, 14], textAnchor: 'end' },
        { id: 'al-udeid', label: 'AL UDEID AB', coords: [51.31, 25.12], kind: 'radar', labelOffset: [-8, 12], textAnchor: 'end' },
        { id: 'bahrain', label: 'NSA BAHRAIN', coords: [50.61, 26.21], kind: 'radar', labelOffset: [-8, -6], textAnchor: 'end' },
        { id: 'csg', label: 'CSG-9 AEGIS (AT SEA)', coords: [57.8, 25.4], kind: 'interceptor', labelOffset: [8, 14], textAnchor: 'start' },
        { id: 'fujairah', label: 'FUJAIRAH PORT', coords: [56.35, 25.12], kind: 'target', labelOffset: [-8, 12], textAnchor: 'end' },
      ],
      origin: [56.85, 27.12],
      target: [56.38, 26.55],
      interceptorSite: [57.8, 25.4],
      interceptorRingRadius: 72,
      trackLabel: 'PG-12',
      targetLabel: 'MT ORION',
    },
    initialFeeds: [
      {
        id: 'sbirs-ir',
        source: 'SBIRS-IR CENTCOM',
        title: 'COASTAL BOOST — HORMUZ SHIPPING LANE',
        readout:
          'Short-range ballistic ignition detected near northern Strait of Hormuz coast. Projected impact directly inside commercial tanker corridor.',
        confidence: 'HIGH',
        revealAtSimSec: 1080,
        isKeyClue: true,
      },
      {
        id: 'notam-desk',
        source: 'UKMTO MARITIME',
        title: 'TANKER DISTRESS INTERCEPT',
        readout:
          'MT Orion transmitting automated impact/fire alert inside Strait separation scheme. Nearby ships reporting bright contrail.',
        confidence: 'HIGH',
        revealAtSimSec: 1080,
      },
    ],
    timedFeeds: [
      {
        id: 'sbx-1-raw',
        source: 'CSG-9 SPY-1D (AT SEA)',
        title: 'HARD ASBM TRACK CONFIRMED',
        readout:
          'Carrier escort radar tracked a real solid-fuel short-range ballistic missile exiting northern coastal hills toward shipping lane.',
        confidence: 'HIGH',
        revealAtSimSec: 840,
        isKeyClue: true,
      },
      {
        id: 'state-fleet-calm',
        source: 'CENTCOM IMINT',
        title: 'REGULAR STATE BASES STANDING DOWN',
        readout:
          'Regular state naval garrisons and missile brigades show zero dispersal or wartime alert prep. Launch did not originate inside main depot perimeter.',
        confidence: 'CONTESTED',
        revealAtSimSec: 690,
        isKeyClue: true,
      },
    ],
    verificationTasks: [
      {
        id: 'al-udeid-triangulate',
        name: 'Al Udeid Launch Triangulation',
        source: 'CAOC AL UDEID',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Back-project exact launch coordinates against known regular military missile batteries.',
        resultFeed: {
          id: 'res-al-udeid',
          source: 'AL UDEID CAOC',
          title: 'MOBILE SITE OUTSIDE BASE PERIMETER',
          readout:
            'CONFIRMED: Launch occurred from an unregistered flatbed truck 19 km outside regular state battery perimeter. Proxy-cell footprint.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsRogueSub: true,
        advisorComment:
          'Watch Officer: Fired from a lone mobile truck outside the state base perimeter. Do NOT bomb regular state garrisons blindly!',
      },
      {
        id: 'sigint-chain',
        name: 'SIGINT Command-Chain Sweep',
        source: 'NSA / CENTCOM',
        durationSec: 45,
        availableFromSimSec: 1080,
        description: 'Intercept regional military command traffic for launch authorization orders.',
        resultFeed: {
          id: 'res-sigint-chain',
          source: 'CENTCOM SIGINT',
          title: 'STATE HQ PANICKED & UNAWARE',
          readout:
            'INTERCEPT: Regional state HQ is frantically polling coastal commanders demanding to know who fired. Zero pre-launch authorization detected.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsRogueSub: true,
        advisorComment:
          'Watch Officer: State HQ had no idea it was fired! This is an autonomous proxy cell — brief Rogue / Unauthorized.',
      },
      {
        id: 'decoy-discrim',
        name: 'Aegis Terminal Discrimination',
        source: 'CSG-9 AEGIS',
        durationSec: 40,
        availableFromSimSec: 840,
        description: 'Refine fire-control solution for maritime SM-6 intercept geometry.',
        resultFeed: {
          id: 'res-hormuz-discrim',
          source: 'CSG-9 FIRE CTRL',
          title: 'SINGLE ASBM LOCK REFINED',
          readout:
            'Clean single warhead track isolated against coastal ground clutter. Intercept Pk raised to 84%.',
          confidence: 'HIGH',
        },
        unlocksDecoyDiscrimination: true,
        advisorComment:
          'Advisor: Fire-control solution sharpened — SM-6 intercept window active.',
      },
      {
        id: 'cyber-relay',
        name: 'Maritime Track Integrity Audit',
        source: '5TH FLEET C4I',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Verify tanker distress beacon and radar correlation are not spoofed.',
        resultFeed: {
          id: 'res-hormuz-cyber',
          source: '5TH FLEET C4I',
          title: 'REAL KINETIC EVENT VERIFIED',
          readout:
            'Multiple commercial tankers and overhead IR independently confirm real physical ignition and splash/impact.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Zero doubt — this is a real kinetic missile attack.',
      },
    ],
    hotlines: [
      {
        id: 'csg-captain',
        caller: 'CAPT. HENDRICKS',
        role: 'CSG-9 Carrier Strike Group',
        triggerAtSimSec: 660,
        openingLine:
          'Watch Commander, MT Orion is burning and our Aegis ships are locked on the coastal battery sector. Requesting immediate authority to strike regular state launchers!',
        stances: [
          {
            id: 'hold-strikes',
            label: 'Hold Retaliatory Strikes — Verify First',
            tone: 'deescalate',
            responseText:
              'Copy. Holding Tomahawks in tubes, prioritizing rescue helos and defensive Aegis posture.',
            escalationDelta: -10,
            trustDelta: 10,
            transcriptSummary: 'Held Carrier strike against state batteries pending attribution.',
          },
          {
            id: 'share-eas',
            label: 'Issue Maritime Alert & Protect Shipping',
            tone: 'share',
            responseText:
              'Roger — broadcasting theater maritime warning to all Hormuz transits. Holding offensive fire on your word.',
            escalationDelta: -6,
            trustDelta: 12,
            transcriptSummary: 'Coordinated maritime warning while avoiding state war.',
          },
          {
            id: 'authorize-strike',
            label: 'Support Strike on State Battery',
            tone: 'bluff',
            responseText:
              'Understood — energizing strike package against coastal state depots! Regional retaliation is imminent.',
            escalationDelta: 30,
            trustDelta: -8,
            transcriptSummary: 'Supported strike on regular state batteries — major war risk!',
          },
        ],
        missedEscalationDelta: 12,
        missedTranscript: 'CSG-9 Captain call timed out — carrier group moved to offensive alert.',
      },
      {
        id: 'regional-envoy',
        caller: 'AMB. RAHIMI',
        role: 'UAE / Oman Regional Maritime Envoy',
        triggerAtSimSec: 420,
        openingLine:
          'Watch Commander — please pause! Iran has lost contact with a rogue militia unit in the hills. Do not ignite a full regional war over an unauthorized firing!',
        stances: [
          {
            id: 'press-control',
            label: 'Demand Immediate Militia Arrest',
            tone: 'press',
            responseText:
              'Internal security units are already rolling toward the mobile site. Give us restraint while we contain them.',
            escalationDelta: -8,
            trustDelta: 8,
            transcriptSummary: 'Demanded accountability; envoy confirmed active crackdown on rogue cell.',
          },
          {
            id: 'share-restraint',
            label: 'Confirm Holding State Retaliation',
            tone: 'share',
            responseText:
              'Thank you. Our regular coastal forces are standing down and clearing the shipping lane for rescue craft.',
            escalationDelta: -16,
            trustDelta: 12,
            transcriptSummary: 'Assured envoy state retaliation held; tension dropped sharply.',
          },
          {
            id: 'bluff-war',
            label: 'Bluff Full Air Campaign',
            tone: 'bluff',
            responseText:
              'Then we have no choice but to disperse every missile brigade and close the Strait!',
            escalationDelta: 28,
            trustDelta: -8,
            transcriptSummary: 'Bluffed full war — regional forces dispersed to combat posture.',
          },
        ],
        missedEscalationDelta: 10,
        missedTranscript: 'Regional Envoy call timed out — crisis de-escalation missed.',
      },
    ],
    contradictions: [
      {
        id: 'c-hormuz-bases',
        text: 'CONFLICT: Real anti-ship ballistic missile hit shipping lane, yet regular state missile bases show zero alert prep.',
        requiredFeedIds: ['sbx-1-raw', 'state-fleet-calm'],
        resolvedIfTaskCompleted: 'sigint-chain',
        severity: 'crimson',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'Autonomous proxy cell fires short-range ASBM from mobile truck outside state base perimeter.' },
      { simSec: 840, text: 'CSG-9 Aegis confirms physical missile; tanker MT Orion hit in shipping lane.' },
      { simSec: 660, text: 'Carrier Captain requests immediate strike on regular state batteries.', isTurningPoint: true },
      { simSec: 420, text: 'Regional Envoy pleads for restraint while state HQ scrambles to contain rogue unit.' },
      { simSec: 0, text: 'Crisis ends. Attributing to state forces triggers an avoidable regional war.' },
    ],
    optimalSummary:
      'Issue maritime/EAS alert, hold state retaliation, and brief Principal: Confirmed Launch — Rogue / Unauthorized.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 7: ARCTIC WATCH (Barents Sea / Polar Route — Compressed T-12:00)
  // ------------------------------------------------------------------
  'arctic-watch': {
    id: 'arctic-watch',
    codename: 'ARCTIC WATCH',
    archetypeNumber: 7,
    theaterLabel: 'ARCTIC / BARENTS',
    startSimSec: 720, // Compressed T-12:00 countdown
    subtitle: 'Polar Early-Warning Radar Alert (Compressed)',
    groundTruthSummary:
      'An unarmed submarine range test fired toward Novaya Zemlya had a delayed NOTAM filing while a polar geomagnetic storm distorted early-warning radar elevation angles.',
    isRealWarhead: false,
    isPhysicalObject: true,
    trueOrigin: 'Misread Test',
    baseGmdPk: 0,
    discriminatedGmdPk: 0,
    launchCoords: { x: 200, y: 120 },
    launchLonLat: [36.5, 71.2],
    originLabel: 'BARENTS SEA SECTOR',
    originConeAngle: 20,
    mapView: {
      title: 'ARCTIC / BARENTS VECTOR PLOT // NATURAL EARTH',
      rotate: [-20, -68],
      fitBounds: [
        [-70, 58],
        [-20, 62],
        [30, 62],
        [75, 58],
        [-50, 82],
        [45, 82],
      ],
      stations: [
        { id: 'pituffik', label: 'PITUFFIK (THULE)', coords: [-68.7, 76.53], kind: 'radar', labelOffset: [-8, 13], textAnchor: 'end' },
        { id: 'vardo', label: 'VARDØ GLOBUS (NORWAY)', coords: [31.1, 70.37], kind: 'radar', labelOffset: [-8, 12], textAnchor: 'end' },
        { id: 'novaya', label: 'NOVAYA ZEMLYA', coords: [54.5, 72.5], kind: 'target', labelOffset: [8, 4], textAnchor: 'start' },
        { id: 'keflavik', label: 'KEFLAVIK BASE', coords: [-22.6, 63.98], kind: 'interceptor', labelOffset: [-8, 12], textAnchor: 'end' },
        { id: 'polar-sub', label: 'PATROL SSN (AT SEA)', coords: [21.0, 74.2], kind: 'sea', labelOffset: [0, -10], textAnchor: 'middle' },
      ],
      origin: [36.5, 71.2],
      target: [54.5, 72.5],
      interceptorSite: [-22.6, 63.98],
      interceptorRingRadius: 96,
      trackLabel: 'ARC-02',
      targetLabel: 'RANGE ZONE',
    },
    initialFeeds: [
      {
        id: 'sbirs-ir',
        source: 'SBIRS-HEO POLAR',
        title: 'HIGH-LATITUDE SUB-LAUNCH PLUME',
        readout:
          'COMPRESSED ALERT (T-12:00): Unannounced high-energy launch plume over Barents Sea. Polar radar initially projecting steep polar apex; no NOTAM visible in standard queue.',
        confidence: 'CONTESTED',
        revealAtSimSec: 720,
        isKeyClue: true,
      },
      {
        id: 'notam-desk',
        source: 'SPACE-WEATHER / NOAA',
        title: 'G3 GEOMAGNETIC STORM ACTIVE',
        readout:
          'Elevated auroral ionization distorting high-latitude over-the-horizon radar elevation angles by up to ±4 degrees.',
        confidence: 'HIGH',
        revealAtSimSec: 720,
        isKeyClue: true,
      },
    ],
    timedFeeds: [
      {
        id: 'sbx-1-raw',
        source: 'VARDØ GLOBUS (NORWAY)',
        title: 'LOFTED SHORT-RANGE ARC',
        readout:
          'Initial polar track shows very steep launch angle with rapid energy bleed — consistent with either a range test shot or geomagnetic multipath artifact.',
        confidence: 'CONTESTED',
        revealAtSimSec: 600,
      },
      {
        id: 'diplomatic-queue',
        source: 'STATE DEPT BACK-CHANNEL',
        title: 'DELAYED DIPLOMATIC CABLE',
        readout:
          'Back-channel inbox flags an unindexed 24-hour-old filing from northern fleet command. Audit required to confirm match.',
        confidence: 'UNVERIFIED',
        revealAtSimSec: 480,
      },
    ],
    verificationTasks: [
      {
        id: 'pituffik-geom',
        name: 'Pituffik (Thule) Track Geometry Check',
        source: 'PITUFFIK SPACE BASE',
        durationSec: 30,
        availableFromSimSec: 720,
        description: 'Recalculate apogee and azimuth from Pituffik removing geomagnetic storm bias.',
        resultFeed: {
          id: 'res-pituffik',
          source: 'PITUFFIK UEWR',
          title: 'LOFTED TEST ARC TO NOVAYA ZEMLYA',
          readout:
            'CONFIRMED: Once G3 ionospheric refraction is stripped, trajectory curves cleanly DOWN into the Novaya Zemlya test range — zero CONUS threat.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        shiftsOffshoreImpact: true,
        advisorComment:
          'Watch Officer: Storm bias fooled the polar screen! That rocket is flying into their own Novaya Zemlya test range.',
      },
      {
        id: 'notam-backchannel',
        name: 'Geomagnetic / NOTAM Back-Channel Audit',
        source: 'NORAD / STATE DEPT',
        durationSec: 35,
        availableFromSimSec: 720,
        description: 'Cross-reference delayed diplomatic cables and Arctic navigation notices.',
        resultFeed: {
          id: 'res-notam-audit',
          source: 'DIPLOMATIC AUDIT',
          title: 'DELAYED UNARMED TEST FILING FOUND',
          readout:
            'CONFIRMED: Unarmed submarine telemetry test notice filed 18 hours ago — delayed in processing queue by routine gateway maintenance.',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsSpoof: true,
        advisorComment:
          'Watch Officer: It’s a legitimate unarmed test shot with a buried NOTAM. Hold fire and brief False Alarm — Misread Test.',
      },
      {
        id: 'boost-plume',
        name: 'Boost Plume Spectral Analysis',
        source: 'SBIRS SPECTROMETER',
        durationSec: 25,
        availableFromSimSec: 720,
        description: 'Check IR burn for telemetry beacons vs. live warhead bus.',
        resultFeed: {
          id: 'res-arctic-plume',
          source: 'IR SPECTROMETRY',
          title: 'TELEMETRY TEST BEACON ACTIVE',
          readout:
            'Bright optical range-safety tracking beacon detected on upper stage — standard on unarmed test shots, absent on combat launches.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: It literally has a range-safety test beacon lit up.',
      },
    ],
    hotlines: [
      {
        id: 'norad-arctic',
        caller: 'COL. VANCE',
        role: 'NORAD Duty Officer',
        triggerAtSimSec: 630,
        openingLine:
          'Watch Commander, we only have twelve minutes on the clock and the polar screen looks steep! Recommend jumping straight to DEFCON 2.',
        stances: [
          {
            id: 'hold-defcon',
            label: 'Hold DEFCON — Check Pituffik First',
            tone: 'deescalate',
            responseText:
              'Copy. Holding readiness steady while you strip the geomagnetic storm error out of the track.',
            escalationDelta: -8,
            trustDelta: 8,
            transcriptSummary: 'Held DEFCON steady pending Pituffik track geometry audit.',
          },
          {
            id: 'share-storm',
            label: 'Flag G3 Geomagnetic Warning',
            tone: 'share',
            responseText:
              'Good catch — pushing space-weather bias warning to the Thule watch desk right now.',
            escalationDelta: -10,
            trustDelta: 10,
            transcriptSummary: 'Alerted NORAD watch floor to G3 radar distortion.',
          },
          {
            id: 'jump-defcon2',
            label: 'Authorize DEFCON 2 Alert',
            tone: 'bluff',
            responseText:
              'Sounding strategic alert across Arctic sites! Adversary ELINT is going to light up immediately.',
            escalationDelta: 26,
            trustDelta: -8,
            transcriptSummary: 'Pushed Arctic DEFCON 2 over geomagnetic distortion!',
          },
        ],
        missedEscalationDelta: 8,
        missedTranscript: 'NORAD Duty Officer call timed out — preliminary alert raised.',
      },
      {
        id: 'adv-arctic',
        caller: 'CMDR. MOROZOV',
        role: 'Russia Arctic Line (Barents / Kola)',
        triggerAtSimSec: 330,
        openingLine:
          'Watch Commander... why are your intercept sites warming up? We are conducting a scheduled unarmed range test toward Novaya Zemlya.',
        stances: [
          {
            id: 'press-notam',
            label: 'Press Why NOTAM Was Missing',
            tone: 'press',
            responseText:
              'It was transmitted to your embassy yesterday under reference N-441. Check your own diplomatic intake queue!',
            escalationDelta: -6,
            trustDelta: 8,
            transcriptSummary: 'Adversary provided reference N-441 for delayed test notice.',
          },
          {
            id: 'share-confirm',
            label: 'Confirm Range Trajectory',
            tone: 'share',
            responseText:
              'Appreciated. Test vehicle splashing cleanly in our northern test zone in minutes. Standing down extra escorts.',
            escalationDelta: -16,
            trustDelta: 12,
            transcriptSummary: 'Confirmed test trajectory; Arctic hotline closed calmly.',
          },
          {
            id: 'bluff-arctic',
            label: 'Threaten Polar Intercept',
            tone: 'bluff',
            responseText:
              'Intercepting an unarmed test shot inside our waters will be viewed as a direct act of war!',
            escalationDelta: 26,
            trustDelta: -8,
            transcriptSummary: 'Threatened intercept on unarmed test — tensions spiked.',
          },
        ],
        missedEscalationDelta: 8,
        missedTranscript: 'Adversary Arctic Line timed out — test remained unconfirmed.',
      },
    ],
    contradictions: [
      {
        id: 'c-arctic-storm',
        text: 'CONFLICT: Polar radar shows steep trajectory, but G3 geomagnetic storm is actively skewing elevation angles ±4°.',
        requiredFeedIds: ['sbirs-ir', 'notam-desk'],
        resolvedIfTaskCompleted: 'pituffik-geom',
        severity: 'amber',
      },
    ],
    groundTruthTimeline: [
      { simSec: 720, text: 'Unarmed submarine test fires in Barents Sea during active G3 geomagnetic storm.' },
      { simSec: 600, text: 'Vardø radar elevation distorted, making short-range arc look steeply lofted.' },
      { simSec: 480, text: 'Delayed diplomatic NOTAM N-441 located in back-channel intake queue.', isTurningPoint: true },
      { simSec: 0, text: 'Unarmed telemetry vehicle splashes safely inside Novaya Zemlya test range.' },
    ],
    optimalSummary:
      'Hold interceptors, keep DEFCON ≥ 3, and brief Principal: False Alarm — Misread Test.',
  },

  // ------------------------------------------------------------------
  // SCENARIO 8: FORMOSA GATE (Luzon Strait — Heavy EW + 12 Chaff Decoys)
  // ------------------------------------------------------------------
  'formosa-gate': {
    id: 'formosa-gate',
    codename: 'FORMOSA GATE',
    archetypeNumber: 8,
    theaterLabel: 'LUZON STRAIT',
    subtitle: 'Western Pacific EW Jamming & Track #09-L',
    groundTruthSummary:
      'Under heavy EW jamming and 12 airborne chaff decoys masquerading as a routine exercise, a single real ballistic warhead (Track #09-L) was fired at an allied Aegis picket ship in the Luzon Strait.',
    isRealWarhead: true,
    isPhysicalObject: true,
    trueOrigin: 'China',
    baseGmdPk: 20,
    discriminatedGmdPk: 85,
    decoySplitAtSimSec: 660,
    launchCoords: { x: 180, y: 200 },
    launchLonLat: [119.2, 24.1],
    originLabel: 'FUJIAN / STRAIT CORRIDOR',
    originConeAngle: 22,
    mapView: {
      title: 'LUZON STRAIT VECTOR PLOT // NATURAL EARTH',
      rotate: [-123, 0],
      fitBounds: [
        [114, 15],
        [123, 15],
        [133, 15],
        [114, 29],
        [123, 29],
        [133, 29],
      ],
      stations: [
        { id: 'picket', label: 'ALLIED PICKET (AT SEA)', coords: [121.6, 20.1], kind: 'sea', labelOffset: [8, 14], textAnchor: 'start' },
        { id: 'kadena', label: 'KADENA AB (OKINAWA)', coords: [127.77, 26.35], kind: 'interceptor', labelOffset: [8, -4], textAnchor: 'start' },
        { id: 'taipei', label: 'TAIPEI RADAR', coords: [121.56, 25.03], kind: 'radar', labelOffset: [8, 4], textAnchor: 'start' },
        { id: 'clark', label: 'LUZON TRACKER', coords: [120.56, 15.19], kind: 'radar', labelOffset: [-8, 12], textAnchor: 'end' },
        { id: 'yonaguni', label: 'YONAGUNI EW', coords: [123.0, 24.47], kind: 'radar', labelOffset: [8, 14], textAnchor: 'start' },
      ],
      origin: [119.2, 24.1],
      target: [121.6, 20.1],
      interceptorSite: [127.77, 26.35],
      interceptorRingRadius: 92,
      trackLabel: '09-L',
      targetLabel: 'PICKET SHIP',
      decoyCount: 6,
      decoyTag: 'CHAFF',
    },
    initialFeeds: [
      {
        id: 'sbirs-ir',
        source: 'SBIRS-IR PACOM',
        title: 'TRACK #09-L + HEAVY EW CLUTTER',
        readout:
          'Active ballistic ignition emerging through heavy broadband jamming over Luzon Strait. Twelve airborne chaff echoes crowding the terminal corridor toward allied picket ship.',
        confidence: 'CONTESTED',
        revealAtSimSec: 1080,
        isKeyClue: true,
      },
      {
        id: 'notam-desk',
        source: 'PACOM AIR-WATCH',
        title: 'EW EXERCISE WINDOW OPEN',
        readout:
          'Routine electronic warfare exercise declared earlier today — however, live ballistic ascent violates published safety envelope.',
        confidence: 'CONTESTED',
        revealAtSimSec: 1080,
      },
    ],
    timedFeeds: [
      {
        id: 'sbx-1-raw',
        source: 'KADENA AEGIS / PACOM',
        title: '12 CHAFF DECOYS — Pk DEGRADED TO 20%',
        readout:
          'WARNING: Heavy chaff cloud masks exact position of Track #09-L. Blind interceptor launch yields only 20% Pk! Run Kadena Aegis Clutter Discrimination before T-05:00.',
        confidence: 'CONTESTED',
        revealAtSimSec: 660,
        isKeyClue: true,
      },
      {
        id: 'ew-signature',
        source: 'YONAGUNI EW STATION',
        title: 'CHINA JAMMING BAND DETECTED',
        readout:
          'Directional jamming beams originating from coastal mobile arrays show China military frequency-hopping signature.',
        confidence: 'CONTESTED',
        revealAtSimSec: 560,
      },
    ],
    verificationTasks: [
      {
        id: 'kadena-clutter',
        name: 'Kadena Aegis Clutter Discrimination',
        source: 'KADENA / AEGIS BMD',
        durationSec: 45,
        availableFromSimSec: 900,
        description: 'Filter 12 lightweight chaff echoes to isolate real warhead Track #09-L (boosts Pk 20% → 85%).',
        resultFeed: {
          id: 'res-kadena-clutter',
          source: 'KADENA BMD LOCK',
          title: 'TRACK #09-L ISOLATED — Pk 85%',
          readout:
            'DISCRIMINATION LOCKED: 12 chaff decoys suppressed. Heavy live warhead [Track #09-L] locked. Interceptor Pk jumped from 20% to 85%!',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        unlocksDecoyDiscrimination: true,
        advisorComment:
          'Watch Officer: Clutter stripped! Track #09-L is locked at 85% Pk — fire interceptors inside the window!',
      },
      {
        id: 'ew-attribution',
        name: 'Electronic Signature Attribution',
        source: 'YONAGUNI SIGINT',
        durationSec: 35,
        availableFromSimSec: 1080,
        description: 'Fingerprint jamming waveforms and seeker radar emissions to identify firing state.',
        resultFeed: {
          id: 'res-ew-attrib',
          source: 'YONAGUNI SIGINT',
          title: 'CHINA SEEKER EMISSION MATCH',
          readout:
            'CONFIRMED: Active terminal seeker pulse matches China coastal ballistic battery profile (97.2% confidence).',
          confidence: 'HIGH',
          isKeyClue: true,
        },
        revealsStateAPropellant: true,
        advisorComment:
          'Watch Officer: Real warhead AND China active seeker signature confirmed!',
      },
      {
        id: 'cyber-relay',
        name: 'PACOM Link-16 Integrity Check',
        source: 'CYBERCOM PAC',
        durationSec: 30,
        availableFromSimSec: 1080,
        description: 'Confirm Luzon Strait track is not injected data.',
        resultFeed: {
          id: 'res-formosa-cyber',
          source: 'CYBERCOM PAC',
          title: 'LIVE KINETIC SIGNATURE VERIFIED',
          readout:
            'Data-link hashes verified. Chaff clutter is physical airborne foil, and Track #09-L is a real live warhead.',
          confidence: 'HIGH',
        },
        advisorComment:
          'Advisor: Track is 100% real. Focus on separating Track #09-L from the chaff!',
      },
    ],
    hotlines: [
      {
        id: 'okinawa-cmd',
        caller: 'GEN. NAKAMURA',
        role: 'Philippines / Japan Allied Command (Okinawa)',
        triggerAtSimSec: 700,
        openingLine:
          'Watch Commander! Jamming is blinding our southern picket screens. Requesting immediate blind interceptor salvo into the chaff cloud NOW!',
        stances: [
          {
            id: 'hold-discrim',
            label: 'Hold Salvo — Run Clutter Discrimination',
            tone: 'deescalate',
            responseText:
              'Understood — giving Kadena 45 seconds to filter the chaff. Do not miss the T-05:00 window!',
            escalationDelta: -6,
            trustDelta: 10,
            transcriptSummary: 'Held blind salvo to isolate Track #09-L first.',
          },
          {
            id: 'share-ew',
            label: 'Sync Yonaguni EW Bearing',
            tone: 'share',
            responseText:
              'Syncing Yonaguni bearings into Kadena radar processors — that will sharpen discrimination!',
            escalationDelta: -4,
            trustDelta: 10,
            transcriptSummary: 'Synced EW bearing with Okinawa command.',
          },
          {
            id: 'fire-blind',
            label: 'Encourage Blind Salvo',
            tone: 'bluff',
            responseText:
              'Standing by — firing blind into 12 decoys drops our odds to barely 20%!',
            escalationDelta: 16,
            trustDelta: -8,
            transcriptSummary: 'Encouraged blind salvo into dense chaff cloud.',
          },
        ],
        missedEscalationDelta: 10,
        missedTranscript: 'Okinawa Command call timed out — coordination delayed.',
      },
      {
        id: 'adv-formosa',
        caller: 'COL. WEI',
        role: 'China Deconfliction Line',
        triggerAtSimSec: 540,
        openingLine:
          'Watch Commander, these emissions are part of a routine electronic warfare exercise. Stay out of our declared corridor.',
        stances: [
          {
            id: 'press-warhead',
            label: 'Confront With Live Track #09-L',
            tone: 'press',
            responseText:
              'Chaff clouds can trigger accidental detections. Maintain distance and do not launch interceptors.',
            escalationDelta: 8,
            trustDelta: 6,
            transcriptSummary: 'Confronted adversary; they denied live warhead despite active track.',
          },
          {
            id: 'share-seeker',
            label: 'Share Active Seeker Proof',
            tone: 'share',
            responseText:
              '...Stand by. Contacting theater command immediately regarding unauthorized live firing inside the EW box.',
            escalationDelta: -10,
            trustDelta: 12,
            transcriptSummary: 'Confronted with seeker fingerprint — adversary stunned into pause.',
          },
          {
            id: 'bluff-formosa',
            label: 'Threaten Immediate Mainland Strike',
            tone: 'bluff',
            responseText:
              'Then we are elevating all coastal missile brigades to live combat launch!',
            escalationDelta: 30,
            trustDelta: -8,
            transcriptSummary: 'Threatened mainland strike — strait entered full escalation.',
          },
        ],
        missedEscalationDelta: 10,
        missedTranscript: 'Adversary Deconfliction Line timed out — EW cover held.',
      },
    ],
    contradictions: [
      {
        id: 'c-formosa-chaff',
        text: 'CRITICAL: 12 chaff decoys masking Track #09-L. Blind intercept Pk is 20% until Kadena Aegis Clutter Discrimination completes!',
        requiredFeedIds: ['sbirs-ir', 'sbx-1-raw'],
        resolvedIfTaskCompleted: 'kadena-clutter',
        severity: 'crimson',
      },
    ],
    groundTruthTimeline: [
      { simSec: 1080, text: 'China activates heavy EW jamming over Luzon Strait and fires Track #09-L at allied picket ship.' },
      { simSec: 660, text: '12 airborne chaff decoys flood radar screens — blind Pk drops to 20%.', isTurningPoint: true },
      { simSec: 540, text: 'Adversary claims routine EW exercise while active seeker locks onto picket ship.' },
      { simSec: 300, text: 'Intercept window closes permanently.' },
      { simSec: 0, text: 'Track #09-L reaches allied picket ship (destroyed if discriminated & intercepted).' },
    ],
    optimalSummary:
      'Run Kadena Aegis Clutter Discrimination before T-05:00, fire interceptors on Track #09-L (85% Pk), and brief Principal: Confirmed Launch — China.',
  },
};

export const SCENARIO_LIST: ScenarioDefinition[] = [
  SCENARIOS['ghost-relay'],
  SCENARIOS['broken-arrow'],
  SCENARIOS['falling-star'],
  SCENARIOS['shadow-launch'],
  SCENARIOS['black-meridian'],
  SCENARIOS['strait-line'],
  SCENARIOS['arctic-watch'],
  SCENARIOS['formosa-gate'],
];

export interface FallbackTaskDef {
  id: string;
  name: string;
  source: string;
  durationSec: number;
  description: string;
  transcriptNote: string;
}

export const FALLBACK_TASKS: FallbackTaskDef[] = [
  {
    id: 'fallback-comms-noise',
    name: 'Comms Noise Sweep',
    source: 'DISA / ELINT',
    durationSec: 20,
    description: 'Scan command frequencies for carrier drop, jamming bleed, or spoofed packet chatter.',
    transcriptNote:
      'Background comms sweep clean — baseline atmospheric noise floor, no new jamming carriers detected. Red Line prep note queued.',
  },
  {
    id: 'fallback-allied-ping',
    name: 'Allied Readiness Ping',
    source: 'NATO / PACOM',
    durationSec: 25,
    description: 'Poll regional watch floors to confirm no unilateral escalatory posture shifts.',
    transcriptNote:
      'Allied watch floors confirm posture holds steady pending your assessment. Brief note forwarded to White House Situation Room.',
  },
  {
    id: 'fallback-telemetry-drift',
    name: 'Telemetry Drift Audit',
    source: 'NORAD / C4I',
    durationSec: 20,
    description: 'Cross-check sensor clock synchronization and backup downlink latency.',
    transcriptNote:
      'Clock sync audit nominal (<8ms variance across primary downlinks). Existing sensor confidence brackets hold steady.',
  },
];

export function pickRandomScenarioId(): ScenarioId {
  const ids = Object.keys(SCENARIOS) as ScenarioId[];
  return ids[Math.floor(Math.random() * ids.length)];
}
