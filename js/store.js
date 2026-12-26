/* ADAPT 3.0 — Unified Versioned Store (Single Source of Truth)
 * Storage key: adapt_app_v3
 * Non-destructively migrates: adapt_app_v2, adapt_rewire_log_v1, adapt_xp_v1.
 * Keeps demo data strictly isolated in memory (never overwrites real user data).
 */

import {
  CATEGORY_LIST,
  RANKS,
  ACHIEVEMENTS,
  COSMETIC_ITEMS,
  SPECIALIZATIONS
} from './data/catalog.js';
import {
  localDateISO,
  uid,
  normalizeText,
  getTimeOfDayBucket,
  playSound
} from './utils.js';

export const STORAGE_KEY_V3 = 'adapt_app_v3';
export const RECOVERY_BACKUP_KEY = 'adapt_app_v3_pre_import_recovery';
const LEGACY_V2 = 'adapt_app_v2';
const LEGACY_LOG_V1 = 'adapt_rewire_log_v1';
const LEGACY_XP_V1 = 'adapt_xp_v1';

export let storageAvailable = true;
export let storageRecoveryNotice = '';
let demoModeActive = false;
let demoState = null;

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
    return true;
  } catch {
    storageAvailable = false;
    return false;
  }
}

/* XP Formula (documented & preserved from v1/v2):
 *   XP needed to advance from Level L to L+1 = 100 * L
 *   Total cumulative XP to reach Level L = 50 * L * (L - 1)
 */
export function getLevelInfo(totalXp) {
  const safeXp = Math.max(0, Math.floor(Number(totalXp) || 0));
  let level = 1;
  let remaining = safeXp;
  while (remaining >= 100 * level) {
    remaining -= 100 * level;
    level += 1;
  }
  const needed = 100 * level;
  const rank = RANKS.find((r) => level >= r.minLevel && level <= r.maxLevel) || RANKS[0];
  return {
    totalXp: safeXp,
    level,
    rank: rank.name,
    rankObj: rank,
    levelXp: remaining,
    neededXp: needed,
    pct: Math.min(100, Math.round((remaining / needed) * 100))
  };
}

export function getDefaultAvatar() {
  return {
    build: 'balanced',
    skinTone: 'tone3',
    hairStyle: 'wave',
    hairColor: 'obsidian',
    clothing: 'outfit_base',
    shoes: 'shoes_base',
    accessory: 'acc_none',
    aura: 'aura_none',
    environment: 'env_grid',
    theme: 'cyan',
    pose: 'ready'
  };
}

export function getDefaultCategories() {
  return CATEGORY_LIST.map((c) => ({
    id: c.id,
    name: c.name,
    icon: c.icon,
    color: c.color,
    hidden: false,
    score: 15,
    masteryLevel: 0
  }));
}

export function getDefaultMap90() {
  const today = localDateISO();
  return {
    objective: 'Build a consistent daily routine I am proud of.',
    startDate: today,
    milestones: [
      { id: 'ms_m1', month: 1, title: 'Establish the baseline routine', note: 'Show up for your top 3 priorities most days.', completed: false, targetDay: 30 },
      { id: 'ms_m2', month: 2, title: 'Adapt recurring obstacles', note: 'Test at least 2 strategies from the Adaptation Engine.', completed: false, targetDay: 60 },
      { id: 'ms_m3', month: 3, title: 'Lock in sustainable momentum', note: 'Sustain habits even on low-energy weeks.', completed: false, targetDay: 90 }
    ],
    weeklyChallenges: [
      { id: 'wc_1', title: 'Complete 5 priority quests this week', target: 5, completed: false },
      { id: 'wc_2', title: 'Log 1 Adaptation Cycle on a real setback', target: 1, completed: false }
    ],
    reviews: []
  };
}

