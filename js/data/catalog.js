/* ADAPT 3.0 — Goals, Onboarding Options, Categories, Ranks, Achievements, & Cosmetics */

export const CATEGORY_LIST = [
  { id: 'mind', name: 'Mind', icon: 'mind', color: '#00D4FF', desc: 'Focus, learning, reading, memory practice, and critical thinking.' },
  { id: 'body', name: 'Body', icon: 'body', color: '#34D399', desc: 'Exercise, movement, sleep habits, and nutrition routines.' },
  { id: 'discipline', name: 'Discipline', icon: 'discipline', color: '#6366F1', desc: 'Consistency, time management, follow-through, and routines.' },
  { id: 'emotional', name: 'Emotional Growth', icon: 'emotional', color: '#F472B6', desc: 'Emotional awareness, reflection, coping skills, and communication.' },
  { id: 'finances', name: 'Finances', icon: 'finances', color: '#FBBF24', desc: 'Budgeting, saving, debt habits, and income development.' },
  { id: 'purpose', name: 'Purpose', icon: 'purpose', color: '#A78BFA', desc: 'Personal values, relationships, spirituality, and meaningful goals.' }
];

export const CATEGORY_MAP = Object.fromEntries(CATEGORY_LIST.map((c) => [c.id, c]));

export const GOAL_OPTIONS = [
  { id: 'discipline', label: 'Becoming more disciplined', icon: 'discipline', category: 'discipline', desc: 'Follow through on plans consistently.' },
  { id: 'academics', label: 'Improving academic performance', icon: 'book', category: 'mind', desc: 'Study smarter and stay ahead of deadlines.' },
  { id: 'fitness', label: 'Improving physical fitness', icon: 'body', category: 'body', desc: 'Build strength, stamina, and regular movement.' },
  { id: 'finances', label: 'Becoming financially stable', icon: 'finances', category: 'finances', desc: 'Track spending, save, and build money habits.' },
  { id: 'emotions', label: 'Managing emotions', icon: 'emotional', category: 'emotional', desc: 'Pause, reflect, and respond with intention.' },
  { id: 'confidence', label: 'Building confidence', icon: 'spark', category: 'emotional', desc: 'Collect real evidence of keeping promises to yourself.' },
  { id: 'relationships', label: 'Improving relationships', icon: 'users', category: 'purpose', desc: 'Show up with better presence and communication.' },
  { id: 'procrastination', label: 'Reducing procrastination', icon: 'bolt', category: 'discipline', desc: 'Lower friction so starting feels manageable.' },
  { id: 'focus', label: 'Improving focus', icon: 'target', category: 'mind', desc: 'Protect attention from constant distractions.' },
  { id: 'sleep', label: 'Improving sleep', icon: 'moon', category: 'body', desc: 'Create steadier energy and evening wind-downs.' },
  { id: 'career', label: 'Developing career skills', icon: 'briefcase', category: 'mind', desc: 'Build portfolio, work, and interview readiness.' },
  { id: 'habits', label: 'Reducing unwanted habits', icon: 'shield', category: 'discipline', desc: 'Swap automatic loops with intentional cues.' },
  { id: 'purpose', label: 'Finding purpose', icon: 'purpose', category: 'purpose', desc: 'Align daily actions with what actually matters.' },
  { id: 'custom', label: 'Custom goal', icon: 'plus', category: 'purpose', desc: 'Define your own personal priority.' }
];

