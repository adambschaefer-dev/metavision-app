/* ADAPT 3.0 — Interactive Visual Pattern Analysis System (My Patterns)
 * Statistical honesty:
 *   - Real sample sizes (n) and date ranges only.
 *   - Never flags 1 distraction as a pattern; <5 observations show descriptive counts only.
 *   - Excludes "Other" and "Unsure" from meaningful behavioral causes.
 *   - Excludes untouched sample examples (a.isSample === true).
 *   - Clickable charts inspect underlying records.
 *   - "How did ADAPT calculate this?" explainer + Dismiss / Useful controls.
 */

import { getState, saveState } from '../store.js';
import { CATEGORY_LIST } from '../data/catalog.js';
import { escapeHtml, daysAgoISO, localDateISO, pluralize, iconSvg } from '../utils.js';

let rangeFilter = '30'; // 7 | 30 | 90 | all | custom
let customFrom = '';
let customTo = '';
let categoryFilter = 'all';
let inspectedTitle = '';
let inspectedItems = [];

function inRange(dateStr, fromIso, toIso) {
  if (!dateStr) return false;
  const d = String(dateStr).slice(0, 10);
  if (fromIso && d < fromIso) return false;
  if (toIso && d > toIso) return false;
  return true;
}

function getDateWindow() {
  const today = localDateISO();
  if (rangeFilter === 'all') return { from: '', to: today, label: 'All recorded time' };
  if (rangeFilter === 'custom') return { from: customFrom, to: customTo || today, label: `${customFrom || 'Start'} to ${customTo || today}` };
  const days = Number(rangeFilter);
  return { from: daysAgoISO(days - 1), to: today, label: `Last ${days} days` };
}

