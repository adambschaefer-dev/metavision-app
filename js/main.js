/* ADAPT 3.0 — Character Evolution Main Controller */

import {
  getState,
  saveState,
  isDemoMode,
  enterDemoMode,
  exitDemoMode,
  getLevelInfo,
  getNextReward,
  recordEvent,
  saveEvolutionSnapshot,
  exportUserDataJSON,
  inspectBackupJSON,
  validateAndImportJSON,
  hasPreImportRecovery,
  restorePreImportRecovery,
  resetAllLocalData,
  storageAvailable,
  storageRecoveryNotice,
  getSpecializationObj
} from './store.js';
import {
  CATEGORY_LIST,
  GOAL_OPTIONS,
  GOAL_QUEST_TEMPLATES,
  BLOCKER_OPTIONS,
  TIME_BUDGET_OPTIONS,
  PRODUCTIVE_WINDOW_OPTIONS,
  MOTIVATION_OPTIONS,
  SPECIALIZATIONS,
  ACHIEVEMENTS,
  AVATAR_OPTIONS,
  COSMETIC_ITEMS
} from './data/catalog.js';
import { SOURCES } from './data/sources.js';
import { LESSONS } from './data/lessons.js';
import {
  escapeHtml,
  localDateISO,
  daysAgoISO,
  uid,
  pluralize,
  normalizeText,
  showToast,
  announceSR,
  iconSvg
} from './utils.js';
import { mountAvatarViewer, drawAvatar2D } from './avatar3d.js';
import { openCameraAvatarModal } from './cameraAvatar.js';
import { renderAdaptTab } from './components/adaptation.js';
import { renderFocusTab } from './components/focus.js';
import { renderPatternsTab } from './components/patterns.js';
import { renderExperimentsTab } from './components/experiments.js';
import { renderRadarSection, renderCategoryCustomizer } from './components/radar.js';
import { renderMap90Tab } from './components/map90.js';
import { renderReplayPanel } from './components/replay.js';
import { openShareCardModal } from './components/shareCard.js';

let currentView = 'landing';
let currentTab = 'home';
let homeAvatarCtrl = null;
let charAvatarCtrl = null;
let activeCheckinSlot = 'morning';
let learnFilterCat = 'all';

function applyBodyPrefs() {
  const s = getState();
  document.body.classList.toggle('reduced-motion', Boolean(s.settings.reducedMotion));
  document.body.classList.toggle('simplified-ui', Boolean(s.settings.simplifiedUI));
}

function disposeAvatars() {
  if (homeAvatarCtrl) { homeAvatarCtrl.dispose(); homeAvatarCtrl = null; }
  if (charAvatarCtrl) { charAvatarCtrl.dispose(); charAvatarCtrl = null; }
}

function handleRewardFeedback(res) {
  if (!res || !res.awarded) return;
  const s = getState();
  if (res.isComeback) {
    showToast(`Welcome back! Comeback bonus (+15 XP included).`, 'achievement');
  }
  if (res.newItems?.length) {
    showToast(`New Gear Unlocked: ${res.newItems[0].name}! Check Character.`, 'achievement');
  } else if (res.newBadges?.length) {
    showToast(`Badge Unlocked: ${res.newBadges[0].name}!`, 'achievement');
  }
  if (homeAvatarCtrl) homeAvatarCtrl.react(res.leveledUp ? 'levelup' : 'quest');
  if (charAvatarCtrl) charAvatarCtrl.react(res.leveledUp ? 'levelup' : 'quest');
  if (res.leveledUp && s.settings.gamification) {
    openLevelUpModal(res.newLevel, res.newRank);
  }
}

function openLevelUpModal(level, rank) {
  const m = document.createElement('div');
  m.className = 'modal-backdrop';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.innerHTML = `
    <div class="modal-panel" style="text-align:center; max-width:440px;">
      <span class="badge badge-achievement" style="margin-bottom:10px;">LEVEL UP</span>
      <h2 style="font-size:2rem; margin-bottom:6px;">Level ${level} Reached!</h2>
      <p style="font-size:1.05rem; color:var(--accent); font-weight:600;">Rank: ${escapeHtml(rank)}</p>
      <p class="muted">Every small adaptation compounds. Check your Character Inventory for newly unlocked gear.</p>
      <div style="display:flex; gap:10px; justify-content:center; margin-top:14px;">
        <button type="button" class="btn btn-primary" id="lu-close">Keep Going</button>
        <button type="button" class="btn btn-secondary" id="lu-char">View Character</button>
      </div>
    </div>
  `;
  document.body.appendChild(m);
  m.querySelector('#lu-close').addEventListener('click', () => m.remove());
  m.querySelector('#lu-char').addEventListener('click', () => { m.remove(); switchToApp('character'); });
}

/* ==================== ROUTER ==================== */
function switchToApp(tab = 'home') {
  currentView = 'app';
  currentTab = tab;
  disposeAvatars();
  document.getElementById('landing-view').classList.add('hidden');
  document.getElementById('app-view').classList.remove('hidden');
  document.getElementById('landing-nav-links').classList.add('hidden');
  document.getElementById('app-nav-links').classList.remove('hidden');
  document.getElementById('app-subnav').classList.remove('hidden');
  document.getElementById('mobile-bottom-nav').classList.remove('hidden');
  document.getElementById('nav-back-landing-btn').classList.remove('hidden');
  document.getElementById('nav-start-btn').classList.add('hidden');
  document.getElementById('demo-mode-pill').classList.toggle('hidden', !isDemoMode());

  document.querySelectorAll('.app-tab').forEach((s) => s.classList.add('hidden'));
  const el = document.getElementById(`tab-${tab}`);
  if (el) el.classList.remove('hidden');

  document.querySelectorAll('[data-app-tab]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.appTab === tab);
  });

  window.scrollTo({ top: 0, behavior: 'instant' });
  applyBodyPrefs();
  renderCurrentTab();
  announceSR(`Switched to ${tab} view`);
}

function switchToLanding() {
  currentView = 'landing';
  disposeAvatars();
  if (isDemoMode()) exitDemoMode();
  document.getElementById('app-view').classList.add('hidden');
  document.getElementById('landing-view').classList.remove('hidden');
  document.getElementById('app-nav-links').classList.add('hidden');
  document.getElementById('app-subnav').classList.add('hidden');
  document.getElementById('mobile-bottom-nav').classList.add('hidden');
  document.getElementById('nav-back-landing-btn').classList.add('hidden');
  const startBtn = document.getElementById('nav-start-btn');
  startBtn.classList.remove('hidden');
  startBtn.textContent = getState().onboarded ? 'Open Dashboard' : 'Start for Free';
  document.getElementById('demo-mode-pill').classList.add('hidden');
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderCurrentTab() {
  const target = document.getElementById(`tab-${currentTab}`);
  if (!target) return;
  const hooks = {
    onReward: (res) => handleRewardFeedback(res),
    onNavigate: (t) => switchToApp(t)
  };
  switch (currentTab) {
    case 'home': renderHomeTab(target); break;
    case 'quests': renderQuestsTab(target); break;
    case 'adapt': renderAdaptTab(target, hooks); break;
    case 'character': renderCharacterTab(target); break;
    case 'patterns': renderPatternsTab(target, hooks); break;
    case 'experiments': renderExperimentsTab(target, hooks); break;
    case 'focus': renderFocusTab(target, hooks); break;
    case 'map90': renderMap90Tab(target, hooks); break;
    case 'progress': renderProgressTab(target); break;
    case 'learn': renderLearnTab(target); break;
    case 'profile': renderProfileTab(target); break;
    case 'privacy': renderPrivacyTab(target); break;
    case 'terms': renderTermsTab(target); break;
    default: renderHomeTab(target);
  }
}

/* ==================== LANDING DEMO PREVIEW ==================== */
let demoPreviewState = {
  xp: 0,
  quests: [
    { id: 'dp1', title: 'Put phone across the room for 25m study', xp: 25, done: false },
    { id: 'dp2', title: 'Take a 15-minute walk or stretch', xp: 15, done: false },
    { id: 'dp3', title: 'Run 1 Adaptation Cycle on a distraction', xp: 35, done: false }
  ]
};

function renderLandingPreview() {
  const list = document.getElementById('preview-quests-list');
  if (!list) return;
  const info = getLevelInfo(demoPreviewState.xp);
  document.getElementById('preview-rank-label').textContent = `Level ${info.level} · ${info.rank}`;
  document.getElementById('preview-xp-badge').textContent = `${info.levelXp} / ${info.neededXp} XP`;
  document.getElementById('preview-xp-bar').style.width = `${info.pct}%`;

  const rewardEl = document.getElementById('preview-puzzle-reward');
  if (demoPreviewState.xp >= 25) {
    rewardEl.classList.remove('hidden');
    rewardEl.innerHTML = `<strong style="color:var(--achievement);">Sample Reward Unlocked:</strong> Chrono Band + 1 Puzzle Piece collected! Click "Try a Demo" to explore the full 3D app.`;
  } else {
    rewardEl.classList.add('hidden');
  }

  list.innerHTML = demoPreviewState.quests.map((q) => `
    <button type="button" class="quest-row ${q.done ? 'completed' : ''}" data-dpq="${q.id}" style="width:100%; text-align:left; cursor:pointer; align-items:center;">
      <span style="font-size:0.88rem; color:${q.done ? 'var(--success)' : 'var(--text)'}; text-decoration:${q.done ? 'line-through' : 'none'};">
        ${q.done ? '✓ ' : '○ '}${escapeHtml(q.title)}
      </span>
      <span class="badge ${q.done ? 'badge-success' : ''}">+${q.xp} XP</span>
    </button>
  `).join('');

  list.querySelectorAll('[data-dpq]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = demoPreviewState.quests.find((x) => x.id === btn.dataset.dpq);
      if (!q || q.done) return;
      q.done = true;
      demoPreviewState.xp += q.xp;
      renderLandingPreview();
    });
  });
}

