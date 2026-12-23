# Project Handoff
*Last updated: 2026-12-23*

## Current State
- **Branch/HEAD:** `main` at `5391457` (`Restyle cockpit into NORAD/NATO C2 interface with RED-light bunker mode`). Working tree is clean (no uncommitted changes).
- Zero-backend React + Vite + TypeScript + Tailwind CSS v4 + `vite-plugin-pwa` geopolitical crisis sim (`base: './'`, GitHub Pages workflow in `.github/workflows/deploy.yml`).
- Dev server is stopped (`http://localhost:5173/`). Last production build (`npm.cmd run build`) passed with exit code 0 (7 PWA precached entries, `548.14 KiB`).

## Recent Changes
- **`5391457` — NORAD / NATO C2 Restyle:** Corner registration brackets (`.c2-frame`), numbered headers (`// 01 SENSOR TASKING`, `// 02 CORRELATED PLOT`, `// 03 COMMS & NCA`), telemetry border strip with `LAT/LON`, `BRG`, `ALT`, `VEL`, degree ticks, MIL-STD-2525-style station frames with leader lines, recessed console switchboard with caution striping on Two-Key holds, and persisted **`OPS` / `RED`** night-vision theme toggle (`data-theme="red"`).
- **`a04bb25` — Tactical Difficulty & `1x / 5x / 10x` Speed:** Neutralized verification task labels/descriptions (no spoiler keywords), added per-run `seedVariance` (~30% `INCONCLUSIVE` on non-critical checks, jitter, hotline deception), stricter late Phase 4 hedging penalties, compound outcomes + `missedHotlineCount` fallout, and upgraded speed toggle to **`1x | 5x | 10x`** (`1/2/3`, `Space` toggles `1x↔10x`) with sim-time + real-time tick throttling in `soundEngine.ts`.
- **`b3c515d` — PWA Pull-to-Refresh Guard & Real Nations:** Locked shell to `100dvh` with `overscroll-behavior-y: none`, `.contain-scroll` / `.bunker-scroll` (`overscroll-behavior-y: contain`), iPadOS touch guard preserving pinch-zoom/modals/inner scrolling, Top Bar `Reload` button, `registerType: 'prompt'` update pill via `virtual:pwa-register/react`, and replaced `State A`/`State B` with `Russia`, `China`, `North Korea`, `Iran`, `Sweden / Poland`, `UAE / Oman`, `Norway`, `Philippines / Japan`.
- **`ab42556` — Briefing Checkpoints, Pause & Debrief:** Fixed `getNextBriefDue` guard & `MISSED_BRIEFING_CHECKPOINT` audit logging (`T-00:30` pulse, `T-00:15` auto-`1x`, modal `z-[60]`), added `PAUSE`/`RESUME` (`P` key) freezing timers/audio/SVG animations with order safety, `POOL EXHAUSTED` + `RE-VERIFY` + 3 fallback checks, and `src/engine/debriefGenerator.ts` (NSC Memorandum + Wire Dispatch tabs in `AuditLog.tsx`).

## Architectural Decisions & Gotchas
- **Windows PowerShell:** `npm`/`npx` fail with `AuthorizationManager check failed` due to `.ps1` execution policy—always use `npm.cmd` and `npx.cmd`.
- **Offline Maps:** `TacticalPlot.tsx` uses `d3-geo`, `topojson-client`, and `world-atlas/land-110m.json` dynamically driven by each scenario's `mapView` config (8 scenarios: `ghost-relay`/*Pacific Dawn*, `broken-arrow`, `falling-star`, `shadow-launch`, `black-meridian`, `strait-line`, `arctic-watch` at `T-12:00`, `formosa-gate`). Zero external tile requests.
- **PWA Updates:** `vite-plugin-pwa` uses `registerType: 'prompt'` so updates never silently reload mid-crisis; `localStorage` run history (`tminus_attribution_history_v1`) and theme (`tminus_theme`) persist across reloads.
- **No Unmount Micro-Shake:** Transient `isShaking` boolean toggles `.animate-micro-shake` on the root shell—do not swap `key` on the root element or open pickers/scrolls/holds will reset.
- **Codename Masking:** Active play shows `ACTIVE TRACK: UNCLASSIFIED`; codenames only reveal post-game in `AuditLog.tsx` (or once survived in badges). Playtest selector uses neutral `INCIDENT 01`–`08` + theater labels.

## Known Issues / Blockers
- Vite warns that main JS chunk exceeds 500 kB (`dist/assets/index-*.js` is ~506.69 kB due to `world-atlas` JSON + `d3-geo`); non-blocking.
- Verify manually on iPadOS Safari standalone PWA that the touch guard does not block any edge-case scrollable container.

## Next Steps
1. Test a full run of each theater (especially `arctic-watch` `T-12:00` compressed clock, `shadow-launch` decoy split, and `formosa-gate` clutter discrimination) in both `OPS` and `RED` modes.
2. Push `main` if any local commits are unpushed, then confirm the **Deploy to GitHub Pages** action and installable PWA manifest on the target tablet.
3. Optionally code-split `world-atlas/land-110m.json` or adjust `chunkSizeWarningLimit` in `vite.config.ts` to silence the 500 kB Vite build warning.
