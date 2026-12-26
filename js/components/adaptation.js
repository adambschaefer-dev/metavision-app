/* ADAPT 3.0 — 4-Stage Interactive Puzzle Adaptation Engine
 * Stages: 1. Observe -> 2. Understand -> 3. Adapt -> 4. Execute
 * Features: Animated interlocking SVG puzzle, auto-saved drafts, Quick/Detailed mode,
 * factor-based suggestions, duplicate prevention + user-controlled review/merge,
 * independent follow-up attempts.
 */

import {
  getState,
  saveState,
  recordEvent,
  findDuplicateAdaptations,
  mergeDuplicateGroup
} from '../store.js';
import {
  escapeHtml,
  localDateISO,
  uid,
  normalizeText,
  showToast,
  playSound,
  iconSvg
} from '../utils.js';

const ARENAS = [
  'College and studying',
  'Career and work',
  'Fitness',
  'Money',
  'Gaming',
  'Relationships',
  'Social situations',
  'Mental wellbeing',
  'Habits',
  'Substance use',
  'Personal goals'
];

const FACTORS = [
  'Stress', 'Fatigue', 'Distraction', 'Environment',
  'Social pressure', 'Frustration', 'Fear of failure', 'Perfectionism',
  'Lack of preparation', 'Unclear expectations', 'Task difficulty',
  'Limited resources', 'Time constraints', 'Unexpected circumstances',
  'Lack of support', 'Unsure', 'Other'
];

const SUGGESTION_BANK = {
  Distraction: {
    text: 'Place your phone in another room or bag before starting a short 10-minute session.',
    why: 'Increasing physical distance lowers impulsive checking urges more reliably than willpower.'
  },
  Environment: {
    text: 'Move to a single-purpose workspace (library, desk, or different room) with only one task out.',
    why: 'Fresh context cues weaken automatic relaxation or scrolling loops tied to your usual spot.'
  },
  Fatigue: {
    text: 'Shrink the task to a 5-minute starter version and schedule a real break afterward.',
    why: 'When energy is low, smaller realistic commitments keep momentum without triggering burnout.'
  },
  Stress: {
    text: 'Pause for 60 seconds, name the feeling in one sentence, then tackle the smallest next step.',
    why: 'Affect labeling lowers acute tension so planning becomes clearer.'
  },
  'Lack of preparation': {
    text: 'Set out the exact materials, tab, or clothes the night before (or 5 minutes ahead).',
    why: 'Pre-deciding removes setup friction right when it is time to act.'
  },
  Perfectionism: {
    text: 'Aim for a rough "70% first version" draft with a 15-minute timer instead of polishing immediately.',
    why: 'Finishing an imperfect attempt breaks all-or-nothing stalling.'
  },
  'Fear of failure': {
    text: 'Reframe the session as a low-stakes practice run focused purely on learning one thing.',
    why: 'Treating attempts as experiments lowers emotional threat and avoidance.'
  },
  'Time constraints': {
    text: 'Block one protected 15-minute window and trim secondary tasks for today.',
    why: 'Focused micro-blocks protect progress even on packed schedules.'
  },
  'Task difficulty': {
    text: 'Break the task into 3 tiny verb-first steps and complete only step 1 right now.',
    why: 'Concrete opening verbs remove overwhelm on challenging work.'
  },
  'Unclear expectations': {
    text: 'Write down one clear "done for today" criterion before starting.',
    why: 'Defining the finish line prevents aimless drifting or over-working.'
  },
  'Social pressure': {
    text: 'Decide your boundary sentence ahead of time and tell one supportive person your plan.',
    why: 'Pre-committed responses are easier to stick to in the moment.'
  },
  'Lack of support': {
    text: 'Send a brief check-in to a trusted friend, classmate, or study buddy.',
    why: 'Light supportive accountability makes follow-through feel less isolating.'
  },
  Frustration: {
    text: 'Take a 90-second reset away from the task before choosing whether to adjust or pause.',
    why: 'A brief pause prevents short-term irritation from derailing your whole plan.'
  }
};