export function getDefaultState() {
  const today = localDateISO();
  const baseAvatar = getDefaultAvatar();
  return {
    schemaVersion: 3,
    createdAt: new Date().toISOString(),
    onboarded: false,
    lowEnergyMode: false,
    profile: {
      name: 'Adapter',
      title: 'Emerging Strategist',
      motto: 'Small adjustments beat perfect plans.',
      specialization: 'The Strategist',
      goals: ['discipline'],
      customGoal: '',
      primaryGoal: 'discipline',
      focus: 'Becoming more disciplined',
      blockers: ['Procrastination'],
      blocker: 'Procrastination',
      dailyMinutes: 15,
      dailyLabel: '15 minutes',
      productiveWindow: 'Midday (9 AM–1 PM)',
      motivation: 'Seeing clear visual progress',
      goal90: 'Build a consistent daily routine I am proud of.'
    },
    settings: {
      gamification: true,
      showStreaks: true,
      sounds: false,
      reducedMotion: false,
      simplifiedUI: false,
      ambientSound: 'off'
    },
    xp: 0,
    streak: 0,
    longestStreak: 0,
    lastActiveDate: null,
    restDays: [],
    lifetimeStats: {
      questsCompleted: 0,
      adaptationsSaved: 0,
      followUpsLogged: 0,
      strategyRevisions: 0,
      experimentsCompleted: 0,
      weeklyReviewsCompleted: 0,
      focusSessionsCompleted: 0,
      totalFocusMinutes: 0,
      reflectionsLogged: 0,
      comebacks: 0
    },
    avatar: baseAvatar,
    startingAvatar: { ...baseAvatar },
    inventory: ['outfit_base', 'shoes_base', 'env_grid', 'acc_none', 'aura_none'],
    evolutionSnapshots: [
      {
        id: 'evo_start',
        label: 'Starting Point',
        milestone: 'Journey Begun',
        date: today,
        level: 1,
        rank: 'Rookie',
        avatar: { ...baseAvatar }
      }
    ],
    quests: [
      { id: 'q_start_1', origin: 'starter', title: 'Complete one 10-minute focus block', lowEnergyTitle: 'Open your work and focus for 2 minutes', type: 'daily', category: 'mind', difficulty: 'easy', xp: 20, completed: false, completedDates: [], priority: true, goalId: 'focus', experimentId: null, substeps: [], reminderTime: '', createdAt: today },
      { id: 'q_start_2', origin: 'starter', title: 'Spend 5 minutes planning your next priority', lowEnergyTitle: 'Write down 1 priority for tomorrow', type: 'daily', category: 'discipline', difficulty: 'easy', xp: 20, completed: false, completedDates: [], priority: true, goalId: 'discipline', experimentId: null, substeps: [], reminderTime: '', createdAt: today },
      { id: 'q_start_3', origin: 'starter', title: 'Run 1 Adaptation Cycle on a recent obstacle', lowEnergyTitle: 'Write down 1 sentence about what slowed you down', type: 'daily', category: 'discipline', difficulty: 'medium', xp: 30, completed: false, completedDates: [], priority: true, goalId: 'discipline', experimentId: null, substeps: [], reminderTime: '', createdAt: today }
    ],
    adaptations: [],
    adaptDraft: null,
    experiments: {
      active: [],
      completed: [],
      custom: []
    },
    focusTimer: {
      status: 'idle', // idle | running | paused | break
      durationMinutes: 25,
      remainingSeconds: 25 * 60,
      endAt: null,
      linkedQuestId: '',
      environment: 'midnight',
      mode: 'focus'
    },
    focusSessions: [],
    distractions: [],
    dismissedPatterns: [],
    usefulPatterns: [],
    checkins: {}, // { 'YYYY-MM-DD': { morning: {...}, afternoon: {...}, evening: {...} } }
    legacyCheckins: { morning: '', afternoon: '', evening: '' },
    categories: getDefaultCategories(),
    activityByDay: {},
    historySnapshots: [], // timestamped real snapshots for radar & replay
    events: [], // idempotent ledger with dedupeKey
    badges: [],
    favoriteStrategies: [],
    map90: getDefaultMap90(),
    weeklyReflection: '',
    lessonProgress: {}, // { lessonId: { answered: true, correct: true, completedAt } }
    feedback: [],
    tourSeen: false,
    migratedFrom: null
  };
}

function normalizeCategoryId(raw) {
  if (!raw) return 'discipline';
  const low = String(raw).toLowerCase();
  if (low.includes('mind') || low.includes('study') || low.includes('focus') || low.includes('learn') || low.includes('career')) return 'mind';
  if (low.includes('body') || low.includes('fit') || low.includes('sleep') || low.includes('health')) return 'body';
  if (low.includes('emot') || low.includes('mental') || low.includes('confid')) return 'emotional';
  if (low.includes('finan') || low.includes('money') || low.includes('sav')) return 'finances';
  if (low.includes('purp') || low.includes('relat') || low.includes('social') || low.includes('value')) return 'purpose';
  return 'discipline';
}

function goalLabelToId(label) {
  const low = String(label || '').toLowerCase();
  if (low.includes('fitness') || low.includes('body') || low.includes('exercise')) return 'fitness';
  if (low.includes('focus') || low.includes('attention')) return 'focus';
  if (low.includes('financ') || low.includes('money')) return 'finances';
  if (low.includes('confid')) return 'confidence';
  if (low.includes('habit') || low.includes('substance')) return 'habits';
  if (low.includes('relat')) return 'relationships';
  if (low.includes('direct') || low.includes('purpose')) return 'purpose';
  if (low.includes('academ') || low.includes('study')) return 'academics';
  if (low.includes('sleep')) return 'sleep';
  if (low.includes('career')) return 'career';
  if (low.includes('emot')) return 'emotions';
  if (low.includes('procrast')) return 'procrastination';
  return 'discipline';
}