/* ==================== MULTI-SELECT ONBOARDING ==================== */
function openOnboardingModal({ editing = false } = {}) {
  const s = getState();
  const isEditing = Boolean(editing && s.onboarded);
  let step = 0;

  // Fresh new users start completely blank (no pre-selected discipline/procrastination!)
  const draft = isEditing
    ? {
        name: s.profile.name && s.profile.name !== 'Adapter' ? s.profile.name : '',
        goals: [...(s.profile.goals || [])],
        customGoal: s.profile.customGoal || '',
        primaryGoal: s.profile.primaryGoal || '',
        blockers: [...(s.profile.blockers || [])],
        dailyMinutes: s.profile.dailyMinutes || null,
        productiveWindow: s.profile.productiveWindow || '',
        motivation: s.profile.motivation || '',
        goal90: s.profile.goal90 || ''
      }
    : {
        name: '',
        goals: [],
        customGoal: '',
        primaryGoal: '',
        blockers: [],
        dailyMinutes: null,
        productiveWindow: '',
        motivation: '',
        goal90: ''
      };

  const totalSteps = 7;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', isEditing ? 'Edit Goals & Preferences' : 'ADAPT Onboarding');
  modal.innerHTML = `<div class="modal-panel" style="max-width:680px;" id="ob-panel"></div>`;
  document.body.appendChild(modal);

  function render() {
    const panel = modal.querySelector('#ob-panel');
    const pct = Math.round(((step + 1) / totalSteps) * 100);
    let body = '';
    let title = '';
    let sub = '';

    if (step === 0) {
      title = 'What are you working toward?';
      sub = draft.goals.length
        ? `Select all goals that matter to you right now (${draft.goals.length} selected).`
        : 'Select one or more goals to personalize your dashboard (0 selected).';
      body = `
        <div class="goal-grid">
          ${GOAL_OPTIONS.map((g) => {
            const sel = draft.goals.includes(g.id);
            return `<button type="button" class="goal-card ${sel ? 'selected' : ''}" data-ob-goal="${g.id}" aria-pressed="${sel}">
              <span style="color:var(--accent);">${iconSvg(g.icon, 18)}</span>
              <div>
                <div style="font-weight:600; font-size:0.88rem;">${escapeHtml(g.label)}</div>
                <div class="muted" style="font-size:0.75rem;">${escapeHtml(g.desc)}</div>
              </div>
              <span class="goal-check">${sel ? iconSvg('check', 12) : ''}</span>
            </button>`;
          }).join('')}
        </div>
        ${draft.goals.includes('custom') ? `
          <div style="margin-top:12px;">
            <label class="label" for="ob-custom-goal">Your Custom Goal</label>
            <input id="ob-custom-goal" class="input" value="${escapeHtml(draft.customGoal)}" placeholder="e.g., Launch my first side project..." />
          </div>
        ` : ''}
      `;
    } else if (step === 1) {
      title = draft.goals.length > 1 ? 'Pick one primary focus for now' : 'Confirm your primary focus';
      sub = draft.goals.length > 1
        ? 'Your other selected goals stay saved—we keep daily priorities realistic (max 3).'
        : 'All your starter recommendations will focus strictly on this goal.';
      const chosen = draft.goals.length ? draft.goals : [];
      if (chosen.length && !chosen.includes(draft.primaryGoal)) draft.primaryGoal = chosen[0];
      body = `<div class="chip-group">${chosen.map((gid) => {
        const g = GOAL_OPTIONS.find((x) => x.id === gid);
        const lbl = gid === 'custom' && draft.customGoal ? draft.customGoal : (g ? g.label : gid);
        return `<button type="button" class="chip ${draft.primaryGoal === gid ? 'selected' : ''}" data-ob-primary="${gid}" aria-pressed="${draft.primaryGoal === gid}">${escapeHtml(lbl)}</button>`;
      }).join('')}</div>`;
    } else if (step === 2) {
      title = 'What usually gets in your way?';
      sub = `Pick any obstacles that show up often (${draft.blockers.length} selected, optional).`;
      body = `<div class="chip-group">${BLOCKER_OPTIONS.map((b) =>
        `<button type="button" class="chip ${draft.blockers.includes(b) ? 'selected' : ''}" data-ob-blocker="${escapeHtml(b)}" aria-pressed="${draft.blockers.includes(b)}">${escapeHtml(b)}</button>`
      ).join('')}</div>`;
    } else if (step === 3) {
      title = 'How much time can you realistically commit daily?';
      sub = 'This total time budget is respected across all generated daily quests.';
      body = `<div class="grid-2">${TIME_BUDGET_OPTIONS.map((t) =>
        `<button type="button" class="goal-card ${draft.dailyMinutes === t.minutes ? 'selected' : ''}" data-ob-time="${t.minutes}" aria-pressed="${draft.dailyMinutes === t.minutes}">
          <div><div style="font-weight:700;">${t.label}</div><div class="muted" style="font-size:0.78rem;">${escapeHtml(t.desc)}</div></div>
          <span class="goal-check">${draft.dailyMinutes === t.minutes ? iconSvg('check', 12) : ''}</span>
        </button>`
      ).join('')}</div>`;
    } else if (step === 4) {
      title = 'When do you feel most productive?';
      sub = 'Optional — helps tailor quest timing suggestions.';
      body = `<div class="chip-group">${PRODUCTIVE_WINDOW_OPTIONS.map((w) =>
        `<button type="button" class="chip ${draft.productiveWindow === w ? 'selected' : ''}" data-ob-win="${escapeHtml(w)}" aria-pressed="${draft.productiveWindow === w}">${escapeHtml(w)}</button>`
      ).join('')}</div>`;
    } else if (step === 5) {
      title = 'What motivates you most?';
      sub = 'Optional — pick what feels most authentic to you.';
      body = `<div class="chip-group">${MOTIVATION_OPTIONS.map((m) =>
        `<button type="button" class="chip ${draft.motivation === m ? 'selected' : ''}" data-ob-mot="${escapeHtml(m)}" aria-pressed="${draft.motivation === m}">${escapeHtml(m)}</button>`
      ).join('')}</div>`;
    } else {
      title = 'Personalize your character headquarters';
      sub = 'Optional — you can edit these anytime in Profile.';
      body = `
        <div style="display:flex; flex-direction:column; gap:12px;">
          <div>
            <label class="label" for="ob-name">What name should ADAPT call you?</label>
            <input id="ob-name" class="input" value="${escapeHtml(draft.name)}" placeholder="Your first name or nickname" maxlength="32" />
          </div>
          <div>
            <label class="label" for="ob-goal90">What would meaningful progress look like in 90 days?</label>
            <textarea id="ob-goal90" class="textarea" placeholder="e.g., Stay ahead of my coursework and save $400...">${escapeHtml(draft.goal90)}</textarea>
          </div>
        </div>
      `;
    }

    panel.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <span class="badge">${isEditing ? 'Edit Preferences · ' : ''}Step ${step + 1} of ${totalSteps}</span>
        <button type="button" class="btn btn-ghost btn-sm" id="ob-exit">${isEditing ? 'Cancel' : 'Skip to App'}</button>
      </div>
      <div class="xp-bar-track" style="height:6px; margin-bottom:16px;"><div class="xp-bar-fill" style="width:${pct}%;"></div></div>
      <h2 style="font-size:1.35rem; margin-bottom:4px;">${escapeHtml(title)}</h2>
      <p class="muted" style="margin-bottom:16px;">${escapeHtml(sub)}</p>
      <div id="ob-body">${body}</div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px; gap:10px;">
        <button type="button" class="btn btn-ghost btn-sm" id="ob-back" ${step === 0 ? 'style="visibility:hidden;"' : ''}>← Back</button>
        <div style="display:flex; gap:8px;">
          ${step >= 2 && step !== 3 ? `<button type="button" class="btn btn-ghost btn-sm" id="ob-skip-step">Skip</button>` : ''}
          <button type="button" class="btn btn-primary" id="ob-next">${step === totalSteps - 1 ? (isEditing ? 'Save Updated Goals' : 'Build My Headquarters') : 'Next →'}</button>
        </div>
      </div>
    `;

    panel.querySelector('#ob-exit').addEventListener('click', () => {
      modal.remove();
      if (!isEditing) switchToApp('home');
    });
    panel.querySelector('#ob-back').addEventListener('click', () => { if (step > 0) { step -= 1; render(); } });
    panel.querySelector('#ob-skip-step')?.addEventListener('click', () => {
      if (step < totalSteps - 1) { step += 1; render(); } else finish();
    });
    panel.querySelector('#ob-next').addEventListener('click', () => {
      if (step === 0) {
        const cg = panel.querySelector('#ob-custom-goal');
        if (cg) draft.customGoal = cg.value.trim();
        if (!draft.goals.length) { showToast('Select at least one goal to continue.', 'error'); return; }
        if (draft.goals.includes('custom') && !draft.customGoal) { showToast('Please describe your custom goal.', 'error'); return; }
      }
      if (step === 3 && !draft.dailyMinutes) {
        showToast('Please select a realistic daily time budget.', 'error');
        return;
      }
      const nm = panel.querySelector('#ob-name');
      if (nm) draft.name = nm.value.trim();
      const g90 = panel.querySelector('#ob-goal90');
      if (g90) draft.goal90 = g90.value.trim();
      if (step < totalSteps - 1) { step += 1; render(); } else finish();
    });

    panel.querySelectorAll('[data-ob-goal]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.dataset.obGoal;
        const cg = panel.querySelector('#ob-custom-goal');
        if (cg) draft.customGoal = cg.value.trim();
        if (draft.goals.includes(id)) draft.goals = draft.goals.filter((x) => x !== id);
        else draft.goals.push(id);
        if (!draft.goals.includes(draft.primaryGoal)) draft.primaryGoal = draft.goals[0] || '';
        render();
      });
    });
    panel.querySelectorAll('[data-ob-primary]').forEach((b) => {
      b.addEventListener('click', () => { draft.primaryGoal = b.dataset.obPrimary; render(); });
    });
    panel.querySelectorAll('[data-ob-blocker]').forEach((b) => {
      b.addEventListener('click', () => {
        const bl = b.dataset.obBlocker;
        if (draft.blockers.includes(bl)) draft.blockers = draft.blockers.filter((x) => x !== bl);
        else draft.blockers.push(bl);
        render();
      });
    });
    panel.querySelectorAll('[data-ob-time]').forEach((b) => {
      b.addEventListener('click', () => { draft.dailyMinutes = Number(b.dataset.obTime); render(); });
    });
    panel.querySelectorAll('[data-ob-win]').forEach((b) => {
      b.addEventListener('click', () => { draft.productiveWindow = b.dataset.obWin; render(); });
    });
    panel.querySelectorAll('[data-ob-mot]').forEach((b) => {
      b.addEventListener('click', () => { draft.motivation = b.dataset.obMot; render(); });
    });
  }

  function buildGoalQuests(goals, primaryGoal, customGoal, dailyMinutes, primaryBlocker) {
    const mins = Math.max(5, Number(dailyMinutes) || 15);
    // Split total budget cleanly across 3 quests so total <= dailyMinutes!
    const q1Mins = mins === 5 ? 2 : Math.max(5, Math.round(mins * 0.5));
    const q2Mins = mins === 5 ? 2 : Math.max(3, Math.round(mins * 0.35));
    const q3Mins = Math.max(1, mins - q1Mins - q2Mins);

    const primaryTemplates = GOAL_QUEST_TEMPLATES[primaryGoal] || GOAL_QUEST_TEMPLATES.discipline;
    const primaryObj = GOAL_OPTIONS.find((g) => g.id === primaryGoal) || GOAL_OPTIONS[0];
    const customLbl = customGoal || primaryObj.label;

    const makeTitle = (tpl, m, lbl) => (typeof tpl.title === 'function' ? tpl.title(m, lbl) : tpl.title);
    const makeLow = (tpl, lbl) => (typeof tpl.low === 'function' ? tpl.low(lbl) : tpl.low);

    // Secondary goal: strictly ONLY from user's selected goals (NEVER hardcoded fitness!)
    const secondaryGoal = goals.find((g) => g !== primaryGoal) || null;
    const secondTpl = secondaryGoal
      ? (GOAL_QUEST_TEMPLATES[secondaryGoal] || GOAL_QUEST_TEMPLATES.discipline)[0]
      : primaryTemplates[1] || primaryTemplates[0];
    const secondGoalId = secondaryGoal || primaryGoal;
    const secondLbl = secondGoalId === 'custom' ? customLbl : (GOAL_OPTIONS.find((g) => g.id === secondGoalId)?.label || customLbl);

    // Third quest: obstacle-tailored adaptation or 3rd selected goal
    const thirdGoal = goals.filter((g) => g !== primaryGoal && g !== secondaryGoal)[0] || null;
    let q3;
    if (thirdGoal && GOAL_QUEST_TEMPLATES[thirdGoal]) {
      const t3 = GOAL_QUEST_TEMPLATES[thirdGoal][0];
      const lbl3 = thirdGoal === 'custom' ? customLbl : (GOAL_OPTIONS.find((g) => g.id === thirdGoal)?.label || customLbl);
      q3 = {
        id: uid('q'),
        origin: 'onboarding',
        title: makeTitle(t3, q3Mins, lbl3),
        lowEnergyTitle: makeLow(t3, lbl3),
        type: 'daily',
        category: t3.cat,
        difficulty: 'easy',
        xp: 20,
        completed: false,
        completedDates: [],
        priority: true,
        goalId: thirdGoal,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      };
    } else {
      const obstaclePhrase = primaryBlocker ? `when "${primaryBlocker}" shows up` : 'on any friction today';
      q3 = {
        id: uid('q'),
        origin: 'onboarding',
        title: `Run a ${q3Mins}m Adaptation check ${obstaclePhrase}`,
        lowEnergyTitle: 'Write 1 sentence naming what slowed you down today',
        type: 'daily',
        category: primaryTemplates[0].cat,
        difficulty: 'easy',
        xp: 25,
        completed: false,
        completedDates: [],
        priority: true,
        goalId: primaryGoal,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      };
    }

    return [
      {
        id: uid('q'),
        origin: 'onboarding',
        title: makeTitle(primaryTemplates[0], q1Mins, customLbl),
        lowEnergyTitle: makeLow(primaryTemplates[0], customLbl),
        type: 'daily',
        category: primaryTemplates[0].cat,
        difficulty: q1Mins >= 25 ? 'hard' : q1Mins >= 10 ? 'medium' : 'easy',
        xp: q1Mins >= 25 ? 35 : 25,
        completed: false,
        completedDates: [],
        priority: true,
        goalId: primaryGoal,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      },
      {
        id: uid('q'),
        origin: 'onboarding',
        title: makeTitle(secondTpl, q2Mins, secondLbl),
        lowEnergyTitle: makeLow(secondTpl, secondLbl),
        type: 'daily',
        category: secondTpl.cat,
        difficulty: 'easy',
        xp: 20,
        completed: false,
        completedDates: [],
        priority: true,
        goalId: secondGoalId,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      },
      q3
    ];
  }

  function finish() {
    exitDemoMode();
    const st = getState();
    const wasOnboarded = Boolean(st.onboarded);
    const chosenGoals = draft.goals.length ? [...draft.goals] : ['discipline'];
    const primaryId = chosenGoals.includes(draft.primaryGoal) ? draft.primaryGoal : chosenGoals[0];
    const primaryObj = GOAL_OPTIONS.find((g) => g.id === primaryId) || GOAL_OPTIONS[0];
    const focusLabel = primaryId === 'custom' && draft.customGoal ? draft.customGoal : primaryObj.label;
    const dailyMins = draft.dailyMinutes || 15;

    st.onboarded = true;
    st.profile.name = draft.name || st.profile.name || 'Adapter';
    st.profile.goals = chosenGoals;
    st.profile.customGoal = draft.customGoal;
    st.profile.primaryGoal = primaryId;
    st.profile.focus = focusLabel;
    st.profile.blockers = [...draft.blockers];
    st.profile.blocker = draft.blockers[0] || '';
    st.profile.dailyMinutes = dailyMins;
    st.profile.dailyLabel = `${dailyMins} minutes`;
    st.profile.productiveWindow = draft.productiveWindow || st.profile.productiveWindow || 'It varies by day';
    st.profile.motivation = draft.motivation || st.profile.motivation || 'Seeing clear visual progress';
    if (draft.goal90) {
      st.profile.goal90 = draft.goal90;
      st.map90.objective = draft.goal90;
    }

    const generated = buildGoalQuests(chosenGoals, primaryId, draft.customGoal, dailyMins, st.profile.blocker);

    // Preserve ALL custom quests, completed quests, adaptation/experiment/lesson quests, XP, history!
    // Only replace untouched INCOMPLETE starter/onboarding quests, and never duplicate existing titles.
    const preserved = st.quests.filter((q) => {
      if (q.completed) return true;
      const isStarter = q.origin === 'starter' || q.origin === 'onboarding' || String(q.id).startsWith('q_start_');
      return !isStarter;
    });

    const existingTitles = new Set(preserved.map((q) => normalizeText(q.title)));
    const freshToAdd = generated.filter((gq) => !existingTitles.has(normalizeText(gq.title)));

    // Keep priority capped at 3 cleanly without erasing custom quests
    const existingPriorityCount = preserved.filter((q) => q.priority && !q.completed).length;
    let slots = Math.max(0, 3 - existingPriorityCount);
    freshToAdd.forEach((gq) => {
      if (slots > 0) {
        gq.priority = true;
        slots -= 1;
      } else {
        gq.priority = false;
      }
    });

    st.quests = [...preserved, ...freshToAdd];
    // Ensure fresh onboarding places new starter quests at top for immediate clarity
    if (!wasOnboarded) {
      st.quests = [...freshToAdd, ...preserved];
    }

    saveState();
    modal.remove();
    switchToApp('home');
    showToast(
      wasOnboarded
        ? 'Goals updated! All your custom quests, completed quests, and XP were preserved.'
        : `Welcome, ${st.profile.name}! Your personalized HQ is ready.`,
      'success'
    );
  }

  render();
}

/* ==================== HOME HQ DASHBOARD ==================== */
function renderHomeTab(container) {
  const s = getState();
  const info = getLevelInfo(s.xp);
  const nextReward = getNextReward(s);
  const today = localDateISO();
  const name = s.profile.name || 'Adapter';
  let greeting = `Welcome, ${name}.`;
  if (s.xp > 0 || s.lastActiveDate) {
    const hr = new Date().getHours();
    const part = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    greeting = `${part}, ${name}.`;
  }

  const priority = s.quests.filter((q) => q.priority).slice(0, 3);
  const shownQuests = priority.length ? priority : s.quests.slice(0, 3);
  const doneCount = shownQuests.filter((q) => q.completed).length;
  const secondaryGoals = (s.profile.goals || [])
    .filter((g) => g !== s.profile.primaryGoal)
    .map((gid) => GOAL_OPTIONS.find((x) => x.id === gid)?.label || gid);

  const lastAdapt = s.adaptations.length ? s.adaptations[s.adaptations.length - 1] : null;
  const activeExp = (s.experiments?.active || [])[0] || null;
  const todayCheck = s.checkins?.[today]?.[activeCheckinSlot] || null;

  // Weekly 7-day bars
  const weekDays = [];
  for (let i = 6; i >= 0; i--) {
    const iso = daysAgoISO(i);
    const parts = iso.split('-').map(Number);
    const lbl = new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString('en-US', { weekday: 'short' });
    weekDays.push({ iso, lbl, cnt: s.activityByDay[iso] || 0 });
  }
  const maxDay = Math.max(3, ...weekDays.map((d) => d.cnt));

  // One honest observation
  const realAdapts = s.adaptations.filter((a) => !a.isSample);
  let oneObs = 'Complete a few quests or adaptations to unlock real behavioral observations.';
  if (realAdapts.length >= 1) {
    oneObs = `You have saved ${pluralize(realAdapts.length, 'real strategy')} — review outcomes in My Patterns as your log grows.`;
  }

  container.innerHTML = `
    <!-- HQ Hero -->
    <div class="hq-hero">
      <div class="hq-grid">
        <div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-bottom:8px;">
            <span class="badge" style="color:${info.rankObj.color}; border-color:${info.rankObj.color};">${escapeHtml(info.rank)}</span>
            <span class="muted" style="font-size:0.82rem;">${escapeHtml(s.profile.specialization || 'The Strategist')}</span>
            <button type="button" class="btn btn-ghost btn-sm" id="home-tour-btn" style="margin-left:auto; min-height:28px; padding:2px 10px;">? Quick Tour</button>
          </div>
          <h1 style="font-size:clamp(1.6rem, 3.2vw, 2.3rem); margin-bottom:4px;">${escapeHtml(greeting)}</h1>
          <p style="margin-bottom:10px; color:var(--text-2);">
            Primary focus: <strong style="color:var(--text);">${escapeHtml(s.profile.focus)}</strong>
            ${secondaryGoals.length ? `<span class="muted"> · Also tracking: ${escapeHtml(secondaryGoals.slice(0, 2).join(', '))}${secondaryGoals.length > 2 ? ` +${secondaryGoals.length - 2}` : ''}</span>` : ''}
          </p>
          ${s.settings.gamification ? `
            <div style="display:flex; justify-content:space-between; font-size:0.84rem; margin-bottom:6px;">
              <strong>Level ${info.level}</strong>
              <span style="color:var(--accent); font-weight:600;">${info.levelXp} / ${info.neededXp} XP <span class="muted">(${info.totalXp} total)</span></span>
            </div>
            <div class="xp-bar-track" style="margin-bottom:12px;"><div class="xp-bar-fill" style="width:${info.pct}%;"></div></div>
          ` : ''}
          <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center;">
            <button type="button" class="btn btn-primary" id="hq-start-mission">${iconSvg('bolt', 16)} Start Today's Mission</button>
            <button type="button" class="btn btn-secondary btn-sm" id="hq-go-adapt">${iconSvg('puzzle', 15)} Adapt</button>
            <button type="button" class="btn btn-ghost btn-sm" id="hq-go-focus">${iconSvg('timer', 15)} Focus</button>
          </div>
          ${nextReward ? `
            <div class="muted" style="margin-top:10px; font-size:0.8rem;">
              Next reward: <strong style="color:var(--achievement);">${escapeHtml(nextReward.item.name)}</strong> (${nextReward.current}/${nextReward.target} · ${escapeHtml(nextReward.item.milestone.label)})
            </div>
          ` : ''}
        </div>
        <div id="home-avatar-slot"></div>
      </div>
    </div>

    <!-- Low Energy Mode & Rest Day -->
    <div class="low-energy-banner" style="margin-bottom:18px;">
      <div>
        <strong style="font-size:0.9rem;">${s.lowEnergyMode ? 'Low Energy Mode Active' : 'Low Energy Mode'}</strong>
        <span class="muted" style="margin-left:6px; font-size:0.82rem;">Swaps quests for genuinely doable 2–5 minute alternatives. No XP penalties.</span>
      </div>
      <div style="display:flex; gap:8px;">
        <button type="button" class="btn ${s.lowEnergyMode ? 'btn-primary' : 'btn-ghost'} btn-sm" id="hq-low-energy-btn">${s.lowEnergyMode ? 'Switch to Full Quests' : 'Enable Low Energy'}</button>
        <button type="button" class="btn btn-ghost btn-sm" id="hq-rest-day-btn">Take Rest Day</button>
      </div>
    </div>

    <!-- Priority Quests + 7-Day Activity -->
    <div class="split-wide" style="margin-bottom:18px;">
      <div class="card">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h2 style="font-size:1.15rem; margin:0;">Today's 3 Priority Quests</h2>
          <span class="badge badge-success">${doneCount} / ${shownQuests.length}</span>
        </div>
        <div style="display:flex; flex-direction:column; gap:10px;" id="hq-priority-list">
          ${shownQuests.map((q) => renderQuestItemHTML(q, s)).join('')}
        </div>
        <div style="margin-top:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <span class="muted" style="font-size:0.8rem;">${s.settings.showStreaks ? `Optional streak: ${pluralize(s.streak, 'day')}` : 'Streaks hidden'} · Daily budget: ${s.profile.dailyMinutes}m</span>
          <button type="button" class="btn btn-ghost btn-sm" id="hq-all-quests">Manage All Quests →</button>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:16px;">
        <div class="card">
          <h2 style="font-size:1.1rem; margin-bottom:10px;">7-Day Activity</h2>
          <div style="display:flex; align-items:flex-end; justify-content:space-between; gap:8px; height:120px;">
            ${weekDays.map((d) => {
              const h = d.cnt ? Math.max(12, Math.round((d.cnt / maxDay) * 100)) : 6;
              return `<div style="flex:1; display:flex; flex-direction:column; align-items:center; gap:5px; height:100%; justify-content:flex-end;">
                <div style="width:100%; max-width:26px; height:${h}%; background:${d.cnt ? 'var(--accent)' : 'var(--border)'}; border-radius:6px 6px 2px 2px;" title="${d.iso}: ${d.cnt} actions"></div>
                <span class="muted" style="font-size:0.72rem;">${d.lbl}</span>
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="card-subtle">
          <div class="eyebrow" style="margin-bottom:4px;">90-Day Objective</div>
          <p style="margin:0 0 8px; color:var(--text); font-weight:500; font-size:0.9rem;">${escapeHtml(s.map90.objective || s.profile.goal90)}</p>
          <button type="button" class="btn btn-ghost btn-sm" id="hq-go-map">Open 90-Day Map →</button>
        </div>
      </div>
    </div>

    <!-- Expandable Quick Tools (Progressive Disclosure) -->
    <div class="grid-2" style="margin-bottom:18px;">
      <details class="panel-expand" open>
        <summary>Quick Check-In (Energy &amp; Mood)</summary>
        <div class="chip-group" style="margin-bottom:10px;">
          ${['morning', 'afternoon', 'evening'].map((sl) =>
            `<button type="button" class="chip ${activeCheckinSlot === sl ? 'selected' : ''}" data-hq-ci="${sl}">${sl[0].toUpperCase() + sl.slice(1)}</button>`
          ).join('')}
        </div>
        <form id="hq-ci-form" style="display:flex; flex-direction:column; gap:8px;">
          <div class="grid-2" style="gap:8px;">
            <label class="muted">Energy (1–5)<input type="range" name="energy" min="1" max="5" value="${todayCheck?.energy || 3}" style="width:100%;" /></label>
            <label class="muted">Mood (1–5)<input type="range" name="mood" min="1" max="5" value="${todayCheck?.mood || 3}" style="width:100%;" /></label>
          </div>
          <input name="note" class="input" placeholder="Quick note (1 line)..." value="${escapeHtml(todayCheck?.note || '')}" />
          <button type="submit" class="btn btn-secondary btn-sm">Save ${activeCheckinSlot} check-in (+5 XP)</button>
        </form>
      </details>

      <details class="panel-expand" open>
        <summary>Continue &amp; Snapshot</summary>
        <div style="display:flex; flex-direction:column; gap:10px;">
          <div class="card-subtle" style="font-size:0.84rem;"><strong>Observation:</strong> ${escapeHtml(oneObs)}</div>
          ${activeExp ? `<div class="card-subtle" style="font-size:0.84rem;"><strong>Active Experiment:</strong> ${escapeHtml(activeExp.name)} (${activeExp.logs.length}/${activeExp.durationDays} days) <button type="button" class="nav-link" id="hq-open-exp" style="padding:0 4px;">Open →</button></div>` : ''}
          ${lastAdapt ? `<div class="card-subtle" style="font-size:0.84rem;"><strong>Latest Strategy:</strong> ${escapeHtml(lastAdapt.execute)}</div>` : ''}
          ${s.badges.length ? `<div style="display:flex; flex-wrap:wrap; gap:6px;">${s.badges.slice(-3).map((id) => {
            const b = ACHIEVEMENTS.find((x) => x.id === id);
            return b ? `<span class="badge badge-achievement">${escapeHtml(b.name)}</span>` : '';
          }).join('')}</div>` : ''}
        </div>
      </details>
    </div>
  `;

  // Mount interactive 3D avatar preview
  const avSlot = container.querySelector('#home-avatar-slot');
  if (avSlot) homeAvatarCtrl = mountAvatarViewer(avSlot, s.avatar, s.xp, { compact: true });

  // Listeners
  container.querySelector('#home-tour-btn')?.addEventListener('click', openQuickTour);
  container.querySelector('#hq-go-adapt')?.addEventListener('click', () => switchToApp('adapt'));
  container.querySelector('#hq-go-focus')?.addEventListener('click', () => switchToApp('focus'));
  container.querySelector('#hq-all-quests')?.addEventListener('click', () => switchToApp('quests'));
  container.querySelector('#hq-go-map')?.addEventListener('click', () => switchToApp('map90'));
  container.querySelector('#hq-open-exp')?.addEventListener('click', () => switchToApp('experiments'));
  container.querySelector('#hq-start-mission')?.addEventListener('click', () => {
    const firstOpen = shownQuests.find((q) => !q.completed);
    if (firstOpen) {
      s.focusTimer.linkedQuestId = firstOpen.id;
      saveState();
      switchToApp('focus');
    } else {
      switchToApp('adapt');
    }
  });
  container.querySelector('#hq-low-energy-btn')?.addEventListener('click', () => {
    s.lowEnergyMode = !s.lowEnergyMode;
    saveState();
    renderHomeTab(container);
    showToast(s.lowEnergyMode ? 'Low Energy Mode on — smaller starter steps active.' : 'Switched back to full quests.');
  });
  container.querySelector('#hq-rest-day-btn')?.addEventListener('click', () => {
    if (!s.restDays.includes(today)) {
      s.restDays.push(today);
      s.lastActiveDate = today;
      saveState();
    }
    showToast('Rest day logged — zero XP or streak penalties. Recovery matters.', 'success');
  });

  bindQuestActions(container, () => renderHomeTab(container));

  container.querySelectorAll('[data-hq-ci]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeCheckinSlot = btn.dataset.hqCi;
      renderHomeTab(container);
    });
  });
  container.querySelector('#hq-ci-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    s.checkins[today] = s.checkins[today] || {};
    s.checkins[today][activeCheckinSlot] = {
      energy: Number(fd.get('energy')),
      mood: Number(fd.get('mood')),
      note: String(fd.get('note') || '').trim(),
      ts: new Date().toISOString()
    };
    s.lifetimeStats.reflectionsLogged += 1;
    const res = recordEvent({ dedupeKey: `ci_${today}_${activeCheckinSlot}`, type: 'daily_checkin', xp: 5, categoryId: 'emotional' });
    handleRewardFeedback(res);
    showToast(`${activeCheckinSlot[0].toUpperCase() + activeCheckinSlot.slice(1)} check-in saved.`, 'success');
  });
}