export const GOAL_QUEST_TEMPLATES = {
  discipline: [
    { title: (m) => `Complete a ${m}m distraction-free priority block`, low: 'Start your priority task for 2 minutes', cat: 'discipline' },
    { title: (m) => `Spend ${m}m planning tomorrow's top 3 priorities`, low: 'Write down 1 priority for tomorrow', cat: 'discipline' }
  ],
  academics: [
    { title: (m) => `Complete a ${m}m focused study & recall block`, low: 'Open your notes and review 1 concept for 2 minutes', cat: 'mind' },
    { title: (m) => `Spend ${m}m outlining your next assignment or exam topic`, low: 'Write the first 2 bullet points of your next assignment', cat: 'mind' }
  ],
  fitness: [
    { title: (m) => `Complete ${m}m of planned movement or training`, low: 'Do 2 minutes of gentle stretching or mobility', cat: 'body' },
    { title: (m) => `Spend ${m}m prepping gear, hydration, or recovery`, low: 'Drink a glass of water and lay out comfy clothes', cat: 'body' }
  ],
  finances: [
    { title: (m) => `Spend ${m}m reviewing spending or updating your budget`, low: 'Check your account balance calmly for 2 minutes', cat: 'finances' },
    { title: (m) => `Spend ${m}m on a savings, debt, or income-building step`, low: 'Log today\'s purchases without judgment (2m)', cat: 'finances' }
  ],
  emotions: [
    { title: (m) => `Take ${m}m for an emotion-labeling & reset check-in`, low: 'Name 1 emotion you feel right now in one sentence', cat: 'emotional' },
    { title: (m) => `Practice ${m}m of calm breathing or reflective journaling`, low: 'Take 5 slow breaths before reacting today', cat: 'emotional' }
  ],
  confidence: [
    { title: (m) => `Keep one ${m}m promise to yourself on an important task`, low: 'Complete one tiny 2-minute promise to yourself', cat: 'emotional' },
    { title: (m) => `Spend ${m}m logging 2 pieces of real effort from today`, low: 'Write down 1 win from today', cat: 'emotional' }
  ],
  relationships: [
    { title: (m) => `Spend ${m}m sending a thoughtful check-in or calling someone`, low: 'Send one genuine 2-sentence text to someone you value', cat: 'purpose' },
    { title: (m) => `Practice ${m}m of phone-down active listening`, low: 'Put your phone face-down during one conversation', cat: 'purpose' }
  ],
  procrastination: [
    { title: (m) => `Use the 2-minute start rule for a ${m}m avoided task`, low: 'Touch the avoided task for just 2 minutes (permission to stop)', cat: 'discipline' },
    { title: (m) => `Spend ${m}m breaking one big task into tiny verb steps`, low: 'Write the single smallest next physical step', cat: 'discipline' }
  ],
  focus: [
    { title: (m) => `Run a ${m}m phone-away Focus Timer block`, low: 'Put your phone out of reach for 2 minutes of single-tasking', cat: 'mind' },
    { title: (m) => `Spend ${m}m working in single-tab mode on one priority`, low: 'Close unrelated browser tabs before starting', cat: 'mind' }
  ],
  sleep: [
    { title: (m) => `Follow a ${m}m screen-free evening wind-down`, low: 'Plug your phone in away from your bed tonight', cat: 'body' },
    { title: (m) => `Spend ${m}m setting up a steady wake-time cue for tomorrow`, low: 'Set one consistent wake alarm and dim lights early', cat: 'body' }
  ],
  career: [
    { title: (m) => `Invest ${m}m in a portfolio, resume, or career skill block`, low: 'Read or draft 1 line toward your career goal (2m)', cat: 'mind' },
    { title: (m) => `Spend ${m}m researching roles, mentors, or outreach`, low: 'Save 1 helpful career resource or job note', cat: 'finances' }
  ],
  habits: [
    { title: (m) => `Spend ${m}m resetting your space to remove unwanted cues`, low: 'Move 1 distracting item out of arm\'s reach', cat: 'discipline' },
    { title: (m) => `Practice ${m}m of your chosen replacement habit`, low: 'Pause for 60 seconds when an automatic urge appears', cat: 'discipline' }
  ],
  purpose: [
    { title: (m) => `Take ${m}m for one action aligned with a core personal value`, low: 'Name 1 value you want to practice today', cat: 'purpose' },
    { title: (m) => `Spend ${m}m reviewing your 90-day direction and next step`, low: 'Read your 90-day objective once today', cat: 'purpose' }
  ],
  custom: [
    { title: (m, lbl) => `Dedicate ${m}m to: ${lbl}`, low: (lbl) => `Take a 2-minute starter step on: ${lbl}`, cat: 'purpose' },
    { title: (m, lbl) => `Spend ${m}m planning the next milestone for: ${lbl}`, low: (lbl) => `Write 1 small next action for: ${lbl}`, cat: 'purpose' }
  ]
};

export const BLOCKER_OPTIONS = [
  'Procrastination',
  'Inconsistency',
  'Overthinking',
  'Distractions',
  'Fear of failure',
  'Lack of structure',
  'Low energy',
  'My environment',
  'Stress or overwhelm',
  'Other'
];

export const TIME_BUDGET_OPTIONS = [
  { id: '5m', label: '5 minutes', minutes: 5, desc: 'Tiny starter habit to build momentum.' },
  { id: '15m', label: '15 minutes', minutes: 15, desc: 'Focused daily block that fits busy days.' },
  { id: '30m', label: '30 minutes', minutes: 30, desc: 'Meaningful daily progress across priorities.' },
  { id: '60m', label: '60 minutes', minutes: 60, desc: 'Deep daily commitment for fast traction.' }
];

