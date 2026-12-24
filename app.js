/* ADAPT // Application Logic
 * XP Formula:
 *   XP required to advance from Level L to L+1 = 100 * L
 *   Total cumulative XP to reach Level L = 50 * L * (L - 1)
 *   Ranks: 1-4 Rookie, 5-9 Challenger, 10-19 Strategist, 20-34 Specialist, 35-49 Elite, 50+ Master Adapter
 */
(() => {
  'use strict';

  const APP_STORAGE_KEY = 'adapt_app_v2';
  const LEGACY_LOG_KEY = 'adapt_rewire_log_v1';
  const LEGACY_XP_KEY = 'adapt_xp_v1';

  const DEFAULT_CATEGORIES = [
    { id: 'mind', name: 'Mind', hidden: false, score: 15 },
    { id: 'body', name: 'Body', hidden: false, score: 15 },
    { id: 'discipline', name: 'Discipline', hidden: false, score: 15 },
    { id: 'emotional', name: 'Emotional Growth', hidden: false, score: 15 },
    { id: 'finances', name: 'Finances', hidden: false, score: 15 },
    { id: 'purpose', name: 'Purpose', hidden: false, score: 15 }
  ];

  const BADGES = [
    { id: 'first_quest', name: 'First Step', desc: 'Complete your first quest' },
    { id: 'first_adapt', name: 'Pattern Spotter', desc: 'Save your first Adaptation puzzle piece' },
    { id: 'comeback', name: 'Comeback Kid', desc: 'Return and log progress after a gap' },
    { id: 'strategist_5', name: 'Rule Builder', desc: 'Save 5 adaptation strategies' },
    { id: 'level_5', name: 'Challenger Rank', desc: 'Reach Level 5' },
    { id: 'honest_review', name: 'Honest Review', desc: 'Follow up on whether a strategy worked' }
  ];

  const LESSONS = [
    { title: 'Habit Formation', summary: 'Habits run on cue-routine-reward loops. Changing the cue is often easier than fighting willpower.', example: 'Leaving your running shoes by the door makes starting a morning jog automatic.', exercise: 'Pick one habit and write down the exact physical cue that triggers it.', source: 'https://www.apa.org/monitor/2020/11/cover-habits', sourceLabel: 'APA: The Science of Habits' },
    { title: 'Neuroplasticity', summary: 'Your brain strengthens pathways you practice repeatedly, at any age.', example: 'Practicing a 10-minute focus block daily builds tolerance for deep work over time.', exercise: 'Commit to one 10-minute distraction-free block today.', source: 'https://www.ninds.nih.gov/health-information/public-education/brain-basics/brain-basics-know-your-brain', sourceLabel: 'NIH / NINDS: Brain Basics' },
    { title: 'Motivation & Action', summary: 'Action often creates motivation, not the other way around. Starting small lowers friction.', example: 'Opening your textbook for 2 minutes usually leads to studying for 20.', exercise: 'Shrink a task you are avoiding to a 2-minute starter step.', source: 'https://www.apa.org/topics/motivation', sourceLabel: 'APA: Motivation' },
    { title: 'Attention & Deep Focus', summary: 'Task-switching carries a cognitive cost; phone proximity alone reduces available attention.', example: 'Putting your phone in another room improves study retention.', exercise: 'Do one 25-minute block with your phone out of reach.', source: 'https://www.apa.org/research/action/multitask', sourceLabel: 'APA: Multitasking & Attention' },
    { title: 'Executive Functioning', summary: 'Planning, starting, and prioritizing are skills—externalizing them onto lists frees working memory.', example: 'Writing tomorrow’s top 3 quests tonight removes morning decision fatigue.', exercise: 'Write your 3 priority quests for tomorrow before bed.', source: 'https://developingchild.harvard.edu/science/key-concepts/executive-function/', sourceLabel: 'Harvard Center: Executive Function' },
    { title: 'Sleep & Recovery', summary: 'Consistent sleep supports memory consolidation, mood regulation, and impulse control.', example: 'A 30-minute wind-down without bright screens improves sleep onset.', exercise: 'Set a consistent wake-up time for the next 5 days.', source: 'https://www.cdc.gov/sleep/about/index.html', sourceLabel: 'CDC: About Sleep' },
    { title: 'Emotional Regulation', summary: 'Naming what you feel ("I am stressed and avoiding this") reduces emotional reactivity.', example: 'Pausing for 3 slow breaths before reacting to a bad grade.', exercise: 'Next time you feel overwhelmed, label the emotion out loud or in writing.', source: 'https://www.apa.org/topics/emotion-regulation', sourceLabel: 'APA: Emotion Regulation' },
    { title: 'Delayed Gratification', summary: 'Making future rewards concrete helps your brain value long-term goals over instant distractions.', example: 'Tracking XP and 90-day milestones makes daily effort visible.', exercise: 'Connect today’s hardest quest to your 90-day goal.', source: 'https://www.apa.org/topics/willpower', sourceLabel: 'APA: Willpower & Self-Control' },
    { title: 'Cognitive Flexibility', summary: 'Adaptability means updating your strategy when the old one stops working instead of blaming yourself.', example: 'Switching from 2-hour cramming to 25-minute intervals after a rough week.', exercise: 'Use the Adaptation Engine on one recurring setback today.', source: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4593797/', sourceLabel: 'NIH PMC: Cognitive Flexibility' },
    { title: 'Learning from Mistakes', summary: 'Treating setbacks as data rather than personal failure accelerates skill acquisition.', example: 'Asking "What triggered this?" instead of "Why am I lazy?"', exercise: 'Review one missed goal this week and identify one environmental trigger.', source: 'https://www.apa.org/ed/precollege/psychology-teacher-network/introductory-psychology/growth-mindset', sourceLabel: 'APA: Growth Mindset' },
    { title: 'Environmental Triggers', summary: 'Your surroundings quietly shape your choices. Design your space for the habits you want.', example: 'Keeping water on your desk and snacks out of sight.', exercise: 'Change one physical object in your room to support a good habit.', source: 'https://www.cdc.gov/pcd/issues/2018/17_0393.htm', sourceLabel: 'CDC: Environment & Behavior' },
    { title: 'Nicotine & Cannabis Education', summary: 'Understanding how nicotine and cannabis affect sleep, attention, and motivation helps you make informed choices.', example: 'Tracking how evening use affects next-morning energy and focus.', exercise: 'If relevant to you, log one observation about how habits affect your next day.', source: 'https://nida.nih.gov/research-topics/cannabis', sourceLabel: 'NIDA: Cannabis & Nicotine Info' }
  ];

  // Safe storage wrapper
  let storageAvailable = true;
  function safeGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      storageAvailable = false;
      return null;
    }
  }
  function safeSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
    } catch {
      storageAvailable = false;
    }
  }

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function getDefaultState() {
    return {
      onboarded: false,
      lowEnergyMode: false,
      profile: {
        name: 'Adapter',
        specialization: 'The Strategist',
        focus: 'Becoming more disciplined',
        blocker: 'Procrastination',
        dailyMinutes: '15 minutes',
        goal90: 'Build a consistent daily routine I am proud of.'
      },
      settings: {
        gamification: true,
        showStreaks: true
      },
      xp: 0,
      streak: 0,
      lastActiveDate: null,
      quests: [
        { id: 'q1', title: 'Complete one 15-minute focus block', category: 'mind', xp: 25, completed: false, priority: true },
        { id: 'q2', title: 'Move your body for 15 minutes', category: 'body', xp: 25, completed: false, priority: true },
        { id: 'q3', title: 'Run 1 Adaptation Cycle on a setback', category: 'discipline', xp: 35, completed: false, priority: true }
      ],
      adaptations: [],
      distractions: [],
      dismissedPatterns: [],
      checkins: { morning: '', afternoon: '', evening: '' },
      categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
      activityByDay: {},
      badges: [],
      weeklyReflection: '',
      feedback: []
    };
  }

  function loadState() {
    const raw = safeGet(APP_STORAGE_KEY);
    if (raw) {
      try {
        return { ...getDefaultState(), ...JSON.parse(raw) };
      } catch { /* fall through */ }
    }
    // Migrate legacy v1 data if present
    const state = getDefaultState();
    const legacyLogs = safeGet(LEGACY_LOG_KEY);
    if (legacyLogs) {
      try {
        const parsed = JSON.parse(legacyLogs);
        if (Array.isArray(parsed)) {
          state.adaptations = parsed.map((item, idx) => ({
            id: item.id || `legacy_${idx}`,
            category: item.arena || 'Personal goals',
            observe: item.observe || item.situation || 'Imported adaptation',
            triggers: item.triggers || ['Other'],
            adjustment: item.adjustment || item.isolate || '',
            execute: item.rule || item.execute || '',
            followUp: 'I haven\'t tried it yet',
            createdAt: item.date || todayISO()
          }));
        }
      } catch { /* ignore */ }
    }
    const legacyXp = safeGet(LEGACY_XP_KEY);
    if (legacyXp) {
      try {
        const parsedXp = JSON.parse(legacyXp);
        if (typeof parsedXp.xp === 'number') state.xp = parsedXp.xp;
        if (typeof parsedXp.streak === 'number') state.streak = parsedXp.streak;
      } catch { /* ignore */ }
    }
    return state;
  }

  let state = loadState();
  function saveState() {
    safeSet(APP_STORAGE_KEY, JSON.stringify(state));
  }

  // XP & Level Calculations
  function getLevelInfo(xp) {
    let level = 1;
    let remaining = Math.max(0, xp);
    while (remaining >= 100 * level) {
      remaining -= 100 * level;
      level++;
    }
    const needed = 100 * level;
    let rank = 'Rookie';
    if (level >= 50) rank = 'Master Adapter';
    else if (level >= 35) rank = 'Elite';
    else if (level >= 20) rank = 'Specialist';
    else if (level >= 10) rank = 'Strategist';
    else if (level >= 5) rank = 'Challenger';
    return { level, rank, currentXp: remaining, neededXp: needed, pct: Math.round((remaining / needed) * 100) };
  }

  function awardXP(amount, categoryId) {
    const prevLevel = getLevelInfo(state.xp).level;
    state.xp += amount;
    const today = todayISO();
    state.activityByDay[today] = (state.activityByDay[today] || 0) + 1;
    if (state.lastActiveDate !== today) {
      state.streak = state.lastActiveDate ? state.streak + 1 : 1;
      state.lastActiveDate = today;
    }
    if (categoryId) {
      const cat = state.categories.find(c => c.id === categoryId);
      if (cat) cat.score = Math.min(100, cat.score + 5);
    }
    const nextLevel = getLevelInfo(state.xp).level;
    if (nextLevel >= 5) unlockBadge('level_5');
    if (nextLevel > prevLevel && state.settings.gamification) {
      showLevelUp(nextLevel, getLevelInfo(state.xp).rank);
    }
    saveState();
  }

  function unlockBadge(badgeId) {
    if (!state.badges.includes(badgeId)) {
      state.badges.push(badgeId);
      const b = BADGES.find(x => x.id === badgeId);
      if (b) showToast(`Badge Unlocked: ${b.name}`);
    }
  }

  // Toast
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function showLevelUp(level, rank) {
    document.getElementById('levelup-title').textContent = `You reached Level ${level}!`;
    document.getElementById('levelup-subtitle').textContent = `Rank: ${rank}`;
    document.getElementById('levelup-modal').classList.remove('hidden');
  }

  // View & Tab Routing
  let currentView = 'landing';
  let currentTab = 'home';

  function switchToApp(tab = 'home') {
    currentView = 'app';
    currentTab = tab;
    document.getElementById('landing-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
    document.getElementById('landing-nav-links').classList.add('hidden');
    document.getElementById('app-nav-links').classList.remove('hidden');
    document.getElementById('mobile-bottom-nav').classList.remove('hidden');
    document.getElementById('nav-back-landing-btn').style.display = 'inline-flex';
    document.getElementById('nav-start-btn').classList.add('hidden');

    document.querySelectorAll('.app-tab').forEach(s => s.classList.add('hidden'));
    const target = document.getElementById(`tab-${tab}`);
    if (target) target.classList.remove('hidden');

    document.querySelectorAll('[data-app-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.appTab === tab);
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    renderAll();
  }

  function switchToLanding() {
    currentView = 'landing';
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('landing-view').classList.remove('hidden');
    document.getElementById('app-nav-links').classList.add('hidden');
    document.getElementById('landing-nav-links').classList.remove('hidden');
    document.getElementById('mobile-bottom-nav').classList.add('hidden');
    document.getElementById('nav-back-landing-btn').style.display = 'none';
    document.getElementById('nav-start-btn').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  // Landing Preview Interactive Quests (isolated demo state, starts at 0 XP)
  let previewQuests = [
    { id: 'pq1', title: 'Put phone across the room for 25m study', xp: 25, done: false },
    { id: 'pq2', title: '15-minute walk or stretch', xp: 15, done: false },
    { id: 'pq3', title: 'Log 1 setback in Adaptation Engine', xp: 35, done: false }
  ];
  let previewXp = 0;

  function renderLandingPreview() {
    const list = document.getElementById('preview-quests-list');
    if (!list) return;
    list.innerHTML = previewQuests.map(q => `
      <button type="button" class="quest-row ${q.done ? 'completed' : ''}" data-pq="${escapeHTML(q.id)}" style="width:100%; text-align:left; cursor:pointer;">
        <span style="font-size:0.9rem; color:${q.done ? 'var(--success)' : 'var(--text)'}; text-decoration:${q.done ? 'line-through' : 'none'};">
          ${q.done ? '✓ ' : '○ '}${escapeHTML(q.title)}
        </span>
        <span class="badge ${q.done ? 'badge-success' : ''}">+${q.xp} XP</span>
      </button>
    `).join('');
    document.getElementById('preview-xp-badge').textContent = `${previewXp} / 100 XP`;
    document.getElementById('preview-xp-bar').style.width = `${Math.min(100, previewXp)}%`;

    list.querySelectorAll('[data-pq]').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = previewQuests.find(x => x.id === btn.dataset.pq);
        if (!q || q.done) return;
        q.done = true;
        previewXp = Math.min(100, previewXp + q.xp);
        renderLandingPreview();
      });
    });
  }

  // Onboarding (4 questions, ~60 seconds)
  let obStep = 0;
  const obAnswers = {
    focus: 'Becoming more disciplined',
    blocker: 'Procrastination',
    dailyMinutes: '15 minutes',
    goal90: ''
  };

  const OB_QUESTIONS = [
    {
      title: 'What are you working toward?',
      key: 'focus',
      options: ['Becoming more disciplined', 'Improving my fitness', 'Improving my focus', 'Getting ahead financially', 'Building confidence', 'Breaking unwanted habits', 'Improving my relationships', 'Finding direction']
    },
    {
      title: 'What keeps getting in your way?',
      key: 'blocker',
      options: ['Procrastination', 'Inconsistency', 'Overthinking', 'Distractions', 'Fear of failure', 'Lack of structure', 'Low energy', 'Other']
    },
    {
      title: 'How much time can you realistically commit each day?',
      key: 'dailyMinutes',
      options: ['5 minutes', '15 minutes', '30 minutes', '60 minutes']
    },
    {
      title: 'What would make the next 90 days successful for you?',
      key: 'goal90',
      isText: true
    }
  ];

  function openOnboarding() {
    obStep = 0;
    document.getElementById('onboarding-modal').classList.remove('hidden');
    renderOnboardingStep();
  }

  function renderOnboardingStep() {
    const q = OB_QUESTIONS[obStep];
    document.getElementById('onboarding-step-badge').textContent = `Question ${obStep + 1} of 4`;
    document.getElementById('onboarding-title').textContent = q.title;
    document.getElementById('onboarding-back-btn').style.visibility = obStep === 0 ? 'hidden' : 'visible';
    document.getElementById('onboarding-next-btn').textContent = obStep === 3 ? 'Build My Dashboard' : 'Next';

    const body = document.getElementById('onboarding-body');
    if (q.isText) {
      body.innerHTML = `<textarea id="ob-text-input" class="textarea" placeholder="e.g., Pass all my classes, work out 3x a week, and save $500...">${escapeHTML(obAnswers.goal90)}</textarea>`;
    } else {
      body.innerHTML = `<div class="chip-group">${q.options.map(opt => `
        <button type="button" class="chip ${obAnswers[q.key] === opt ? 'selected' : ''}" data-ob-opt="${escapeHTML(opt)}">${escapeHTML(opt)}</button>
      `).join('')}</div>`;
      body.querySelectorAll('[data-ob-opt]').forEach(btn => {
        btn.addEventListener('click', () => {
          obAnswers[q.key] = btn.dataset.obOpt;
          renderOnboardingStep();
        });
      });
    }
  }

  function finishOnboarding() {
    const txt = document.getElementById('ob-text-input');
    if (txt && txt.value.trim()) obAnswers.goal90 = txt.value.trim();

    state.onboarded = true;
    state.profile.focus = obAnswers.focus;
    state.profile.blocker = obAnswers.blocker;
    state.profile.dailyMinutes = obAnswers.dailyMinutes;
    if (obAnswers.goal90) state.profile.goal90 = obAnswers.goal90;

    // Generate 3 realistic starter quests based on answers
    const mins = obAnswers.dailyMinutes;
    state.quests = [
      { id: `q_${Date.now()}_1`, title: `${mins} focused session on: ${obAnswers.focus}`, category: 'mind', xp: 25, completed: false, priority: true },
      { id: `q_${Date.now()}_2`, title: `15-minute movement or recovery habit`, category: 'body', xp: 20, completed: false, priority: true },
      { id: `q_${Date.now()}_3`, title: `Log 1 Adaptation when "${obAnswers.blocker}" shows up`, category: 'discipline', xp: 35, completed: false, priority: true }
    ];
    saveState();
    document.getElementById('onboarding-modal').classList.add('hidden');
    switchToApp('home');
    showToast('Starter dashboard ready!');
  }

  // Render Dashboard
  function renderDashboard() {
    const info = getLevelInfo(state.xp);
    const name = state.profile.name || 'Adapter';
    if (!state.onboarded && state.xp === 0) {
      document.getElementById('dash-greeting').textContent = `Welcome, ${name}.`;
    } else {
      const hr = new Date().getHours();
      const part = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
      document.getElementById('dash-greeting').textContent = `${part}, ${name}.`;
    }
    document.getElementById('dash-focus-line').textContent = `Current focus: ${state.profile.focus} (${state.profile.dailyMinutes}/day)`;

    const gamCard = document.getElementById('dash-gamification-card');
    gamCard.classList.toggle('hidden', !state.settings.gamification);
    document.getElementById('dash-rank-badge').textContent = info.rank;
    document.getElementById('dash-level-text').textContent = `Level ${info.level}`;
    document.getElementById('dash-xp-text').textContent = `${info.currentXp} / ${info.neededXp} XP`;
    document.getElementById('dash-xp-bar').style.width = `${info.pct}%`;

    const priorityQuests = state.quests.slice(0, 3);
    const doneCount = priorityQuests.filter(q => q.completed).length;
    document.getElementById('dash-today-progress').textContent = `Today: ${doneCount} / ${priorityQuests.length} priority quests`;
    document.getElementById('dash-streak-text').textContent = state.settings.showStreaks ? `Optional streak: ${state.streak} ${state.streak === 1 ? 'day' : 'days'}` : 'Streaks hidden';

    const pqContainer = document.getElementById('dash-priority-quests');
    pqContainer.innerHTML = priorityQuests.length ? priorityQuests.map(renderQuestRowHTML).join('') : '<p>No quests yet. Add one in the Quests tab.</p>';
    attachQuestListeners(pqContainer);

    // Weekly Activity Chart (last 7 days)
    const chartEl = document.getElementById('dash-weekly-chart');
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      days.push({ label, count: state.activityByDay[iso] || 0 });
    }
    const maxCount = Math.max(3, ...days.map(d => d.count));
    chartEl.innerHTML = days.map(d => {
      const h = Math.max(8, Math.round((d.count / maxCount) * 100));
      return `
        <div style="flex:1; display:flex; flex-direction:column; align-items:center; gap:6px; height:100%; justify-content:flex-end;">
          <div style="width:100%; max-width:28px; height:${h}%; background:${d.count > 0 ? 'var(--accent)' : 'var(--border)'}; border-radius:6px 6px 2px 2px;" title="${d.count} actions"></div>
          <span style="font-size:0.72rem; color:var(--text-3);">${d.label}</span>
        </div>
      `;
    }).join('');

    document.getElementById('dash-90day-goal').textContent = state.profile.goal90 || 'Set your 90-day goal in Profile.';
    document.getElementById('dash-weekly-challenge').innerHTML = `<strong>Weekly Challenge:</strong> Complete 5 quests and log 1 Adaptation Cycle this week.`;
    document.getElementById('dash-weekly-reflection').value = state.weeklyReflection || '';

    const badgesEl = document.getElementById('dash-recent-badges');
    badgesEl.innerHTML = state.badges.length
      ? state.badges.map(id => {
          const b = BADGES.find(x => x.id === id);
          return b ? `<span class="badge badge-achievement">${b.name}</span>` : '';
        }).join('')
      : '<span style="font-size:0.85rem; color:var(--text-3);">Complete a quest or adaptation to unlock your first badge.</span>';
  }

  function renderQuestRowHTML(q) {
    const cat = state.categories.find(c => c.id === q.category);
    const displayTitle = state.lowEnergyMode ? `5-min version: ${q.title}` : q.title;
    return `
      <div class="quest-row ${q.completed ? 'completed' : ''}">
        <div style="display:flex; align-items:center; gap:10px; flex:1; min-width:0;">
          <input type="checkbox" data-quest-toggle="${escapeHTML(q.id)}" ${q.completed ? 'checked disabled' : ''} aria-label="Complete ${escapeHTML(q.title)}" style="width:20px; height:20px; cursor:pointer;" />
          <div style="min-width:0;">
            <div style="font-weight:500; color:${q.completed ? 'var(--success)' : 'var(--text)'}; text-decoration:${q.completed ? 'line-through' : 'none'};">${escapeHTML(displayTitle)}</div>
            <div style="font-size:0.78rem; color:var(--text-3);">${escapeHTML(cat ? cat.name : q.category)}</div>
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="badge ${q.completed ? 'badge-success' : ''}">+${q.xp} XP</span>
          <button type="button" class="btn btn-ghost btn-sm" data-quest-del="${escapeHTML(q.id)}" aria-label="Delete quest">×</button>
        </div>
      </div>
    `;
  }

  function attachQuestListeners(container) {
    container.querySelectorAll('[data-quest-toggle]').forEach(cb => {
      cb.addEventListener('change', () => {
        const q = state.quests.find(x => x.id === cb.dataset.questToggle);
        if (!q || q.completed) return; // Prevent duplicate XP
        q.completed = true;
        unlockBadge('first_quest');
        awardXP(q.xp, q.category);
        showToast(`Quest complete! +${q.xp} XP`);
        renderAll();
      });
    });
    container.querySelectorAll('[data-quest-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.quests = state.quests.filter(x => x.id !== btn.dataset.questDel);
        saveState();
        renderAll();
      });
    });
  }

  function renderQuestsTab() {
    const catSelect = document.getElementById('new-quest-category');
    catSelect.innerHTML = state.categories.filter(c => !c.hidden).map(c => `<option value="${escapeHTML(c.id)}">${escapeHTML(c.name)}</option>`).join('');
    const list = document.getElementById('all-quests-list');
    list.innerHTML = state.quests.length ? state.quests.map(renderQuestRowHTML).join('') : '<p>No quests yet. Add one above!</p>';
    attachQuestListeners(list);
  }

  // Adaptation Engine
  let selectedTriggers = [];
  function renderAdaptTab() {
    const lib = document.getElementById('puzzle-library-list');
    if (!state.adaptations.length) {
      lib.innerHTML = '<p style="color:var(--text-3);">No puzzle pieces yet. Save your first Adaptation Cycle above or load the study example.</p>';
      return;
    }
    lib.innerHTML = state.adaptations.slice().reverse().map(a => `
      <div class="card-subtle">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
          <span class="badge">${escapeHTML(a.category)}</span>
          <span style="font-size:0.78rem; color:var(--text-3);">${escapeHTML(a.createdAt)}</span>
        </div>
        <p style="margin:0 0 6px; font-size:0.9rem;"><strong>Observe:</strong> ${escapeHTML(a.observe)}</p>
        <p style="margin:0 0 6px; font-size:0.85rem; color:var(--text-2);"><strong>Triggers:</strong> ${escapeHTML((a.triggers || []).join(', '))}</p>
        <p style="margin:0 0 10px; font-size:0.95rem; color:var(--accent);"><strong>Strategy:</strong> ${escapeHTML(a.execute)}</p>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <label style="font-size:0.82rem; color:var(--text-2); display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span>Did your strategy work?</span>
            <select class="select" style="min-height:34px; width:auto; flex-shrink:0; padding:4px 8px; font-size:0.82rem;" data-followup-id="${escapeHTML(a.id)}">
              ${['I haven\'t tried it yet', 'Yes', 'Partially', 'No'].map(opt => `<option value="${escapeHTML(opt)}" ${a.followUp === opt ? 'selected' : ''}>${escapeHTML(opt)}</option>`).join('')}
            </select>
          </label>
          <button type="button" class="btn btn-ghost btn-sm" data-del-adapt="${escapeHTML(a.id)}">Delete</button>
        </div>
      </div>
    `).join('');

    lib.querySelectorAll('[data-followup-id]').forEach(sel => {
      sel.addEventListener('change', () => {
        const item = state.adaptations.find(x => x.id === sel.dataset.followupId);
        if (item) {
          item.followUp = sel.value;
          unlockBadge('honest_review');
          saveState();
          showToast('Strategy follow-up saved');
        }
      });
    });
    lib.querySelectorAll('[data-del-adapt]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.adaptations = state.adaptations.filter(x => x.id !== btn.dataset.delAdapt);
        saveState();
        renderAdaptTab();
      });
    });
  }

  // Progress & Radar Chart
  function renderProgressTab() {
    const visibleCats = state.categories.filter(c => !c.hidden);
    const radarEl = document.getElementById('radar-chart-container');
    if (visibleCats.length >= 3) {
      const size = 280;
      const cx = size / 2;
      const cy = size / 2;
      const r = 95;
      const n = visibleCats.length;
      const pts = visibleCats.map((c, i) => {
        const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
        const val = (c.score / 100) * r;
        return {
          x: cx + Math.cos(angle) * val,
          y: cy + Math.sin(angle) * val,
          lx: cx + Math.cos(angle) * (r + 24),
          ly: cy + Math.sin(angle) * (r + 24),
          name: c.name
        };
      });
      const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      radarEl.innerHTML = `
        <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Character development radar chart">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#1E293B" stroke-width="1"/>
          <circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="none" stroke="#1E293B" stroke-width="1"/>
          <circle cx="${cx}" cy="${cy}" r="${r * 0.33}" fill="none" stroke="#1E293B" stroke-width="1"/>
          <polygon points="${poly}" fill="rgba(0, 212, 255, 0.22)" stroke="#00D4FF" stroke-width="2"/>
          ${pts.map(p => `<text x="${p.lx.toFixed(1)}" y="${p.ly.toFixed(1)}" fill="#A6B2C5" font-size="11" text-anchor="middle" dominant-baseline="middle">${escapeHTML(p.name)}</text>`).join('')}
        </svg>
      `;
    } else {
      radarEl.innerHTML = '<p>Enable at least 3 categories to view the radar chart.</p>';
    }

    const completedQuests = state.quests.filter(q => q.completed).length;
    document.getElementById('weekly-recap-stats').innerHTML = `
      <div class="card-subtle">You have <strong>${completedQuests}</strong> completed ${completedQuests === 1 ? 'quest' : 'quests'} active right now.</div>
      <div class="card-subtle">You have built <strong>${state.adaptations.length}</strong> adaptation puzzle ${state.adaptations.length === 1 ? 'piece' : 'pieces'}.</div>
      <div class="card-subtle">Total XP earned: <strong>${state.xp} XP</strong> (${getLevelInfo(state.xp).rank}).</div>
    `;

    document.getElementById('personal-records-list').innerHTML = `
      <div>• Highest Level Reached: <strong>Level ${getLevelInfo(state.xp).level}</strong></div>
      <div>• Strategies Tested: <strong>${state.adaptations.filter(a => a.followUp === 'Yes' || a.followUp === 'Partially').length}</strong></div>
    `;

    const custEl = document.getElementById('customize-categories-list');
    custEl.innerHTML = state.categories.map((c, idx) => `
      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
        <input type="text" class="input" style="flex:1; min-width:140px;" value="${escapeHTML(c.name)}" data-cat-rename="${escapeHTML(c.id)}" aria-label="Rename ${escapeHTML(c.name)}" />
        <button type="button" class="btn btn-ghost btn-sm" data-cat-hide="${escapeHTML(c.id)}">${c.hidden ? 'Show' : 'Hide'}</button>
        ${idx > 0 ? `<button type="button" class="btn btn-ghost btn-sm" data-cat-up="${idx}">↑</button>` : ''}
      </div>
    `).join('');

    custEl.querySelectorAll('[data-cat-rename]').forEach(inp => {
      inp.addEventListener('change', () => {
        const c = state.categories.find(x => x.id === inp.dataset.catRename);
        if (c && inp.value.trim()) {
          c.name = inp.value.trim();
          saveState();
          renderProgressTab();
        }
      });
    });
    custEl.querySelectorAll('[data-cat-hide]').forEach(btn => {
      btn.addEventListener('click', () => {
        const c = state.categories.find(x => x.id === btn.dataset.catHide);
        if (c) {
          c.hidden = !c.hidden;
          saveState();
          renderProgressTab();
        }
      });
    });
    custEl.querySelectorAll('[data-cat-up]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.catUp);
        if (i > 0) {
          [state.categories[i - 1], state.categories[i]] = [state.categories[i], state.categories[i - 1]];
          saveState();
          renderProgressTab();
        }
      });
    });

    document.getElementById('all-badges-grid').innerHTML = BADGES.map(b => {
      const unlocked = state.badges.includes(b.id);
      return `
        <div class="card-subtle" style="opacity:${unlocked ? '1' : '0.45'};">
          <span class="badge ${unlocked ? 'badge-achievement' : ''}">${unlocked ? 'Unlocked' : 'Locked'}</span>
          <h3 style="margin-top:8px; font-size:1rem;">${b.name}</h3>
          <p style="margin:0; font-size:0.85rem;">${b.desc}</p>
        </div>
      `;
    }).join('');
  }

  // Learn Tab
  function renderLearnTab() {
    const grid = document.getElementById('learn-lessons-grid');
    grid.innerHTML = LESSONS.map(l => `
      <article class="card">
        <h2 style="font-size:1.15rem;">${l.title}</h2>
        <p style="font-size:0.9rem;">${l.summary}</p>
        <p style="font-size:0.85rem; color:var(--text);"><strong>Example:</strong> ${l.example}</p>
        <p style="font-size:0.85rem; color:var(--accent);"><strong>Try this:</strong> ${l.exercise}</p>
        <a href="${l.source}" target="_blank" rel="noopener noreferrer" style="font-size:0.82rem;">Source: ${l.sourceLabel} ↗</a>
      </article>
    `).join('');
  }

  // Profile Tab
  function renderProfileTab() {
    document.getElementById('profile-name-input').value = state.profile.name || '';
    document.getElementById('profile-goal-input').value = state.profile.goal90 || '';
    document.getElementById('toggle-gamification').checked = !!state.settings.gamification;
    document.getElementById('toggle-streaks').checked = !!state.settings.showStreaks;
  }

  // Shareable 1080x1920 PNG Card
  function drawShareCard() {
    const canvas = document.getElementById('share-canvas');
    const ctx = canvas.getContext('2d');
    const info = getLevelInfo(state.xp);
    const completed = state.quests.filter(q => q.completed).length;

    ctx.fillStyle = '#070A10';
    ctx.fillRect(0, 0, 1080, 1920);

    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 6;
    ctx.strokeRect(48, 48, 984, 1824);

    ctx.fillStyle = '#00D4FF';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('ADAPT //', 110, 180);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 88px sans-serif';
    ctx.fillText(`Level ${info.level}`, 110, 420);

    ctx.fillStyle = '#FBBF24';
    ctx.font = 'bold 56px sans-serif';
    ctx.fillText(info.rank.toUpperCase(), 110, 510);

    ctx.fillStyle = '#A6B2C5';
    ctx.font = '42px sans-serif';
    ctx.fillText(`Total XP: ${state.xp} XP`, 110, 720);
    ctx.fillText(`Completed Quests: ${completed}`, 110, 810);
    ctx.fillText(`Strategies Built: ${state.adaptations.length}`, 110, 900);

    ctx.fillStyle = '#64748B';
    ctx.font = '34px sans-serif';
    ctx.fillText('Learn from what went wrong. Build a better response.', 110, 1740);
  }

  function renderAll() {
    renderDashboard();
    renderQuestsTab();
    renderAdaptTab();
    renderProgressTab();
    renderLearnTab();
    renderProfileTab();
    if (window.__adaptSyncUI) window.__adaptSyncUI();
  }

  // Expose shared state bridge so extensions never desync localStorage
  window.__adaptStore = {
    getState: () => state,
    saveState,
    escapeHTML,
    renderAll
  };

  // Event Listeners
  document.addEventListener('DOMContentLoaded', () => {
    renderLandingPreview();

    if (!storageAvailable) {
      showToast('Browser storage is unavailable; progress will not persist.');
    }

    // Navigation buttons
    document.getElementById('hero-start-btn').addEventListener('click', openOnboarding);
    document.getElementById('final-start-btn').addEventListener('click', openOnboarding);
    document.getElementById('nav-start-btn').addEventListener('click', openOnboarding);
    document.getElementById('hero-demo-btn').addEventListener('click', () => switchToApp('home'));
    document.getElementById('final-demo-btn').addEventListener('click', () => switchToApp('home'));
    document.getElementById('preview-adapt-jump').addEventListener('click', () => switchToApp('adapt'));
    document.getElementById('dash-adapt-cta').addEventListener('click', () => switchToApp('adapt'));
    document.getElementById('nav-back-landing-btn').addEventListener('click', switchToLanding);
    document.getElementById('brand-home-btn').addEventListener('click', (e) => {
      if (currentView === 'app') {
        e.preventDefault();
        switchToLanding();
      }
    });

    document.querySelectorAll('[data-app-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchToApp(btn.dataset.appTab));
    });
    document.querySelectorAll('[data-route]').forEach(btn => {
      btn.addEventListener('click', () => switchToApp(btn.dataset.route));
    });

    // Landing example save
    document.getElementById('landing-save-example-btn').addEventListener('click', () => {
      const val = document.getElementById('landing-example-intention').value.trim();
      state.adaptations.push({
        id: `adapt_${Date.now()}`,
        category: 'College and studying',
        observe: 'I planned to study for an hour but spent the evening scrolling on my phone.',
        triggers: ['Environment', 'Distraction'],
        adjustment: 'Put my phone across the room.',
        execute: val,
        followUp: 'I haven\'t tried it yet',
        createdAt: todayISO()
      });
      unlockBadge('first_adapt');
      awardXP(35, 'discipline');
      switchToApp('adapt');
      showToast('Example strategy saved! +35 XP');
    });

    // Onboarding controls
    document.getElementById('onboarding-close-btn').addEventListener('click', () => {
      document.getElementById('onboarding-modal').classList.add('hidden');
      switchToApp('home');
    });
    document.getElementById('onboarding-back-btn').addEventListener('click', () => {
      if (obStep > 0) { obStep--; renderOnboardingStep(); }
    });
    document.getElementById('onboarding-skip-q-btn').addEventListener('click', () => {
      if (obStep < 3) { obStep++; renderOnboardingStep(); }
      else finishOnboarding();
    });
    document.getElementById('onboarding-next-btn').addEventListener('click', () => {
      if (obStep < 3) { obStep++; renderOnboardingStep(); }
      else finishOnboarding();
    });

    // Add Quest
    document.getElementById('add-quest-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('new-quest-title').value.trim();
      if (!title) return;
      state.quests.unshift({
        id: `q_${Date.now()}`,
        title,
        category: document.getElementById('new-quest-category').value,
        xp: Number(document.getElementById('new-quest-xp').value),
        completed: false,
        priority: false
      });
      document.getElementById('new-quest-title').value = '';
      saveState();
      renderAll();
      showToast('Quest added');
    });

    document.getElementById('reset-daily-quests-btn').addEventListener('click', () => {
      state.quests.forEach(q => { q.completed = false; });
      saveState();
      renderAll();
      showToast('Quests reset for a new day');
    });

    // Adaptation Engine triggers
    document.querySelectorAll('#adapt-triggers-group .chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const t = chip.dataset.trigger;
        if (selectedTriggers.includes(t)) {
          selectedTriggers = selectedTriggers.filter(x => x !== t);
          chip.classList.remove('selected');
        } else {
          selectedTriggers.push(t);
          chip.classList.add('selected');
        }
      });
    });

    document.getElementById('load-example-cycle-btn').addEventListener('click', () => {
      document.getElementById('adapt-category').value = 'College and studying';
      document.getElementById('adapt-observe').value = 'I planned to study for an hour but spent the evening scrolling on my phone.';
      document.getElementById('adapt-adjustment').value = 'Put my phone across the room.';
      document.getElementById('adapt-execute').value = 'When I sit down to study, I will put my phone away and complete one 25-minute study session.';
      selectedTriggers = ['Environment', 'Distraction'];
      document.querySelectorAll('#adapt-triggers-group .chip').forEach(chip => {
        chip.classList.toggle('selected', selectedTriggers.includes(chip.dataset.trigger));
      });
    });

    document.getElementById('adapt-engine-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const observe = document.getElementById('adapt-observe').value.trim();
      const adjustment = document.getElementById('adapt-adjustment').value.trim();
      const execute = document.getElementById('adapt-execute').value.trim();
      const category = document.getElementById('adapt-category').value;
      if (!observe || !adjustment || !execute) return;

      state.adaptations.push({
        id: `adapt_${Date.now()}`,
        category,
        observe,
        triggers: selectedTriggers.length ? [...selectedTriggers] : ['Other'],
        adjustment,
        execute,
        followUp: 'I haven\'t tried it yet',
        createdAt: todayISO()
      });

      if (document.getElementById('adapt-convert-quest').checked) {
        state.quests.unshift({
          id: `q_${Date.now()}`,
          title: execute,
          category: 'discipline',
          xp: 30,
          completed: false,
          priority: true
        });
      }

      unlockBadge('first_adapt');
      if (state.adaptations.length >= 5) unlockBadge('strategist_5');
      awardXP(35, 'discipline');

      e.target.reset();
      selectedTriggers = [];
      document.querySelectorAll('#adapt-triggers-group .chip').forEach(c => c.classList.remove('selected'));
      renderAll();
      showToast('Puzzle piece saved! +35 XP');
    });

    // Weekly reflection
    document.getElementById('save-reflection-btn').addEventListener('click', () => {
      state.weeklyReflection = document.getElementById('dash-weekly-reflection').value;
      saveState();
      showToast('Reflection saved locally');
    });

    // Profile & Data
    document.getElementById('save-profile-btn').addEventListener('click', () => {
      state.profile.name = document.getElementById('profile-name-input').value.trim() || 'Adapter';
      state.profile.goal90 = document.getElementById('profile-goal-input').value.trim();
      state.settings.gamification = document.getElementById('toggle-gamification').checked;
      state.settings.showStreaks = document.getElementById('toggle-streaks').checked;
      saveState();
      renderAll();
      showToast('Profile saved');
    });

    document.getElementById('export-data-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `adapt-backup-${todayISO()}.json`;
      a.click();
    });

    document.getElementById('delete-all-data-btn').addEventListener('click', () => {
      if (confirm('Delete all local ADAPT data? This cannot be undone.')) {
        try {
          window.localStorage.removeItem(APP_STORAGE_KEY);
        } catch { /* ignore */ }
        state = getDefaultState();
        renderAll();
        showToast('All local data deleted');
      }
    });

    document.getElementById('redo-onboarding-btn').addEventListener('click', openOnboarding);

    // Modals
    document.getElementById('levelup-close-btn').addEventListener('click', () => {
      document.getElementById('levelup-modal').classList.add('hidden');
    });
    document.getElementById('open-share-modal-btn').addEventListener('click', () => {
      drawShareCard();
      document.getElementById('share-modal').classList.remove('hidden');
    });
    document.getElementById('share-close-btn').addEventListener('click', () => {
      document.getElementById('share-modal').classList.add('hidden');
    });
    document.getElementById('download-share-png-btn').addEventListener('click', () => {
      const canvas = document.getElementById('share-canvas');
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = `adapt-progress-${todayISO()}.png`;
      a.click();
    });

    document.getElementById('open-feedback-btn').addEventListener('click', () => {
      document.getElementById('feedback-modal').classList.remove('hidden');
    });
    document.getElementById('feedback-close-btn').addEventListener('click', () => {
      document.getElementById('feedback-modal').classList.add('hidden');
    });
    document.getElementById('feedback-form').addEventListener('submit', (e) => {
      e.preventDefault();
      state.feedback.push({
        useful: document.getElementById('fb-useful').value.trim(),
        confused: document.getElementById('fb-confused').value.trim(),
        returnTomorrow: document.getElementById('fb-return').value.trim(),
        recommend: document.getElementById('fb-recommend').value,
        date: todayISO()
      });
      saveState();
      e.target.reset();
      document.getElementById('feedback-modal').classList.add('hidden');
      showToast('Thank you! Feedback saved.');
    });
  });
})();

