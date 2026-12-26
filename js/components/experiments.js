/* ADAPT 3.0 — Behavioral Experiment Lab UI
 * Personalized 3-option recommender, 32-experiment library browser,
 * custom experiment creator, active tracking, and honest baseline comparison summary.
 */

import { getState, saveState, recordEvent } from '../store.js';
import { EXPERIMENTS, recommendExperiments } from '../data/experiments.js';
import { SOURCES } from '../data/sources.js';
import { CATEGORY_LIST } from '../data/catalog.js';
import { escapeHtml, localDateISO, uid, showToast, iconSvg } from '../utils.js';

let labFilterCat = 'all';
let labSearch = '';
let selectedExpId = null;

export function renderExperimentsTab(container, { onReward } = {}) {
  const s = getState();
  const recs = recommendExperiments(s, 3);
  const allExps = [...EXPERIMENTS, ...(s.experiments?.custom || [])];
  const filtered = allExps.filter((e) =>
    (labFilterCat === 'all' || e.category === labFilterCat) &&
    (!labSearch || `${e.name} ${e.explanation} ${e.goalId}`.toLowerCase().includes(labSearch.toLowerCase()))
  );

  const active = s.experiments?.active || [];
  const completed = [...(s.experiments?.completed || [])].reverse();

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Test &amp; Learn</div>
        <h1 style="font-size:1.85rem; margin:0;">Behavioral Experiment Lab</h1>
        <p class="muted" style="margin:4px 0 0;">Test small habits like a scientist. Honest experiments earn XP whether they work or not.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="exp-open-custom">${iconSvg('plus', 15)} Create Custom Experiment</button>
    </div>

    <!-- Active Experiments -->
    ${active.length ? `
      <div class="card-elevated" style="margin-bottom:20px; border-color:var(--accent);">
        <div class="eyebrow">Active Experiments (${active.length})</div>
        <div style="display:flex; flex-direction:column; gap:14px;">
          ${active.map((ae) => {
            const pct = Math.min(100, Math.round(((ae.logs || []).length / Math.max(1, ae.durationDays)) * 100));
            return `
              <div class="card-subtle">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
                  <div>
                    <strong style="font-size:1.05rem;">${escapeHtml(ae.name)}</strong>
                    <span class="badge badge-secondary" style="margin-left:6px;">${ae.status === 'paused' ? 'Paused' : `${(ae.logs || []).length} / ${ae.durationDays} days`}</span>
                  </div>
                  <div style="display:flex; gap:6px;">
                    <button type="button" class="btn btn-ghost btn-sm" data-exp-pause="${escapeHtml(ae.id)}">${ae.status === 'paused' ? 'Resume' : 'Pause'}</button>
                    <button type="button" class="btn btn-success btn-sm" data-exp-finish="${escapeHtml(ae.id)}">Finish &amp; Review</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-exp-stop="${escapeHtml(ae.id)}">Stop</button>
                  </div>
                </div>
                <div class="xp-bar-track" style="margin-bottom:10px;"><div class="xp-bar-fill emerald" style="width:${pct}%;"></div></div>
                <form class="exp-log-form" data-exp-id="${escapeHtml(ae.id)}" style="display:flex; gap:8px; flex-wrap:wrap;">
                  <select class="select" name="outcome" style="width:auto; min-height:36px; font-size:0.82rem;">
                    <option value="Tried & helped">Tried &amp; helped</option>
                    <option value="Tried, mixed">Tried, mixed</option>
                    <option value="Tried, didn't help">Tried, didn't help</option>
                    <option value="Skipped / No opportunity">Skipped / No opp.</option>
                  </select>
                  <input type="text" class="input" name="note" style="flex:1; min-width:160px; min-height:36px;" placeholder="Quick observation..." />
                  <button type="submit" class="btn btn-primary btn-sm">Log Day</button>
                </form>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : ''}

    <!-- Personalized Top 3 -->
    <div style="margin-bottom:22px;">
      <h2 style="font-size:1.18rem; margin-bottom:10px;">Recommended for You Right Now</h2>
      <div class="grid-3">
        ${recs.map(({ exp, reason }) => `
          <div class="card" style="display:flex; flex-direction:column; gap:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span style="color:var(--accent);">${iconSvg(exp.icon, 20)}</span>
              <span class="badge">${exp.durationDays}d · ${escapeHtml(exp.difficulty)}</span>
            </div>
            <h3 style="margin:0;">${escapeHtml(exp.name)}</h3>
            <p style="font-size:0.84rem; margin:0;">${escapeHtml(exp.explanation)}</p>
            <div class="muted" style="font-size:0.76rem; color:var(--success);">Why: ${escapeHtml(reason)}</div>
            <div style="display:flex; gap:8px; margin-top:auto; padding-top:8px;">
              <button type="button" class="btn btn-primary btn-sm" data-exp-start="${escapeHtml(exp.id)}">Start</button>
              <button type="button" class="btn btn-ghost btn-sm" data-exp-detail="${escapeHtml(exp.id)}">Details</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- Completed Summaries -->
    ${completed.length ? `
      <div class="card" style="margin-bottom:22px;">
        <h2 style="font-size:1.15rem; margin-bottom:10px;">Completed Experiment Results</h2>
        <div class="grid-2">
          ${completed.map((c) => `
            <div class="card-subtle">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                <strong>${escapeHtml(c.name)}</strong>
                <span class="badge badge-success">${escapeHtml(c.verdict || 'Reviewed')}</span>
              </div>
              <p class="muted" style="font-size:0.8rem; margin:0;">
                Logged ${c.attempts} of ${c.durationDays} opportunities (${c.missed} missing/skipped).
                Baseline comparison: ${escapeHtml(c.baselineNote)}.
              </p>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <!-- Full 32-Experiment Library -->
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <h2 style="font-size:1.15rem; margin:0;">All Experiments (${filtered.length})</h2>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <input type="search" id="exp-search-input" class="input" style="width:190px; min-height:36px;" placeholder="Search..." value="${escapeHtml(labSearch)}" />
          <select id="exp-cat-select" class="select" style="width:auto; min-height:36px; font-size:0.82rem;">
            <option value="all">All categories</option>
            ${CATEGORY_LIST.map((c) => `<option value="${c.id}" ${labFilterCat === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="grid-3">
        ${filtered.map((exp) => `
          <div class="card-subtle" style="display:flex; flex-direction:column; gap:6px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="badge badge-secondary">${escapeHtml(exp.category)}</span>
              <span class="muted" style="font-size:0.75rem;">${exp.durationDays}d · ${exp.dailyMinutes}m/day</span>
            </div>
            <strong style="font-size:0.95rem;">${escapeHtml(exp.name)}</strong>
            <p class="muted" style="font-size:0.8rem; margin:0;">${escapeHtml(exp.explanation)}</p>
            <div style="display:flex; gap:6px; margin-top:auto; padding-top:8px;">
              <button type="button" class="btn btn-secondary btn-sm" data-exp-start="${escapeHtml(exp.id)}">Start</button>
              <button type="button" class="btn btn-ghost btn-sm" data-exp-detail="${escapeHtml(exp.id)}">Inspect</button>
            </div>
          </div>
        `).join('')}
      </div>
      <p class="muted" style="font-size:0.76rem; margin:14px 0 0;">Educational self-experimentation only — not clinical treatment.</p>
    </div>
  `;

  container.querySelector('#exp-search-input')?.addEventListener('input', (e) => {
    labSearch = e.target.value;
    renderExperimentsTab(container, { onReward });
  });
  container.querySelector('#exp-cat-select')?.addEventListener('change', (e) => {
    labFilterCat = e.target.value;
    renderExperimentsTab(container, { onReward });
  });

  function startExperiment(exp) {
    if (active.some((a) => a.experimentId === exp.id)) {
      showToast('This experiment is already active.');
      return;
    }
    const id = uid('aexp');
    s.experiments.active.push({
      id,
      experimentId: exp.id,
      name: exp.name,
      category: exp.category,
      durationDays: exp.durationDays,
      dailyMinutes: exp.dailyMinutes,
      startDate: localDateISO(),
      baselineCount: (s.activityByDay && Object.keys(s.activityByDay).length) || 0,
      status: 'active',
      logs: []
    });
    // Auto-link a supporting daily quest
    s.quests.unshift({
      id: uid('q'),
      origin: 'experiment',
      title: `Experiment: ${exp.name} (${exp.dailyMinutes}m)`,
      lowEnergyTitle: `2m check: ${exp.name}`,
      type: 'experiment',
      category: exp.category,
      difficulty: 'easy',
      xp: 20,
      completed: false,
      completedDates: [],
      priority: false,
      goalId: exp.goalId || s.profile.primaryGoal,
      experimentId: id,
      substeps: [],
      reminderTime: '',
      createdAt: localDateISO()
    });
    saveState();
    showToast(`Started "${exp.name}"! Linked quest added.`, 'success');
    renderExperimentsTab(container, { onReward });
  }

  container.querySelectorAll('[data-exp-start]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exp = allExps.find((e) => e.id === btn.dataset.expStart);
      if (exp) startExperiment(exp);
    });
  });

  container.querySelectorAll('[data-exp-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exp = allExps.find((e) => e.id === btn.dataset.expDetail);
      if (!exp) return;
      const src = exp.sourceId ? SOURCES[exp.sourceId] : null;
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span class="badge">${escapeHtml(exp.category)} · ${exp.durationDays} days · ${escapeHtml(exp.difficulty)}</span>
            <button type="button" class="btn btn-ghost btn-sm" id="exp-det-close">Close</button>
          </div>
          <h2 style="margin-bottom:8px;">${escapeHtml(exp.name)}</h2>
          <p>${escapeHtml(exp.explanation)}</p>
          <p style="font-size:0.88rem;"><strong>Why it might help:</strong> ${escapeHtml(exp.whyHelps)}</p>
          <p style="font-size:0.88rem;"><strong>Suggested trigger:</strong> ${escapeHtml(exp.suggestedTrigger)}</p>
          <h3 style="font-size:0.95rem; margin-top:12px;">Steps</h3>
          <ol style="color:var(--text-2); padding-left:20px; font-size:0.88rem;">
            ${(exp.steps || []).map((st) => `<li>${escapeHtml(st)}</li>`).join('')}
          </ol>
          <p style="font-size:0.84rem;"><strong>What to measure:</strong> ${escapeHtml(exp.measure)}</p>
          <p style="font-size:0.84rem;"><strong>How to evaluate:</strong> ${escapeHtml(exp.evaluate)}</p>
          ${src ? `<p style="font-size:0.8rem;"><a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">Source: ${escapeHtml(src.title)} (${src.year}) ↗</a></p>` : ''}
          <button type="button" class="btn btn-primary" id="exp-det-start" style="margin-top:8px;">Start ${exp.durationDays}-Day Experiment</button>
        </div>
      `;
      document.body.appendChild(modal);
      modal.querySelector('#exp-det-close').addEventListener('click', () => modal.remove());
      modal.querySelector('#exp-det-start').addEventListener('click', () => {
        modal.remove();
        startExperiment(exp);
      });
    });
  });

  container.querySelectorAll('.exp-log-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ae = s.experiments.active.find((x) => x.id === form.dataset.expId);
      if (!ae) return;
      const fd = new FormData(form);
      ae.logs.push({
        date: localDateISO(),
        outcome: String(fd.get('outcome') || ''),
        note: String(fd.get('note') || '').trim()
      });
      const res = recordEvent({
        dedupeKey: `explog_${ae.id}_${ae.logs.length}_${localDateISO()}`,
        type: 'experiment_log',
        xp: 12,
        categoryId: ae.category
      });
      if (onReward) onReward(res);
      showToast('Experiment observation logged (+12 XP).', 'success');
      renderExperimentsTab(container, { onReward });
    });
  });

  container.querySelectorAll('[data-exp-pause]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ae = s.experiments.active.find((x) => x.id === btn.dataset.expPause);
      if (ae) {
        ae.status = ae.status === 'paused' ? 'active' : 'paused';
        saveState();
        renderExperimentsTab(container, { onReward });
      }
    });
  });

  container.querySelectorAll('[data-exp-stop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('Stop and remove this active experiment?')) return;
      s.experiments.active = s.experiments.active.filter((x) => x.id !== btn.dataset.expStop);
      saveState();
      renderExperimentsTab(container, { onReward });
    });
  });

  container.querySelectorAll('[data-exp-finish]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ae = s.experiments.active.find((x) => x.id === btn.dataset.expFinish);
      if (!ae) return;
      const attempts = (ae.logs || []).filter((l) => !l.outcome.startsWith('Skipped')).length;
      const missed = Math.max(0, ae.durationDays - ae.logs.length);
      const helped = (ae.logs || []).filter((l) => l.outcome === 'Tried & helped').length;
      const baselineNote = ae.baselineCount < 3
        ? 'Insufficient baseline days recorded for a reliable before/after comparison.'
        : `Compared against ${ae.baselineCount} prior active days.`;

      const verdict = helped >= Math.max(1, attempts * 0.5) ? 'Keep strategy' : 'Modify or try another';
      s.experiments.completed.push({
        id: ae.id,
        experimentId: ae.experimentId,
        name: ae.name,
        category: ae.category,
        durationDays: ae.durationDays,
        attempts,
        missed,
        helped,
        verdict,
        baselineNote,
        completedAt: localDateISO()
      });
      s.experiments.active = s.experiments.active.filter((x) => x.id !== ae.id);
      s.lifetimeStats.experimentsCompleted += 1;
      const res = recordEvent({
        dedupeKey: `expdone_${ae.id}`,
        type: 'experiment_completed',
        xp: 40,
        categoryId: ae.category
      });
      if (onReward) onReward(res);
      showToast(`Experiment reviewed! Honest experimentation rewarded (+${res.xpDelta} XP).`, 'achievement');
      renderExperimentsTab(container, { onReward });
    });
  });

  container.querySelector('#exp-open-custom')?.addEventListener('click', () => {
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h2 style="margin:0;">Create Custom Experiment</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="ce-close">Close</button>
        </div>
        <form id="ce-form" style="display:flex; flex-direction:column; gap:12px;">
          <input class="input" name="name" placeholder="Experiment name" required maxlength="60" />
          <div class="grid-2" style="gap:10px;">
            <select class="select" name="category">${CATEGORY_LIST.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select>
            <select class="select" name="durationDays"><option value="3">3 days</option><option value="5" selected>5 days</option><option value="7">7 days</option><option value="14">14 days</option></select>
          </div>
          <textarea class="textarea" name="explanation" placeholder="What will you test each day?" required></textarea>
          <input class="input" name="measure" placeholder="What will you measure?" />
          <button type="submit" class="btn btn-primary">Save &amp; Start</button>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#ce-close').addEventListener('click', () => modal.remove());
    modal.querySelector('#ce-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const exp = {
        id: uid('cexp'),
        name: String(fd.get('name')).trim(),
        category: String(fd.get('category')),
        icon: 'flask',
        difficulty: 'Custom',
        durationDays: Number(fd.get('durationDays')),
        dailyMinutes: 10,
        goalId: s.profile.primaryGoal,
        suggestedTrigger: 'Your chosen daily cue',
        explanation: String(fd.get('explanation')).trim(),
        whyHelps: 'Custom personal test.',
        steps: ['Execute daily test', 'Log observation'],
        measure: String(fd.get('measure')).trim() || 'Daily follow-through',
        evaluate: 'Review completion and how it felt.',
        triggers: []
      };
      s.experiments.custom.push(exp);
      saveState();
      modal.remove();
      startExperiment(exp);
    });
  });
}
