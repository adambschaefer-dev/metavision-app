/* ADAPT 3.0 — Timestamp-Accurate Circular Focus Timer */

import { getState, saveState, recordEvent } from '../store.js';
import {
  escapeHtml,
  localDateISO,
  uid,
  formatTimer,
  showToast,
  playSound,
  toggleAmbientSound,
  stopAmbientSound,
  getTimeOfDayBucket,
  iconSvg
} from '../utils.js';

let tickInterval = null;
let fullscreenEl = null;

function computeRemaining(ft) {
  if (ft.status === 'running' && ft.endAt) {
    return Math.max(0, Math.ceil((ft.endAt - Date.now()) / 1000));
  }
  return Math.max(0, Number(ft.remainingSeconds ?? (ft.durationMinutes || 25) * 60));
}

function getEnvClass(env) {
  if (env === 'violet') return 'focus-env-violet';
  if (env === 'forest') return 'focus-env-forest';
  if (env === 'ember') return 'focus-env-ember';
  return 'focus-env-midnight';
}

function stopTicker() {
  if (tickInterval) {
    clearInterval(tickInterval);
    tickInterval = null;
  }
}

function completeSession(onReward) {
  stopTicker();
  stopAmbientSound();
  const s = getState();
  const ft = s.focusTimer;
  const isBreak = ft.mode === 'break';
  const mins = Math.max(1, Number(ft.durationMinutes) || 25);

  ft.status = 'idle';
  ft.endAt = null;
  ft.remainingSeconds = mins * 60;

  let summary = '';
  if (!isBreak) {
    const sessId = uid('foc');
    const linked = s.quests.find((q) => q.id === ft.linkedQuestId);
    s.focusSessions.push({
      id: sessId,
      date: localDateISO(),
      timeBucket: getTimeOfDayBucket(),
      durationMinutes: mins,
      linkedQuestId: linked ? linked.id : '',
      linkedQuestTitle: linked ? linked.title : '',
      category: linked ? linked.category : 'mind',
      environment: ft.environment || 'midnight',
      timestamp: new Date().toISOString()
    });
    s.lifetimeStats.focusSessionsCompleted += 1;
    s.lifetimeStats.totalFocusMinutes += mins;

    const xpEarned = Math.min(45, Math.max(10, Math.round(mins * 1.2)));
    const res = recordEvent({
      dedupeKey: `focus_${sessId}`,
      type: 'focus_session',
      xp: xpEarned,
      categoryId: linked ? linked.category : 'mind',
      meta: { minutes: mins }
    });
    playSound('levelup', s.settings.sounds);
    summary = `Completed ${mins}-minute focus block (+${res.xpDelta} XP).`;
    if (onReward) onReward(res);
  } else {
    summary = 'Break complete — ready for your next block.';
    saveState();
  }

  if (fullscreenEl) {
    fullscreenEl.remove();
    fullscreenEl = null;
  }
  showToast(summary, 'success');
  const sumEl = document.getElementById('focus-session-summary');
  if (sumEl) {
    sumEl.classList.remove('hidden');
    sumEl.innerHTML = `<strong>${escapeHtml(summary)}</strong> Log any distractions below to strengthen My Patterns.`;
  }
}

function updateLiveUI(root) {
  const s = getState();
  const ft = s.focusTimer;
  const rem = computeRemaining(ft);
  const total = Math.max(60, (ft.durationMinutes || 25) * 60);
  const pct = 1 - Math.min(1, rem / total);
  const circ = 2 * Math.PI * 108;
  const offset = circ * (1 - pct);

  const timeText = formatTimer(rem);
  const display = root.querySelector('#focus-time-val');
  const ring = root.querySelector('#focus-ring-progress');
  const statusLbl = root.querySelector('#focus-mode-label');
  if (display) display.textContent = timeText;
  if (ring) ring.style.strokeDashoffset = String(offset);
  if (statusLbl) {
    statusLbl.textContent = ft.mode === 'break'
      ? 'RECOVERY BREAK'
      : ft.status === 'running' ? 'DEEP FOCUS ACTIVE' : ft.status === 'paused' ? 'PAUSED' : 'READY';
  }
  if (fullscreenEl) {
    const fsTime = fullscreenEl.querySelector('#fs-focus-time');
    const fsRing = fullscreenEl.querySelector('#fs-ring-progress');
    if (fsTime) fsTime.textContent = timeText;
    if (fsRing) fsRing.style.strokeDashoffset = String(offset);
  }
}