function migrateFromV2(v2) {
  const base = getDefaultState();
  const today = localDateISO();
  base.migratedFrom = 'v2';
  base.onboarded = Boolean(v2.onboarded);
  base.lowEnergyMode = Boolean(v2.lowEnergyMode);
  base.xp = Math.max(0, Number(v2.xp) || 0);
  base.streak = Math.max(0, Number(v2.streak) || 0);
  base.longestStreak = Math.max(base.streak, Number(v2.longestStreak) || 0);
  base.lastActiveDate = v2.lastActiveDate || null;
  base.weeklyReflection = v2.weeklyReflection || '';

  if (v2.profile) {
    const primaryId = goalLabelToId(v2.profile.focus);
    base.profile = {
      ...base.profile,
      name: v2.profile.name || 'Adapter',
      specialization: v2.profile.specialization || 'The Strategist',
      focus: v2.profile.focus || 'Becoming more disciplined',
      primaryGoal: primaryId,
      goals: [primaryId],
      blocker: v2.profile.blocker || 'Procrastination',
      blockers: v2.profile.blocker ? [v2.profile.blocker] : ['Procrastination'],
      dailyLabel: v2.profile.dailyMinutes || '15 minutes',
      dailyMinutes: parseInt(v2.profile.dailyMinutes, 10) || 15,
      goal90: v2.profile.goal90 || base.profile.goal90
    };
    base.map90.objective = base.profile.goal90;
  }

  if (v2.settings) {
    base.settings = { ...base.settings, ...v2.settings };
  }

  if (Array.isArray(v2.categories) && v2.categories.length) {
    base.categories = v2.categories.map((c) => {
      const def = CATEGORY_LIST.find((d) => d.id === c.id) || CATEGORY_LIST[2];
      return {
        id: c.id || def.id,
        name: c.name || def.name,
        icon: def.icon,
        color: def.color,
        hidden: Boolean(c.hidden),
        score: Math.min(100, Math.max(0, Number(c.score) || 15)),
        masteryLevel: Math.max(0, Number(c.masteryLevel) || 0)
      };
    });
  }

  if (Array.isArray(v2.quests) && v2.quests.length) {
    base.quests = v2.quests.map((q, idx) => ({
      id: q.id || `mig_q_${idx}`,
      title: q.title || 'Daily quest',
      lowEnergyTitle: q.lowEnergyTitle || `2-minute start: ${q.title || 'quest'}`,
      type: q.type || 'daily',
      category: normalizeCategoryId(q.category),
      difficulty: q.xp >= 35 ? 'hard' : q.xp >= 25 ? 'medium' : 'easy',
      xp: Math.max(5, Number(q.xp) || 20),
      completed: Boolean(q.completed),
      completedDates: q.completed ? [today] : [],
      priority: typeof q.priority === 'boolean' ? q.priority : idx < 3,
      goalId: base.profile.primaryGoal,
      experimentId: null,
      substeps: [],
      reminderTime: '',
      createdAt: q.createdAt || today
    }));
  }

  if (Array.isArray(v2.adaptations)) {
    base.adaptations = v2.adaptations.map((a, idx) => ({
      id: a.id || `mig_a_${idx}`,
      category: a.category || 'Personal goals',
      categoryId: normalizeCategoryId(a.category),
      observe: a.observe || '',
      intendedAction: a.intendedAction || '',
      actualAction: a.actualAction || '',
      timeOfDay: a.timeOfDay || 'Evening',
      environment: a.environment || '',
      energyLevel: a.energyLevel || 'Medium',
      emotion: a.emotion || '',
      triggers: Array.isArray(a.triggers) && a.triggers.length ? a.triggers : ['Unsure'],
      customTrigger: '',
      adjustment: a.adjustment || '',
      execute: a.execute || '',
      followUp: a.followUp || "Haven't tried it yet",
      attempts: Array.isArray(a.attempts) ? a.attempts : [],
      isSample: Boolean(a.isSample),
      createdAt: a.createdAt || today,
      timestamp: a.timestamp || `${a.createdAt || today}T12:00:00`
    }));
  }

  if (Array.isArray(v2.distractions)) {
    base.distractions = v2.distractions.map((d, idx) => ({
      id: d.id || `mig_d_${idx}`,
      text: d.text || String(d),
      date: d.date || today,
      timestamp: d.timestamp || `${d.date || today}T12:00:00`,
      category: d.category || 'mind'
    }));
  }

  if (v2.checkins && typeof v2.checkins === 'object') {
    base.legacyCheckins = {
      morning: typeof v2.checkins.morning === 'string' ? v2.checkins.morning : '',
      afternoon: typeof v2.checkins.afternoon === 'string' ? v2.checkins.afternoon : '',
      evening: typeof v2.checkins.evening === 'string' ? v2.checkins.evening : ''
    };
    if (base.legacyCheckins.morning || base.legacyCheckins.afternoon || base.legacyCheckins.evening) {
      base.checkins[today] = {
        morning: base.legacyCheckins.morning ? { note: base.legacyCheckins.morning, energy: 3, mood: 3, ts: new Date().toISOString() } : null,
        afternoon: base.legacyCheckins.afternoon ? { note: base.legacyCheckins.afternoon, energy: 3, mood: 3, ts: new Date().toISOString() } : null,
        evening: base.legacyCheckins.evening ? { note: base.legacyCheckins.evening, energy: 3, mood: 3, ts: new Date().toISOString() } : null
      };
    }
  }

  base.activityByDay = v2.activityByDay && typeof v2.activityByDay === 'object' ? { ...v2.activityByDay } : {};
  base.badges = Array.isArray(v2.badges) ? [...new Set(v2.badges)] : [];
  base.dismissedPatterns = Array.isArray(v2.dismissedPatterns) ? [...v2.dismissedPatterns] : [];
  base.feedback = Array.isArray(v2.feedback) ? [...v2.feedback] : [];

  // Reconcile lifetimeStats accurately from preserved records
  const completedCount = base.quests.filter((q) => q.completed).length;
  base.lifetimeStats.questsCompleted = Math.max(completedCount, base.badges.includes('quest_100') ? 100 : 0);
  base.lifetimeStats.adaptationsSaved = base.adaptations.length;
  base.lifetimeStats.followUpsLogged = base.adaptations.filter((a) => a.followUp && !a.followUp.toLowerCase().includes("haven't tried")).length;
  base.lifetimeStats.reflectionsLogged = (base.weeklyReflection ? 1 : 0) + Object.keys(base.checkins).length;

  // Record migration snapshot (authentic current state only, never fabricated past)
  const lvl = getLevelInfo(base.xp);
  base.historySnapshots = [{
    id: `snap_mig_${today}`,
    date: today,
    timestamp: new Date().toISOString(),
    xp: base.xp,
    level: lvl.level,
    rank: lvl.rank,
    categories: Object.fromEntries(base.categories.map((c) => [c.id, c.score])),
    questsCompleted: base.lifetimeStats.questsCompleted,
    adaptationsSaved: base.lifetimeStats.adaptationsSaved,
    focusMinutes: 0
  }];

  syncUnlocksOnState(base, true);
  return base;
}