/* ==================== QUESTS ==================== */
function renderQuestItemHTML(q, s) {
  const cat = s.categories.find((c) => c.id === q.category);
  const displayTitle = s.lowEnergyMode && !q.completed && q.lowEnergyTitle ? q.lowEnergyTitle : q.title;
  return `
    <div class="quest-row ${q.completed ? 'completed' : ''}">
      <div style="display:flex; align-items:flex-start; gap:10px; flex:1; min-width:0;">
        <button type="button" class="quest-check-btn ${q.completed ? 'done' : ''}" data-q-toggle="${escapeHtml(q.id)}" aria-label="Complete ${escapeHtml(displayTitle)}" ${q.completed ? 'disabled' : ''}>
          ${q.completed ? iconSvg('check', 14) : ''}
        </button>
        <div style="min-width:0; flex:1;">
          <div style="font-weight:500; color:${q.completed ? 'var(--success)' : 'var(--text)'}; text-decoration:${q.completed ? 'line-through' : 'none'};">${escapeHtml(displayTitle)}</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:4px; align-items:center;">
            <span class="muted" style="font-size:0.75rem; color:${cat?.color || 'var(--text-3)'};">${escapeHtml(cat ? cat.name : q.category)}</span>
            <span class="badge badge-secondary" style="font-size:0.68rem; padding:1px 7px;">${escapeHtml(q.type || 'daily')}</span>
            ${s.lowEnergyMode && !q.completed ? '<span class="badge badge-pink" style="font-size:0.68rem; padding:1px 7px;">Low Energy</span>' : ''}
          </div>
        </div>
      </div>
      <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
        <span class="badge ${q.completed ? 'badge-success' : ''}">+${q.xp} XP</span>
        <button type="button" class="btn btn-ghost btn-sm" data-q-del="${escapeHtml(q.id)}" style="min-height:30px; padding:2px 8px;" aria-label="Delete quest">×</button>
      </div>
    </div>
  `;
}

