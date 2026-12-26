/* ADAPT 3.0 — 90-Day Progression Map & 5-Question Weekly Review */

import { getState, saveState, recordEvent } from '../store.js';
import { escapeHtml, localDateISO, uid, daysAgoISO, pluralize, showToast, iconSvg } from '../utils.js';

export function renderMap90Tab(container, { onReward } = {}) {
  const s = getState();
  const map = s.map90;
  const startD = new Date(`${map.startDate || localDateISO()}T12:00:00`);
  const nowD = new Date(`${localDateISO()}T12:00:00`);
  const dayNum = Math.max(1, Math.min(90, Math.floor((nowD - startD) / 86400000) + 1));
  const doneMs = (map.milestones || []).filter((m) => m.completed).length;
  const pct = Math.min(100, Math.round((doneMs / Math.max(1, (map.milestones || []).length)) * 100));

  // Real last-7-days recap stats
  const weekCutoff = daysAgoISO(6);
  const weekEvents = (s.events || []).filter((e) => e.date >= weekCutoff);
  const weekQuests = weekEvents.filter((e) => e.type === 'quest_complete').length;
  const weekAdapts = (s.adaptations || []).filter((a) => !a.isSample && a.createdAt >= weekCutoff).length;
  const weekFocus = (s.focusSessions || []).filter((f) => f.date >= weekCutoff).reduce((a, b) => a + b.durationMinutes, 0);

  container.innerHTML = `
    <div style="margin-bottom:18px; display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
      <div>
        <div class="eyebrow">Long-Term Direction</div>
        <h1 style="font-size:1.85rem; margin:0;">90-Day Progression Map</h1>
        <p class="muted" style="margin:4px 0 0;">Day ${dayNum} of 90 · Edit milestones anytime without losing past accomplishments.</p>
      </div>
      <span class="badge badge-achievement">${pct}% Milestones Complete</span>
    </div>

    <!-- Objective Card -->
    <div class="card-elevated" style="margin-bottom:20px;">
      <label class="label" for="map-obj-input">90-Day Objective</label>
      <div style="display:flex; gap:10px; flex-wrap:wrap;">
        <input id="map-obj-input" class="input" style="flex:1; min-width:220px;" value="${escapeHtml(map.objective || s.profile.goal90 || '')}" maxlength="160" />
        <button type="button" class="btn btn-primary btn-sm" id="map-save-obj">Save Goal</button>
      </div>
      <div class="xp-bar-track" style="margin-top:12px;"><div class="xp-bar-fill gold" style="width:${Math.max(4, pct)}%;"></div></div>
    </div>

    <div class="split-wide">
      <!-- Connected Milestone Nodes -->
      <div class="card">
        <h2 style="font-size:1.15rem; margin-bottom:14px;">Monthly Milestones</h2>
        <div class="map-nodes">
          ${(map.milestones || []).map((m, idx) => `
            <div class="map-node ${m.completed ? 'done' : ''}">
              <span class="map-node-dot"></span>
              <div class="card-subtle">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px; flex-wrap:wrap;">
                  <span class="badge ${m.completed ? 'badge-success' : 'badge-secondary'}">Month ${m.month || idx + 1} · Target Day ${m.targetDay || (idx + 1) * 30}</span>
                  <button type="button" class="btn ${m.completed ? 'btn-success' : 'btn-secondary'} btn-sm" data-ms-toggle="${escapeHtml(m.id)}">
                    ${m.completed ? 'Completed ✓' : 'Mark Complete'}
                  </button>
                </div>
                <input type="text" class="input" data-ms-title="${escapeHtml(m.id)}" value="${escapeHtml(m.title)}" style="margin-bottom:6px;" aria-label="Milestone ${idx + 1} title" />
                <input type="text" class="input" data-ms-note="${escapeHtml(m.id)}" value="${escapeHtml(m.note || '')}" placeholder="Notes or success marker..." style="font-size:0.84rem;" aria-label="Milestone ${idx + 1} notes" />
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- Weekly Challenges + 5-Question Weekly Review -->
      <div style="display:flex; flex-direction:column; gap:18px;">
        <div class="card">
          <h2 style="font-size:1.15rem; margin-bottom:10px;">Weekly Recap (Last 7 Days)</h2>
          <div class="grid-3" style="gap:8px; margin-bottom:12px;">
            <div class="stat-mini"><div class="val" style="font-size:1.25rem;">${weekQuests}</div><div class="lbl">${weekQuests === 1 ? 'Quest' : 'Quests'}</div></div>
            <div class="stat-mini"><div class="val" style="font-size:1.25rem;">${weekAdapts}</div><div class="lbl">${weekAdapts === 1 ? 'Strategy' : 'Strategies'}</div></div>
            <div class="stat-mini"><div class="val" style="font-size:1.25rem;">${weekFocus}m</div><div class="lbl">Focus</div></div>
          </div>
          <p class="muted" style="font-size:0.82rem; margin:0;">Calculated strictly from your timestamped records over the last 7 days.</p>
        </div>

        <div class="card">
          <h2 style="font-size:1.15rem; margin-bottom:10px;">Weekly Review (+40 XP)</h2>
          <form id="weekly-review-form" style="display:flex; flex-direction:column; gap:10px;">
            <div><label class="label" for="wr-worked">What worked?</label><input id="wr-worked" class="input" placeholder="Small wins or smooth days..." /></div>
            <div><label class="label" for="wr-obstacle">What got in the way?</label><input id="wr-obstacle" class="input" placeholder="Triggers, schedule, fatigue..." /></div>
            <div><label class="label" for="wr-change">What should change?</label><input id="wr-change" class="input" placeholder="One realistic adjustment..." /></div>
            <div><label class="label" for="wr-proud">What am I proud of?</label><input id="wr-proud" class="input" placeholder="Effort worth acknowledging..." /></div>
            <div><label class="label" for="wr-next">What is my next realistic step?</label><input id="wr-next" class="input" placeholder="Focus for next week..." /></div>
            <button type="submit" class="btn btn-primary btn-sm">Save Weekly Review</button>
          </form>
          ${(map.reviews || []).length ? `
            <div style="margin-top:14px; border-top:1px solid var(--border); padding-top:12px;">
              <div class="eyebrow">Past Reviews (${map.reviews.length})</div>
              ${[...map.reviews].reverse().slice(0, 3).map((r) => `
                <div class="card-subtle" style="margin-bottom:6px; font-size:0.82rem;">
                  <strong>${escapeHtml(r.date)}:</strong> ${escapeHtml(r.next || r.worked || 'Saved review')}
                </div>
              `).join('')}
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `;

  container.querySelector('#map-save-obj')?.addEventListener('click', () => {
    const val = container.querySelector('#map-obj-input').value.trim();
    if (!val) return;
    s.map90.objective = val;
    s.profile.goal90 = val;
    saveState();
    showToast('90-day objective saved.', 'success');
  });

  container.querySelectorAll('[data-ms-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ms = s.map90.milestones.find((m) => m.id === btn.dataset.msToggle);
      if (!ms) return;
      ms.completed = !ms.completed;
      if (ms.completed) {
        const res = recordEvent({ dedupeKey: `ms_${ms.id}`, type: 'milestone_complete', xp: 50, categoryId: s.profile.primaryGoal === 'fitness' ? 'body' : 'purpose' });
        if (onReward) onReward(res);
      } else {
        saveState();
      }
      renderMap90Tab(container, { onReward });
    });
  });

  container.querySelectorAll('[data-ms-title]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const ms = s.map90.milestones.find((m) => m.id === inp.dataset.msTitle);
      if (ms && inp.value.trim()) { ms.title = inp.value.trim(); saveState(); }
    });
  });
  container.querySelectorAll('[data-ms-note]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const ms = s.map90.milestones.find((m) => m.id === inp.dataset.msNote);
      if (ms) { ms.note = inp.value.trim(); saveState(); }
    });
  });

  container.querySelector('#weekly-review-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const today = localDateISO();
    const rev = {
      id: uid('wr'),
      date: today,
      worked: container.querySelector('#wr-worked').value.trim(),
      obstacle: container.querySelector('#wr-obstacle').value.trim(),
      change: container.querySelector('#wr-change').value.trim(),
      proud: container.querySelector('#wr-proud').value.trim(),
      next: container.querySelector('#wr-next').value.trim()
    };
    s.map90.reviews = s.map90.reviews || [];
    s.map90.reviews.push(rev);
    s.lifetimeStats.weeklyReviewsCompleted += 1;
    s.lifetimeStats.reflectionsLogged += 1;
    const res = recordEvent({ dedupeKey: `wr_${today}`, type: 'weekly_review', xp: 40, categoryId: 'emotional' });
    if (onReward) onReward(res);
    showToast(`Weekly review saved! ${pluralize(s.lifetimeStats.weeklyReviewsCompleted, 'review')} completed.`, 'achievement');
    renderMap90Tab(container, { onReward });
  });
}