function migrateFromV1() {
  const base = getDefaultState();
  const legacyLogs = safeGet(LEGACY_LOG_V1);
  const legacyXp = safeGet(LEGACY_XP_V1);
  if (!legacyLogs && !legacyXp) return base;
  base.migratedFrom = 'v1';
  const today = localDateISO();
  if (legacyLogs) {
    try {
      const parsed = JSON.parse(legacyLogs);
      if (Array.isArray(parsed)) {
        base.adaptations = parsed.map((item, idx) => ({
          id: item.id || `legacy_v1_${idx}`,
          category: item.arena || 'Personal goals',
          categoryId: normalizeCategoryId(item.arena),
          observe: item.observe || item.situation || 'Imported adaptation',
          intendedAction: '',
          actualAction: '',
          timeOfDay: 'Evening',
          environment: '',
          energyLevel: 'Medium',
          emotion: '',
          triggers: Array.isArray(item.triggers) ? item.triggers : ['Unsure'],
          customTrigger: '',
          adjustment: item.adjustment || item.isolate || '',
          execute: item.rule || item.execute || '',
          followUp: "Haven't tried it yet",
          attempts: [],
          isSample: false,
          createdAt: item.date || today,
          timestamp: `${item.date || today}T12:00:00`
        }));
        base.lifetimeStats.adaptationsSaved = base.adaptations.length;
      }
    } catch { /* ignore corrupted v1 */ }
  }
  if (legacyXp) {
    try {
      const p = JSON.parse(legacyXp);
      if (typeof p.xp === 'number') base.xp = Math.max(0, p.xp);
      if (typeof p.streak === 'number') base.streak = Math.max(0, p.streak);
    } catch { /* ignore */ }
  }
  syncUnlocksOnState(base, true);
  return base;
}