function bindQuestActions(container, rerender) {
  const s = getState();
  container.querySelectorAll('[data-q-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = s.quests.find((x) => x.id === btn.dataset.qToggle);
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
      handleRewardFeedback(res);
      showToast(`Quest complete! +${res.xpDelta} XP`, 'success');
      rerender();
    });
  });
  container.querySelectorAll('[data-q-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      s.quests = s.quests.filter((x) => x.id !== btn.dataset.qDel);
      saveState();
      rerender();
    });
  });
}

function renderQuestsTab(container) {
  const s = getState();
  const qTypes = ['daily', 'weekly', 'personal', 'recovery', 'learning', 'experiment', 'milestone', 'challenge'];
  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Action System</div>
        <h1 style="font-size:1.85rem; margin:0;">Quests &amp; Habits</h1>
        <p class="muted" style="margin:4px 0 0;">Lifetime completed: <strong>${s.lifetimeStats.questsCompleted}</strong> · Duplicate XP is strictly blocked.</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" id="q-new-day-btn">Start New Day (Reset Checkboxes)</button>
    </div>

    <div class="card" style="margin-bottom:20px;">
      <h2 style="font-size:1.1rem; margin-bottom:12px;">Create Quest</h2>
      <form id="q-add-form" style="display:flex; flex-direction:column; gap:10px;">
        <input name="title" class="input" placeholder="Specific action (e.g., Study biology notes for 20 min)" required maxlength="100" />
        <input name="lowEnergyTitle" class="input" placeholder="Optional Low Energy alternative (e.g., Read 1 page of notes)" maxlength="100" />
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <select name="category" class="select" style="flex:1; min-width:140px;">
            ${s.categories.filter((c) => !c.hidden).map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
          </select>
          <select name="type" class="select" style="flex:1; min-width:120px;">
            ${qTypes.map((t) => `<option value="${t}">${t[0].toUpperCase() + t.slice(1)}</option>`).join('')}
          </select>
          <select name="xp" class="select" style="width:130px;">
            <option value="15">Easy (+15 XP)</option>
            <option value="25" selected>Medium (+25 XP)</option>
            <option value="40">Hard (+40 XP)</option>
          </select>
          <button type="submit" class="btn btn-primary">Add Quest</button>
        </div>
      </form>
    </div>

    <div class="card">
      <h2 style="font-size:1.1rem; margin-bottom:12px;">All Quests (${s.quests.length})</h2>
      <div style="display:flex; flex-direction:column; gap:10px;">
        ${s.quests.length ? s.quests.map((q) => renderQuestItemHTML(q, s)).join('') : '<p class="muted">No quests yet — add one above or complete onboarding.</p>'}
      </div>
    </div>
  `;

  container.querySelector('#q-add-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const title = String(fd.get('title')).trim();
    if (!title) return;
    s.quests.unshift({
      id: uid('q'),
      origin: 'custom',
      title,
      lowEnergyTitle: String(fd.get('lowEnergyTitle') || '').trim() || `2-minute start: ${title.slice(0, 50)}`,
      type: String(fd.get('type')),
      category: String(fd.get('category')),
      difficulty: Number(fd.get('xp')) >= 35 ? 'hard' : Number(fd.get('xp')) >= 25 ? 'medium' : 'easy',
      xp: Number(fd.get('xp')),
      completed: false,
      completedDates: [],
      priority: s.quests.filter((x) => x.priority).length < 3,
      goalId: s.profile.primaryGoal,
      experimentId: null,
      substeps: [],
      reminderTime: '',
      createdAt: localDateISO()
    });
    saveState();
    showToast('Quest created.', 'success');
    renderQuestsTab(container);
  });

  container.querySelector('#q-new-day-btn')?.addEventListener('click', () => {
    s.quests.forEach((q) => { if (q.type === 'daily') q.completed = false; });
    saveState();
    showToast('Daily quests refreshed — lifetime completions preserved.');
    renderQuestsTab(container);
  });

  bindQuestActions(container, () => renderQuestsTab(container));
}

/* ==================== 3D CHARACTER & EVOLUTION ==================== */
function renderCharacterTab(container) {
  const s = getState();
  const info = getLevelInfo(s.xp);
  const spec = getSpecializationObj(s.profile.specialization);
  const slots = ['clothing', 'shoes', 'accessory', 'aura', 'environment'];

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Character Evolution</div>
        <h1 style="font-size:1.85rem; margin:0;">My Character</h1>
        <p class="muted" style="margin:4px 0 0;">Customize your 3D avatar and unlock gear through real actions—missed days never damage your avatar.</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="btn btn-secondary btn-sm" id="char-camera-btn">Photo / Camera Assist</button>
        <button type="button" class="btn btn-primary btn-sm" id="char-share-btn">Share Card</button>
      </div>
    </div>

    <div class="split-wide split-char" style="margin-bottom:20px;">
      <div>
        <div id="char-3d-stage" style="height:400px;"></div>
        <div class="card-subtle" style="margin-top:12px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div>
            <strong style="font-family:var(--font-display); font-size:1.1rem;">${escapeHtml(s.profile.name)} · ${escapeHtml(spec.id)}</strong>
            <div class="muted" style="font-size:0.8rem;">Level ${info.level} · ${escapeHtml(info.rank)} · ${info.totalXp} Total XP</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="char-save-evo">Save Look Snapshot</button>
        </div>
      </div>

      <!-- Manual Creator Controls -->
      <div class="card" style="display:flex; flex-direction:column; gap:12px;">
        <h2 style="font-size:1.15rem; margin:0;">Customize Appearance</h2>
        <div class="grid-2" style="gap:10px;">
          <div>
            <label class="label" for="av-build">Body Build</label>
            <select id="av-build" class="select">${AVATAR_OPTIONS.builds.map((b) => `<option value="${b.id}" ${s.avatar.build === b.id ? 'selected' : ''}>${b.label}</option>`).join('')}</select>
          </div>
          <div>
            <label class="label" for="av-skin">Skin Tone</label>
            <select id="av-skin" class="select">${AVATAR_OPTIONS.skinTones.map((t) => `<option value="${t.id}" ${s.avatar.skinTone === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
          </div>
          <div>
            <label class="label" for="av-hair">Hairstyle</label>
            <select id="av-hair" class="select">${AVATAR_OPTIONS.hairStyles.map((h) => `<option value="${h.id}" ${s.avatar.hairStyle === h.id ? 'selected' : ''}>${h.label}</option>`).join('')}</select>
          </div>
          <div>
            <label class="label" for="av-haircol">Hair Color</label>
            <select id="av-haircol" class="select">${AVATAR_OPTIONS.hairColors.map((h) => `<option value="${h.id}" ${s.avatar.hairColor === h.id ? 'selected' : ''}>${h.label}</option>`).join('')}</select>
          </div>
          <div>
            <label class="label" for="av-theme">Color Theme</label>
            <select id="av-theme" class="select">${AVATAR_OPTIONS.themes.map((t) => `<option value="${t.id}" ${s.avatar.theme === t.id ? 'selected' : ''}>${t.label}</option>`).join('')}</select>
          </div>
          <div>
            <label class="label" for="av-pose">Pose</label>
            <select id="av-pose" class="select">${AVATAR_OPTIONS.poses.map((p) => `<option value="${p.id}" ${s.avatar.pose === p.id ? 'selected' : ''}>${p.label}</option>`).join('')}</select>
          </div>
        </div>
        <div>
          <label class="label" for="av-spec">Specialization</label>
          <select id="av-spec" class="select">${SPECIALIZATIONS.map((sp) => `<option value="${sp.id}" ${s.profile.specialization === sp.id ? 'selected' : ''}>${sp.id} — ${escapeHtml(sp.desc)}</option>`).join('')}</select>
        </div>
      </div>
    </div>

    <!-- Before / After Draggable Comparison -->
    <div class="card" style="margin-bottom:20px;">
      <h2 style="font-size:1.15rem; margin-bottom:6px;">Evolution Comparison (Starting vs. Current)</h2>
      <p class="muted" style="font-size:0.82rem; margin-bottom:10px;">Drag the slider to compare your starter gear against your current evolved look.</p>
      <div class="compare-wrap">
        <div class="compare-layer">
          <canvas id="cmp-after" width="600" height="320" style="width:100%; height:100%;"></canvas>
          <span class="badge" style="position:absolute; right:10px; top:10px;">Current</span>
        </div>
        <div class="compare-layer compare-overlay" id="cmp-overlay" style="width:50%;">
          <canvas id="cmp-before" width="600" height="320" style="width:600px; max-width:none; height:100%;"></canvas>
          <span class="badge badge-secondary" style="position:absolute; left:10px; top:10px;">Starting</span>
        </div>
        <input type="range" class="compare-range" id="cmp-slider" min="5" max="95" value="50" aria-label="Compare starting and current avatar" />
      </div>
    </div>

    <!-- Inventory & Upcoming Rewards -->
    <div class="card">
      <h2 style="font-size:1.15rem; margin-bottom:12px;">Gear &amp; Cosmetic Inventory (${s.inventory.length} / ${COSMETIC_ITEMS.length} unlocked)</h2>
      ${slots.map((slot) => `
        <div style="margin-bottom:16px;">
          <div class="eyebrow">${slot}</div>
          <div class="grid-4" style="gap:10px;">
            ${COSMETIC_ITEMS.filter((i) => i.slot === slot).map((item) => {
              const unlocked = s.inventory.includes(item.id);
              const equipped = s.avatar[slot] === item.id;
              return `
                <div class="inv-item ${equipped ? 'equipped' : unlocked ? 'unlocked' : 'locked'}">
                  <div style="display:flex; justify-content:space-between; align-items:center;">
                    <strong style="font-size:0.86rem;">${escapeHtml(item.name)}</strong>
                    ${equipped ? '<span class="badge badge-success" style="font-size:0.65rem;">On</span>' : ''}
                  </div>
                  <p class="muted" style="font-size:0.75rem; margin:0;">${escapeHtml(item.desc)}</p>
                  <div class="muted" style="font-size:0.7rem;">${unlocked ? escapeHtml(item.milestone.label) : `Unlock: ${escapeHtml(item.milestone.label)}`}</div>
                  ${unlocked
                    ? `<button type="button" class="btn ${equipped ? 'btn-ghost' : 'btn-secondary'} btn-sm" data-equip-slot="${slot}" data-equip-id="${item.id}" style="margin-top:4px; min-height:30px;">${equipped ? 'Equipped' : 'Equip'}</button>`
                    : `<span class="badge badge-secondary" style="margin-top:4px; justify-content:center; font-size:0.68rem;">Locked</span>`}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;

  // Mount 3D viewer
  const stage = container.querySelector('#char-3d-stage');
  charAvatarCtrl = mountAvatarViewer(stage, s.avatar, s.xp);

  // Draw before/after comparison
  const beforeCv = container.querySelector('#cmp-before');
  const afterCv = container.querySelector('#cmp-after');
  if (beforeCv) drawAvatar2D(beforeCv, s.startingAvatar, 0, { scale: 0.96 });
  if (afterCv) drawAvatar2D(afterCv, s.avatar, s.xp, { scale: 0.96 });
  container.querySelector('#cmp-slider')?.addEventListener('input', (e) => {
    container.querySelector('#cmp-overlay').style.width = `${e.target.value}%`;
  });

  // Live customization updates
  const bind = (id, key) => {
    container.querySelector(id)?.addEventListener('change', (e) => {
      s.avatar[key] = e.target.value;
      saveState();
      if (charAvatarCtrl) charAvatarCtrl.update(s.avatar, s.xp);
      if (afterCv) drawAvatar2D(afterCv, s.avatar, s.xp, { scale: 0.96 });
    });
  };
  bind('#av-build', 'build');
  bind('#av-skin', 'skinTone');
  bind('#av-hair', 'hairStyle');
  bind('#av-haircol', 'hairColor');
  bind('#av-theme', 'theme');
  bind('#av-pose', 'pose');

  container.querySelector('#av-spec')?.addEventListener('change', (e) => {
    s.profile.specialization = e.target.value;
    saveState();
    renderCharacterTab(container);
  });

  container.querySelectorAll('[data-equip-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      s.avatar[btn.dataset.equipSlot] = btn.dataset.equipId;
      saveState();
      showToast('Item equipped!', 'success');
      renderCharacterTab(container);
    });
  });

  container.querySelector('#char-save-evo')?.addEventListener('click', () => {
    saveEvolutionSnapshot(`Level ${info.level} Snapshot`, 'Saved Appearance');
    showToast('Appearance saved to your Evolution Timeline.', 'success');
  });
  container.querySelector('#char-share-btn')?.addEventListener('click', openShareCardModal);
  container.querySelector('#char-camera-btn')?.addEventListener('click', () => {
    openCameraAvatarModal({
      onApplyBuild: (preset) => {
        s.avatar.build = preset;
        saveState();
        showToast(`Applied "${preset}" build preset.`);
        renderCharacterTab(container);
      }
    });
  });
}

/* ==================== PROGRESS (RADAR + REPLAY + BADGES) ==================== */
function renderProgressTab(container) {
  const s = getState();
  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Visible Growth</div>
        <h1 style="font-size:1.85rem; margin:0;">Progress &amp; Replay</h1>
        <p class="muted" style="margin:4px 0 0;">Interactive radar, achievement showcase, and recorded timeline replay.</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" id="prog-share-btn">Share 1080×1920 Card</button>
    </div>

    <div id="prog-radar-slot" style="margin-bottom:20px;"></div>
    <div id="prog-replay-slot" style="margin-bottom:20px;"></div>

    <div class="card" style="margin-bottom:20px;">
      <h2 style="font-size:1.15rem; margin-bottom:12px;">Achievement Badges (${s.badges.length} / ${ACHIEVEMENTS.length})</h2>
      <div class="grid-3">
        ${ACHIEVEMENTS.map((a) => {
          const unlocked = s.badges.includes(a.id);
          return `<div class="card-subtle" style="opacity:${unlocked ? '1' : '0.5'}; border-color:${unlocked ? 'var(--achievement)' : 'var(--border)'};">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
              <span style="color:${unlocked ? 'var(--achievement)' : 'var(--text-3)'};">${iconSvg(a.icon, 18)}</span>
              <span class="badge ${unlocked ? 'badge-achievement' : 'badge-secondary'}">${unlocked ? 'Unlocked' : 'Locked'}</span>
            </div>
            <strong style="font-size:0.94rem;">${escapeHtml(a.name)}</strong>
            <p class="muted" style="font-size:0.8rem; margin:4px 0 0;">${escapeHtml(a.desc)}</p>
          </div>`;
        }).join('')}
      </div>
    </div>

    <details class="panel-expand">
      <summary>Customize Development Categories (Rename, Hide, Reorder)</summary>
      <div id="prog-cat-custom" style="display:flex; flex-direction:column; gap:8px;"></div>
    </details>
  `;

  renderRadarSection(container.querySelector('#prog-radar-slot'), {
    onStartQuest: (cat) => {
      s.quests.unshift({
        id: uid('q'),
        title: `15-minute ${cat.name} action`,
        lowEnergyTitle: `3-minute ${cat.name} starter`,
        type: 'daily',
        category: cat.id,
        difficulty: 'easy',
        xp: 20,
        completed: false,
        completedDates: [],
        priority: true,
        goalId: s.profile.primaryGoal,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      });
      saveState();
      showToast(`Added ${cat.name} quest!`, 'success');
      switchToApp('quests');
    }
  });
  renderReplayPanel(container.querySelector('#prog-replay-slot'));
  renderCategoryCustomizer(container.querySelector('#prog-cat-custom'), () => renderProgressTab(container));
  container.querySelector('#prog-share-btn')?.addEventListener('click', openShareCardModal);
}

/* ==================== INTERACTIVE LEARN LIBRARY (21 LESSONS) ==================== */
function renderLessonDiagram(kind) {
  if (kind === 'loop') {
    return `<svg width="100%" height="56" viewBox="0 0 260 56" aria-hidden="true"><rect x="6" y="12" width="68" height="32" rx="8" fill="#0D1420" stroke="#00D4FF"/><text x="40" y="32" fill="#F8FAFC" font-size="10" text-anchor="middle">CUE</text><path d="M78 28h18" stroke="#64748B" stroke-width="2"/><rect x="96" y="12" width="68" height="32" rx="8" fill="#0D1420" stroke="#6366F1"/><text x="130" y="32" fill="#F8FAFC" font-size="10" text-anchor="middle">ACTION</text><path d="M168 28h18" stroke="#64748B" stroke-width="2"/><rect x="186" y="12" width="68" height="32" rx="8" fill="#0D1420" stroke="#34D399"/><text x="220" y="32" fill="#F8FAFC" font-size="10" text-anchor="middle">RESULT</text></svg>`;
  }
  return `<svg width="100%" height="56" viewBox="0 0 260 56" aria-hidden="true"><circle cx="50" cy="28" r="14" fill="rgba(0,212,255,0.18)" stroke="#00D4FF"/><circle cx="130" cy="28" r="18" fill="rgba(99,102,241,0.22)" stroke="#6366F1"/><circle cx="210" cy="28" r="14" fill="rgba(52,211,153,0.18)" stroke="#34D399"/><line x1="64" y1="28" x2="112" y2="28" stroke="#475569" stroke-width="2"/><line x1="148" y1="28" x2="196" y2="28" stroke="#475569" stroke-width="2"/></svg>`;
}

function renderLearnTab(container) {
  const s = getState();
  const filtered = LESSONS.filter((l) => learnFilterCat === 'all' || l.category === learnFilterCat);

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Verified Educational Library</div>
        <h1 style="font-size:1.85rem; margin:0;">Learn the Science of Behavior</h1>
        <p class="muted" style="margin:4px 0 0;">${LESSONS.length} interactive lessons · ${Object.keys(SOURCES).length} verified sources · Educational only, not medical advice.</p>
      </div>
      <select id="learn-filter-cat" class="select" style="width:auto; min-height:36px; font-size:0.82rem;">
        <option value="all">All topics</option>
        ${CATEGORY_LIST.map((c) => `<option value="${c.id}" ${learnFilterCat === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
      </select>
    </div>

    <div class="grid-2">
      ${filtered.map((l) => {
        const prog = s.lessonProgress?.[l.id];
        return `
          <article class="card" style="display:flex; flex-direction:column; gap:10px;">
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="badge">${escapeHtml(l.tag)} · ${l.readMin}m</span>
              ${prog?.answered ? '<span class="badge badge-success">Completed</span>' : ''}
            </div>
            <h2 style="font-size:1.15rem; margin:0;">${escapeHtml(l.title)}</h2>
            ${renderLessonDiagram(l.diagram)}
            <p style="font-size:0.88rem; margin:0;">${escapeHtml(l.summary)}</p>
            <div class="card-subtle" style="font-size:0.82rem;"><strong>Example:</strong> ${escapeHtml(l.scenario)}</div>
            <div style="font-size:0.82rem;">
              <strong style="display:block; margin-bottom:6px;">Quick check: ${escapeHtml(l.question)}</strong>
              <div style="display:flex; flex-direction:column; gap:5px;">
                ${l.options.map((opt, idx) => `
                  <button type="button" class="btn btn-ghost btn-sm" data-les-ans="${l.id}:${idx}" style="justify-content:flex-start; text-align:left; white-space:normal; min-height:34px; border-color:${prog?.choice === idx ? (idx === l.correctIndex ? 'var(--success)' : 'var(--danger)') : 'var(--border)'};">${escapeHtml(opt)}</button>
                `).join('')}
              </div>
              ${prog?.answered ? `<p style="margin:6px 0 0; font-size:0.8rem; color:${prog.correct ? 'var(--success)' : 'var(--achievement)'};">${escapeHtml(l.feedback)}</p>` : ''}
            </div>
            <div style="margin-top:auto; padding-top:8px; border-top:1px solid var(--border); display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn btn-secondary btn-sm" data-les-quest="${l.id}">+ Add Activity as Quest</button>
                ${l.experimentId ? `<button type="button" class="btn btn-ghost btn-sm" data-les-exp>Try Experiment</button>` : ''}
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${l.sourceIds.map((sid) => {
                  const src = SOURCES[sid];
                  return src ? `<a href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer" style="font-size:0.75rem;" title="${escapeHtml(src.title)}">${escapeHtml(src.authorOrg.split('(')[0].trim())} (${src.year}) ↗</a>` : '';
                }).join(' · ')}
              </div>
            </div>
          </article>
        `;
      }).join('')}
    </div>
  `;

  container.querySelector('#learn-filter-cat')?.addEventListener('change', (e) => {
    learnFilterCat = e.target.value;
    renderLearnTab(container);
  });
  container.querySelectorAll('[data-les-ans]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [lid, idxStr] = btn.dataset.lesAns.split(':');
      const idx = Number(idxStr);
      const lesson = LESSONS.find((x) => x.id === lid);
      if (!lesson) return;
      s.lessonProgress = s.lessonProgress || {};
      s.lessonProgress[lid] = { answered: true, choice: idx, correct: idx === lesson.correctIndex, at: localDateISO() };
      const res = recordEvent({ dedupeKey: `lesson_${lid}`, type: 'lesson_completed', xp: 10, categoryId: lesson.category });
      handleRewardFeedback(res);
      renderLearnTab(container);
    });
  });
  container.querySelectorAll('[data-les-quest]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lesson = LESSONS.find((x) => x.id === btn.dataset.lesQuest);
      if (!lesson) return;
      s.quests.unshift({
        id: uid('q'),
        origin: 'lesson',
        title: lesson.activity,
        lowEnergyTitle: `2m start: ${lesson.activity.slice(0, 50)}`,
        type: 'learning',
        category: lesson.category,
        difficulty: 'easy',
        xp: 20,
        completed: false,
        completedDates: [],
        priority: false,
        goalId: s.profile.primaryGoal,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      });
      saveState();
      showToast('Added lesson activity to Quests!', 'success');
    });
  });
  container.querySelectorAll('[data-les-exp]').forEach((btn) => {
    btn.addEventListener('click', () => switchToApp('experiments'));
  });
}