/* ==================== ADAPT 2.0 EXTENSIONS ==================== */
(() => {
  'use strict';

  // Register Service Worker for PWA
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  const getState = () => (window.__adaptStore ? window.__adaptStore.getState() : {});
  const setState = () => { if (window.__adaptStore) window.__adaptStore.saveState(); };
  const esc = (str) => (window.__adaptStore ? window.__adaptStore.escapeHTML(str) : String(str ?? ''));

  // Time-of-day greeting
  function updateGreeting() {
    const el = document.getElementById('dash-greeting');
    if (!el) return;
    const s = getState();
    const name = (s.profile && s.profile.name) || 'Adapter';
    if (!s.onboarded && !s.xp) {
      el.textContent = `Welcome, ${name}.`;
      return;
    }
    const hr = new Date().getHours();
    const part = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
    el.textContent = `${part}, ${name}.`;
  }

  // Low Energy Mode & Rest Day
  function initLowEnergyAndRest() {
    const leBtn = document.getElementById('toggle-low-energy-btn');
    const restBtn = document.getElementById('rest-day-btn');
    if (leBtn) {
      const syncLowEnergyLabel = () => {
        const s = getState();
        leBtn.textContent = s.lowEnergyMode ? 'Disable Low Energy' : 'Enable Low Energy';
      };
      syncLowEnergyLabel();
      leBtn.addEventListener('click', () => {
        const s = getState();
        s.lowEnergyMode = !s.lowEnergyMode;
        setState(s);
        syncLowEnergyLabel();
        if (window.__adaptStore) window.__adaptStore.renderAll();
      });
    }
    if (restBtn) {
      restBtn.addEventListener('click', () => {
        alert('Rest Day logged. No XP or streak penalties—recovery is part of adaptation.');
      });
    }
  }

  // Daily Check-ins
  let activeCheckin = 'morning';
  function renderCheckin() {
    const panel = document.getElementById('checkin-panel');
    if (!panel) return;
    const s = getState();
    const val = (s.checkins && s.checkins[activeCheckin]) || '';
    const prompts = {
      morning: 'How is your energy today, and what is the 1 thing that matters most?',
      afternoon: 'How is your day going? Do you need to shrink or reschedule any task?',
      evening: 'What went well today, and what will you do differently tomorrow?'
    };
    panel.innerHTML = `
      <p style="font-size:0.9rem; margin-bottom:8px;">${esc(prompts[activeCheckin])}</p>
      <textarea id="checkin-textarea" class="textarea" style="min-height:72px;" placeholder="Write a quick note...">${esc(val)}</textarea>
      <button type="button" class="btn btn-secondary btn-sm" id="save-checkin-btn" style="margin-top:8px;">Save Check-In</button>
    `;
    document.getElementById('save-checkin-btn').addEventListener('click', () => {
      const cur = getState();
      cur.checkins = cur.checkins || {};
      cur.checkins[activeCheckin] = document.getElementById('checkin-textarea').value;
      setState(cur);
    });
  }

  // Focus Timer
  let timerSeconds = 25 * 60;
  let timerInterval = null;
  function updateTimerDisplay() {
    const el = document.getElementById('focus-timer-display');
    if (!el) return;
    const m = String(Math.floor(timerSeconds / 60)).padStart(2, '0');
    const sec = String(timerSeconds % 60).padStart(2, '0');
    el.textContent = `${m}:${sec}`;
  }

  function updateFocusQuestOptions() {
    const questSel = document.getElementById('focus-quest-link');
    if (!questSel) return;
    const prev = questSel.value;
    const s = getState();
    const quests = (s.quests || []).filter(q => !q.completed);
    questSel.innerHTML = '<option value="">None (general focus)</option>' +
      quests.map(q => `<option value="${esc(q.id)}">${esc(q.title)}</option>`).join('');
    if (prev && quests.some(q => q.id === prev)) questSel.value = prev;
  }

  function initFocusTimer() {
    updateFocusQuestOptions();
    document.querySelectorAll('[data-focus-mins]').forEach(btn => {
      btn.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerInterval = null;
        timerSeconds = Number(btn.dataset.focusMins) * 60;
        document.querySelectorAll('[data-focus-mins]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        updateTimerDisplay();
      });
    });

    const startBtn = document.getElementById('focus-start-btn');
    const pauseBtn = document.getElementById('focus-pause-btn');
    const resetBtn = document.getElementById('focus-reset-btn');
    const fsBtn = document.getElementById('focus-fullscreen-btn');
    const logDistBtn = document.getElementById('focus-log-distraction-btn');

    if (startBtn) {
      startBtn.addEventListener('click', () => {
        if (timerInterval) return;
        timerInterval = setInterval(() => {
          if (timerSeconds > 0) {
            timerSeconds--;
            updateTimerDisplay();
          } else {
            clearInterval(timerInterval);
            timerInterval = null;
          }
        }, 1000);
      });
    }
    if (pauseBtn) {
      pauseBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerInterval = null;
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerInterval = null;
        const sel = document.querySelector('[data-focus-mins].selected');
        timerSeconds = (sel ? Number(sel.dataset.focusMins) : 25) * 60;
        updateTimerDisplay();
      });
    }
    if (fsBtn) {
      fsBtn.addEventListener('click', () => {
        const overlay = document.createElement('div');
        overlay.className = 'focus-fullscreen';
        overlay.innerHTML = `
          <span class="badge">Distraction-Free Focus</span>
          <div class="timer-display" id="fs-timer-val">${document.getElementById('focus-timer-display').textContent}</div>
          <button type="button" class="btn btn-secondary" id="exit-fs-btn">Exit Fullscreen</button>
        `;
        document.body.appendChild(overlay);
        const sync = setInterval(() => {
          const fsVal = document.getElementById('fs-timer-val');
          const mainVal = document.getElementById('focus-timer-display');
          if (fsVal && mainVal) fsVal.textContent = mainVal.textContent;
        }, 500);
        document.getElementById('exit-fs-btn').addEventListener('click', () => {
          clearInterval(sync);
          overlay.remove();
        });
      });
    }
    if (logDistBtn) {
      logDistBtn.addEventListener('click', () => {
        const inp = document.getElementById('focus-distraction-input');
        const val = inp && inp.value.trim();
        if (!val) return;
        const s = getState();
        s.distractions = s.distractions || [];
        s.distractions.push({ text: val, date: new Date().toISOString().slice(0, 10) });
        setState(s);
        inp.value = '';
        renderPatterns();
      });
    }
  }

  // My Patterns
  function renderPatterns() {
    const list = document.getElementById('patterns-observations-list');
    const expEl = document.getElementById('patterns-experiment-text');
    if (!list) return;
    const s = getState();
    const adapts = s.adaptations || [];
    const dists = s.distractions || [];
    const obs = [];

    if (adapts.length >= 2) {
      const counts = {};
      adapts.forEach(a => (a.triggers || []).forEach(t => { counts[t] = (counts[t] || 0) + 1; }));
      const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
      if (top) {
        obs.push({
          id: 'pat_trigger',
          text: `${top[1]} of your ${adapts.length} recorded adaptations involved "${top[0]}".`,
          sample: `Sample size: ${adapts.length} adaptations`
        });
      }
    }
    if (dists.length >= 1) {
      obs.push({
        id: 'pat_dist',
        text: `You logged ${dists.length} focus distraction(s), most recently "${dists[dists.length - 1].text}".`,
        sample: `Sample size: ${dists.length} focus logs`
      });
    }

    const visible = obs.filter(o => !(s.dismissedPatterns || []).includes(o.id));
    list.innerHTML = visible.length
      ? visible.map(o => `
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
            <div>
              <p style="margin:0 0 4px; color:var(--text); font-weight:500;">${esc(o.text)}</p>
              <span style="font-size:0.78rem; color:var(--text-3);">${esc(o.sample)} · Correlation only, not causation.</span>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" data-dismiss-pat="${esc(o.id)}">Dismiss</button>
          </div>
        </div>
      `).join('')
      : '<div class="card"><p style="margin:0; color:var(--text-3);">Log at least 2 adaptations or focus distractions to see personal patterns.</p></div>';

    list.querySelectorAll('[data-dismiss-pat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cur = getState();
        cur.dismissedPatterns = cur.dismissedPatterns || [];
        cur.dismissedPatterns.push(btn.dataset.dismissPat);
        setState(cur);
        renderPatterns();
      });
    });

    if (expEl && adapts.length >= 2) {
      expEl.textContent = 'Experiment: For the next 3 days, prepare your environment 5 minutes before your hardest quest and compare completion.';
    }
  }

  // My Character
  function renderCharacter() {
    const avatarEl = document.getElementById('character-avatar-svg');
    const titleEl = document.getElementById('character-title');
    const rankEl = document.getElementById('character-rank-line');
    const specSel = document.getElementById('character-spec-select');
    if (!avatarEl || !specSel) return;
    const s = getState();
    const spec = (s.profile && s.profile.specialization) || 'The Strategist';
    const name = (s.profile && s.profile.name) || 'Adapter';
    const xp = s.xp || 0;
    let lvl = 1, rem = xp;
    while (rem >= 100 * lvl) { rem -= 100 * lvl; lvl++; }
    const rank = lvl >= 50 ? 'Master Adapter' : lvl >= 35 ? 'Elite' : lvl >= 20 ? 'Specialist' : lvl >= 10 ? 'Strategist' : lvl >= 5 ? 'Challenger' : 'Rookie';
    specSel.value = spec;
    titleEl.textContent = `${name} · ${spec}`;
    if (rankEl) rankEl.textContent = `Level ${lvl} · ${rank} · ${xp} XP`;
    avatarEl.innerHTML = `
      <svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="Character geometric avatar">
        <circle cx="60" cy="60" r="54" fill="#0D1420" stroke="#00D4FF" stroke-width="2"/>
        <polygon points="60,20 92,45 80,88 40,88 28,45" fill="rgba(99,102,241,0.25)" stroke="#6366F1" stroke-width="2"/>
        <circle cx="60" cy="56" r="14" fill="#00D4FF"/>
      </svg>
    `;
  }

  // Validated JSON Import
  function initImport() {
    const inp = document.getElementById('import-data-input');
    if (!inp) return;
    inp.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (typeof parsed !== 'object' || !Array.isArray(parsed.quests)) {
            alert('Invalid ADAPT backup file.');
            return;
          }
          setState(parsed);
          location.reload();
        } catch {
          alert('Could not parse JSON file.');
        }
      };
      reader.readAsText(file);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateGreeting();
    initLowEnergyAndRest();
    renderCheckin();
    initFocusTimer();
    renderPatterns();
    renderCharacter();
    initImport();

    const leBtn = document.getElementById('toggle-low-energy-btn');
    window.__adaptSyncUI = () => {
      updateFocusQuestOptions();
      renderPatterns();
      renderCharacter();
      if (leBtn) {
        const s = getState();
        leBtn.textContent = s.lowEnergyMode ? 'Disable Low Energy' : 'Enable Low Energy';
      }
    };

    document.querySelectorAll('[data-checkin-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCheckin = btn.dataset.checkinTab;
        document.querySelectorAll('[data-checkin-tab]').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        renderCheckin();
      });
    });

    const specSel = document.getElementById('character-spec-select');
    if (specSel) {
      specSel.addEventListener('change', () => {
        const s = getState();
        s.profile = s.profile || {};
        s.profile.specialization = specSel.value;
        setState(s);
        renderCharacter();
      });
    }

    document.querySelectorAll('details.faq-item').forEach(det => {
      const summary = det.querySelector('summary');
      if (!summary) return;
      summary.setAttribute('aria-expanded', det.open ? 'true' : 'false');
      det.addEventListener('toggle', () => {
        summary.setAttribute('aria-expanded', det.open ? 'true' : 'false');
      });
    });
  });
})();