function loadRealState() {
  const rawV3 = safeGet(STORAGE_KEY_V3);
  if (rawV3) {
    try {
      const parsed = JSON.parse(rawV3);
      if (parsed && typeof parsed === 'object' && parsed.schemaVersion === 3) {
        const merged = { ...getDefaultState(), ...parsed };
        merged.profile = { ...getDefaultState().profile, ...(parsed.profile || {}) };
        merged.settings = { ...getDefaultState().settings, ...(parsed.settings || {}) };
        merged.avatar = { ...getDefaultAvatar(), ...(parsed.avatar || {}) };
        merged.startingAvatar = { ...getDefaultAvatar(), ...(parsed.startingAvatar || {}) };
        merged.lifetimeStats = { ...getDefaultState().lifetimeStats, ...(parsed.lifetimeStats || {}) };
        merged.experiments = { ...getDefaultState().experiments, ...(parsed.experiments || {}) };
        merged.focusTimer = { ...getDefaultState().focusTimer, ...(parsed.focusTimer || {}) };
        merged.map90 = { ...getDefaultMap90(), ...(parsed.map90 || {}) };
        const synced = syncUnlocksOnState(merged, true);
        if (synced.newBadges.length || synced.newItems.length) {
          safeSet(STORAGE_KEY_V3, JSON.stringify(merged));
        }
        return merged;
      }
    } catch {
      storageRecoveryNotice = 'Previous v3 save was unreadable; we recovered safely from backup keys where available.';
      safeSet(`${STORAGE_KEY_V3}_corrupted_backup`, rawV3);
    }
  }

  const rawV2 = safeGet(LEGACY_V2);
  if (rawV2) {
    try {
      const parsedV2 = JSON.parse(rawV2);
      if (parsedV2 && typeof parsedV2 === 'object') {
        const migrated = migrateFromV2(parsedV2);
        safeSet(STORAGE_KEY_V3, JSON.stringify(migrated));
        return migrated;
      }
    } catch {
      storageRecoveryNotice = 'Legacy v2 storage could not be parsed; a fresh v3 profile was initialized.';
    }
  }

  return migrateFromV1();
}

let realState = loadRealState();
const listeners = new Set();

export function getState() {
  return demoModeActive && demoState ? demoState : realState;
}

export function isDemoMode() {
  return demoModeActive;
}

export function enterDemoMode() {
  demoModeActive = true;
  const d = getDefaultState();
  d.onboarded = true;
  d.profile.name = 'Demo Explorer';
  d.profile.focus = 'Improving focus';
  d.profile.goals = ['focus', 'discipline', 'fitness'];
  d.profile.primaryGoal = 'focus';
  d.profile.goal90 = 'Complete 3 focused study sessions per week and sleep more consistently.';
  d.xp = 0; // Explicitly consistent with the landing preview (starts at 0 XP!)
  d.quests = [
    { id: 'demo_q1', title: 'Put phone across the room for a 25m study block', lowEnergyTitle: 'Put phone away and read for 5 minutes', type: 'daily', category: 'mind', difficulty: 'medium', xp: 25, completed: false, completedDates: [], priority: true, goalId: 'focus', experimentId: null, substeps: [], reminderTime: '', createdAt: localDateISO() },
    { id: 'demo_q2', title: 'Take a 15-minute brisk walk or stretch', lowEnergyTitle: 'Stretch for 3 minutes beside your desk', type: 'daily', category: 'body', difficulty: 'easy', xp: 15, completed: false, completedDates: [], priority: true, goalId: 'fitness', experimentId: null, substeps: [], reminderTime: '', createdAt: localDateISO() },
    { id: 'demo_q3', title: 'Run 1 Adaptation Cycle on a recent setback', lowEnergyTitle: 'Jot down 1 trigger that distracted you today', type: 'daily', category: 'discipline', difficulty: 'medium', xp: 30, completed: false, completedDates: [], priority: true, goalId: 'discipline', experimentId: null, substeps: [], reminderTime: '', createdAt: localDateISO() }
  ];
  demoState = d;
  notify();
}