function generateSuggestions(draft, state) {
  const picks = [];
  const factors = draft.triggers || [];
  factors.forEach((f) => {
    if (SUGGESTION_BANK[f] && !picks.some((p) => p.text === SUGGESTION_BANK[f].text)) {
      picks.push({ factor: f, ...SUGGESTION_BANK[f] });
    }
  });
  // Add up to 4 helpful defaults if fewer than 3 factor-specific matches
  const fallbacks = ['Distraction', 'Lack of preparation', 'Fatigue', 'Task difficulty'];
  fallbacks.forEach((f) => {
    if (picks.length < 4 && !picks.some((p) => p.text === SUGGESTION_BANK[f].text)) {
      picks.push({ factor: f, ...SUGGESTION_BANK[f] });
    }
  });
  // Note past working strategies from the same category
  const priorWorked = (state.adaptations || []).find(
    (a) => !a.isSample && a.category === draft.category && a.followUp === 'Worked' && a.adjustment
  );
  if (priorWorked) {
    picks.unshift({
      factor: 'Worked for you before',
      text: priorWorked.adjustment,
      why: `You marked this strategy as "Worked" in a previous ${draft.category} cycle.`
    });
  }
  return picks.slice(0, 5);
}

function emptyDraft() {
  return {
    step: 1,
    mode: 'quick', // quick | detailed
    category: 'College and studying',
    observe: '',
    intendedAction: '',
    actualAction: '',
    timeOfDay: 'Evening',
    environment: '',
    energyLevel: 'Medium',
    emotion: '',
    triggers: [],
    customTrigger: '',
    adjustment: '',
    execute: '',
    addQuest: true
  };
}

function categoryToId(arena) {
  const low = String(arena || '').toLowerCase();
  if (low.includes('study') || low.includes('career')) return 'mind';
  if (low.includes('fit')) return 'body';
  if (low.includes('money')) return 'finances';
  if (low.includes('relat') || low.includes('social')) return 'purpose';
  if (low.includes('mental')) return 'emotional';
  return 'discipline';
}

function renderPuzzleSVG(step, locked = false) {
  const color = (n) => (locked ? '#34D399' : n < step ? '#34D399' : n === step ? '#00D4FF' : '#1E293B');
  const glow = (n) => (locked || n === step ? 'filter: drop-shadow(0 0 8px rgba(0,212,255,0.45));' : '');
  const off = locked ? 0 : 7;
  return `
    <svg width="210" height="210" viewBox="0 0 210 210" class="puzzle-lock-anim" role="img" aria-label="4-stage puzzle progression, stage ${step} of 4">
      <g class="pz-piece" transform="translate(${-off},${-off})" style="${glow(1)}">
        <rect x="20" y="20" width="80" height="80" rx="14" fill="${color(1)}" fill-opacity="${step >= 1 || locked ? 0.25 : 0.1}" stroke="${color(1)}" stroke-width="2.5"/>
        <circle cx="100" cy="60" r="11" fill="#070A10" stroke="${color(1)}" stroke-width="2.5"/>
        <text x="58" y="57" fill="#F8FAFC" font-size="11" font-weight="700" text-anchor="middle">1</text>
        <text x="58" y="72" fill="#B3C0D4" font-size="9" text-anchor="middle">OBSERVE</text>
      </g>
      <g class="pz-piece" transform="translate(${off},${-off})" style="${glow(2)}">
        <rect x="110" y="20" width="80" height="80" rx="14" fill="${color(2)}" fill-opacity="${step >= 2 || locked ? 0.25 : 0.1}" stroke="${color(2)}" stroke-width="2.5"/>
        <circle cx="150" cy="100" r="11" fill="#070A10" stroke="${color(2)}" stroke-width="2.5"/>
        <text x="152" y="57" fill="#F8FAFC" font-size="11" font-weight="700" text-anchor="middle">2</text>
        <text x="152" y="72" fill="#B3C0D4" font-size="9" text-anchor="middle">UNDERSTAND</text>
      </g>
      <g class="pz-piece" transform="translate(${-off},${off})" style="${glow(3)}">
        <rect x="20" y="110" width="80" height="80" rx="14" fill="${color(3)}" fill-opacity="${step >= 3 || locked ? 0.25 : 0.1}" stroke="${color(3)}" stroke-width="2.5"/>
        <circle cx="60" cy="110" r="11" fill="#070A10" stroke="${color(3)}" stroke-width="2.5"/>
        <text x="60" y="148" fill="#F8FAFC" font-size="11" font-weight="700" text-anchor="middle">3</text>
        <text x="60" y="163" fill="#B3C0D4" font-size="9" text-anchor="middle">ADAPT</text>
      </g>
      <g class="pz-piece" transform="translate(${off},${off})" style="${glow(4)}">
        <rect x="110" y="110" width="80" height="80" rx="14" fill="${color(4)}" fill-opacity="${step >= 4 || locked ? 0.25 : 0.1}" stroke="${color(4)}" stroke-width="2.5"/>
        <circle cx="110" cy="150" r="11" fill="#070A10" stroke="${color(4)}" stroke-width="2.5"/>
        <text x="152" y="148" fill="#F8FAFC" font-size="11" font-weight="700" text-anchor="middle">4</text>
        <text x="152" y="163" fill="#B3C0D4" font-size="9" text-anchor="middle">EXECUTE</text>
      </g>
    </svg>
  `;
}

