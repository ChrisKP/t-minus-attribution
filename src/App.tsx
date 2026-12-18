import { useEffect, useReducer, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { RotateCw, X } from 'lucide-react';
import { AuditLog } from './components/AuditLog';
import { BriefPrincipalModal } from './components/BriefPrincipalModal';
import { CommsPanel } from './components/CommsPanel';
import { ContradictionStrip } from './components/ContradictionStrip';
import { OrdersStrip } from './components/OrdersStrip';
import { SensorDesk } from './components/SensorDesk';
import { StartScreen } from './components/StartScreen';
import { TacticalPlot } from './components/TacticalPlot';
import { TopBar } from './components/TopBar';
import { SCENARIOS } from './data/scenarios';
import { createInitialState, simReducer } from './engine/simReducer';
import { soundEngine } from './engine/soundEngine';
import { loadRunHistory, saveRunHistoryEntry } from './engine/storage';
import { RunHistoryEntry, ScenarioId, SpeedMultiplier } from './types/sim';

export function App() {
  const [state, dispatch] = useReducer(
    simReducer,
    undefined,
    () => createInitialState('ghost-relay', 1.5, false)
  );
  const [history, setHistory] = useState<RunHistoryEntry[]>(() => loadRunHistory());
  const [briefModalOpen, setBriefModalOpen] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [themeMode, setThemeMode] = useState<'ops' | 'red'>(() => {
    try {
      return localStorage.getItem('tminus_theme') === 'red' ? 'red' : 'ops';
    } catch {
      return 'ops';
    }
  });
  const rootRef = useRef<HTMLDivElement | null>(null);

  const toggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === 'ops' ? 'red' : 'ops';
      try {
        localStorage.setItem('tminus_theme', next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      if (r) {
        // Periodically check for updated GitHub Pages builds without interrupting play
        window.setInterval(() => r.update(), 60 * 60 * 1000);
      }
    },
  });

  // Safe touch guard fallback for iPadOS / standalone PWA pull-to-refresh
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    let startY = 0;

    const findScrollableAncestor = (el: HTMLElement | null): HTMLElement | null => {
      let cur = el;
      while (cur && cur !== root) {
        const style = window.getComputedStyle(cur);
        const overflowY = style.overflowY;
        if (
          (overflowY === 'auto' || overflowY === 'scroll') &&
          cur.scrollHeight > cur.clientHeight + 1
        ) {
          return cur;
        }
        cur = cur.parentElement;
      }
      return null;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        startY = e.touches[0].clientY;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      // Allow pinch-zoom / multi-touch gestures
      if (e.touches.length !== 1) return;

      const target = e.target as HTMLElement | null;
      if (!target) return;

      // Never interfere with form controls or modal dialogs
      if (
        target.closest('input, textarea, select, [role="dialog"]')
      ) {
        return;
      }

      const deltaY = e.touches[0].clientY - startY;
      if (deltaY <= 0) return; // Upward scroll is always fine

      const scrollable = findScrollableAncestor(target);
      if (scrollable && scrollable.scrollTop > 0) {
        return; // Allow normal downward scroll inside inner panel
      }

      // At top of shell/panel pulling down: block browser pull-to-refresh
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    root.addEventListener('touchstart', onTouchStart, { passive: true });
    root.addEventListener('touchmove', onTouchMove, { passive: false });
    return () => {
      root.removeEventListener('touchstart', onTouchStart);
      root.removeEventListener('touchmove', onTouchMove);
    };
  }, [state.screen]);

  const savedAuditRef = useRef<number | null>(null);
  const prevWholeSecRef = useRef<number>(state.lastTickWholeSec);
  const prevPhaseRef = useRef<number>(state.phase);
  const prevTaskCountRef = useRef<number>(state.completedTaskIds.length);
  const prevHotlineIdRef = useRef<string | null>(null);
  const prevGmdStatusRef = useRef<string>(state.gmdStatus);

  // Sync mute state to audio engine
  useEffect(() => {
    soundEngine.setMuted(state.muted);
  }, [state.muted]);

  // Fixed-delta simulation loop (freezes cleanly when paused with zero dt jump on resume)
  useEffect(() => {
    if (state.screen !== 'playing' || state.isPaused) return;

    let rafId = 0;
    let lastTime = performance.now();

    const frame = (now: number) => {
      const realDelta = Math.min(0.25, (now - lastTime) / 1000);
      lastTime = now;
      if (realDelta > 0) {
        dispatch({
          type: 'TICK',
          deltaSimSec: realDelta * state.speed,
          deltaRealSec: realDelta,
        });
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [state.screen, state.speed, state.isPaused]);

  // Keyboard shortcuts for pause (P) and time compression (1, 2, 3 -> 1x, 5x, 10x; Space toggles 1x/10x)
  useEffect(() => {
    if (state.screen !== 'playing') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (briefModalOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'p' || e.key === 'P') {
        dispatch({ type: 'TOGGLE_PAUSE' });
      } else if (e.key === '1') {
        dispatch({ type: 'SET_SPEED', speed: 1 });
      } else if (e.key === '2') {
        dispatch({ type: 'SET_SPEED', speed: 5 });
      } else if (e.key === '3') {
        dispatch({ type: 'SET_SPEED', speed: 10 });
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!state.isPaused) {
          dispatch({ type: 'SET_SPEED', speed: state.speed === 10 ? 1 : 10 });
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.screen, state.speed, state.isPaused, briefModalOpen]);

  // Procedural Web Audio event triggers
  useEffect(() => {
    if (state.screen !== 'playing' || state.isPaused) return;

    if (state.lastTickWholeSec !== prevWholeSecRef.current) {
      prevWholeSecRef.current = state.lastTickWholeSec;
      const shouldTick =
        state.speed >= 10
          ? state.lastTickWholeSec % 6 === 0
          : state.speed >= 5
          ? state.lastTickWholeSec % 3 === 0
          : state.speed >= 4
          ? state.lastTickWholeSec % 2 === 0
          : true;
      if (shouldTick) {
        soundEngine.playTick(state.phase, state.speed);
      }
    }

    if (state.phase !== prevPhaseRef.current) {
      prevPhaseRef.current = state.phase;
      soundEngine.playKlaxon();
    }

    if (state.completedTaskIds.length > prevTaskCountRef.current) {
      prevTaskCountRef.current = state.completedTaskIds.length;
      soundEngine.playTaskComplete();
    }

    const activeId = state.activeHotline?.def.id ?? null;
    if (activeId && activeId !== prevHotlineIdRef.current) {
      prevHotlineIdRef.current = activeId;
      soundEngine.playHotlineRing();
    } else if (!activeId) {
      prevHotlineIdRef.current = null;
    }
    if (
      state.gmdStatus !== prevGmdStatusRef.current &&
      (state.gmdStatus === 'IN_FLIGHT' || state.gmdStatus === 'HIT' || state.gmdStatus === 'MISS')
    ) {
      setIsShaking(true);
      window.setTimeout(() => setIsShaking(false), 260);
    }
    prevGmdStatusRef.current = state.gmdStatus;
  }, [
    state.screen,
    state.speed,
    state.isPaused,
    state.lastTickWholeSec,
    state.phase,
    state.completedTaskIds.length,
    state.activeHotline,
    state.gmdStatus,
  ]);

  // Save completed run to localStorage once per run
  useEffect(() => {
    if (state.screen === 'audit' && state.auditResult && savedAuditRef.current !== state.runSeed) {
      savedAuditRef.current = state.runSeed;
      setBriefModalOpen(false);
      const entry: RunHistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        scenarioId: state.auditResult.scenarioId,
        codename: state.auditResult.codename,
        archetypeNumber: SCENARIOS[state.auditResult.scenarioId].archetypeNumber,
        outcomeTitle: state.auditResult.outcomeTitle,
        grade: state.auditResult.grade,
        score: state.auditResult.score,
        survived: state.auditResult.survived,
        timestamp: Date.now(),
      };
      setHistory(saveRunHistoryEntry(entry));
    }
  }, [state.screen, state.auditResult, state.runSeed]);

  const handleStart = (speed: SpeedMultiplier, scenarioId?: ScenarioId) => {
    soundEngine.init();
    savedAuditRef.current = null;
    prevWholeSecRef.current = 1080;
    prevPhaseRef.current = 1;
    prevTaskCountRef.current = 0;
    prevHotlineIdRef.current = null;
    setBriefModalOpen(false);
    dispatch({
      type: 'START_RUN',
      speed,
      scenarioId,
      seed: Math.random(),
    });
  };

  const updatePill = needRefresh && (
    <div
      className="fixed bottom-4 right-4 z-[70] flex items-center gap-2 border border-cyan-400/80 bg-[#0D1520]/95 px-3 py-2 shadow-xl font-mono text-[11px] text-cyan-100"
      role="status"
      aria-live="polite"
    >
      <span>New version available</span>
      <button
        type="button"
        onClick={() => updateServiceWorker(true)}
        className="px-2 py-0.5 border border-cyan-400 bg-cyan-500/25 hover:bg-cyan-500/40 font-bold uppercase tracking-wider text-cyan-100 flex items-center gap-1 cursor-pointer"
      >
        <RotateCw className="w-3 h-3" />
        Reload
      </button>
      <button
        type="button"
        onClick={() => setNeedRefresh(false)}
        title="Dismiss"
        className="text-slate-400 hover:text-white cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  if (state.screen === 'start') {
    return (
      <div ref={rootRef} data-theme={themeMode} className="overscroll-none">
        <StartScreen
          history={history}
          defaultSpeed={state.speed}
          onStart={handleStart}
        />
        {updatePill}
      </div>
    );
  }

  if (state.screen === 'audit' && state.auditResult) {
    return (
      <div ref={rootRef} data-theme={themeMode} className="overscroll-none">
        <AuditLog
          result={state.auditResult}
          history={history}
          onPlayAgain={() => handleStart(state.speed)}
          onReturnToTitle={() => dispatch({ type: 'RETURN_TO_TITLE' })}
        />
        {updatePill}
      </div>
    );
  }

  const showCrimsonEdgePulse =
    state.phase >= 4 || state.activeHotline?.status === 'ringing';

  return (
    <div
      ref={rootRef}
      data-theme={themeMode}
      className={`h-[100dvh] overflow-hidden overscroll-none flex flex-col bg-[var(--bg-canvas)] text-slate-100 relative ${
        isShaking ? 'animate-micro-shake' : ''
      }`}
    >
      <div className="scanlines fixed inset-0 z-0" />
      {showCrimsonEdgePulse && (
        <div className="animate-edge-pulse-crimson pointer-events-none fixed inset-0 z-30" />
      )}

      <div className="relative z-10 flex flex-col flex-1 min-h-0">
        {/* Top Bar */}
        <TopBar
          state={state}
          themeMode={themeMode}
          onToggleTheme={toggleTheme}
          onToggleMute={() => dispatch({ type: 'TOGGLE_MUTE' })}
          onSetSpeed={(speed) => dispatch({ type: 'SET_SPEED', speed })}
          onTogglePause={() => dispatch({ type: 'TOGGLE_PAUSE' })}
          onReload={() => window.location.reload()}
        />

        {state.isPaused && (
          <div className="shrink-0 bg-amber-500/20 border-b border-amber-500/70 px-3 py-1 flex items-center justify-center gap-2 font-mono text-[10px] font-bold tracking-[0.22em] text-amber-200 uppercase">
            <span>SIMULATION PAUSED — PRESS P OR RESUME TO CONTINUE</span>
          </div>
        )}

        {/* Locked 3-Column Cockpit */}
        <main className="contain-scroll flex-1 min-h-0 p-2 grid grid-cols-1 lg:grid-cols-[310px_1fr_320px] gap-2 overflow-y-auto lg:overflow-hidden">
          <SensorDesk
            state={state}
            onStartTask={(slotIndex, taskId, mode) =>
              dispatch({ type: 'START_TASK', slotIndex, taskId, mode })
            }
            onSetFeedTrust={(feedId, trustState) =>
              dispatch({ type: 'SET_FEED_TRUST', feedId, trustState })
            }
          />

          <div className="flex flex-col min-h-0 gap-2">
            <TacticalPlot state={state} />
            <ContradictionStrip state={state} />
          </div>

          <CommsPanel
            state={state}
            onAnswerHotline={() => dispatch({ type: 'ANSWER_HOTLINE' })}
            onChooseStance={(stanceId) => dispatch({ type: 'CHOOSE_STANCE', stanceId })}
            onDismissHotline={() => dispatch({ type: 'DISMISS_HOTLINE' })}
            onOpenBriefModal={() => {
              dispatch({ type: 'AUTO_DROP_SPEED' });
              setBriefModalOpen(true);
            }}
          />
        </main>

        {/* Bottom Orders Strip */}
        <OrdersStrip
          state={state}
          onRaiseDefcon={() => dispatch({ type: 'RAISE_DEFCON' })}
          onFireGmd={() => {
            soundEngine.playKlaxon();
            dispatch({ type: 'FIRE_GMD' });
          }}
          onIssueEas={() => dispatch({ type: 'ISSUE_EAS' })}
          onScrambleBombers={() => dispatch({ type: 'SCRAMBLE_BOMBERS' })}
          onStandDown={() => dispatch({ type: 'STAND_DOWN' })}
          onHoldStart={() => dispatch({ type: 'AUTO_DROP_SPEED' })}
        />
      </div>

      {briefModalOpen && (
        <BriefPrincipalModal
          state={state}
          onClose={() => setBriefModalOpen(false)}
          onSubmit={(assessment, origin) =>
            dispatch({ type: 'SUBMIT_BRIEF', assessment, origin })
          }
        />
      )}
      {updatePill}
    </div>
  );
}

export default App;
