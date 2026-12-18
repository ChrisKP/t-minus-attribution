# T-Minus: Attribution

A zero-backend, dark-mode geopolitical crisis simulation game built with React, Vite, TypeScript, Tailwind CSS, Lucide icons, and `vite-plugin-pwa`.

You are the **Watch Commander** inside an early-warning command bunker during an 18-minute unattributed North Pacific ballistic launch alert. Prioritize two verification bandwidth channels, resolve telemetry contradictions, answer timed diplomatic hotlines, brief the Principal on the Red Line, and execute irreversible orders via a 2.0-second Two-Key safety hold before the intercept window closes at `T-05:00`.

## Features
- **Zero backend & installable PWA:** Runs 100% client-side with `base: './'` for GitHub Pages compatibility and `localStorage` persistence for run history and survived archetypes.
- **5 Hard Phases (`T-18:00` → `T-00:00`):** Detection, Acquisition, Intercept Window (`T-09:00 → T-05:00`), Attribution, and Terminal — with `1x / 1.5x / 2x` pacing and no pause button during active play.
- **8 Hidden Ground Truth Scenarios (`src/data/scenarios.ts`):**
  1. `ghost-relay` — *Pacific Dawn* (North Pacific — Cyber Spoof, 0 missiles)
  2. `broken-arrow` — *Broken Arrow* (North Pacific — Rogue Submarine, real warhead)
  3. `falling-star` — *Falling Star* (North Pacific — Failed Space Launch, no warhead)
  4. `shadow-launch` — *Shadow Launch* (North Pacific — False Flag + Decoys)
  5. `black-meridian` — *Black Meridian* (Baltic Sea — Subsea Cable Cut + GNSS/EW Spoof)
  6. `strait-line` — *Strait Line* (Persian Gulf — Autonomous Proxy ASBM)
  7. `arctic-watch` — *Arctic Watch* (Arctic / Barents Sea — Compressed `T-12:00` Misread Test)
  8. `formosa-gate` — *Formosa Gate* (Luzon Strait — Heavy EW + 12 Chaff Decoys)
- **Offline `d3-geo` Tactical Plot (`src/components/TacticalPlot.tsx`):** Dynamic per-scenario geographic projections (`world-atlas/land-110m.json`) with great-circle arcs, radar pulse, nested uncertainty ellipses, glow filters, spoof flicker, and decoy/chaff splitting.
- **Procedural Web Audio Soundscape (`src/engine/soundEngine.ts`):** Relay ticks, radar ping, hotline ring, rising Two-Key hum, mechanical clunk, and phase klaxon — zero external audio files.
- **Declassified Audit Log:** End-of-run after-action report comparing what your room believed against ground truth, with highlighted turning point, grade (`S–F`), and archetype tracking.

## Local Development

```bash
npm install
npm run dev
```

## Production Build & Preview

```bash
npm run build
npm run preview
```

The production build outputs static assets (including `manifest.webmanifest` and `sw.js`) to `dist/`.

## Deploy to GitHub Pages

The repository includes `.github/workflows/deploy.yml`, which automatically builds and deploys `./dist` to GitHub Pages on every push to `main` (and supports manual `workflow_dispatch` runs).

1. **Create a new GitHub repository** (empty, without README/gitignore), then initialize git, commit, and push `main`:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial commit: T-Minus Attribution"
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
   *(Make sure `package-lock.json` is committed so `npm ci` succeeds in CI.)*
2. **Enable GitHub Pages from Actions:**
   - Open your repo on GitHub → **Settings** → **Pages**.
   - Under **Build and deployment → Source**, choose **GitHub Actions**.
3. **Verify & Install as a PWA:**
   - Watch the **Actions** tab until **Deploy to GitHub Pages** finishes green.
   - Open the published URL (`https://<your-username>.github.io/<your-repo>/`).
   - On a tablet or desktop browser, use **Add to Home Screen** / **Install app** to run it offline as a standalone PWA.