export const PRODUCTIVE_WINDOW_OPTIONS = [
  'Early morning (5–9 AM)',
  'Midday (9 AM–1 PM)',
  'Afternoon (1–5 PM)',
  'Evening (5–9 PM)',
  'Late night (9 PM+)',
  'It varies by day'
];

export const MOTIVATION_OPTIONS = [
  'Seeing clear visual progress',
  'Keeping promises to myself',
  'Reducing stress and feeling in control',
  'Reaching a specific milestone or goal',
  'Building independence and stability',
  'Feeling healthier and more energized'
];

export const RANKS = [
  { name: 'Rookie', minLevel: 1, maxLevel: 4, color: '#94A3B8', badge: 'rank-rookie', ring: '#475569' },
  { name: 'Challenger', minLevel: 5, maxLevel: 9, color: '#34D399', badge: 'rank-challenger', ring: '#10B981' },
  { name: 'Strategist', minLevel: 10, maxLevel: 19, color: '#00D4FF', badge: 'rank-strategist', ring: '#00D4FF' },
  { name: 'Specialist', minLevel: 20, maxLevel: 34, color: '#818CF8', badge: 'rank-specialist', ring: '#6366F1' },
  { name: 'Elite', minLevel: 35, maxLevel: 49, color: '#F472B6', badge: 'rank-elite', ring: '#EC4899' },
  { name: 'Master Adapter', minLevel: 50, maxLevel: Infinity, color: '#FBBF24', badge: 'rank-master', ring: '#FBBF24' }
];

export const SPECIALIZATIONS = [
  { id: 'The Strategist', desc: 'Pattern recognition, planning, and tactical execution.', accent: '#00D4FF', bonusCat: 'discipline' },
  { id: 'The Athlete', desc: 'Training consistency, energy, sleep, and recovery.', accent: '#34D399', bonusCat: 'body' },
  { id: 'The Scholar', desc: 'Deep focus, learning systems, and academic mastery.', accent: '#38BDF8', bonusCat: 'mind' },
  { id: 'The Creator', desc: 'Intentional craft, iteration, and overcoming friction.', accent: '#A78BFA', bonusCat: 'emotional' },
  { id: 'The Builder', desc: 'Financial stability, skills, and long-term projects.', accent: '#FBBF24', bonusCat: 'finances' },
  { id: 'The Leader', desc: 'Values, relationships, clarity, and resilience.', accent: '#F472B6', bonusCat: 'purpose' }
];

export const ACHIEVEMENTS = [
  { id: 'first_quest', name: 'First Step', icon: 'check', desc: 'Complete your first quest.', unlockType: 'quests', target: 1 },
  { id: 'quest_3', name: 'Momentum', icon: 'bolt', desc: 'Complete 3 lifetime quests.', unlockType: 'quests', target: 3 },
  { id: 'quest_5', name: 'Finding Rhythm', icon: 'discipline', desc: 'Complete 5 lifetime quests.', unlockType: 'quests', target: 5 },
  { id: 'quest_10', name: 'Double Digits', icon: 'target', desc: 'Complete 10 lifetime quests.', unlockType: 'quests', target: 10 },
  { id: 'quest_25', name: 'Steady Practice', icon: 'shield', desc: 'Complete 25 lifetime quests.', unlockType: 'quests', target: 25 },
  { id: 'quest_50', name: 'Built Differently', icon: 'award', desc: 'Complete 50 lifetime quests.', unlockType: 'quests', target: 50 },
  { id: 'quest_100', name: 'Centurion', icon: 'spark', desc: 'Complete 100 lifetime quests.', unlockType: 'quests', target: 100 },
  { id: 'first_adapt', name: 'Puzzle Solver', icon: 'puzzle', desc: 'Save your first Adaptation strategy.', unlockType: 'adaptations', target: 1 },
  { id: 'strategist_5', name: 'Pattern Finder', icon: 'chart', desc: 'Save 5 adaptation strategies.', unlockType: 'adaptations', target: 5 },
  { id: 'honest_review', name: 'Honest Review', icon: 'refresh', desc: 'Follow up on whether a strategy worked.', unlockType: 'followups', target: 1 },
  { id: 'adaptable', name: 'Adaptable', icon: 'refresh', desc: 'Revise a strategy after testing it.', unlockType: 'revisions', target: 1 },
  { id: 'first_experiment', name: 'Lab Tester', icon: 'flask', desc: 'Complete your first behavioral experiment.', unlockType: 'experiments', target: 1 },
  { id: 'first_review', name: 'Weekly Reflector', icon: 'book', desc: 'Complete your first weekly review.', unlockType: 'reviews', target: 1 },
  { id: 'focus_first', name: 'Deep Block', icon: 'timer', desc: 'Finish a timed focus session.', unlockType: 'focusSessions', target: 1 },
  { id: 'comeback', name: 'Comeback', icon: 'flame', desc: 'Return and log progress after a missed day.', unlockType: 'comebacks', target: 1 },
  { id: 'level_5', name: 'Challenger Rank', icon: 'award', desc: 'Reach Level 5.', unlockType: 'level', target: 5 },
  { id: 'self_aware', name: 'Self-Aware', icon: 'emotional', desc: 'Log 10 reflections or check-ins.', unlockType: 'reflections', target: 10 }
];

