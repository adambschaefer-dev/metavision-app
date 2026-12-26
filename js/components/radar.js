/* ADAPT 3.0 — Interactive 6-Axis Character Development Radar Chart
 * Includes category colors, icons, tooltips, real historical snapshot overlays,
 * accessible table toggle, and Category Detail Drawer.
 */

import { getState, saveState } from '../store.js';
import { escapeHtml, iconSvg } from '../utils.js';

let comparePeriod = 'none'; // none | start | 7 | 30 | 90
let showTableMode = false;
let selectedCatId = null;

function findHistoricalSnapshot(state, period) {
  const snaps = state.historySnapshots || [];
  if (!snaps.length || period === 'none') return null;
  if (period === 'start') return snaps[0];
  const targetDays = Number(period);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - targetDays);
  const cutoffIso = cutoff.toISOString().slice(0, 10);
  // Return oldest snapshot on or before cutoff, or explicitly null (never fabricate!)
  const candidates = snaps.filter((sn) => sn.date <= cutoffIso);
  return candidates.length ? candidates[candidates.length - 1] : null;
}

export function renderRadarSection(container, { onStartQuest } = {}) {
  const s = getState();
  const visible = s.categories.filter((c) => !c.hidden);
  const histSnap = findHistoricalSnapshot(s, comparePeriod);

  const size = 320;
  const cx = size / 2;
  const cy = size / 2;
  const r = 104;

  let chartHtml = '';
  if (visible.length < 3) {
    chartHtml = `<p class="muted" style="text-align:center; padding:32px;">Enable at least 3 categories to render the radar chart.</p>`;
  } else {
    const n = visible.length;
    const pts = visible.map((c, i) => {
      const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
      const val = (Math.min(100, c.score) / 100) * r;
      const histVal = histSnap && histSnap.categories?.[c.id] !== undefined
        ? (Math.min(100, histSnap.categories[c.id]) / 100) * r
        : null;
      return {
        c,
        ang,
        x: cx + Math.cos(ang) * val,
        y: cy + Math.sin(ang) * val,
        ox: cx + Math.cos(ang) * r,
        oy: cy + Math.sin(ang) * r,
        hx: histVal !== null ? cx + Math.cos(ang) * histVal : null,
        hy: histVal !== null ? cy + Math.sin(ang) * histVal : null,
        lx: cx + Math.cos(ang) * (r + 30),
        ly: cy + Math.sin(ang) * (r + 30)
      };
    });

    const curPoly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const histPoly = histSnap && pts.every((p) => p.hx !== null)
      ? pts.map((p) => `${p.hx.toFixed(1)},${p.hy.toFixed(1)}`).join(' ')
      : '';

    const rings = [0.25, 0.5, 0.75, 1].map((scale) => {
      const rpts = pts.map((p) => `${(cx + Math.cos(p.ang) * r * scale).toFixed(1)},${(cy + Math.sin(p.ang) * r * scale).toFixed(1)}`).join(' ');
      return `<polygon points="${rpts}" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`;
    }).join('');

    const spokes = pts.map((p) =>
      `<line x1="${cx}" y1="${cy}" x2="${p.ox.toFixed(1)}" y2="${p.oy.toFixed(1)}" stroke="rgba(148,163,184,0.16)" stroke-width="1"/>`
    ).join('');

    chartHtml = `
      <div class="radar-wrap">
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Interactive character development radar chart">
          ${rings}
          ${spokes}
          ${histPoly ? `<polygon points="${histPoly}" fill="rgba(167,139,250,0.16)" stroke="#A78BFA" stroke-width="1.8" stroke-dasharray="5 4"/>` : ''}
          <polygon points="${curPoly}" fill="rgba(0,212,255,0.2)" stroke="#00D4FF" stroke-width="2.4" style="transition:all 0.45s ease;"/>
          ${pts.map((p) => `
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${selectedCatId === p.c.id ? 7 : 5.5}"
              fill="${p.c.color || '#00D4FF'}" stroke="#070A10" stroke-width="2"
              style="cursor:pointer;" data-radar-cat="${escapeHtml(p.c.id)}">
              <title>${escapeHtml(p.c.name)}: ${p.c.score}/100${histSnap ? ` (was ${histSnap.categories[p.c.id] ?? '—'})` : ''}</title>
            </circle>
            <text x="${p.lx.toFixed(1)}" y="${p.ly.toFixed(1)}" fill="${selectedCatId === p.c.id ? '#F8FAFC' : '#B3C0D4'}"
              font-size="11" font-weight="600" text-anchor="middle" dominant-baseline="middle"
              style="cursor:pointer;" data-radar-cat="${escapeHtml(p.c.id)}">${escapeHtml(p.c.name)}</text>
          `).join('')}
        </svg>
        <div id="radar-tooltip" class="radar-tooltip hidden"></div>
      </div>
    `;
  }

  const selCat = selectedCatId ? s.categories.find((c) => c.id === selectedCatId) : visible[0];
  const selQuestsDone = selCat ? s.quests.filter((q) => q.category === selCat.id && q.completed).length : 0;
  const selAdapts = selCat ? s.adaptations.filter((a) => a.categoryId === selCat.id && !a.isSample) : [];

  container.innerHTML = `
    <div class="split-wide">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <h2 style="font-size:1.15rem; margin:0;">Character Development Radar</h2>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <select id="radar-compare-select" class="select" style="width:auto; min-height:34px; padding:4px 8px; font-size:0.8rem;" aria-label="Compare historical period">
              <option value="none" ${comparePeriod === 'none' ? 'selected' : ''}>Today only</option>
              <option value="start" ${comparePeriod === 'start' ? 'selected' : ''}>vs. Starting profile</option>
              <option value="7" ${comparePeriod === '7' ? 'selected' : ''}>vs. 7 days ago</option>
              <option value="30" ${comparePeriod === '30' ? 'selected' : ''}>vs. 30 days ago</option>
              <option value="90" ${comparePeriod === '90' ? 'selected' : ''}>vs. 90 days ago</option>
            </select>
            <button type="button" class="btn btn-ghost btn-sm" id="radar-toggle-table">${showTableMode ? 'Chart View' : 'Table View'}</button>
          </div>
        </div>
        <p class="muted" style="font-size:0.8rem; margin-bottom:10px;">
          Reflects recorded quests &amp; adaptations only — not intelligence, health, personality, or clinical functioning.
        </p>
        ${comparePeriod !== 'none' && !histSnap ? `
          <div class="card-subtle" style="margin-bottom:10px; font-size:0.82rem; border-color:var(--secondary);">
            No recorded snapshot exists for that earlier period yet. ADAPT never fabricates historical scores—snapshots save automatically as you use the app.
          </div>
        ` : ''}
        ${showTableMode ? `
          <table class="data-table">
            <thead><tr><th>Category</th><th>Score</th><th>Mastery</th><th>Historical</th></tr></thead>
            <tbody>
              ${visible.map((c) => `
                <tr>
                  <td><button type="button" class="nav-link" data-radar-cat="${escapeHtml(c.id)}" style="padding:0; color:${c.color};">${escapeHtml(c.name)}</button></td>
                  <td>${c.score} / 100</td>
                  <td>+${c.masteryLevel || 0}</td>
                  <td>${histSnap && histSnap.categories?.[c.id] !== undefined ? histSnap.categories[c.id] : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        ` : chartHtml}
      </div>

      <!-- Category Detail Panel -->
      <div class="card" id="radar-detail-panel">
        ${selCat ? `
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
            <span style="display:inline-flex; padding:8px; border-radius:10px; background:rgba(255,255,255,0.06); color:${selCat.color || '#00D4FF'};">${iconSvg(selCat.icon || 'target', 20)}</span>
            <div>
              <div class="eyebrow" style="margin:0;">Category Details</div>
              <h3 style="margin:0; font-size:1.25rem;">${escapeHtml(selCat.name)}</h3>
            </div>
            <span class="badge" style="margin-left:auto;">${selCat.score} / 100</span>
          </div>
          <div class="xp-bar-track" style="margin-bottom:14px;">
            <div class="xp-bar-fill" style="width:${selCat.score}%; background:${selCat.color || '#00D4FF'};"></div>
          </div>
          <div class="grid-2" style="gap:10px; margin-bottom:14px;">
            <div class="stat-mini"><div class="val" style="font-size:1.2rem;">${selQuestsDone}</div><div class="lbl">Completed Quests</div></div>
            <div class="stat-mini"><div class="val" style="font-size:1.2rem;">${selAdapts.length}</div><div class="lbl">Adaptations</div></div>
          </div>
          <p class="muted" style="font-size:0.84rem; margin-bottom:12px;">
            ${selCat.score >= 100
              ? `Max score reached! Post-100 Mastery Level: ${selCat.masteryLevel || 0}.`
              : `Next milestone: ${Math.min(100, Math.ceil((selCat.score + 1) / 25) * 25)} / 100 (+5 per quest or adaptation).`}
          </p>
          <button type="button" class="btn btn-primary btn-sm" id="radar-start-cat-quest">Start a ${escapeHtml(selCat.name)} Quest</button>
        ` : '<p class="muted">Select any category on the chart to inspect its details.</p>'}
      </div>
    </div>
  `;

  container.querySelector('#radar-compare-select')?.addEventListener('change', (e) => {
    comparePeriod = e.target.value;
    renderRadarSection(container, { onStartQuest });
  });
  container.querySelector('#radar-toggle-table')?.addEventListener('click', () => {
    showTableMode = !showTableMode;
    renderRadarSection(container, { onStartQuest });
  });
  container.querySelectorAll('[data-radar-cat]').forEach((el) => {
    el.addEventListener('click', () => {
      selectedCatId = el.dataset.radarCat;
      renderRadarSection(container, { onStartQuest });
    });
    el.addEventListener('mouseenter', (ev) => {
      const tip = container.querySelector('#radar-tooltip');
      const cat = s.categories.find((c) => c.id === el.dataset.radarCat);
      if (!tip || !cat) return;
      tip.textContent = `${cat.name}: ${cat.score}/100`;
      tip.style.left = '12px';
      tip.style.top = '12px';
      tip.classList.remove('hidden');
    });
    el.addEventListener('mouseleave', () => {
      container.querySelector('#radar-tooltip')?.classList.add('hidden');
    });
  });
  container.querySelector('#radar-start-cat-quest')?.addEventListener('click', () => {
    if (selCat && onStartQuest) onStartQuest(selCat);
  });
}

export function renderCategoryCustomizer(container, onUpdate) {
  const s = getState();
  container.innerHTML = s.categories.map((c, i) => `
    <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
      <span style="color:${c.color};">${iconSvg(c.icon || 'target', 16)}</span>
      <input type="text" class="input" style="flex:1; min-width:140px;" value="${escapeHtml(c.name)}" data-cc-name="${escapeHtml(c.id)}" aria-label="Rename ${escapeHtml(c.name)}" />
      <button type="button" class="btn btn-ghost btn-sm" data-cc-hide="${escapeHtml(c.id)}">${c.hidden ? 'Show' : 'Hide'}</button>
      ${i > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-cc-up="${i}" aria-label="Move up">↑</button>` : ''}
    </div>
  `).join('');

  container.querySelectorAll('[data-cc-name]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const c = s.categories.find((x) => x.id === inp.dataset.ccName);
      if (c && inp.value.trim()) {
        c.name = inp.value.trim();
        saveState();
        if (onUpdate) onUpdate();
      }
    });
  });
  container.querySelectorAll('[data-cc-hide]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = s.categories.find((x) => x.id === btn.dataset.ccHide);
      if (c) {
        c.hidden = !c.hidden;
        saveState();
        if (onUpdate) onUpdate();
      }
    });
  });
  container.querySelectorAll('[data-cc-up]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const i = Number(btn.dataset.ccUp);
      if (i > 0) {
        [s.categories[i - 1], s.categories[i]] = [s.categories[i], s.categories[i - 1]];
        saveState();
        if (onUpdate) onUpdate();
      }
    });
  });
}

export function renderMiniRadarOnCanvas(ctx, categories, cx, cy, r) {
  const visible = (categories || []).filter((c) => !c.hidden);
  if (visible.length < 3) return;
  const n = visible.length;
  // Concentric rings
  [0.33, 0.66, 1].forEach((sc) => {
    ctx.beginPath();
    visible.forEach((_, i) => {
      const a = (Math.PI * 2 * i) / n - Math.PI / 2;
      const x = cx + Math.cos(a) * r * sc;
      const y = cy + Math.sin(a) * r * sc;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = 'rgba(148,163,184,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  // Data polygon
  ctx.beginPath();
  visible.forEach((c, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const v = (Math.min(100, c.score) / 100) * r;
    const x = cx + Math.cos(a) * v;
    const y = cy + Math.sin(a) * v;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,212,255,0.25)';
  ctx.fill();
  ctx.strokeStyle = '#00D4FF';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Labels
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 26px Inter, sans-serif';
  ctx.textAlign = 'center';
  visible.forEach((c, i) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    const x = cx + Math.cos(a) * (r + 48);
    const y = cy + Math.sin(a) * (r + 48);
    ctx.fillText(c.name, x, y + 8);
  });
}