export function renderPatternsTab(container, { onNavigate } = {}) {
  const s = getState();
  const win = getDateWindow();

  const adapts = (s.adaptations || []).filter((a) =>
    !a.isSample &&
    inRange(a.createdAt, win.from, win.to) &&
    (categoryFilter === 'all' || a.categoryId === categoryFilter)
  );
  const focus = (s.focusSessions || []).filter((f) =>
    inRange(f.date, win.from, win.to) &&
    (categoryFilter === 'all' || f.category === categoryFilter)
  );
  const dists = (s.distractions || []).filter((d) =>
    inRange(d.date, win.from, win.to) &&
    (categoryFilter === 'all' || (d.category || 'mind') === categoryFilter)
  );
  const events = (s.events || []).filter((e) =>
    inRange(e.date, win.from, win.to) &&
    (categoryFilter === 'all' || e.categoryId === categoryFilter)
  );

  // Trigger counts (excluding Other & Unsure as causes)
  const triggerCounts = {};
  adapts.forEach((a) => {
    (a.triggers || []).forEach((t) => {
      if (t !== 'Other' && t !== 'Unsure') {
        triggerCounts[t] = (triggerCounts[t] || 0) + 1;
      }
    });
  });
  const sortedTriggers = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1]);
  const maxTrig = Math.max(1, ...(sortedTriggers.map((t) => t[1])));

  // Strategy outcomes
  const outcomeCounts = { Worked: 0, 'Partially worked': 0, 'Did not work': 0, 'Untried / No opp.': 0 };
  adapts.forEach((a) => {
    if (a.followUp === 'Worked') outcomeCounts.Worked += 1;
    else if (a.followUp === 'Partially worked') outcomeCounts['Partially worked'] += 1;
    else if (a.followUp === 'Did not work') outcomeCounts['Did not work'] += 1;
    else outcomeCounts['Untried / No opp.'] += 1;
  });

  // Time-of-day distribution
  const buckets = { Morning: 0, Afternoon: 0, Evening: 0, 'Late night': 0 };
  events.forEach((e) => {
    if (e.timeBucket && buckets[e.timeBucket] !== undefined) buckets[e.timeBucket] += 1;
  });
  focus.forEach((f) => {
    if (f.timeBucket && buckets[f.timeBucket] !== undefined) buckets[f.timeBucket] += 1;
  });

  // 28-day activity calendar heatmap
  const heatCells = [];
  for (let i = 27; i >= 0; i--) {
    const iso = daysAgoISO(i);
    const cnt = s.activityByDay[iso] || 0;
    const lv = cnt >= 4 ? 'lv3' : cnt >= 2 ? 'lv2' : cnt >= 1 ? 'lv1' : '';
    heatCells.push({ iso, cnt, lv, day: iso.slice(8) });
  }

  // Day of week comparisons
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dowCounts = [0, 0, 0, 0, 0, 0, 0];
  events.forEach((e) => {
    const parts = String(e.date).split('-').map(Number);
    if (parts.length === 3) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      dowCounts[d.getDay()] += 1;
    }
  });
  const maxDow = Math.max(1, ...dowCounts);

  // Energy vs task completion check-in counts
  const energyStats = { Low: 0, Medium: 0, High: 0 };
  Object.values(s.checkins || {}).forEach((dayObj) => {
    ['morning', 'afternoon', 'evening'].forEach((slot) => {
      const c = dayObj?.[slot];
      if (!c) return;
      if (c.energy <= 2) energyStats.Low += 1;
      else if (c.energy === 3) energyStats.Medium += 1;
      else energyStats.High += 1;
    });
  });

  // Build honest observations (strictly guarded by sample size)
  const observations = [];
  const totalAdapts = adapts.length;
  if (sortedTriggers.length) {
    const [topName, topCount] = sortedTriggers[0];
    if (totalAdapts < 5) {
      observations.push({
        id: 'obs_trig_small',
        title: `Early count: "${topName}" appeared in ${topCount} of ${pluralize(totalAdapts, 'adaptation')}`,
        detail: 'More observations are needed (at least 5) before treating this as a reliable recurring pattern.',
        sample: `n = ${totalAdapts}`,
        calc: `Counted occurrences of "${topName}" across non-sample adaptations in ${win.label}, excluding "Other" and "Unsure".`
      });
    } else {
      observations.push({
        id: 'obs_trig_main',
        title: `${topCount} of your ${totalAdapts} logged setbacks (${Math.round((topCount / totalAdapts) * 100)}%) included "${topName}"`,
        detail: 'Correlation only — this does not prove causation. Consider testing an environment or preparation experiment.',
        sample: `n = ${totalAdapts}`,
        calc: `Calculated directly as ${topCount} / ${totalAdapts} adaptations mentioning "${topName}" during ${win.label}.`
      });
    }
  }
  if (dists.length >= 2) {
    observations.push({
      id: 'obs_dist',
      title: `${pluralize(dists.length, 'focus distraction')} logged during ${win.label}`,
      detail: 'Most recent: ' + dists[dists.length - 1].text,
      sample: `n = ${dists.length}`,
      calc: `Counted distraction entries logged inside Focus Mode in ${win.label}.`
    });
  }
  const triedCount = outcomeCounts.Worked + outcomeCounts['Partially worked'] + outcomeCounts['Did not work'];
  if (triedCount >= 3) {
    observations.push({
      id: 'obs_eff',
      title: `${outcomeCounts.Worked} worked, ${outcomeCounts['Partially worked']} partial, ${outcomeCounts['Did not work']} did not work (of ${triedCount} tested)`,
      detail: `${outcomeCounts['Untried / No opp.']} saved strategies are still untried and excluded from effectiveness rates.`,
      sample: `n = ${triedCount}`,
      calc: 'Distinguishes missing/untried opportunities from unsuccessful strategy attempts.'
    });
  }

  const visibleObs = observations.filter((o) => !(s.dismissedPatterns || []).includes(o.id));
  const avgFocus = focus.length ? Math.round(focus.reduce((a, b) => a + b.durationMinutes, 0) / focus.length) : 0;

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Local Behavioral Analytics</div>
        <h1 style="font-size:1.85rem; margin:0;">My Patterns</h1>
        <p class="muted" style="margin:4px 0 0;">Computed locally from your real records (${escapeHtml(win.label)}). No diagnoses or invented data.</p>
      </div>
      <div style="display:flex; flex-wrap:wrap; gap:8px;">
        <select id="pat-range-select" class="select" style="width:auto; min-height:36px; font-size:0.82rem;" aria-label="Date range">
          <option value="7" ${rangeFilter === '7' ? 'selected' : ''}>Last 7 days</option>
          <option value="30" ${rangeFilter === '30' ? 'selected' : ''}>Last 30 days</option>
          <option value="90" ${rangeFilter === '90' ? 'selected' : ''}>Last 90 days</option>
          <option value="all" ${rangeFilter === 'all' ? 'selected' : ''}>All time</option>
          <option value="custom" ${rangeFilter === 'custom' ? 'selected' : ''}>Custom range</option>
        </select>
        <select id="pat-cat-select" class="select" style="width:auto; min-height:36px; font-size:0.82rem;" aria-label="Filter category">
          <option value="all" ${categoryFilter === 'all' ? 'selected' : ''}>All categories</option>
          ${CATEGORY_LIST.map((c) => `<option value="${c.id}" ${categoryFilter === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
        </select>
      </div>
    </div>

    ${rangeFilter === 'custom' ? `
      <div class="card-subtle" style="display:flex; gap:10px; flex-wrap:wrap; margin-bottom:16px; align-items:center;">
        <label class="muted">From <input type="date" id="pat-from" class="input" style="width:auto; min-height:34px;" value="${escapeHtml(customFrom)}" /></label>
        <label class="muted">To <input type="date" id="pat-to" class="input" style="width:auto; min-height:34px;" value="${escapeHtml(customTo)}" /></label>
        <button type="button" class="btn btn-secondary btn-sm" id="pat-apply-custom">Apply</button>
      </div>
    ` : ''}

    <!-- Summary KPI Strip -->
    <div class="grid-4" style="margin-bottom:20px;">
      <div class="stat-mini"><div class="val">${adapts.length}</div><div class="lbl">Adaptations (${escapeHtml(win.label)})</div></div>
      <div class="stat-mini"><div class="val">${focus.length}</div><div class="lbl">Focus Sessions (avg ${avgFocus}m)</div></div>
      <div class="stat-mini"><div class="val">${dists.length}</div><div class="lbl">${dists.length === 1 ? 'Distraction' : 'Distractions'} Logged</div></div>
      <div class="stat-mini"><div class="val">${s.lifetimeStats.comebacks || 0}</div><div class="lbl">Comebacks After Breaks</div></div>
    </div>

    <!-- Honest Observations -->
    <div class="card" style="margin-bottom:20px;">
      <h2 style="font-size:1.15rem; margin-bottom:12px;">Observations (${visibleObs.length})</h2>
      ${visibleObs.length ? `
        <div style="display:flex; flex-direction:column; gap:10px;">
          ${visibleObs.map((o) => `
            <div class="card-subtle">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                <div style="flex:1; min-width:200px;">
                  <div style="font-weight:600; color:var(--text); margin-bottom:3px;">${escapeHtml(o.title)}</div>
                  <p class="muted" style="margin:0 0 6px; font-size:0.83rem;">${escapeHtml(o.detail)} · Sample: ${escapeHtml(o.sample)}</p>
                  <details style="font-size:0.78rem; color:var(--text-3);">
                    <summary style="cursor:pointer; color:var(--accent);">How did ADAPT calculate this?</summary>
                    <p style="margin:4px 0 0;">${escapeHtml(o.calc)}</p>
                  </details>
                </div>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-ghost btn-sm" data-useful-pat="${o.id}">${(s.usefulPatterns || []).includes(o.id) ? 'Useful ✓' : 'Useful'}</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-dismiss-pat="${o.id}">Dismiss</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="card-subtle" style="text-align:center; padding:22px;">
          <p style="color:var(--text); font-weight:600; margin-bottom:4px;">Not enough records yet for reliable patterns.</p>
          <p class="muted" style="margin-bottom:12px;">ADAPT never invents observations. Complete a few quests, focus blocks, or adaptations and real charts will populate automatically.</p>
          <button type="button" class="btn btn-primary btn-sm" id="pat-go-adapt">${iconSvg('puzzle', 15)} Log an Adaptation Cycle</button>
        </div>
      `}
    </div>

    <!-- Visual Charts Grid -->
    <div class="grid-2" style="margin-bottom:20px;">
      <!-- Trigger Frequency -->
      <div class="card">
        <h2 style="font-size:1.1rem; margin-bottom:4px;">Contributing Factor Frequency</h2>
        <p class="muted" style="font-size:0.78rem; margin-bottom:12px;">Click a bar to inspect records. "Other" and "Unsure" excluded.</p>
        ${sortedTriggers.length ? sortedTriggers.slice(0, 7).map(([name, count]) => `
          <div class="bar-row" data-inspect-trigger="${escapeHtml(name)}">
            <span class="bar-label">${escapeHtml(name)}</span>
            <div class="bar-track"><div class="bar-fill" style="width:${Math.round((count / maxTrig) * 100)}%; background:var(--accent);"></div></div>
            <span class="bar-count">${count}</span>
          </div>
        `).join('') : '<p class="muted" style="margin:0;">No non-"Other" factors logged in this range yet.</p>'}
      </div>

      <!-- Strategy Effectiveness -->
      <div class="card">
        <h2 style="font-size:1.1rem; margin-bottom:4px;">Strategy Outcomes</h2>
        <p class="muted" style="font-size:0.78rem; margin-bottom:12px;">Untried entries are separated from unsuccessful attempts.</p>
        ${Object.entries(outcomeCounts).map(([label, cnt]) => {
          const denom = Math.max(1, adapts.length);
          const col = label === 'Worked' ? 'var(--success)' : label === 'Partially worked' ? 'var(--achievement)' : label === 'Did not work' ? 'var(--danger)' : 'var(--text-3)';
          return `
            <div class="bar-row" data-inspect-outcome="${escapeHtml(label)}">
              <span class="bar-label">${escapeHtml(label)}</span>
              <div class="bar-track"><div class="bar-fill" style="width:${adapts.length ? Math.round((cnt / denom) * 100) : 0}%; background:${col};"></div></div>
              <span class="bar-count">${cnt}</span>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Time of Day Distribution -->
      <div class="card">
        <h2 style="font-size:1.1rem; margin-bottom:4px;">Activity by Time of Day</h2>
        <p class="muted" style="font-size:0.78rem; margin-bottom:12px;">Based on timestamped events and focus blocks.</p>
        <div class="grid-4" style="gap:8px;">
          ${Object.entries(buckets).map(([b, cnt]) => `
            <div class="stat-mini" style="text-align:center; padding:10px 6px;">
              <div class="val" style="font-size:1.25rem; color:${cnt > 0 ? 'var(--accent)' : 'var(--text-3)'};">${cnt}</div>
              <div class="lbl">${b}</div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 28-Day Heatmap -->
      <div class="card">
        <h2 style="font-size:1.1rem; margin-bottom:4px;">28-Day Activity Calendar</h2>
        <p class="muted" style="font-size:0.78rem; margin-bottom:10px;">Tap any day to see recorded actions.</p>
        <div class="heatmap-grid">
          ${heatCells.map((hc) => `<button type="button" class="heatmap-cell ${hc.lv}" data-inspect-day="${hc.iso}" title="${hc.iso}: ${hc.cnt} actions">${hc.day}</button>`).join('')}
        </div>
      </div>

      <!-- Day of Week -->
      <div class="card">
        <h2 style="font-size:1.1rem; margin-bottom:10px;">Day-of-Week Comparison</h2>
        <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:8px; height:120px;">
          ${dow.map((lbl, i) => {
            const h = dowCounts[i] ? Math.max(12, Math.round((dowCounts[i] / maxDow) * 100)) : 6;
            return `<div style="flex:1; display:flex; flex-direction:column; align-items:center; gap:5px; height:100%; justify-content:flex-end;">
              <div style="width:100%; max-width:28px; height:${h}%; background:${dowCounts[i] ? 'var(--secondary)' : 'var(--border)'}; border-radius:5px 5px 2px 2px;" title="${dowCounts[i]} actions"></div>
              <span class="muted" style="font-size:0.72rem;">${lbl}</span>
            </div>`;
          }).join('')}
        </div>
      </div>

      <!-- Energy & Experiments Snapshot -->
      <div class="card">
        <h2 style="font-size:1.1rem; margin-bottom:10px;">Check-In Energy &amp; Experiments</h2>
        <div class="grid-3" style="gap:8px; margin-bottom:12px;">
          <div class="stat-mini" style="padding:10px;"><div class="val" style="font-size:1.1rem;">${energyStats.Low}</div><div class="lbl">Low Energy</div></div>
          <div class="stat-mini" style="padding:10px;"><div class="val" style="font-size:1.1rem;">${energyStats.Medium}</div><div class="lbl">Medium</div></div>
          <div class="stat-mini" style="padding:10px;"><div class="val" style="font-size:1.1rem;">${energyStats.High}</div><div class="lbl">High Energy</div></div>
        </div>
        <div class="muted" style="font-size:0.84rem;">
          Experiments completed: <strong>${(s.experiments?.completed || []).length}</strong> · Active: <strong>${(s.experiments?.active || []).length}</strong>
        </div>
      </div>
    </div>

    <!-- Inspector Panel -->
    ${inspectedTitle ? `
      <div class="card" style="border-color:var(--accent);">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
          <h3 style="margin:0;">Inspecting: ${escapeHtml(inspectedTitle)}</h3>
          <button type="button" class="btn btn-ghost btn-sm" id="pat-clear-inspect">Close</button>
        </div>
        ${inspectedItems.length ? inspectedItems.map((it) => `<div class="card-subtle" style="margin-bottom:6px; font-size:0.86rem;">${escapeHtml(it)}</div>`).join('') : '<p class="muted" style="margin:0;">No matching records for this selection.</p>'}
      </div>
    ` : ''}
  `;

  // Event listeners
  container.querySelector('#pat-range-select')?.addEventListener('change', (e) => {
    rangeFilter = e.target.value;
    renderPatternsTab(container, { onNavigate });
  });
  container.querySelector('#pat-cat-select')?.addEventListener('change', (e) => {
    categoryFilter = e.target.value;
    renderPatternsTab(container, { onNavigate });
  });
  container.querySelector('#pat-apply-custom')?.addEventListener('click', () => {
    customFrom = container.querySelector('#pat-from').value;
    customTo = container.querySelector('#pat-to').value;
    renderPatternsTab(container, { onNavigate });
  });
  container.querySelector('#pat-go-adapt')?.addEventListener('click', () => onNavigate && onNavigate('adapt'));
  container.querySelector('#pat-clear-inspect')?.addEventListener('click', () => {
    inspectedTitle = '';
    inspectedItems = [];
    renderPatternsTab(container, { onNavigate });
  });

  container.querySelectorAll('[data-dismiss-pat]').forEach((b) => {
    b.addEventListener('click', () => {
      s.dismissedPatterns = [...new Set([...(s.dismissedPatterns || []), b.dataset.dismissPat])];
      saveState();
      renderPatternsTab(container, { onNavigate });
    });
  });
  container.querySelectorAll('[data-useful-pat]').forEach((b) => {
    b.addEventListener('click', () => {
      s.usefulPatterns = [...new Set([...(s.usefulPatterns || []), b.dataset.usefulPat])];
      saveState();
      renderPatternsTab(container, { onNavigate });
    });
  });

  container.querySelectorAll('[data-inspect-trigger]').forEach((row) => {
    row.addEventListener('click', () => {
      const trig = row.dataset.inspectTrigger;
      inspectedTitle = `Factor "${trig}"`;
      inspectedItems = adapts.filter((a) => (a.triggers || []).includes(trig)).map((a) => `${a.createdAt} — ${a.observe} → ${a.execute}`);
      renderPatternsTab(container, { onNavigate });
    });
  });
  container.querySelectorAll('[data-inspect-outcome]').forEach((row) => {
    row.addEventListener('click', () => {
      const out = row.dataset.inspectOutcome;
      inspectedTitle = `Outcome "${out}"`;
      inspectedItems = adapts.filter((a) => out === 'Untried / No opp.'
        ? !['Worked', 'Partially worked', 'Did not work'].includes(a.followUp)
        : a.followUp === out).map((a) => `${a.createdAt} — ${a.execute}`);
      renderPatternsTab(container, { onNavigate });
    });
  });
  container.querySelectorAll('[data-inspect-day]').forEach((cell) => {
    cell.addEventListener('click', () => {
      const day = cell.dataset.inspectDay;
      inspectedTitle = `Records on ${day}`;
      inspectedItems = [
        ...(s.events || []).filter((e) => e.date === day).map((e) => `${e.timeBucket || ''} · ${e.type.replace(/_/g, ' ')} (+${e.xp} XP)`),
        ...(s.adaptations || []).filter((a) => a.createdAt === day).map((a) => `Adaptation: ${a.execute}`),
        ...(s.distractions || []).filter((d) => d.date === day).map((d) => `Distraction: ${d.text}`)
      ];
      renderPatternsTab(container, { onNavigate });
    });
  });
}