/* Cosmetic Character Customization Inventory
 * Rewards represent equipment, outfits, lighting, poses, and environments—
 * never making the avatar thinner, more muscular, or more attractive.
 */
export const AVATAR_OPTIONS = {
  builds: [
    { id: 'balanced', label: 'Balanced', shoulder: 1.0, waist: 0.94, height: 1.0 },
    { id: 'lean', label: 'Streamlined', shoulder: 0.92, waist: 0.88, height: 1.02 },
    { id: 'broad', label: 'Broad', shoulder: 1.12, waist: 1.0, height: 1.01 },
    { id: 'compact', label: 'Compact', shoulder: 1.02, waist: 0.96, height: 0.94 }
  ],
  skinTones: [
    { id: 'tone1', label: 'Porcelain', hex: '#F3D7C3' },
    { id: 'tone2', label: 'Sand', hex: '#E5BC9A' },
    { id: 'tone3', label: 'Warm Beige', hex: '#CFA079' },
    { id: 'tone4', label: 'Olive', hex: '#B7855E' },
    { id: 'tone5', label: 'Bronze', hex: '#8D5E3C' },
    { id: 'tone6', label: 'Deep Espresso', hex: '#593927' }
  ],
  hairStyles: [
    { id: 'cropped', label: 'Cropped Fade' },
    { id: 'wave', label: 'Swept Wave' },
    { id: 'locs', label: 'Shoulder Locs' },
    { id: 'bun', label: 'Top Knot' },
    { id: 'curly', label: 'Textured Curls' },
    { id: 'sleek', label: 'Clean Buzz' }
  ],
  hairColors: [
    { id: 'obsidian', label: 'Obsidian', hex: '#14171F' },
    { id: 'chestnut', label: 'Chestnut', hex: '#4A3123' },
    { id: 'amber', label: 'Auburn', hex: '#7B3F28' },
    { id: 'blonde', label: 'Golden', hex: '#C6A36E' },
    { id: 'silver', label: 'Silver', hex: '#94A3B8' },
    { id: 'indigo', label: 'Midnight Blue', hex: '#312E81' }
  ],
  themes: [
    { id: 'cyan', label: 'Electric Cyan', primary: '#00D4FF', secondary: '#6366F1' },
    { id: 'violet', label: 'Pulse Violet', primary: '#8B5CF6', secondary: '#00D4FF' },
    { id: 'emerald', label: 'Signal Emerald', primary: '#34D399', secondary: '#0EA5E9' },
    { id: 'amber', label: 'Solar Amber', primary: '#FBBF24', secondary: '#F97316' },
    { id: 'crimson', label: 'Edge Rose', primary: '#F472B6', secondary: '#6366F1' }
  ],
  poses: [
    { id: 'ready', label: 'Ready' },
    { id: 'focused', label: 'Focused' },
    { id: 'athletic', label: 'Athletic' },
    { id: 'victory', label: 'Victory' }
  ]
};