/* ==================== PROFILE, DATA & SETTINGS ==================== */
function renderProfileTab(container) {
  const s = getState();
  const info = getLevelInfo(s.xp);
  const favs = (s.favoriteStrategies || []).map((id) => s.adaptations.find((a) => a.id === id)).filter(Boolean);

  container.innerHTML = `
    <div style="margin-bottom:18px;">
      <div class="eyebrow">Identity &amp; Controls</div>
      <h1 style="font-size:1.85rem; margin:0;">Profile &amp; Settings</h1>
    </div>

    <div class="split-wide">
      <div class="card">
        <div style="display:flex; gap:14px; align-items:center; margin-bottom:16px;">
          <canvas id="prof-portrait" width="120" height="140" style="width:78px; height:90px; border-radius:14px; border:1px solid var(--border-bright); flex-shrink:0;"></canvas>
          <div>
            <h2 style="margin:0; font-size:1.3rem;">${escapeHtml(s.profile.name)}</h2>
            <div style="color:var(--accent); font-size:0.86rem; font-weight:600;">${escapeHtml(s.profile.title || 'Emerging Strategist')} · ${escapeHtml(s.profile.specialization)}</div>
            <div class="muted" style="font-size:0.8rem;">Level ${info.level} ${escapeHtml(info.rank)} · ${info.totalXp} Total XP</div>
          </div>
        </div>
        <form id="prof-form" style="display:flex; flex-direction:column; gap:12px;">
          <div class="grid-2" style="gap:10px;">
            <div><label class="label" for="pf-name">Display Name</label><input id="pf-name" class="input" value="${escapeHtml(s.profile.name)}" maxlength="32" /></div>
            <div><label class="label" for="pf-title">Custom Title</label><input id="pf-title" class="input" value="${escapeHtml(s.profile.title || '')}" maxlength="40" /></div>
          </div>
          <div><label class="label" for="pf-motto">Personal Motto</label><input id="pf-motto" class="input" value="${escapeHtml(s.profile.motto || '')}" maxlength="100" /></div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <label style="display:flex; gap:8px; align-items:center; cursor:pointer; font-size:0.9rem;"><input type="checkbox" id="pf-gam" ${s.settings.gamification ? 'checked' : ''} /> Enable Gamification (XP, Levels, Badges)</label>
            <label style="display:flex; gap:8px; align-items:center; cursor:pointer; font-size:0.9rem;"><input type="checkbox" id="pf-streak" ${s.settings.showStreaks ? 'checked' : ''} /> Show Optional Streak Counter</label>
            <label style="display:flex; gap:8px; align-items:center; cursor:pointer; font-size:0.9rem;"><input type="checkbox" id="pf-sound" ${s.settings.sounds ? 'checked' : ''} /> Optional Sound Effects (off by default)</label>
            <label style="display:flex; gap:8px; align-items:center; cursor:pointer; font-size:0.9rem;"><input type="checkbox" id="pf-motion" ${s.settings.reducedMotion ? 'checked' : ''} /> Reduced Motion</label>
            <label style="display:flex; gap:8px; align-items:center; cursor:pointer; font-size:0.9rem;"><input type="checkbox" id="pf-simple" ${s.settings.simplifiedUI ? 'checked' : ''} /> Simplified Interface</label>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary btn-sm">Save Preferences</button>
            <button type="button" class="btn btn-secondary btn-sm" id="pf-edit-goals">Edit Multi-Goals</button>
          </div>
        </form>
      </div>

      <div style="display:flex; flex-direction:column; gap:16px;">
        <div class="card">
          <h2 style="font-size:1.1rem; margin-bottom:8px;">Your Local Data &amp; Privacy</h2>
          <p class="muted" style="font-size:0.84rem;">
            Everything lives locally in your browser's <code>localStorage</code>. Clearing browser data or switching devices removes local progress unless you export a JSON backup first.
          </p>
          <div style="display:flex; flex-direction:column; gap:8px;">
            <button type="button" class="btn btn-secondary" id="pf-export">Export Backup (JSON)</button>
            <label class="btn btn-secondary" style="cursor:pointer;">
              Import Validated Backup (JSON)
              <input type="file" id="pf-import" accept="application/json" class="sr-only" />
            </label>
            ${hasPreImportRecovery() ? `<button type="button" class="btn btn-ghost btn-sm" id="pf-restore-recovery">Restore Pre-Import Recovery Backup</button>` : ''}
            <button type="button" class="btn btn-secondary" id="pf-feedback">Send Beta Feedback</button>
            <button type="button" class="btn btn-danger" id="pf-delete-all">Delete All Local Data</button>
          </div>
          <div style="margin-top:14px; padding-top:10px; border-top:1px solid var(--border); display:flex; gap:14px; font-size:0.84rem;">
            <button type="button" class="nav-link" data-open-tab="privacy" style="padding:0;">Privacy Policy</button>
            <button type="button" class="nav-link" data-open-tab="terms" style="padding:0;">Terms &amp; Disclaimer</button>
          </div>
        </div>

        <div class="card">
          <h2 style="font-size:1.1rem; margin-bottom:8px;">Personal Records &amp; Favorite Strategies</h2>
          <div class="muted" style="font-size:0.85rem; margin-bottom:8px;">
            Longest Streak: <strong>${s.longestStreak} ${s.longestStreak === 1 ? 'day' : 'days'}</strong> · Lifetime Quests: <strong>${s.lifetimeStats.questsCompleted}</strong> · Focus Minutes: <strong>${s.lifetimeStats.totalFocusMinutes}</strong>
          </div>
          ${favs.length ? favs.map((f) => `<div class="card-subtle" style="font-size:0.82rem; margin-bottom:6px;">★ ${escapeHtml(f.execute)}</div>`).join('') : '<p class="muted" style="font-size:0.82rem; margin:0;">Star strategies in the Adaptation Engine to pin them here.</p>'}
        </div>
      </div>
    </div>
  `;

  drawAvatar2D(container.querySelector('#prof-portrait'), s.avatar, s.xp, { scale: 0.96 });

  container.querySelector('#prof-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    s.profile.name = container.querySelector('#pf-name').value.trim() || 'Adapter';
    s.profile.title = container.querySelector('#pf-title').value.trim();
    s.profile.motto = container.querySelector('#pf-motto').value.trim();
    s.settings.gamification = container.querySelector('#pf-gam').checked;
    s.settings.showStreaks = container.querySelector('#pf-streak').checked;
    s.settings.sounds = container.querySelector('#pf-sound').checked;
    s.settings.reducedMotion = container.querySelector('#pf-motion').checked;
    s.settings.simplifiedUI = container.querySelector('#pf-simple').checked;
    saveState();
    applyBodyPrefs();
    showToast('Preferences saved!', 'success');
    renderProfileTab(container);
  });

  container.querySelector('#pf-edit-goals')?.addEventListener('click', () => openOnboardingModal({ editing: true }));
  container.querySelector('#pf-feedback')?.addEventListener('click', openFeedbackModal);

  container.querySelector('#pf-export')?.addEventListener('click', () => {
    const blob = new Blob([exportUserDataJSON()], { type: 'application/json' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = `adapt-3-backup-${localDateISO()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('JSON backup downloaded.', 'success');
  });

  container.querySelector('#pf-restore-recovery')?.addEventListener('click', () => {
    if (!confirm('Restore the automatic snapshot saved right before your last import?')) return;
    const res = restorePreImportRecovery();
    if (!res.ok) showToast(res.error, 'error');
    else {
      showToast('Pre-import recovery backup restored!', 'success');
      applyBodyPrefs();
      renderProfileTab(container);
    }
  });

  container.querySelector('#pf-import')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const rawText = String(reader.result);
      const check = inspectBackupJSON(rawText);
      e.target.value = '';
      if (!check.ok) {
        showToast(check.error, 'error');
        return;
      }
      const p = check.preview;
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-label', 'Confirm Backup Import');
      modal.innerHTML = `
        <div class="modal-panel" style="max-width:500px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
            <span class="badge">Backup Preview · ${escapeHtml(p.format)}</span>
            <button type="button" class="btn btn-ghost btn-sm" id="imp-cancel">Cancel</button>
          </div>
          <h2 style="font-size:1.3rem; margin-bottom:8px;">Confirm Backup Import</h2>
          <p class="muted" style="font-size:0.84rem;">An automatic recovery snapshot of your current progress will be saved before importing.</p>
          <div class="card-subtle" style="margin:12px 0; display:flex; flex-direction:column; gap:6px; font-size:0.88rem;">
            <div><strong>Profile:</strong> ${escapeHtml(p.name)}</div>
            <div><strong>Progress:</strong> Level ${p.level} ${escapeHtml(p.rank)} (${p.totalXp} Total XP)</div>
            <div><strong>Contents:</strong> ${pluralize(p.questsCount, 'quest')}, ${pluralize(p.adaptationsCount, 'adaptation')}, ${pluralize(p.focusSessionsCount, 'focus session')}</div>
            ${p.exportedAt ? `<div class="muted" style="font-size:0.76rem;">Exported: ${escapeHtml(p.exportedAt)}</div>` : ''}
          </div>
          <div style="display:flex; justify-content:flex-end; gap:8px;">
            <button type="button" class="btn btn-ghost btn-sm" id="imp-cancel-2">Cancel</button>
            <button type="button" class="btn btn-primary" id="imp-confirm">Confirm &amp; Import</button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('#imp-cancel').addEventListener('click', close);
      modal.querySelector('#imp-cancel-2').addEventListener('click', close);
      modal.querySelector('#imp-confirm').addEventListener('click', () => {
        const res = validateAndImportJSON(rawText);
        close();
        if (!res.ok) showToast(res.error, 'error');
        else {
          showToast('Backup imported! A recovery snapshot of your prior state was saved.', 'success');
          applyBodyPrefs();
          renderProfileTab(container);
        }
      });
    };
    reader.readAsText(file);
  });

  container.querySelector('#pf-delete-all')?.addEventListener('click', () => {
    if (confirm('Permanently delete ALL local ADAPT data? Export a JSON backup first if you want to keep it.')) {
      resetAllLocalData();
      showToast('All local data cleared.');
      renderProfileTab(container);
    }
  });
}

