import { RunHistoryEntry, ScenarioId } from '../types/sim';

const STORAGE_KEY = 'tminus_attribution_history_v1';

export function loadRunHistory(): RunHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveRunHistoryEntry(entry: RunHistoryEntry): RunHistoryEntry[] {
  const existing = loadRunHistory();
  const updated = [entry, ...existing].slice(0, 40);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota issues
  }
  return updated;
}

export function getSurvivedMap(history: RunHistoryEntry[]): Record<ScenarioId, RunHistoryEntry | undefined> {
  const map: Record<ScenarioId, RunHistoryEntry | undefined> = {
    'ghost-relay': undefined,
    'broken-arrow': undefined,
    'falling-star': undefined,
    'shadow-launch': undefined,
    'black-meridian': undefined,
    'strait-line': undefined,
    'arctic-watch': undefined,
    'formosa-gate': undefined,
  };
  for (const run of history) {
    if (!run.survived) continue;
    const prev = map[run.scenarioId];
    if (!prev || run.score > prev.score) {
      map[run.scenarioId] = run;
    }
  }
  return map;
}
