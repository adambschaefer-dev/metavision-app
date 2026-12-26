# ADAPT 3.0 // Character Evolution & Behavioral Growth

A privacy-first, zero-build personal development web app (PWA) powered by a 4-stage **Adaptation Engine** (`Observe` → `Understand` → `Adapt` → `Execute`), an evolving 3D character, and local-only data storage.

Live demo: https://adambschaefer-dev.github.io/metavision-app/

## Key Features
- **3D Character Evolution:** Interactive character avatar (`js/avatar3d.js`) with a WebGL-disabled 2.5D fallback and optional camera-assisted avatar preview (`js/cameraAvatar.js`).
- **4-Stage Adaptation Engine:** Turn setbacks into actionable "When-Then" strategies and build a searchable strategy library.
- **Six Development Areas:** Track growth across customizable categories (*Mind*, *Body*, *Discipline*, *Emotional Growth*, *Finances*, *Purpose*) with a radar chart.
- **Daily Quests, Focus Timer & Check-ins:** Time-budgeted quests (`5m`–`60m`), Low Energy Mode, Rest Days, distraction logging, and a 90-day map.
- **Patterns & Experiments:** Sample-size-backed personal pattern recognition and goal-matched behavioral experiments.
- **21 Interactive Lessons:** Evidence-informed modules with verified primary/official health sources.
- **Shareable Progress Cards & Backups:** PNG card export, schema-validated JSON import/export, and automatic pre-import recovery snapshots.
- **Offline-Ready PWA:** Network-first, scope-isolated service worker (`sw.js`).

## How to Run Locally

No build step required — serve the directory with any static HTTP server (ES modules require HTTP rather than `file://`):

```bash
python3 -m http.server 8765
```

Then open `http://localhost:8765` in your browser.

## Project Structure
- `index.html`, `styles.css`, `sw.js`, `manifest.webmanifest` — App shell, styling, and PWA config.
- `js/main.js`, `js/store.js`, `js/utils.js` — App controller, centralized `localStorage` state store, and shared utilities.
- `js/avatar3d.js`, `js/cameraAvatar.js` — 3D/2.5D avatar renderer and camera preview.
- `js/components/` — Adaptation Engine, Focus Timer, Patterns, Experiments, Radar, 90-Day Map, Replay, and Share Card modules.
- `js/data/` — Goal catalog, experiments, lessons, and educational sources.
- `tests/` & `scripts/check_links.py` — Automated Playwright test suite and source link checker.

## Running Checks
```bash
# Automated Playwright QA suite (requires pytest + playwright)
pytest -v tests/

# Verify educational source links
python3 scripts/check_links.py
```

See [QA_REPORT.md](QA_REPORT.md) for the latest test results and [ADAPT_PROGRESS.md](ADAPT_PROGRESS.md) for development notes.