let celebrateLock = false;

export function renderAdaptTab(container, { onReward, onNavigate } = {}) {
  const s = getState();
  if (!s.adaptDraft) s.adaptDraft = emptyDraft();
  const draft = s.adaptDraft;
  const dupGroups = findDuplicateAdaptations(s);
  const suggestions = generateSuggestions(draft, s);

  const stageNames = ['Observe', 'Understand', 'Adapt', 'Execute'];

  let stepBody = '';
  if (draft.step === 1) {
    stepBody = `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div class="grid-2" style="gap:12px;">
          <div>
            <label class="label" for="ad-cat">Area / Category</label>
            <select id="ad-cat" class="select">
              ${ARENAS.map((a) => `<option value="${escapeHtml(a)}" ${draft.category === a ? 'selected' : ''}>${escapeHtml(a)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="label" for="ad-time">Time of Day</label>
            <select id="ad-time" class="select">
              ${['Morning', 'Afternoon', 'Evening', 'Late night'].map((t) => `<option value="${t}" ${draft.timeOfDay === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
        </div>
        <div>
          <label class="label" for="ad-observe">What happened?</label>
          <textarea id="ad-observe" class="textarea" placeholder="Describe the setback neutrally—no judgment...">${escapeHtml(draft.observe)}</textarea>
        </div>
        ${draft.mode === 'detailed' ? `
          <div class="grid-2" style="gap:12px;">
            <div>
              <label class="label" for="ad-intended">What did you intend to do?</label>
              <input id="ad-intended" class="input" value="${escapeHtml(draft.intendedAction)}" placeholder="e.g., Study for 45 minutes" />
            </div>
            <div>
              <label class="label" for="ad-actual">What actually happened?</label>
              <input id="ad-actual" class="input" value="${escapeHtml(draft.actualAction)}" placeholder="e.g., Scrolled for 40 minutes" />
            </div>
            <div>
              <label class="label" for="ad-env">Environment</label>
              <input id="ad-env" class="input" value="${escapeHtml(draft.environment)}" placeholder="e.g., Bedroom desk, phone nearby" />
            </div>
            <div>
              <label class="label" for="ad-energy">Energy Level</label>
              <select id="ad-energy" class="select">
                ${['Low', 'Medium', 'High'].map((e) => `<option value="${e}" ${draft.energyLevel === e ? 'selected' : ''}>${e}</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="label" for="ad-emotion">Emotion (optional)</label>
            <input id="ad-emotion" class="input" value="${escapeHtml(draft.emotion)}" placeholder="e.g., Overwhelmed, bored, anxious, tired" />
          </div>
        ` : ''}
      </div>
    `;
  } else if (draft.step === 2) {
    stepBody = `
      <div>
        <p class="muted" style="margin-bottom:10px;">Select all contributing factors—including environmental and social circumstances. Setbacks are rarely just about "willpower."</p>
        <div class="chip-group" id="ad-factors-group" role="group" aria-label="Contributing factors">
          ${FACTORS.map((f) => `
            <button type="button" class="chip ${draft.triggers.includes(f) ? 'selected' : ''}" data-factor="${escapeHtml(f)}" aria-pressed="${draft.triggers.includes(f)}">${escapeHtml(f)}</button>
          `).join('')}
        </div>
        ${draft.triggers.includes('Other') ? `
          <div style="margin-top:12px;">
            <label class="label" for="ad-custom-trigger">Describe "Other" factor</label>
            <input id="ad-custom-trigger" class="input" value="${escapeHtml(draft.customTrigger)}" placeholder="What else played a role?" />
          </div>
        ` : ''}
      </div>
    `;
  } else if (draft.step === 3) {
    stepBody = `
      <div>
        <p class="muted" style="margin-bottom:12px;">Pick a tailored adjustment below, edit it, or write your own strategy.</p>
        <div style="display:flex; flex-direction:column; gap:10px; margin-bottom:14px;">
          ${suggestions.map((sg) => `
            <button type="button" class="goal-card ${draft.adjustment === sg.text ? 'selected' : ''}" data-pick-sug="${escapeHtml(sg.text)}">
              <div>
                <div style="font-size:0.72rem; color:var(--accent); font-weight:700; text-transform:uppercase; margin-bottom:2px;">${escapeHtml(sg.factor)}</div>
                <div style="font-weight:600; font-size:0.9rem; margin-bottom:2px;">${escapeHtml(sg.text)}</div>
                <div class="muted" style="font-size:0.8rem;">${escapeHtml(sg.why)}</div>
              </div>
              <span class="goal-check">${draft.adjustment === sg.text ? iconSvg('check', 12) : ''}</span>
            </button>
          `).join('')}
        </div>
        <label class="label" for="ad-adjustment">Your Chosen Adjustment (editable)</label>
        <input id="ad-adjustment" class="input" value="${escapeHtml(draft.adjustment)}" placeholder="One realistic change you could test next time..." />
      </div>
    `;
  } else {
    stepBody = `
      <div style="display:flex; flex-direction:column; gap:14px;">
        <div>
          <label class="label" for="ad-execute">Editable When-Then Plan</label>
          <textarea id="ad-execute" class="textarea" placeholder="When [situation] happens, I will [specific action].">${escapeHtml(draft.execute)}</textarea>
        </div>
        <label style="display:flex; align-items:center; gap:8px; cursor:pointer; font-size:0.9rem;">
          <input type="checkbox" id="ad-add-quest" ${draft.addQuest ? 'checked' : ''} />
          <span>Also add this strategy to my active quests</span>
        </label>
        <div style="display:flex; flex-wrap:wrap; gap:8px;">
          <button type="button" class="btn btn-primary" id="ad-save-btn">${iconSvg('puzzle', 16)} Complete &amp; Lock Puzzle Piece (+35 XP)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="ad-save-focus-btn">${iconSvg('timer', 15)} Save &amp; Start Focus Timer</button>
          <button type="button" class="btn btn-ghost btn-sm" id="ad-save-exp-btn">${iconSvg('flask', 15)} Save &amp; Browse Experiments</button>
        </div>
        <p class="muted" style="margin:0; font-size:0.78rem;">Draft auto-saves locally. Reminders can be noted directly on linked quests.</p>
      </div>
    `;
  }

  const library = [...s.adaptations].reverse();

  container.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
      <div>
        <div class="eyebrow">Signature Feature</div>
        <h1 style="font-size:1.85rem; margin:0;">The Adaptation Engine</h1>
        <p class="muted" style="margin:4px 0 0;">Observe → Understand → Adapt → Execute. Connect all four pieces to lock a strategy.</p>
      </div>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button type="button" class="chip ${draft.mode === 'quick' ? 'selected' : ''}" data-ad-mode="quick">Quick</button>
        <button type="button" class="chip ${draft.mode === 'detailed' ? 'selected' : ''}" data-ad-mode="detailed">Detailed</button>
        <button type="button" class="btn btn-ghost btn-sm" id="ad-load-example">Load Study Example</button>
      </div>
    </div>

    ${dupGroups.length ? `
      <div class="low-energy-banner" style="margin-bottom:16px; border-color:var(--achievement);">
        <span><strong>${dupGroups.length}</strong> duplicate ${dupGroups.length === 1 ? 'strategy group' : 'strategy groups'} detected in your library. Nothing was deleted automatically.</span>
        <button type="button" class="btn btn-secondary btn-sm" id="ad-review-dups-btn">Review &amp; Merge</button>
      </div>
    ` : ''}

    <div class="split-wide" style="margin-bottom:24px;">
      <div class="card-elevated">
        <div class="puzzle-stepper" role="tablist" aria-label="Adaptation Engine stages">
          ${stageNames.map((name, i) => {
            const n = i + 1;
            const cls = n === draft.step ? 'active' : n < draft.step ? 'completed' : '';
            return `<button type="button" class="puzzle-step-btn ${cls}" data-ad-step="${n}" role="tab" aria-selected="${n === draft.step}">
              <span>${n}. ${name}</span>
            </button>`;
          }).join('')}
        </div>

        <div id="ad-step-content">${stepBody}</div>

        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:18px; padding-top:14px; border-top:1px solid var(--border); gap:10px;">
          <button type="button" class="btn btn-ghost btn-sm" id="ad-prev-btn" ${draft.step === 1 ? 'disabled' : ''}>← Back</button>
          <span class="muted" style="font-size:0.78rem;">Draft auto-saved</span>
          ${draft.step < 4
            ? `<button type="button" class="btn btn-primary btn-sm" id="ad-next-btn">Next: ${stageNames[draft.step]} →</button>`
            : `<button type="button" class="btn btn-ghost btn-sm" id="ad-reset-draft-btn">Clear Draft</button>`}
        </div>
      </div>

      <div class="card" style="text-align:center;">
        <div class="eyebrow">Puzzle Progress</div>
        <div class="puzzle-lock-wrap">${renderPuzzleSVG(draft.step, celebrateLock)}</div>
        <p style="font-weight:600; color:var(--text); margin-bottom:4px;">
          ${celebrateLock ? 'Strategy Locked & Saved!' : `Stage ${draft.step}: ${stageNames[draft.step - 1]}`}
        </p>
        <p class="muted" style="margin:0; font-size:0.84rem;">
          ${celebrateLock ? 'Your four pieces connected into a reusable rule.' : 'Each piece illuminates as you move through the loop.'}
        </p>
        <div style="margin-top:14px; display:flex; justify-content:center; gap:10px;">
          <div class="stat-mini" style="flex:1;">
            <div class="val" style="font-size:1.2rem;">${s.adaptations.filter((a) => !a.isSample).length}</div>
            <div class="lbl">Saved Rules</div>
          </div>
          <div class="stat-mini" style="flex:1;">
            <div class="val" style="font-size:1.2rem;">${s.adaptations.filter((a) => a.followUp === 'Worked').length}</div>
            <div class="lbl">Worked</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Strategy Library -->
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:14px;">
        <h2 style="font-size:1.2rem; margin:0;">Strategy Library (${library.length})</h2>
        <span class="muted">Track real follow-up attempts without deleting history.</span>
      </div>
      ${library.length ? `
        <div class="grid-2">
          ${library.map((a) => `
            <article class="card-subtle" style="border-left:3px solid ${a.followUp === 'Worked' ? 'var(--success)' : a.followUp === 'Did not work' ? 'var(--danger)' : 'var(--accent)'};">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:6px;">
                <span class="badge">${escapeHtml(a.category)}</span>
                <div style="display:flex; gap:6px; align-items:center;">
                  ${a.isSample ? '<span class="badge badge-secondary">Sample</span>' : ''}
                  <span class="muted" style="font-size:0.75rem;">${escapeHtml(a.createdAt)}</span>
                </div>
              </div>
              <p style="font-size:0.86rem; margin-bottom:5px;"><strong>Observe:</strong> ${escapeHtml(a.observe)}</p>
              <p style="font-size:0.8rem; color:var(--text-3); margin-bottom:6px;"><strong>Factors:</strong> ${escapeHtml((a.triggers || []).join(', '))}</p>
              <p style="font-size:0.9rem; color:var(--accent); font-weight:500; margin-bottom:10px;"><strong>Plan:</strong> ${escapeHtml(a.execute)}</p>
              <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; justify-content:space-between;">
                <select class="select" style="width:auto; min-height:34px; padding:4px 8px; font-size:0.8rem;" data-followup="${escapeHtml(a.id)}" aria-label="Strategy outcome">
                  ${["Haven't tried it yet", 'Worked', 'Partially worked', 'Did not work', 'No opportunity to try'].map((opt) =>
                    `<option value="${escapeHtml(opt)}" ${a.followUp === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`
                  ).join('')}
                </select>
                <div style="display:flex; gap:6px;">
                  <button type="button" class="btn btn-ghost btn-sm" data-fav-adapt="${escapeHtml(a.id)}" title="Pin favorite">${(s.favoriteStrategies || []).includes(a.id) ? '★' : '☆'}</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-revise-adapt="${escapeHtml(a.id)}">Revise</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-del-adapt="${escapeHtml(a.id)}" aria-label="Delete strategy">×</button>
                </div>
              </div>
              ${(a.attempts || []).length ? `
                <div class="muted" style="margin-top:8px; font-size:0.75rem;">
                  Attempt log: ${a.attempts.map((at) => `${escapeHtml(at.date)} (${escapeHtml(at.outcome)})`).join(' · ')}
                </div>
              ` : ''}
            </article>
          `).join('')}
        </div>
      ` : `
        <div class="card-subtle" style="text-align:center; padding:28px;">
          <p style="color:var(--text); font-weight:600; margin-bottom:4px;">Your strategy library is ready for its first puzzle piece.</p>
          <p class="muted" style="margin-bottom:12px;">Click "Load Study Example" above to walk through how it works, or describe a real obstacle from this week.</p>
        </div>
      `}
    </div>
  `;

  // Sync draft helper
  function syncDraftInputs() {
    const val = (sel) => container.querySelector(sel)?.value;
    if (val('#ad-cat') !== undefined) draft.category = val('#ad-cat');
    if (val('#ad-time') !== undefined) draft.timeOfDay = val('#ad-time');
    if (val('#ad-observe') !== undefined) draft.observe = val('#ad-observe');
    if (val('#ad-intended') !== undefined) draft.intendedAction = val('#ad-intended');
    if (val('#ad-actual') !== undefined) draft.actualAction = val('#ad-actual');
    if (val('#ad-env') !== undefined) draft.environment = val('#ad-env');
    if (val('#ad-energy') !== undefined) draft.energyLevel = val('#ad-energy');
    if (val('#ad-emotion') !== undefined) draft.emotion = val('#ad-emotion');
    if (val('#ad-custom-trigger') !== undefined) draft.customTrigger = val('#ad-custom-trigger');
    if (val('#ad-adjustment') !== undefined) draft.adjustment = val('#ad-adjustment');
    if (val('#ad-execute') !== undefined) draft.execute = val('#ad-execute');
    const aq = container.querySelector('#ad-add-quest');
    if (aq) draft.addQuest = aq.checked;
    saveState();
  }

  container.querySelectorAll('input, textarea, select').forEach((el) => {
    if (el.dataset.followup) return;
    el.addEventListener('change', syncDraftInputs);
    if (el.tagName === 'TEXTAREA' || el.type === 'text') {
      el.addEventListener('input', () => {
        if (el.id === 'ad-observe') draft.observe = el.value;
        if (el.id === 'ad-adjustment') draft.adjustment = el.value;
        if (el.id === 'ad-execute') draft.execute = el.value;
      });
    }
  });

  container.querySelectorAll('[data-ad-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncDraftInputs();
      draft.mode = btn.dataset.adMode;
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
    });
  });

  container.querySelectorAll('[data-ad-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncDraftInputs();
      draft.step = Number(btn.dataset.adStep);
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
    });
  });

  container.querySelector('#ad-prev-btn')?.addEventListener('click', () => {
    syncDraftInputs();
    if (draft.step > 1) draft.step -= 1;
    saveState();
    renderAdaptTab(container, { onReward, onNavigate });
  });

  container.querySelector('#ad-next-btn')?.addEventListener('click', () => {
    syncDraftInputs();
    if (draft.step === 3 && !draft.execute && draft.adjustment) {
      draft.execute = `When I notice ${draft.triggers[0] ? draft.triggers[0].toLowerCase() : 'this obstacle'}, I will ${draft.adjustment.charAt(0).toLowerCase()}${draft.adjustment.slice(1)}`;
    }
    if (draft.step < 4) draft.step += 1;
    playSound('puzzle', s.settings.sounds);
    saveState();
    renderAdaptTab(container, { onReward, onNavigate });
  });

  container.querySelectorAll('[data-factor]').forEach((chip) => {
    chip.addEventListener('click', () => {
      const f = chip.dataset.factor;
      if (draft.triggers.includes(f)) draft.triggers = draft.triggers.filter((x) => x !== f);
      else draft.triggers.push(f);
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
    });
  });

  container.querySelectorAll('[data-pick-sug]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.adjustment = btn.dataset.pickSug;
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
    });
  });

  container.querySelector('#ad-load-example')?.addEventListener('click', () => {
    s.adaptDraft = {
      step: 1,
      mode: 'quick',
      category: 'College and studying',
      observe: 'I planned to study for an hour but spent the evening scrolling on my phone.',
      intendedAction: 'Study for 60 minutes',
      actualAction: 'Scrolled social feeds',
      timeOfDay: 'Evening',
      environment: 'Bedroom desk',
      energyLevel: 'Low',
      emotion: 'Stressed',
      triggers: ['Environment', 'Distraction'],
      customTrigger: '',
      adjustment: 'Put my phone across the room and work for ten minutes.',
      execute: 'When I sit down to study, I will place my phone across the room and work for ten minutes.',
      addQuest: true
    };
    saveState();
    showToast('Study example loaded — edit it or walk through steps 1–4.');
    renderAdaptTab(container, { onReward, onNavigate });
  });

  container.querySelector('#ad-reset-draft-btn')?.addEventListener('click', () => {
    s.adaptDraft = emptyDraft();
    celebrateLock = false;
    saveState();
    renderAdaptTab(container, { onReward, onNavigate });
  });

  function commitAdaptation(afterAction = null) {
    syncDraftInputs();
    const obs = (draft.observe || '').trim();
    const adj = (draft.adjustment || '').trim();
    const exe = (draft.execute || '').trim();
    if (!obs || !exe) {
      showToast('Please enter what happened (Step 1) and your when-then plan (Step 4).', 'error');
      return;
    }

    // Duplicate prevention
    const key = `${normalizeText(obs)}||${normalizeText(exe)}`;
    const existing = s.adaptations.find((a) => `${normalizeText(a.observe)}||${normalizeText(a.execute)}` === key);
    if (existing) {
      showToast('This exact strategy is already saved — edit it or log a new follow-up attempt instead.', 'error');
      return;
    }

    const triggers = draft.triggers.length ? [...draft.triggers] : ['Unsure'];
    const id = uid('adapt');
    const catId = categoryToId(draft.category);
    s.adaptations.push({
      id,
      category: draft.category,
      categoryId: catId,
      observe: obs,
      intendedAction: draft.intendedAction,
      actualAction: draft.actualAction,
      timeOfDay: draft.timeOfDay,
      environment: draft.environment,
      energyLevel: draft.energyLevel,
      emotion: draft.emotion,
      triggers,
      customTrigger: draft.customTrigger,
      adjustment: adj,
      execute: exe,
      followUp: "Haven't tried it yet",
      attempts: [],
      isSample: false,
      createdAt: localDateISO(),
      timestamp: new Date().toISOString()
    });
    s.lifetimeStats.adaptationsSaved += 1;

    if (draft.addQuest) {
      s.quests.unshift({
        id: uid('q'),
        origin: 'adaptation',
        title: exe,
        lowEnergyTitle: `2-minute start: ${adj || exe.slice(0, 50)}`,
        type: 'daily',
        category: catId,
        difficulty: 'medium',
        xp: 30,
        completed: false,
        completedDates: [],
        priority: true,
        goalId: s.profile.primaryGoal,
        experimentId: null,
        substeps: [],
        reminderTime: '',
        createdAt: localDateISO()
      });
    }

    const res = recordEvent({
      dedupeKey: `adapt_${key.slice(0, 60)}`,
      type: 'adaptation_saved',
      xp: 35,
      categoryId: catId
    });

    celebrateLock = true;
    s.adaptDraft = emptyDraft();
    saveState();
    if (onReward) onReward(res);
    showToast(res.awarded ? `Strategy locked! +${res.xpDelta} XP` : 'Strategy saved (no duplicate XP).', 'achievement');

    if (afterAction === 'focus' && onNavigate) onNavigate('focus');
    else if (afterAction === 'experiments' && onNavigate) onNavigate('experiments');
    else {
      renderAdaptTab(container, { onReward, onNavigate });
      setTimeout(() => { celebrateLock = false; }, 2400);
    }
  }

  container.querySelector('#ad-save-btn')?.addEventListener('click', () => commitAdaptation(null));
  container.querySelector('#ad-save-focus-btn')?.addEventListener('click', () => commitAdaptation('focus'));
  container.querySelector('#ad-save-exp-btn')?.addEventListener('click', () => commitAdaptation('experiments'));

  // Follow-up & library actions
  container.querySelectorAll('[data-followup]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const a = s.adaptations.find((x) => x.id === sel.dataset.followup);
      if (!a) return;
      a.followUp = sel.value;
      a.attempts = [...(a.attempts || []), { date: localDateISO(), outcome: sel.value, ts: new Date().toISOString() }];
      s.lifetimeStats.followUpsLogged += 1;
      const res = recordEvent({
        dedupeKey: `followup_${a.id}_${localDateISO()}_${sel.value}`,
        type: 'strategy_followup',
        xp: 10,
        categoryId: a.categoryId || 'discipline'
      });
      if (onReward) onReward(res);
      showToast('Follow-up recorded honestly.', 'success');
      renderAdaptTab(container, { onReward, onNavigate });
    });
  });

  container.querySelectorAll('[data-fav-adapt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.favAdapt;
      s.favoriteStrategies = s.favoriteStrategies || [];
      if (s.favoriteStrategies.includes(id)) s.favoriteStrategies = s.favoriteStrategies.filter((x) => x !== id);
      else s.favoriteStrategies.push(id);
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
    });
  });

  container.querySelectorAll('[data-revise-adapt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const a = s.adaptations.find((x) => x.id === btn.dataset.reviseAdapt);
      if (!a) return;
      s.lifetimeStats.strategyRevisions += 1;
      s.adaptDraft = {
        ...emptyDraft(),
        step: 3,
        category: a.category,
        observe: a.observe,
        triggers: [...(a.triggers || [])],
        adjustment: a.adjustment,
        execute: a.execute
      };
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
      showToast('Loaded into Step 3 to revise your strategy.');
    });
  });

  container.querySelectorAll('[data-del-adapt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('Delete this saved strategy?')) return;
      s.adaptations = s.adaptations.filter((x) => x.id !== btn.dataset.delAdapt);
      saveState();
      renderAdaptTab(container, { onReward, onNavigate });
      showToast('Strategy deleted.');
    });
  });

  container.querySelector('#ad-review-dups-btn')?.addEventListener('click', () => {
    const groups = findDuplicateAdaptations(s);
    const modal = document.createElement('div');
    modal.className = 'modal-backdrop';
    modal.innerHTML = `
      <div class="modal-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
          <h2 style="margin:0;">Review &amp; Merge Duplicate Strategies</h2>
          <button type="button" class="btn btn-ghost btn-sm" id="dup-close">Close</button>
        </div>
        <p class="muted">We never delete duplicates automatically. Merge keeps your oldest entry plus all combined attempt logs and triggers.</p>
        ${groups.map((g, gi) => `
          <div class="card-subtle" style="margin-bottom:10px;">
            <div style="font-weight:600; margin-bottom:4px;">${escapeHtml(g[0].execute)}</div>
            <div class="muted" style="font-size:0.8rem; margin-bottom:8px;">Found ${g.length} matching copies.</div>
            <button type="button" class="btn btn-secondary btn-sm" data-merge-idx="${gi}">Merge into 1 entry</button>
          </div>
        `).join('')}
      </div>
    `;
    document.body.appendChild(modal);
    modal.querySelector('#dup-close').addEventListener('click', () => modal.remove());
    modal.querySelectorAll('[data-merge-idx]').forEach((b) => {
      b.addEventListener('click', () => {
        const grp = groups[Number(b.dataset.mergeIdx)];
        mergeDuplicateGroup(grp.map((x) => x.id), grp[0].id);
        modal.remove();
        showToast('Merged duplicate entries safely.', 'success');
        renderAdaptTab(container, { onReward, onNavigate });
      });
    });
  });
}