/* Quick Tour Walkthrough */
(() => {
  const TOUR_STEPS = [
    { title: '1. Daily Dashboard', body: 'See your 3 priority quests, Low Energy Mode, and today\'s focus in under 5 seconds.' },
    { title: '2. XP & Ranks', body: 'Earn XP for completing quests and reflecting honestly. You never lose XP for missing a day.' },
    { title: '3. The Adaptation Engine', body: 'Turn any setback into a "When-Then" strategy and collect puzzle pieces in your Strategy Library.' },
    { title: '4. My Character', body: 'Pick a specialization and track recorded growth across 6 customizable life categories.' },
    { title: '5. My Patterns', body: 'Spot recurring triggers from your own logs—calculated locally with transparent sample sizes.' },
    { title: '6. Focus Timer', body: 'Run 5m–45m focus sessions, link them to active quests, and log distractions.' }
  ];
  let tourIdx = 0;
  function renderTour() {
    document.getElementById('tour-step-badge').textContent = `${tourIdx + 1} of ${TOUR_STEPS.length}`;
    document.getElementById('tour-title').textContent = TOUR_STEPS[tourIdx].title;
    document.getElementById('tour-body').textContent = TOUR_STEPS[tourIdx].body;
    document.getElementById('tour-next-btn').textContent = tourIdx === TOUR_STEPS.length - 1 ? 'Done' : 'Next';
  }
  document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('open-tour-btn');
    const closeBtn = document.getElementById('tour-close-btn');
    const nextBtn = document.getElementById('tour-next-btn');
    const modal = document.getElementById('tour-modal');
    if (openBtn && modal) {
      openBtn.addEventListener('click', () => { tourIdx = 0; renderTour(); modal.classList.remove('hidden'); });
    }
    if (closeBtn && modal) {
      closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
    }
    if (nextBtn && modal) {
      nextBtn.addEventListener('click', () => {
        if (tourIdx < TOUR_STEPS.length - 1) { tourIdx++; renderTour(); }
        else modal.classList.add('hidden');
      });
    }
  });
})();