function startTicker(root, onReward) {
  stopTicker();
  tickInterval = setInterval(() => {
    const s = getState();
    if (s.focusTimer.status !== 'running') {
      stopTicker();
      return;
    }
    const rem = computeRemaining(s.focusTimer);
    if (rem <= 0) {
      completeSession(onReward);
      renderFocusTab(root, { onReward });
      return;
    }
    updateLiveUI(root);
  }, 500);
}

export function renderFocusTab(container, { onReward } = {}) {
  const s = getState();
  const ft = s.focusTimer;
  const rem = computeRemaining(ft);

  // If timer expired while tab was closed/refreshed
  if (ft.status === 'running' && rem <= 0) {
    completeSession(onReward);
  }

  const total = Math.max(60, (ft.durationMinutes || 25) * 60);
  const circ = 2 * Math.PI * 108;
  const pct = 1 - Math.min(1, rem / total);
  const offset = circ * (1 - pct);

  const eligibleQuests = s.quests.filter((q) => !q.completed);
  const recentSessions = [...s.focusSessions].reverse().slice(0, 8);
  const totalMins = s.lifetimeStats.totalFocusMinutes || 0;
  const totalHrs = (totalMins / 60).toFixed(1);

  container.innerHTML = `
    <div style="margin-bottom:18px; display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px;">
      <div>
        <div class="eyebrow">Deep Work &amp; Recovery</div>
        <h1 style="font-size:1.85rem; margin:0;">Focus Mode</h1>
        <p class="muted" style="margin:4px 0 0;">Timestamp-accurate timer that persists across tab switches and refreshes.</p>
      </div>
      <div style="display:flex; gap:10px;">
        <div class="stat-mini" style="padding:8px 14px;">
          <div class="val" style="font-size:1.15rem;">${s.lifetimeStats.focusSessionsCompleted}</div>
          <div class="lbl">Sessions</div>
        </div>
        <div class="stat-mini" style="padding:8px 14px;">
          <div class="val" style="font-size:1.15rem;">${totalHrs}h</div>
          <div class="lbl">Focus Logged</div>
        </div>
      </div>
    </div>

    <div class="split-wide">
      <!-- Timer Card -->
      <div class="card-elevated ${getEnvClass(ft.environment)}" style="text-align:center;">
        <div style="display:flex; justify-content:center; gap:8px; margin-bottom:10px;">
          <button type="button" class="chip ${ft.mode === 'focus' ? 'selected' : ''}" data-focus-mode="focus">Focus Block</button>
          <button type="button" class="chip ${ft.mode === 'break' ? 'selected' : ''}" data-focus-mode="break">Break (5m)</button>
        </div>

        <div class="chip-group" style="justify-content:center; margin-bottom:8px;">
          ${[5, 15, 25, 45].map((m) => `
            <button type="button" class="chip ${ft.durationMinutes === m && ft.mode === 'focus' ? 'selected' : ''}" data-focus-preset="${m}">${m}m</button>
          `).join('')}
          <div style="display:inline-flex; align-items:center; gap:4px;">
            <input type="number" id="focus-custom-mins" class="input" min="1" max="120" value="${ft.durationMinutes}" aria-label="Custom minutes" style="width:74px; min-height:36px; padding:4px 8px; text-align:center;" />
            <button type="button" class="btn btn-ghost btn-sm" id="focus-apply-custom">Set</button>
          </div>
        </div>

        <div class="focus-ring-wrap">
          <svg width="240" height="240" viewBox="0 0 240 240" aria-hidden="true">
            <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="10"/>
            <circle id="focus-ring-progress" cx="120" cy="120" r="108" fill="none"
              stroke="${ft.mode === 'break' ? '#34D399' : '#00D4FF'}"
              stroke-width="10" stroke-linecap="round"
              stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"
              transform="rotate(-90 120 120)" style="transition:stroke-dashoffset 0.4s linear;"/>
          </svg>
          <div class="focus-ring-center">
            <span id="focus-mode-label" style="font-size:0.7rem; font-weight:700; letter-spacing:0.1em; color:var(--accent);">
              ${ft.mode === 'break' ? 'RECOVERY BREAK' : ft.status === 'running' ? 'DEEP FOCUS ACTIVE' : ft.status === 'paused' ? 'PAUSED' : 'READY'}
            </span>
            <div class="focus-time" id="focus-time-val">${formatTimer(rem)}</div>
            <span class="muted" style="font-size:0.76rem;">${ft.durationMinutes} min target</span>
          </div>
        </div>

        <div style="display:flex; justify-content:center; gap:10px; flex-wrap:wrap; margin-bottom:16px;">
          ${ft.status === 'running'
            ? `<button type="button" class="btn btn-secondary" id="focus-pause-btn">Pause</button>`
            : `<button type="button" class="btn btn-primary btn-lg" id="focus-start-btn">${ft.status === 'paused' ? 'Resume' : 'Start Session'}</button>`}
          <button type="button" class="btn btn-ghost" id="focus-reset-btn">Reset</button>
          <button type="button" class="btn btn-ghost" id="focus-fs-btn">Fullscreen</button>
        </div>

        <div id="focus-session-summary" class="card-subtle hidden" style="margin-bottom:14px; border-color:var(--success); text-align:left;"></div>

        <div class="grid-2" style="text-align:left; gap:12px;">
          <div>
            <label class="label" for="focus-env-select">Ambient Theme</label>
            <select id="focus-env-select" class="select">
              <option value="midnight" ${ft.environment === 'midnight' ? 'selected' : ''}>Midnight Cyan</option>
              <option value="violet" ${ft.environment === 'violet' ? 'selected' : ''}>Deep Violet</option>
              <option value="forest" ${ft.environment === 'forest' ? 'selected' : ''}>Calm Forest</option>
              <option value="ember" ${ft.environment === 'ember' ? 'selected' : ''}>Warm Ember</option>
            </select>
          </div>
          <div>
            <label class="label" for="focus-ambient-select">Optional Audio (off by default)</label>
            <select id="focus-ambient-select" class="select">
              <option value="off" ${s.settings.ambientSound === 'off' ? 'selected' : ''}>Off</option>
              <option value="rain" ${s.settings.ambientSound === 'rain' ? 'selected' : ''}>Soft Rain Noise</option>
              <option value="brown" ${s.settings.ambientSound === 'brown' ? 'selected' : ''}>Deep Brown Noise</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Quest Link, Distraction Log & History -->
      <div style="display:flex; flex-direction:column; gap:16px;">
        <div class="card">
          <h2 style="font-size:1.1rem;">Link to Active Quest</h2>
          <p class="muted" style="margin-bottom:10px;">Select an active quest to track progress and mark it complete right from Focus Mode.</p>
          <select id="focus-quest-select" class="select">
            <option value="">None (general focus)</option>
            ${eligibleQuests.map((q) => `<option value="${escapeHtml(q.id)}" ${ft.linkedQuestId === q.id ? 'selected' : ''}>${escapeHtml(q.title)} (+${q.xp} XP)</option>`).join('')}
          </select>
          ${ft.linkedQuestId && eligibleQuests.some((q) => q.id === ft.linkedQuestId) ? `
            <button type="button" class="btn btn-success btn-sm" id="focus-complete-quest-btn" style="margin-top:10px;">${iconSvg('check', 15)} Mark Linked Quest Complete</button>
          ` : ''}
        </div>

        <div class="card">
          <h2 style="font-size:1.1rem;">Quick Distraction Log</h2>
          <p class="muted" style="margin-bottom:10px;">Spot what pulled your attention. Recorded privately for My Patterns.</p>
          <form id="focus-distraction-form" style="display:flex; gap:8px;">
            <input type="text" id="focus-dist-input" class="input" placeholder="e.g., Phone notification, noisy room..." maxlength="100" />
            <button type="submit" class="btn btn-secondary btn-sm">Log</button>
          </form>
          ${s.distractions.length ? `
            <div style="margin-top:12px; display:flex; flex-wrap:wrap; gap:6px;">
              ${[...s.distractions].reverse().slice(0, 5).map((d) => `<span class="badge badge-secondary">${escapeHtml(d.text)}</span>`).join('')}
            </div>
          ` : ''}
        </div>

        <div class="card">
          <h2 style="font-size:1.1rem;">Session History</h2>
          ${recentSessions.length ? `
            <div style="display:flex; flex-direction:column; gap:8px;">
              ${recentSessions.map((ss) => `
                <div class="card-subtle" style="padding:10px 12px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
                  <div>
                    <div style="font-weight:600; font-size:0.88rem;">${ss.durationMinutes} min · ${escapeHtml(ss.linkedQuestTitle || 'General Focus')}</div>
                    <div class="muted" style="font-size:0.75rem;">${escapeHtml(ss.date)} · ${escapeHtml(ss.timeBucket)}</div>
                  </div>
                  <span class="badge badge-success">Done</span>
                </div>
              `).join('')}
            </div>
          ` : `<p class="muted" style="margin:0;">No focus sessions completed yet. Start a 5-minute warm-up block to log your first session.</p>`}
        </div>
      </div>
    </div>
  `;

  // Handlers
  container.querySelectorAll('[data-focus-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTicker();
      const mode = btn.dataset.focusMode;
      s.focusTimer.mode = mode;
      s.focusTimer.status = 'idle';
      s.focusTimer.endAt = null;
      s.focusTimer.durationMinutes = mode === 'break' ? 5 : 25;
      s.focusTimer.remainingSeconds = s.focusTimer.durationMinutes * 60;
      saveState();
      renderFocusTab(container, { onReward });
    });
  });

  container.querySelectorAll('[data-focus-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopTicker();
      const mins = Number(btn.dataset.focusPreset);
      s.focusTimer.mode = 'focus';
      s.focusTimer.status = 'idle';
      s.focusTimer.endAt = null;
      s.focusTimer.durationMinutes = mins;
      s.focusTimer.remainingSeconds = mins * 60;
      saveState();
      renderFocusTab(container, { onReward });
    });
  });

  container.querySelector('#focus-apply-custom')?.addEventListener('click', () => {
    const val = Math.min(120, Math.max(1, parseInt(container.querySelector('#focus-custom-mins').value, 10) || 25));
    stopTicker();
    s.focusTimer.mode = 'focus';
    s.focusTimer.status = 'idle';
    s.focusTimer.endAt = null;
    s.focusTimer.durationMinutes = val;
    s.focusTimer.remainingSeconds = val * 60;
    saveState();
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-start-btn')?.addEventListener('click', () => {
    const r = computeRemaining(s.focusTimer);
    s.focusTimer.status = 'running';
    s.focusTimer.remainingSeconds = r > 0 ? r : s.focusTimer.durationMinutes * 60;
    s.focusTimer.endAt = Date.now() + s.focusTimer.remainingSeconds * 1000;
    if (s.settings.ambientSound && s.settings.ambientSound !== 'off') {
      toggleAmbientSound(s.settings.ambientSound, true);
    }
    saveState();
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-pause-btn')?.addEventListener('click', () => {
    stopTicker();
    stopAmbientSound();
    s.focusTimer.remainingSeconds = computeRemaining(s.focusTimer);
    s.focusTimer.endAt = null;
    s.focusTimer.status = 'paused';
    saveState();
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-reset-btn')?.addEventListener('click', () => {
    stopTicker();
    stopAmbientSound();
    s.focusTimer.status = 'idle';
    s.focusTimer.endAt = null;
    s.focusTimer.remainingSeconds = (s.focusTimer.durationMinutes || 25) * 60;
    saveState();
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-env-select')?.addEventListener('change', (e) => {
    s.focusTimer.environment = e.target.value;
    saveState();
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-ambient-select')?.addEventListener('change', (e) => {
    s.settings.ambientSound = e.target.value;
    if (s.focusTimer.status === 'running') {
      toggleAmbientSound(e.target.value, e.target.value !== 'off');
    }
    saveState();
  });

  container.querySelector('#focus-quest-select')?.addEventListener('change', (e) => {
    s.focusTimer.linkedQuestId = e.target.value;
    saveState();
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-complete-quest-btn')?.addEventListener('click', () => {
    const q = s.quests.find((x) => x.id === s.focusTimer.linkedQuestId);
    if (!q || q.completed) return;
    const today = localDateISO();
    q.completed = true;
    q.completedDates = [...(q.completedDates || []), today];
    s.lifetimeStats.questsCompleted += 1;
    const res = recordEvent({
      dedupeKey: `quest_${q.id}_${today}`,
      type: 'quest_complete',
      xp: q.xp,
      categoryId: q.category
    });
    if (onReward) onReward(res);
    showToast(`Quest complete! +${res.xpDelta} XP`, 'success');
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-distraction-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = container.querySelector('#focus-dist-input');
    const txt = inp.value.trim();
    if (!txt) return;
    s.distractions.push({
      id: uid('dist'),
      text: txt,
      date: localDateISO(),
      timeBucket: getTimeOfDayBucket(),
      timestamp: new Date().toISOString(),
      category: 'mind'
    });
    saveState();
    inp.value = '';
    showToast('Distraction logged to My Patterns.');
    renderFocusTab(container, { onReward });
  });

  container.querySelector('#focus-fs-btn')?.addEventListener('click', () => {
    if (fullscreenEl) return;
    fullscreenEl = document.createElement('div');
    fullscreenEl.className = `focus-fullscreen ${getEnvClass(s.focusTimer.environment)}`;
    fullscreenEl.setAttribute('role', 'dialog');
    fullscreenEl.setAttribute('aria-label', 'Fullscreen Focus Timer');
    fullscreenEl.innerHTML = `
      <span class="badge" style="margin-bottom:14px;">${s.focusTimer.mode === 'break' ? 'Recovery Break' : 'Distraction-Free Focus'}</span>
      <div class="focus-ring-wrap">
        <svg width="260" height="260" viewBox="0 0 240 240" aria-hidden="true">
          <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="10"/>
          <circle id="fs-ring-progress" cx="120" cy="120" r="108" fill="none" stroke="#00D4FF" stroke-width="10" stroke-linecap="round"
            stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 120 120)"/>
        </svg>
        <div class="focus-ring-center">
          <div class="focus-time" id="fs-focus-time">${formatTimer(computeRemaining(s.focusTimer))}</div>
        </div>
      </div>
      <div style="display:flex; gap:10px; margin-top:16px;">
        <button type="button" class="btn btn-secondary" id="fs-exit-btn">Exit Fullscreen</button>
      </div>
    `;
    document.body.appendChild(fullscreenEl);
    fullscreenEl.querySelector('#fs-exit-btn').addEventListener('click', () => {
      fullscreenEl.remove();
      fullscreenEl = null;
    });
  });

  if (ft.status === 'running') {
    startTicker(container, onReward);
  }
}