export function exitDemoMode() {
  demoModeActive = false;
  demoState = null;
  notify();
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify() {
  listeners.forEach((fn) => {
    try { fn(getState()); } catch (err) { console.error(err); }
  });
}

export function saveState() {
  if (!demoModeActive) {
    safeSet(STORAGE_KEY_V3, JSON.stringify(realState));
  }
  notify();
}

export function updateSnapshot(s = getState()) {
  const today = localDateISO();
  const lvl = getLevelInfo(s.xp);
  const snap = {
    id: `snap_${today}`,
    date: today,
    timestamp: new Date().toISOString(),
    xp: s.xp,
    level: lvl.level,
    rank: lvl.rank,
    categories: Object.fromEntries(s.categories.map((c) => [c.id, c.score])),
    questsCompleted: s.lifetimeStats.questsCompleted,
    adaptationsSaved: s.lifetimeStats.adaptationsSaved,
    focusMinutes: s.lifetimeStats.totalFocusMinutes
  };
  const idx = s.historySnapshots.findIndex((x) => x.date === today);
  if (idx >= 0) s.historySnapshots[idx] = snap;
  else s.historySnapshots.push(snap);
  if (s.historySnapshots.length > 180) s.historySnapshots.shift();
}

function getMetricForUnlock(s, type) {
  const lvl = getLevelInfo(s.xp).level;
  switch (type) {
    case 'starter': return 1;
    case 'quests': return s.lifetimeStats.questsCompleted;
    case 'adaptations': return s.lifetimeStats.adaptationsSaved;
    case 'followups': return s.lifetimeStats.followUpsLogged;
    case 'revisions': return s.lifetimeStats.strategyRevisions;
    case 'experiments': return s.lifetimeStats.experimentsCompleted;
    case 'reviews': return s.lifetimeStats.weeklyReviewsCompleted;
    case 'focusSessions': return s.lifetimeStats.focusSessionsCompleted;
    case 'reflections': return s.lifetimeStats.reflectionsLogged;
    case 'comebacks': return s.lifetimeStats.comebacks;
    case 'level': return lvl;
    case 'mastery': return s.categories.some((c) => c.score >= 100 || c.masteryLevel > 0) ? 1 : 0;
    default: return 0;
  }
}

export function syncUnlocksOnState(s, silent = false) {
  const newBadges = [];
  const newItems = [];
  ACHIEVEMENTS.forEach((a) => {
    if (!s.badges.includes(a.id) && getMetricForUnlock(s, a.unlockType) >= a.target) {
      s.badges.push(a.id);
      newBadges.push(a);
    }
  });
  COSMETIC_ITEMS.forEach((item) => {
    if (!s.inventory.includes(item.id) && getMetricForUnlock(s, item.milestone.type) >= item.milestone.target) {
      s.inventory.push(item.id);
      newItems.push(item);
      // Record evolution snapshot when milestone cosmetic unlocks
      if (!silent) {
        const lvl = getLevelInfo(s.xp);
        s.evolutionSnapshots.push({
          id: uid('evo'),
          label: item.name,
          milestone: item.milestone.label,
          date: localDateISO(),
          level: lvl.level,
          rank: lvl.rank,
          avatar: { ...s.avatar }
        });
      }
    }
  });
  return { newBadges, newItems };
}

export function getNextReward(s = getState()) {
  const locked = COSMETIC_ITEMS.filter((i) => !s.inventory.includes(i.id));
  if (!locked.length) return null;
  locked.sort((a, b) => {
    const pa = getMetricForUnlock(s, a.milestone.type) / Math.max(1, a.milestone.target);
    const pb = getMetricForUnlock(s, b.milestone.type) / Math.max(1, b.milestone.target);
    return pb - pa;
  });
  const next = locked[0];
  const current = getMetricForUnlock(s, next.milestone.type);
  return {
    item: next,
    current: Math.min(current, next.milestone.target),
    target: next.milestone.target,
    pct: Math.min(100, Math.round((current / Math.max(1, next.milestone.target)) * 100))
  };
}

/**
 * Idempotent XP & Event Recorder.
 * Returns { awarded, xpDelta, leveledUp, newLevel, newRank, newBadges, newItems, isComeback }.
 */
export function recordEvent({ dedupeKey, type, xp = 0, categoryId = null, meta = {} }) {
  const s = getState();
  if (dedupeKey && s.events.some((e) => e.dedupeKey === dedupeKey)) {
    return { awarded: false, reason: 'duplicate' };
  }

  const today = localDateISO();
  const prevLvl = getLevelInfo(s.xp).level;
  let isComeback = false;

  if (s.lastActiveDate && s.lastActiveDate !== today) {
    const last = new Date(`${s.lastActiveDate}T12:00:00`);
    const cur = new Date(`${today}T12:00:00`);
    const gapDays = Math.round((cur - last) / 86400000);
    if (gapDays === 1) {
      s.streak += 1;
    } else if (gapDays >= 2) {
      // Never punish with XP loss! Reward returning after a break.
      isComeback = true;
      s.lifetimeStats.comebacks += 1;
      s.streak = 1;
    }
    if (s.streak > s.longestStreak) s.longestStreak = s.streak;
  } else if (!s.lastActiveDate) {
    s.streak = 1;
    s.longestStreak = Math.max(s.longestStreak, 1);
  }
  s.lastActiveDate = today;

  s.activityByDay[today] = (s.activityByDay[today] || 0) + 1;

  const bonusXp = isComeback ? 15 : 0;
  const totalDelta = Math.max(0, Math.round(xp + bonusXp));
  s.xp += totalDelta;

  if (categoryId) {
    const cat = s.categories.find((c) => c.id === categoryId);
    if (cat) {
      if (cat.score < 100) {
        cat.score = Math.min(100, cat.score + 5);
      } else {
        cat.masteryLevel = (cat.masteryLevel || 0) + 1;
      }
    }
  }

  s.events.push({
    id: uid('evt'),
    dedupeKey: dedupeKey || null,
    type,
    xp: totalDelta,
    categoryId,
    date: today,
    timeBucket: getTimeOfDayBucket(),
    timestamp: new Date().toISOString(),
    meta
  });
  if (s.events.length > 500) s.events = s.events.slice(-500);

  const unlocks = syncUnlocksOnState(s, false);
  updateSnapshot(s);

  const afterInfo = getLevelInfo(s.xp);
  const leveledUp = afterInfo.level > prevLvl;
  if (s.settings.sounds) {
    playSound(leveledUp ? 'levelup' : 'complete', true);
  }
  saveState();

  return {
    awarded: true,
    xpDelta: totalDelta,
    isComeback,
    leveledUp,
    newLevel: afterInfo.level,
    newRank: afterInfo.rank,
    ...unlocks
  };
}

export function findDuplicateAdaptations(s = getState()) {
  const groups = new Map();
  s.adaptations.forEach((a) => {
    const key = `${normalizeText(a.observe)}||${normalizeText(a.execute)}`;
    if (!key || key === '||') return;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(a);
  });
  return [...groups.values()].filter((arr) => arr.length > 1);
}

export function mergeDuplicateGroup(idsToRemove, keepId) {
  const s = getState();
  const keep = s.adaptations.find((a) => a.id === keepId);
  if (!keep) return;
  const extras = s.adaptations.filter((a) => idsToRemove.includes(a.id) && a.id !== keepId);
  extras.forEach((e) => {
    if (Array.isArray(e.attempts)) {
      keep.attempts = [...(keep.attempts || []), ...e.attempts];
    }
    (e.triggers || []).forEach((t) => {
      if (!keep.triggers.includes(t)) keep.triggers.push(t);
    });
  });
  s.adaptations = s.adaptations.filter((a) => !idsToRemove.includes(a.id) || a.id === keepId);
  s.lifetimeStats.adaptationsSaved = s.adaptations.length;
  saveState();
}

export function exportUserDataJSON() {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    app: 'ADAPT',
    schemaVersion: 3,
    data: realState
  }, null, 2);
}

