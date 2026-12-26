/* ADAPT 3.0 — "Look How Far You've Come" Personal Progress Replay
 * Only displays comparisons supported by real recorded snapshots and events.
 */

import { getState } from '../store.js';
import { escapeHtml, daysAgoISO, pluralize, formatShortDate } from '../utils.js';
import { drawAvatar2D } from '../avatar3d.js';

let replayPeriod = '7'; // 7 | 30 | 90
let sliderIdx = 0;

export function renderReplayPanel(container) {
  const s = getState();
  const snaps = s.historySnapshots || [];
  if (sliderIdx >= snaps.length) sliderIdx = Math.max(0, snaps.length - 1);
  const curSnap = snaps[sliderIdx] || null;

  const days = Number(replayPeriod);
  const curFrom = daysAgoISO(days - 1);
  const prevFrom = daysAgoISO(days * 2 - 1);
  const prevTo = daysAgoISO(days);

  const curFocus = (s.focusSessions || []).filter((f) => f.date >= curFrom).length;
  const prevFocus = (s.focusSessions || []).filter((f) => f.date >= prevFrom && f.date <= prevTo).length;

  const curQuests = (s.events || []).filter((e) => e.type === 'quest_complete' && e.date >= curFrom).length;
  const prevQuests = (s.events || []).filter((e) => e.type === 'quest_complete' && e.date >= prevFrom && e.date <= prevTo).length;

  const curAdapts = (s.adaptations || []).filter((a) => !a.isSample && a.createdAt >= curFrom).length;
  const evoSnaps = s.evolutionSnapshots || [];

  container.innerHTML = `
    <div class="card-elevated">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; margin-bottom:14px;">
        <div>
          <div class="eyebrow">Personal Progress Replay</div>
          <h2 style="margin:0;">Look How Far You've Come</h2>
        </div>
        <div class="chip-group">
          ${[['7', '7-Day'], ['30', '30-Day'], ['90', '90-Day']].map(([v, l]) =>
            `<button type="button" class="chip ${replayPeriod === v ? 'selected' : ''}" data-rp-period="${v}">${l}</button>`
          ).join('')}
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:16px;">
        <div class="stat-mini">
          <div class="val">${curQuests}</div>
          <div class="lbl">Quests (last ${days}d)${prevQuests > 0 ? ` vs ${prevQuests} prior` : ''}</div>
        </div>
        <div class="stat-mini">
          <div class="val">${curFocus}</div>
          <div class="lbl">Focus Sessions${prevFocus > 0 ? ` vs ${prevFocus} prior` : ''}</div>
        </div>
        <div class="stat-mini">
          <div class="val">${curAdapts}</div>
          <div class="lbl">Strategies Discovered</div>
        </div>
        <div class="stat-mini">
          <div class="val">${s.lifetimeStats.comebacks || 0}</div>
          <div class="lbl">Comebacks After Breaks</div>
        </div>
      </div>

      ${snaps.length >= 1 ? `
        <div class="card-subtle" style="margin-bottom:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
            <strong>Recorded Snapshot Timeline (${snaps.length} saved)</strong>
            <span class="badge">${curSnap ? `${formatShortDate(curSnap.date)} · Level ${curSnap.level} · ${curSnap.xp} XP` : ''}</span>
          </div>
          ${snaps.length > 1 ? `
            <input type="range" id="rp-slider" min="0" max="${snaps.length - 1}" value="${sliderIdx}" style="width:100%;" aria-label="Timeline snapshot slider" />
          ` : `<p class="muted" style="font-size:0.8rem; margin:0;">Only 1 snapshot recorded so far—more points appear automatically as you continue logging.</p>`}
        </div>
      ` : ''}

      <div style="display:flex; gap:12px; overflow-x:auto; padding-bottom:6px;">
        ${evoSnaps.map((ev) => `
          <div class="card-subtle" style="min-width:150px; flex-shrink:0; text-align:center;">
            <canvas class="evo-mini-canvas" width="140" height="160" data-evo-id="${escapeHtml(ev.id)}" style="width:100%; height:130px; border-radius:10px; background:#070A10;"></canvas>
            <div style="font-weight:600; font-size:0.82rem; margin-top:6px;">${escapeHtml(ev.label)}</div>
            <div class="muted" style="font-size:0.72rem;">${escapeHtml(ev.date)} · Lvl ${ev.level}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-rp-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      replayPeriod = btn.dataset.rpPeriod;
      renderReplayPanel(container);
    });
  });
  container.querySelector('#rp-slider')?.addEventListener('input', (e) => {
    sliderIdx = Number(e.target.value);
    renderReplayPanel(container);
  });

  container.querySelectorAll('.evo-mini-canvas').forEach((cv) => {
    const ev = evoSnaps.find((x) => x.id === cv.dataset.evoId);
    if (ev) drawAvatar2D(cv, ev.avatar, 0, { scale: 0.95 });
  });
}
