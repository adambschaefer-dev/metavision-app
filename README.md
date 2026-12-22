# ADAPT // The Rewire Learning Engine

An interactive, single-page web app for the **Rewire Loop** (Scan → Isolate Skill Modules → Drop Old Rule → Execute), complete with:
- **Interactive Brain Map:** Clickable SVG diagram of the 4 brain regions involved in adaptation and goal execution.
- **Substance Impact Panel:** Evidence-based comparison of Baseline, Cannabis (THC), and Nicotine across the 4 stages.
- **5-Year Quit Recovery Timeline:** Interactive milestone tracker for Cannabis (THC) and Nicotine.
- **XP & Level-Up Habit System:** Daily quests, custom quests, daily streak counter, Skill-Tree stats, and a shareable Rank Card (Copy Text + Download PNG).
- **Adaptation Engine & Log:** 4-step workflow that generates and saves winning rules to `localStorage`.

## How to Run Locally

No build step or dependencies required—everything lives in `index.html`.

**Option 1 (Recommended — local server):**
```bash
python3 -m http.server 8765
```
Then open `http://localhost:8765` in your browser.

**Option 2 (Direct file):**
Just double-click `index.html` or open it directly in any browser / editor (VS Code Live Server works great too).

## Files
- `index.html` — Complete HTML, CSS, and JavaScript app (persists user progress in `localStorage`).
- `README.md` — Project overview and setup instructions.