export function inspectBackupJSON(rawText) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'File is not valid JSON. Existing progress was not changed.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Backup must be a JSON object. Existing progress was not changed.' };
  }

  let candidate = parsed;
  let format = 'v2';
  let exportedAt = null;

  // Check envelope format
  if ('schemaVersion' in parsed) {
    if (typeof parsed.schemaVersion !== 'number' || !Number.isInteger(parsed.schemaVersion)) {
      return { ok: false, error: 'Invalid schemaVersion field. Existing progress was not changed.' };
    }
    if (parsed.schemaVersion > 3 || parsed.schemaVersion < 2) {
      return { ok: false, error: `Unsupported backup schemaVersion (${parsed.schemaVersion}). Supported versions: 2 and 3.` };
    }
    if (parsed.schemaVersion === 3) {
      if (parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
        if (parsed.app && parsed.app !== 'ADAPT') {
          return { ok: false, error: `Backup belongs to another app ("${parsed.app}"), not ADAPT.` };
        }
        candidate = parsed.data;
        exportedAt = parsed.exportedAt || null;
      }
      format = 'v3';
    }
  }

  // Comprehensive required field checks (rejects bare {"quests": []} or partial fragments!)
  const missing = [];
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) missing.push('root data object');
  if (!candidate?.profile || typeof candidate.profile !== 'object' || Array.isArray(candidate.profile)) missing.push('profile');
  if (typeof candidate?.xp !== 'number' || !Number.isFinite(candidate.xp) || candidate.xp < 0) missing.push('valid numeric xp');
  if (!Array.isArray(candidate?.quests)) missing.push('quests array');
  if (!Array.isArray(candidate?.categories) || candidate.categories.length === 0) missing.push('categories array');
  if (format === 'v3' && !Array.isArray(candidate?.adaptations)) missing.push('adaptations array');

  if (missing.length) {
    return {
      ok: false,
      error: `Incomplete or invalid ADAPT backup (missing: ${missing.join(', ')}). Existing progress was not changed.`
    };
  }

  // Validate profile name & quest item shapes
  if (candidate.profile.name !== undefined && typeof candidate.profile.name !== 'string') {
    return { ok: false, error: 'Invalid profile.name type. Existing progress was not changed.' };
  }
  const badQuest = candidate.quests.find((q) => !q || typeof q !== 'object' || typeof q.title !== 'string' || !q.title.trim());
  if (badQuest) {
    return { ok: false, error: 'One or more quests in this backup are malformed (missing title). Existing progress was not changed.' };
  }
  if (candidate.adaptations !== undefined && !Array.isArray(candidate.adaptations)) {
    return { ok: false, error: 'Invalid adaptations field (expected array). Existing progress was not changed.' };
  }
  if (candidate.settings !== undefined && (typeof candidate.settings !== 'object' || Array.isArray(candidate.settings))) {
    return { ok: false, error: 'Invalid settings object. Existing progress was not changed.' };
  }

  const lvl = getLevelInfo(candidate.xp);
  return {
    ok: true,
    format,
    exportedAt,
    candidate,
    preview: {
      format: format.toUpperCase(),
      name: candidate.profile.name || 'Adapter',
      level: lvl.level,
      rank: lvl.rank,
      totalXp: lvl.totalXp,
      questsCount: candidate.quests.length,
      adaptationsCount: Array.isArray(candidate.adaptations) ? candidate.adaptations.length : 0,
      focusSessionsCount: Array.isArray(candidate.focusSessions) ? candidate.focusSessions.length : 0,
      exportedAt
    }
  };
}