export const COSMETIC_ITEMS = [
  // Starter (always unlocked)
  { id: 'outfit_base', slot: 'clothing', name: 'Core Techwear Tee', color: '#1E293B', desc: 'Clean everyday training base layer.', milestone: { type: 'starter', target: 0, label: 'Starter Gear' } },
  { id: 'shoes_base', slot: 'shoes', name: 'Graphite Runners', color: '#334155', desc: 'Balanced low-profile trainers.', milestone: { type: 'starter', target: 0, label: 'Starter Gear' } },
  { id: 'env_grid', slot: 'environment', name: 'Midnight Grid', bg: '#070A10', desc: 'Minimal dark studio floor with subtle horizon.', milestone: { type: 'starter', target: 0, label: 'Starter Gear' } },
  { id: 'acc_none', slot: 'accessory', name: 'None', color: 'none', desc: 'Clean minimal look.', milestone: { type: 'starter', target: 0, label: 'Starter Gear' } },
  { id: 'aura_none', slot: 'aura', name: 'No Aura', color: 'none', desc: 'Subtle lighting only.', milestone: { type: 'starter', target: 0, label: 'Starter Gear' } },

  // Early Session-1 Rewards
  { id: 'acc_watch', slot: 'accessory', name: 'Chrono Band', color: '#00D4FF', desc: 'Minimal wrist tracker celebrating your first step.', milestone: { type: 'quests', target: 1, label: 'First completed quest' } },
  { id: 'outfit_shell', slot: 'clothing', name: 'Adapter Field Jacket', color: '#0F172A', desc: 'Structured jacket unlocked after your first strategy.', milestone: { type: 'adaptations', target: 1, label: 'First adaptation' } },
  { id: 'aura_cyan', slot: 'aura', name: 'Pulse Ring', color: '#00D4FF', desc: 'Soft cyan floor halo.', milestone: { type: 'quests', target: 3, label: '3 completed quests' } },
  { id: 'shoes_stride', slot: 'shoes', name: 'Pulse Striders', color: '#00D4FF', desc: 'Highlighted cyan-sole athletic trainers.', milestone: { type: 'quests', target: 5, label: '5 completed quests' } },

  // Mid Milestones
  { id: 'acc_visor', slot: 'accessory', name: 'Tactical Visor', color: '#6366F1', desc: 'Sleek translucent visor earned in the Experiment Lab.', milestone: { type: 'experiments', target: 1, label: 'First completed experiment' } },
  { id: 'env_dawn', slot: 'environment', name: 'Horizon Deck', bg: '#0C1628', desc: 'High-altitude midnight terrace overlooking a blue glow.', milestone: { type: 'reviews', target: 1, label: 'First weekly review' } },
  { id: 'outfit_tactical', slot: 'clothing', name: 'Strategist Trench Coat', color: '#1E1B4B', desc: 'Sharp modern coat with accented collar lines.', milestone: { type: 'quests', target: 10, label: '10 completed quests' } },
  { id: 'aura_violet', slot: 'aura', name: 'Violet Resonance', color: '#8B5CF6', desc: 'Soft dual-tone orbital glow.', milestone: { type: 'quests', target: 25, label: '25 completed quests' } },
  { id: 'acc_pack', slot: 'accessory', name: 'Aero Tech Pack', color: '#34D399', desc: 'Compact futuristic spine pack for committed adapters.', milestone: { type: 'quests', target: 50, label: '50 completed quests' } },
  { id: 'env_apex', slot: 'environment', name: 'Apex Observatory', bg: '#101424', desc: 'Golden-lit geometric arena.', milestone: { type: 'quests', target: 50, label: '50 completed quests' } },

  // High & Mastery Milestones
  { id: 'outfit_apex', slot: 'clothing', name: 'Vanguard Armor Jacket', color: '#0B1324', desc: 'Flagship jacket with crisp luminous seam trims.', milestone: { type: 'quests', target: 100, label: '100 completed quests' } },
  { id: 'aura_gold', slot: 'aura', name: 'Mastery Crown Ring', color: '#FBBF24', desc: 'Radiant gold ring awarded to long-term adapters.', milestone: { type: 'quests', target: 100, label: '100 completed quests' } },
  { id: 'shoes_apex', slot: 'shoes', name: 'Solaris High-Tops', color: '#FBBF24', desc: 'Gold-accented performance footwear.', milestone: { type: 'mastery', target: 1, label: 'Any category reaches 100' } },
  { id: 'acc_crest', slot: 'accessory', name: 'Shoulder Crest', color: '#FBBF24', desc: 'Minimal floating holographic emblem.', milestone: { type: 'level', target: 5, label: 'Reach Level 5' } },
  { id: 'env_nebula', slot: 'environment', name: 'Deep Nebula Studio', bg: '#110E22', desc: 'Violet-tinted atmospheric backdrop.', milestone: { type: 'adaptations', target: 5, label: '5 saved adaptations' } }
];