function renderPrivacyTab(container) {
  container.innerHTML = `
    <div class="card" style="max-width:780px;">
      <div class="eyebrow">Privacy</div>
      <h1>Privacy Policy</h1>
      <p><strong>Local-First Architecture:</strong> ADAPT 3.0 stores quests, adaptations, focus sessions, check-ins, and avatar settings strictly inside your browser's <code>localStorage</code>.</p>
      <ul style="color:var(--text-2);">
        <li>No account, server database, or paid analytics trackers are used.</li>
        <li>Your journal reflections and goals never leave your device.</li>
        <li>Optional camera/photo avatar estimation runs locally in your browser with explicit consent and immediately discards source images and landmarks.</li>
        <li>Shareable 1080×1920 character cards exclude reflections, financial notes, health details, and photos by default.</li>
        <li>ADAPT is <strong>not</strong> a medical record system and does <strong>not</strong> claim HIPAA compliance.</li>
      </ul>
      <button type="button" class="btn btn-secondary btn-sm" id="priv-back">Back to Profile</button>
    </div>
  `;
  container.querySelector('#priv-back')?.addEventListener('click', () => switchToApp('profile'));
}

function renderTermsTab(container) {
  container.innerHTML = `
    <div class="card" style="max-width:780px;">
      <div class="eyebrow">Disclaimer</div>
      <h1>Terms &amp; Educational Disclaimer</h1>
      <p>ADAPT 3.0 is a self-guided personal development and educational web application.</p>
      <ul style="color:var(--text-2);">
        <li>ADAPT is not a medical device, clinical assessment, diagnosis, therapy, or addiction treatment.</li>
        <li>Character attributes reflect recorded app activity only—not intelligence, neurological development, personality quality, or mental health.</li>
        <li>If you are experiencing a mental health crisis, please reach out to a qualified professional or call/text <strong>988</strong> (US/Canada).</li>
      </ul>
      <button type="button" class="btn btn-secondary btn-sm" id="terms-back">Back to Profile</button>
    </div>
  `;
  container.querySelector('#terms-back')?.addEventListener('click', () => switchToApp('profile'));
}