export function hasPreImportRecovery() {
  return Boolean(safeGet(RECOVERY_BACKUP_KEY));
}

export function restorePreImportRecovery() {
  const raw = safeGet(RECOVERY_BACKUP_KEY);
  if (!raw) return { ok: false, error: 'No pre-import recovery backup found.' };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== 3) {
      return { ok: false, error: 'Recovery backup is invalid.' };
    }
    realState = { ...getDefaultState(), ...parsed };
    demoModeActive = false;
    saveState();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not read recovery backup.' };
  }
}

export function validateAndImportJSON(rawText) {
  const check = inspectBackupJSON(rawText);
  if (!check.ok) return { ok: false, error: check.error };

  // Automatically store a recovery backup of existing progress before replacing state
  safeSet(RECOVERY_BACKUP_KEY, JSON.stringify(realState));

  const candidate = check.candidate;
  if (check.format === 'v3') {
    realState = { ...getDefaultState(), ...candidate };
    realState.profile = { ...getDefaultState().profile, ...(candidate.profile || {}) };
    realState.settings = { ...getDefaultState().settings, ...(candidate.settings || {}) };
    realState.avatar = { ...getDefaultAvatar(), ...(candidate.avatar || {}) };
    realState.startingAvatar = { ...getDefaultAvatar(), ...(candidate.startingAvatar || {}) };
    realState.lifetimeStats = { ...getDefaultState().lifetimeStats, ...(candidate.lifetimeStats || {}) };
    realState.experiments = { ...getDefaultState().experiments, ...(candidate.experiments || {}) };
    realState.focusTimer = { ...getDefaultState().focusTimer, ...(candidate.focusTimer || {}) };
    realState.map90 = { ...getDefaultMap90(), ...(candidate.map90 || {}) };
  } else {
    realState = migrateFromV2(candidate);
  }
  demoModeActive = false;
  syncUnlocksOnState(realState, true);
  saveState();
  return { ok: true, preview: check.preview };
}

export function resetAllLocalData() {
  try {
    window.localStorage.removeItem(STORAGE_KEY_V3);
    window.localStorage.removeItem(LEGACY_V2);
    window.localStorage.removeItem(LEGACY_LOG_V1);
    window.localStorage.removeItem(LEGACY_XP_V1);
  } catch { /* ignore */ }
  realState = getDefaultState();
  demoModeActive = false;
  saveState();
}

export function saveEvolutionSnapshot(label, milestone = 'Manual Save') {
  const s = getState();
  const lvl = getLevelInfo(s.xp);
  s.evolutionSnapshots.push({
    id: uid('evo'),
    label,
    milestone,
    date: localDateISO(),
    level: lvl.level,
    rank: lvl.rank,
    avatar: { ...s.avatar }
  });
  saveState();
}

export function getSpecializationObj(specId) {
  return SPECIALIZATIONS.find((s) => s.id === specId) || SPECIALIZATIONS[0];
}