/* ==================== MODALS (TOUR & FEEDBACK) ==================== */
function openQuickTour() {
  const steps = [
    { t: '1. Home HQ', b: 'Your daily command center with 3 priority quests, Low Energy Mode, Rest Day, and evolving 3D character preview.' },
    { t: '2. Adaptation Engine', b: 'Connect 4 animated puzzle pieces — Observe, Understand, Adapt, Execute — to turn setbacks into when-then plans.' },
    { t: '3. My Patterns & Experiment Lab', b: 'Inspect real charts (no fake claims) and run 32 structured behavioral experiments.' },
    { t: '4. 3D Character & Evolution', b: 'Drag to rotate your full-body avatar, equip unlocked gear, and compare your starting vs. current look.' },
    { t: '5. Focus Mode & 90-Day Map', b: 'Run a timestamp-accurate circular timer and break your 90-day goal into editable monthly milestones.' }
  ];
  let idx = 0;
  const m = document.createElement('div');
  m.className = 'modal-backdrop';
  m.innerHTML = `<div class="modal-panel" style="max-width:460px;"><div id="qt-inner"></div></div>`;
  document.body.appendChild(m);
  function draw() {
    m.querySelector('#qt-inner').innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <span class="badge">${idx + 1} / ${steps.length}</span>
        <button type="button" class="btn btn-ghost btn-sm" id="qt-close">Close</button>
      </div>
      <h2 style="font-size:1.3rem;">${steps[idx].t}</h2>
      <p>${steps[idx].b}</p>
      <div style="display:flex; justify-content:flex-end; gap:8px;">
        <button type="button" class="btn btn-primary btn-sm" id="qt-next">${idx === steps.length - 1 ? 'Got It' : 'Next →'}</button>
      </div>
    `;
    m.querySelector('#qt-close').addEventListener('click', () => m.remove());
    m.querySelector('#qt-next').addEventListener('click', () => {
      if (idx < steps.length - 1) { idx += 1; draw(); } else m.remove();
    });
  }
  draw();
}

function openFeedbackModal() {
  const s = getState();
  const m = document.createElement('div');
  m.className = 'modal-backdrop';
  m.innerHTML = `
    <div class="modal-panel">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
        <h2 style="margin:0; font-size:1.25rem;">Beta Feedback (Saved Locally)</h2>
        <button type="button" class="btn btn-ghost btn-sm" id="fb-close">Close</button>
      </div>
      <form id="fb-form" style="display:flex; flex-direction:column; gap:10px;">
        <div><label class="label" for="fb-u">What did you find useful?</label><input id="fb-u" class="input" /></div>
        <div><label class="label" for="fb-c">What confused you?</label><input id="fb-c" class="input" /></div>
        <div><label class="label" for="fb-r">What would make you return tomorrow?</label><input id="fb-r" class="input" /></div>
        <div><label class="label" for="fb-rec">Would you recommend ADAPT to a friend?</label><select id="fb-rec" class="select"><option>Yes</option><option>Maybe</option><option>Not yet</option></select></div>
        <button type="submit" class="btn btn-primary btn-sm">Save Feedback</button>
      </form>
    </div>
  `;
  document.body.appendChild(m);
  m.querySelector('#fb-close').addEventListener('click', () => m.remove());
  m.querySelector('#fb-form').addEventListener('submit', (e) => {
    e.preventDefault();
    s.feedback.push({
      useful: m.querySelector('#fb-u').value.trim(),
      confused: m.querySelector('#fb-c').value.trim(),
      returnTomorrow: m.querySelector('#fb-r').value.trim(),
      recommend: m.querySelector('#fb-rec').value,
      date: localDateISO()
    });
    saveState();
    m.remove();
    showToast('Thank you! Feedback saved locally in your profile.', 'success');
  });
}

/* ==================== BOOTSTRAP ==================== */
document.addEventListener('DOMContentLoaded', () => {
  applyBodyPrefs();
  renderLandingPreview();

  if (!storageAvailable) showToast('Browser storage is unavailable; progress will not persist across reloads.', 'error');
  if (storageRecoveryNotice) showToast(storageRecoveryNotice, 'achievement');

  // Register Service Worker for offline PWA
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Landing & Global Nav
  document.getElementById('hero-start-btn')?.addEventListener('click', () => {
    if (getState().onboarded) switchToApp('home');
    else openOnboardingModal({ editing: false });
  });
  document.getElementById('final-start-btn')?.addEventListener('click', () => {
    if (getState().onboarded) switchToApp('home');
    else openOnboardingModal({ editing: false });
  });
  document.getElementById('nav-start-btn')?.addEventListener('click', () => {
    if (getState().onboarded) switchToApp('home');
    else openOnboardingModal({ editing: false });
  });

  // Returning users who completed onboarding reopen Dashboard automatically on refresh
  if (getState().onboarded && window.location.hash !== '#landing') {
    switchToApp('home');
  }

  const launchDemo = () => { enterDemoMode(); switchToApp('home'); };
  document.getElementById('hero-demo-btn')?.addEventListener('click', launchDemo);
  document.getElementById('final-demo-btn')?.addEventListener('click', launchDemo);

  document.getElementById('preview-reset-btn')?.addEventListener('click', () => {
    demoPreviewState.xp = 0;
    demoPreviewState.quests.forEach((q) => { q.done = false; });
    renderLandingPreview();
  });

  document.getElementById('landing-save-example-btn')?.addEventListener('click', () => {
    const val = document.getElementById('landing-example-intention').value.trim();
    if (!val) return;
    exitDemoMode();
    const s = getState();
    const obs = 'I planned to study for an hour but spent the evening scrolling on my phone.';
    const key = `${normalizeText(obs)}||${normalizeText(val)}`;
    if (!s.adaptations.some((a) => `${normalizeText(a.observe)}||${normalizeText(a.execute)}` === key)) {
      s.adaptations.push({
        id: uid('adapt'),
        category: 'College and studying',
        categoryId: 'mind',
        observe: obs,
        triggers: ['Environment', 'Distraction'],
        adjustment: 'Place my phone across the room and work for ten minutes.',
        execute: val,
        followUp: "Haven't tried it yet",
        attempts: [],
        isSample: false,
        createdAt: localDateISO(),
        timestamp: new Date().toISOString()
      });
      s.lifetimeStats.adaptationsSaved += 1;
      recordEvent({ dedupeKey: `landing_ex_${key.slice(0, 48)}`, type: 'adaptation_saved', xp: 35, categoryId: 'mind' });
      showToast('Strategy saved locally! +35 XP', 'achievement');
    } else {
      showToast('You already saved this study example — opening your Strategy Library.');
    }
    switchToApp('adapt');
  });

  document.getElementById('nav-back-landing-btn')?.addEventListener('click', switchToLanding);
  document.getElementById('brand-home-btn')?.addEventListener('click', (e) => {
    if (currentView === 'app') { e.preventDefault(); switchToLanding(); }
  });

  document.querySelectorAll('[data-app-tab]').forEach((b) => {
    b.addEventListener('click', () => switchToApp(b.dataset.appTab));
  });
  document.querySelectorAll('[data-open-tab]').forEach((b) => {
    b.addEventListener('click', () => switchToApp(b.dataset.openTab));
  });
});
