/* ADAPT 3.0 — Behavioral Experiment Lab (32 Distinct Experiments across 6 Categories) */

export const EXPERIMENTS = [
  // === MIND (6) ===
  {
    id: 'exp_phone_free',
    name: 'Phone-Free Workspace',
    category: 'mind',
    icon: 'target',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 25,
    goalId: 'focus',
    suggestedTrigger: 'When I sit down to study or do deep work',
    explanation: 'Place your phone in another room or out of reach before starting one focused block.',
    whyHelps: 'Research suggests the mere presence of a smartphone can pull attention and increase urge to check.',
    steps: ['Put phone on Do Not Disturb.', 'Place it outside arm\'s reach or in another room.', 'Work on one task for 25 minutes.', 'Log whether you checked it and how focus felt.'],
    measure: 'Uninterrupted minutes and number of urges to check phone (1–5 focus rating).',
    evaluate: 'Compare focus ratings and completion against days when your phone stayed beside you.',
    sourceId: 'digital_smartphones',
    triggers: ['Distraction', 'Environment']
  },
  {
    id: 'exp_morning_vs_eve',
    name: 'Morning vs. Evening Focus',
    category: 'mind',
    icon: 'timer',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 20,
    goalId: 'focus',
    suggestedTrigger: 'Before choosing when to schedule deep work',
    explanation: 'Test doing your hardest mental task earlier in the day versus in the evening across the week.',
    whyHelps: 'Matching task demand to your peak energy window can reduce friction and mental fatigue.',
    steps: ['Days 1–3: do one 20-min deep block before noon.', 'Days 4–6: do the same type of block after 5 PM.', 'Rate focus (1–5) and start resistance each day.', 'Day 7: compare averages.'],
    measure: 'Self-reported focus rating and minutes before starting.',
    evaluate: 'Look for which window had lower resistance and higher completion.',
    sourceId: 'exec_harvard',
    triggers: ['Fatigue', 'Time constraints']
  },
  {
    id: 'exp_shorter_sessions',
    name: 'Shorter Sprint Sessions',
    category: 'mind',
    icon: 'bolt',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 15,
    goalId: 'academics',
    suggestedTrigger: 'When an hour-long session feels intimidating',
    explanation: 'Replace marathon blocks with two focused 15-minute sprints and a 3-minute stretch break.',
    whyHelps: 'Shorter intervals lower the perceived threat of starting and help maintain attention.',
    steps: ['Pick one clear sub-task.', 'Set a 15-minute Focus Timer.', 'Take a 3-minute screen-free break.', 'Decide whether to run a second sprint.'],
    measure: 'Sprints completed vs. planned.',
    evaluate: 'Check whether shorter blocks improved follow-through compared to long planned sessions.',
    sourceId: 'procrastination_sirois',
    triggers: ['Overthinking', 'Unrealistic expectations', 'Task difficulty']
  },
  {
    id: 'exp_change_location',
    name: 'Change Your Study Location',
    category: 'mind',
    icon: 'map',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 30,
    goalId: 'academics',
    suggestedTrigger: 'When you keep scrolling or stalling in your bedroom',
    explanation: 'Move one daily work session out of your relaxation space (library, café, or different desk).',
    whyHelps: 'Environmental cues strongly trigger habitual behaviors; new spaces weaken old scrolling loops.',
    steps: ['Pick a dedicated spot not used for lounging.', 'Bring only materials for one task.', 'Work for 30 minutes.', 'Log start time and distractions.'],
    measure: 'Number of distractions and session completion.',
    evaluate: 'Compare distraction counts in the new space vs. your usual spot.',
    sourceId: 'habits_gardner',
    triggers: ['Environment', 'Distraction', 'Boredom']
  },
  {
    id: 'exp_active_recall',
    name: 'Closed-Book Recall Burst',
    category: 'mind',
    icon: 'book',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 15,
    goalId: 'academics',
    suggestedTrigger: 'After reading a chapter or lecture notes',
    explanation: 'Close your notes for 5 minutes and write down everything you remember before re-reading.',
    whyHelps: 'Retrieval practice surfaces real gaps faster than passive highlighting.',
    steps: ['Read for 10 minutes.', 'Close materials and write 3–5 key points from memory.', 'Check notes to fill gaps.', 'Rate confidence (1–5).'],
    measure: 'Recall accuracy feeling and study completion.',
    evaluate: 'Note whether active recall felt harder yet clearer than passive review.',
    sourceId: 'brain_ninds',
    triggers: ['Lack of preparation', 'Task difficulty']
  },
  {
    id: 'exp_single_tab',
    name: 'One-Tab Rule',
    category: 'mind',
    icon: 'shield',
    difficulty: 'Easy',
    durationDays: 3,
    dailyMinutes: 20,
    goalId: 'focus',
    suggestedTrigger: 'When opening your laptop to work',
    explanation: 'Close all unrelated browser tabs and apps before beginning a single task.',
    whyHelps: 'Reducing visual clutter lowers task-switching impulses during cognitive work.',
    steps: ['Bookmark or save tabs you need later.', 'Keep only the single active work tab open.', 'Run a 20-minute focus session.', 'Record how often you opened a new tab.'],
    measure: 'Unrelated tab switches per session.',
    evaluate: 'Track whether single-tab sessions finish faster or with less mental fatigue.',
    sourceId: 'digital_tech',
    triggers: ['Distraction', 'Environment']
  },

  // === BODY (5) ===
  {
    id: 'exp_evening_winddown',
    name: '30-Minute Screen Wind-Down',
    category: 'body',
    icon: 'moon',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 30,
    goalId: 'sleep',
    suggestedTrigger: '30 minutes before your target bedtime',
    explanation: 'Plug your phone in outside reach and swap scrolling for dim lighting, stretching, or reading.',
    whyHelps: 'Steadier evening transitions support consistent sleep onset and next-day alertness.',
    steps: ['Set a wind-down cue alarm.', 'Plug phone in away from bed.', 'Do a calm analog activity for 20–30 minutes.', 'Rate morning energy next day (1–5).'],
    measure: 'Nights completed and next-morning energy.',
    evaluate: 'Compare morning energy scores on wind-down nights vs. baseline nights.',
    sourceId: 'sleep_chattu',
    triggers: ['Fatigue', 'Distraction']
  },
  {
    id: 'exp_ten_min_walk',
    name: 'Post-Meal 10-Minute Walk',
    category: 'body',
    icon: 'body',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 10,
    goalId: 'fitness',
    suggestedTrigger: 'Right after lunch or dinner',
    explanation: 'Anchor a short 10-minute walk directly onto an existing meal habit.',
    whyHelps: 'Habit stacking links movement to a reliable daily cue rather than relying on motivation.',
    steps: ['Put shoes near the door.', 'Step outside for 10 minutes right after eating.', 'Leave podcasts optional.', 'Log mood and energy afterward.'],
    measure: 'Walks completed out of 7 days.',
    evaluate: 'Note energy shifts and how automatic the cue felt by day 7.',
    sourceId: 'habits_gardner',
    triggers: ['Fatigue', 'Lack of preparation']
  },
  {
    id: 'exp_gym_prep',
    name: 'Night-Before Gear Prep',
    category: 'body',
    icon: 'checkSquare',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 5,
    goalId: 'fitness',
    suggestedTrigger: 'After brushing teeth at night',
    explanation: 'Lay out workout clothes, water bottle, and shoes the night before training.',
    whyHelps: 'Removing tiny morning setup decisions lowers friction to actually showing up.',
    steps: ['Set shoes and outfit beside your bed.', 'Fill water bottle and chill it.', 'Decide your first warm-up movement.', 'Track whether you trained next day.'],
    measure: 'Planned workouts completed.',
    evaluate: 'Compare follow-through on prepped vs. unprepped mornings.',
    sourceId: 'impl_wang',
    triggers: ['Lack of preparation', 'Fatigue', 'Time constraints']
  },
  {
    id: 'exp_scheduled_recovery',
    name: 'Scheduled Recovery Break',
    category: 'body',
    icon: 'refresh',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 15,
    goalId: 'sleep',
    suggestedTrigger: 'Mid-afternoon energy dip',
    explanation: 'Replace doom-scrolling breaks with a deliberate 15-minute eyes-off-screen reset.',
    whyHelps: 'Intentional physical recovery restores attention better than passive social feeds.',
    steps: ['Step away from screens for 15 minutes.', 'Hydrate, stretch, or lie down quietly.', 'Return and note alertness (1–5).'],
    measure: 'Post-break alertness and reduced scrolling.',
    evaluate: 'Check if intentional rest beats scrolling for afternoon focus.',
    sourceId: 'sleep_chattu',
    triggers: ['Fatigue', 'Stress']
  },
  {
    id: 'exp_water_cue',
    name: 'First-Wake Hydration Cue',
    category: 'body',
    icon: 'spark',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 2,
    goalId: 'fitness',
    suggestedTrigger: 'Before checking your phone in the morning',
    explanation: 'Place a glass or bottle of water beside your bed and drink it right after waking.',
    whyHelps: 'A visible physical cue creates a fast early win that anchors your morning routine.',
    steps: ['Place water within reach tonight.', 'Drink before opening any apps.', 'Log completion right after.'],
    measure: 'Days completed out of 5.',
    evaluate: 'Notice if an easy early win sets a steadier tone for the morning.',
    sourceId: 'habits_gardner',
    triggers: ['Lack of preparation', 'Low energy']
  },

  // === DISCIPLINE (6) ===
  {
    id: 'exp_two_minute_rule',
    name: 'Two-Minute Starting Rule',
    category: 'discipline',
    icon: 'bolt',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 5,
    goalId: 'procrastination',
    suggestedTrigger: 'Whenever you feel resistance starting a task',
    explanation: 'Commit solely to the first 2 minutes of the task—with permission to stop afterward.',
    whyHelps: 'Action initiation reduces dread and often unlocks momentum naturally.',
    steps: ['Define the tiniest 2-minute opening step.', 'Set a timer for 2 minutes.', 'Start immediately.', 'Record whether you stopped at 2m or kept going.'],
    measure: 'Times started and whether you continued past 2 minutes.',
    evaluate: 'Count how often starting was actually the hardest part.',
    sourceId: 'procrastination_sirois',
    triggers: ['Overthinking', 'Fear of failure', 'Lack of preparation']
  },
  {
    id: 'exp_plan_tonight',
    name: 'Plan Tomorrow Tonight',
    category: 'discipline',
    icon: 'checkSquare',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 5,
    goalId: 'discipline',
    suggestedTrigger: 'At the end of your day or study block',
    explanation: 'Write down your exact top 3 priority quests for tomorrow before sleeping.',
    whyHelps: 'Pre-deciding removes morning ambiguity and lowers procrastination.',
    steps: ['Choose 3 realistic priorities.', 'Write the exact time window for priority #1.', 'Place the materials ready if possible.', 'Check completion next evening.'],
    measure: 'Priority quests completed on planned vs. unplanned days.',
    evaluate: 'Compare follow-through rate when tomorrow is pre-planned.',
    sourceId: 'impl_wang',
    triggers: ['Lack of preparation', 'Unclear expectations', 'Time constraints']
  },
  {
    id: 'exp_task_breakdown',
    name: 'Micro-Step Breakdown',
    category: 'discipline',
    icon: 'puzzle',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 10,
    goalId: 'procrastination',
    suggestedTrigger: 'When a project feels too vague or huge',
    explanation: 'Split one intimidating task into 4–5 concrete physical actions under 15 minutes each.',
    whyHelps: 'Vague goals stall action; concrete next verbs reduce hesitation.',
    steps: ['Write the intimidating project title.', 'List 5 tiny verb-first steps.', 'Complete step 1 immediately.', 'Note how overwhelm changed (1–5).'],
    measure: 'Sub-steps completed and overwhelm rating.',
    evaluate: 'Compare starting resistance before and after breaking the task down.',
    sourceId: 'exec_harvard',
    triggers: ['Task difficulty', 'Unclear expectations', 'Fear of failure']
  },
  {
    id: 'exp_habit_stack',
    name: 'Habit Stacking Anchor',
    category: 'discipline',
    icon: 'refresh',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 10,
    goalId: 'discipline',
    suggestedTrigger: 'Right after a rock-solid daily routine',
    explanation: 'Use the template: "After [current reliable habit], I will [new tiny habit]."',
    whyHelps: 'Piggybacking onto an established neural cue reduces reliance on remembering.',
    steps: ['Pick an existing daily anchor (coffee, teeth, lunch).', 'Attach a 2–10 minute new habit.', 'Log completion each day for 7 days.'],
    measure: 'Days executed immediately after the anchor.',
    evaluate: 'Track how reliable the anchor felt vs. random times of day.',
    sourceId: 'habits_gardner',
    triggers: ['Lack of preparation', 'Environment']
  },
  {
    id: 'exp_accountability_check',
    name: 'Accountability Partner Ping',
    category: 'discipline',
    icon: 'users',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 5,
    goalId: 'discipline',
    suggestedTrigger: 'Before starting your hardest task of the day',
    explanation: 'Text a friend one specific goal and send a quick check-in when you finish (no shame if you miss).',
    whyHelps: 'Supportive social visibility can strengthen follow-through on ambiguous plans.',
    steps: ['Ask a trusted friend to swap daily 1-line check-ins.', 'Send your start line.', 'Follow up honestly with done/adjusted.', 'Rate how helpful it felt.'],
    measure: 'Tasks completed on ping days.',
    evaluate: 'Check whether supportive accountability reduced avoidance.',
    sourceId: 'social_norms',
    triggers: ['Lack of support', 'Social pressure', 'Distraction']
  },
  {
    id: 'exp_env_reset',
    name: '5-Minute Environment Reset',
    category: 'discipline',
    icon: 'shield',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 5,
    goalId: 'habits',
    suggestedTrigger: 'Right after finishing work or school',
    explanation: 'Spend 5 minutes resetting your desk/room so tomorrow starts clean.',
    whyHelps: 'Reducing visual friction helps shift cues toward desired routines.',
    steps: ['Clear trash and dishes.', 'Put active task materials front and center.', 'Move distraction objects out of sight.'],
    measure: 'Days reset and morning start ease (1–5).',
    evaluate: 'Observe whether starting feels smoother after an evening reset.',
    sourceId: 'habits_gardner',
    triggers: ['Environment', 'Lack of preparation', 'Distraction']
  },

  // === EMOTIONAL GROWTH (5) ===
  {
    id: 'exp_emotion_label',
    name: 'Affect Labeling Pause',
    category: 'emotional',
    icon: 'emotional',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 3,
    goalId: 'emotions',
    suggestedTrigger: 'When you notice urge to avoid, snap, or scroll',
    explanation: 'Pause and name the exact feeling in one sentence: "I notice I am feeling ___ about ___."',
    whyHelps: 'Research on affect labeling shows putting feelings into words can dampen immediate reactivity.',
    steps: ['Notice bodily tension or urge to escape.', 'Write or whisper 1–2 specific emotion words.', 'Take one slow exhale before choosing your next move.'],
    measure: 'Number of pauses logged and intensity shift (1–5).',
    evaluate: 'Compare impulsive reactions vs. intentional pauses.',
    sourceId: 'emotion_labeling',
    triggers: ['Stress', 'Emotional discomfort', 'Frustration']
  },
  {
    id: 'exp_pause_before_react',
    name: '90-Second Response Buffer',
    category: 'emotional',
    icon: 'clock',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 3,
    goalId: 'emotions',
    suggestedTrigger: 'After a frustrating message, comment, or setback',
    explanation: 'Wait 90 seconds (or 5 slow breaths) before replying or abandoning your plan.',
    whyHelps: 'Creating space between trigger and action protects long-term values from short-term irritation.',
    steps: ['Step back or put the device down.', 'Take 5 slow breaths with longer exhales.', 'Choose a response aligned with who you want to be.'],
    measure: 'Times buffer used and satisfaction with response.',
    evaluate: 'Review whether delayed replies reduced regret or tension.',
    sourceId: 'anger_nhs',
    triggers: ['Frustration', 'Stress', 'Social pressure']
  },
  {
    id: 'exp_manage_expectations',
    name: 'Good-Enough Version (70% Rule)',
    category: 'emotional',
    icon: 'spark',
    difficulty: 'Medium',
    durationDays: 5,
    dailyMinutes: 15,
    goalId: 'confidence',
    suggestedTrigger: 'When perfectionism keeps you from starting or finishing',
    explanation: 'Intentionally produce a rough, usable "70% version" first instead of waiting for perfect conditions.',
    whyHelps: 'High perfectionistic concerns correlate with avoidance; completing imperfect reps builds momentum.',
    steps: ['Define what a solid B-grade first draft looks like.', 'Set a timer and complete it without polishing.', 'Review honestly what you learned.'],
    measure: 'Tasks finished vs. stalled in planning.',
    evaluate: 'Check if releasing perfection increased output and lowered anxiety.',
    sourceId: 'perfectionism_ingles',
    triggers: ['Perfectionism', 'Fear of failure', 'Unrealistic expectations']
  },
  {
    id: 'exp_self_compassion_reset',
    name: 'Kind Comeback Letter',
    category: 'emotional',
    icon: 'emotional',
    difficulty: 'Easy',
    durationDays: 3,
    dailyMinutes: 5,
    goalId: 'confidence',
    suggestedTrigger: 'After missing a goal or feeling behind',
    explanation: 'Write 3 sentences as if coaching a close friend facing the exact same setback.',
    whyHelps: 'Self-compassion supports resilience and lowers shame-driven avoidance after mistakes.',
    steps: ['Acknowledge the setback neutrally.', 'Remind yourself setbacks are normal in learning.', 'Name one small next step.'],
    measure: 'Return speed and self-critical thoughts rating (1–5).',
    evaluate: 'Note whether kinder framing made returning easier.',
    sourceId: 'self_compassion_neff',
    triggers: ['Fear of failure', 'Stress', 'Perfectionism']
  },
  {
    id: 'exp_evening_gratitude',
    name: 'Two-Win Evening Check',
    category: 'emotional',
    icon: 'award',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 3,
    goalId: 'confidence',
    suggestedTrigger: 'Before closing your day',
    explanation: 'Record 2 small pieces of evidence that you showed up today—even on hard days.',
    whyHelps: 'Counters negativity bias by making small consistent efforts visible.',
    steps: ['Open Evening Check-in.', 'Name 2 real actions you took today.', 'Name 1 lesson to carry forward.'],
    measure: 'Check-ins logged and confidence rating (1–5).',
    evaluate: 'Notice if tracking daily evidence softens feeling "behind".',
    sourceId: 'self_compassion_neff',
    triggers: ['Low energy', 'Stress', 'Fear of failure']
  },

  // === FINANCES (5) ===
  {
    id: 'exp_spending_awareness',
    name: 'Daily Spending Pause Log',
    category: 'finances',
    icon: 'finances',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 3,
    goalId: 'finances',
    suggestedTrigger: 'Before or right after any nonessential purchase',
    explanation: 'Write down each nonessential spend and the mood/trigger behind it (no judgment).',
    whyHelps: 'Awareness reveals impulse spending patterns like stress, boredom, or social pressure.',
    steps: ['Log item, cost, and context (bored, hungry, social, planned).', 'Do not restrict yet—just observe.', 'Review total on Day 7.'],
    measure: 'Purchases logged and top trigger.',
    evaluate: 'See how many purchases felt genuinely worth it a week later.',
    sourceId: 'delay_discounting',
    triggers: ['Boredom', 'Stress', 'Social pressure']
  },
  {
    id: 'exp_24h_delay',
    name: '24-Hour Purchase Buffer',
    category: 'finances',
    icon: 'timer',
    difficulty: 'Easy',
    durationDays: 14,
    dailyMinutes: 2,
    goalId: 'finances',
    suggestedTrigger: 'When tempted to buy a nonessential item over $20',
    explanation: 'Add the item to a waiting list for 24 hours before deciding whether to purchase.',
    whyHelps: 'Creating temporal distance reduces immediate-gratification impulses.',
    steps: ['Pause checkout.', 'Write the item and price on a waitlist.', 'Re-check after 24 hours.', 'Log whether you still wanted it.'],
    measure: 'Urges paused and money intentionally saved.',
    evaluate: 'Count how many items lost their appeal after 24 hours.',
    sourceId: 'delay_discounting',
    triggers: ['Distraction', 'Boredom', 'Time constraints']
  },
  {
    id: 'exp_no_delivery_week',
    name: 'Prep-Instead-of-Delivery',
    category: 'finances',
    icon: 'body',
    difficulty: 'Medium',
    durationDays: 5,
    dailyMinutes: 15,
    goalId: 'finances',
    suggestedTrigger: 'When tired and tempted to order takeout',
    explanation: 'Keep 2 ultra-easy backup meals on hand to test skipping impulse delivery apps.',
    whyHelps: 'Having low-effort alternatives ready protects both your budget and energy.',
    steps: ['Stock 2 easy 10-minute backup meals.', 'Move delivery apps off your home screen.', 'Track meals made vs. ordered.'],
    measure: 'Delivery orders skipped and estimated dollars kept.',
    evaluate: 'Note which backup meal made cooking feel easiest when tired.',
    sourceId: 'habits_gardner',
    triggers: ['Fatigue', 'Lack of preparation', 'Time constraints']
  },
  {
    id: 'exp_weekly_money_check',
    name: '10-Minute Money Date',
    category: 'finances',
    icon: 'chart',
    difficulty: 'Easy',
    durationDays: 14,
    dailyMinutes: 10,
    goalId: 'finances',
    suggestedTrigger: 'Every Sunday afternoon',
    explanation: 'Check balances, upcoming bills, and set one realistic weekly spending limit.',
    whyHelps: 'Regular calm check-ins replace financial avoidance with clarity.',
    steps: ['Open bank app calmly with no judgment.', 'List upcoming bills.', 'Pick 1 small saving move ($5–$25).'],
    measure: 'Check-ins completed and stress rating (1–5).',
    evaluate: 'Notice if visibility lowers money anxiety over 2 weeks.',
    sourceId: 'impl_wang',
    triggers: ['Stress', 'Lack of preparation', 'Fear of failure']
  },
  {
    id: 'exp_career_skill_block',
    name: 'Career Builder Micro-Block',
    category: 'finances',
    icon: 'briefcase',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 20,
    goalId: 'career',
    suggestedTrigger: 'During one chosen weekday block',
    explanation: 'Invest 20 uninterrupted minutes daily into a concrete skill, portfolio item, or resume upgrade.',
    whyHelps: 'Compounding small career blocks increases long-term earning stability and confidence.',
    steps: ['Pick 1 concrete output (resume line, tutorial, outreach).', 'Run a 20-min Focus Timer.', 'Record what artifact you produced.'],
    measure: 'Completed skill blocks and artifacts shipped.',
    evaluate: 'Assess tangible progress made across one week.',
    sourceId: 'impl_wang',
    triggers: ['Overthinking', 'Time constraints', 'Unclear expectations']
  },

  // === PURPOSE (5) ===
  {
    id: 'exp_values_alignment',
    name: 'Daily Values Alignment Check',
    category: 'purpose',
    icon: 'purpose',
    difficulty: 'Easy',
    durationDays: 7,
    dailyMinutes: 5,
    goalId: 'purpose',
    suggestedTrigger: 'During Morning Check-in',
    explanation: 'Pick one personal value (honesty, curiosity, kindness, courage) and plan 1 tiny action expressing it.',
    whyHelps: 'Linking daily tasks to intrinsic values supports sustainable motivation over pure pressure.',
    steps: ['Write 1 core value for today.', 'Plan 1 concrete 5-minute action.', 'Reflect tonight on how it felt.'],
    measure: 'Days lived with 1 intentional values action.',
    evaluate: 'Compare fulfillment scores with values-linked vs. autopilot days.',
    sourceId: 'personal_values',
    triggers: ['Unclear expectations', 'Boredom']
  },
  {
    id: 'exp_meaningful_message',
    name: 'One Meaningful Check-In',
    category: 'purpose',
    icon: 'users',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 5,
    goalId: 'relationships',
    suggestedTrigger: 'During lunch or evening downtime',
    explanation: 'Send one genuine, curious message to a friend, family member, or mentor.',
    whyHelps: 'Intentional connection counters isolation and strengthens personal support systems.',
    steps: ['Choose someone you appreciate.', 'Send a brief specific message (not just "hey").', 'Log how connecting felt afterward.'],
    measure: 'Messages sent and connection feeling (1–5).',
    evaluate: 'Review how small outreach steps affect mood and support.',
    sourceId: 'social_norms',
    triggers: ['Lack of support', 'Social pressure', 'Fatigue']
  },
  {
    id: 'exp_active_listening',
    name: 'Phone-Down Conversation',
    category: 'purpose',
    icon: 'emotional',
    difficulty: 'Easy',
    durationDays: 5,
    dailyMinutes: 10,
    goalId: 'relationships',
    suggestedTrigger: 'Whenever someone starts sharing something meaningful',
    explanation: 'Put your phone face-down out of sight and ask one follow-up question before giving advice.',
    whyHelps: 'Presence deepens trust and improves communication habits.',
    steps: ['Set phone away.', 'Listen fully without drafting your reply.', 'Ask 1 curious follow-up question.'],
    measure: 'Conversations practiced.',
    evaluate: 'Notice how the quality of conversations shifts.',
    sourceId: 'digital_smartphones',
    triggers: ['Distraction', 'Social pressure']
  },
  {
    id: 'exp_compare_detox',
    name: 'Comparison Scroll Break',
    category: 'purpose',
    icon: 'shield',
    difficulty: 'Medium',
    durationDays: 7,
    dailyMinutes: 15,
    goalId: 'purpose',
    suggestedTrigger: 'When feeling "behind" after opening social media',
    explanation: 'Mute accounts that trigger comparison for 7 days and replace 15 minutes of scrolling with your own project.',
    whyHelps: 'Protecting your attention from curated highlights helps you focus on your own trajectory.',
    steps: ['Mute 3 comparison triggers (temporarily).', 'Log when urges arise.', 'Spend 15m on your own 90-day goal instead.'],
    measure: 'Mood/comparison rating (1–5) before and after week.',
    evaluate: 'Check whether reducing social comparison improved focus on your own lane.',
    sourceId: 'digital_tech',
    triggers: ['Social pressure', 'Distraction', 'Emotional discomfort']
  },
  {
    id: 'exp_weekly_north_star',
    name: 'Sunday North-Star Reset',
    category: 'purpose',
    icon: 'map',
    difficulty: 'Easy',
    durationDays: 14,
    dailyMinutes: 10,
    goalId: 'purpose',
    suggestedTrigger: 'Once a week before Monday starts',
    explanation: 'Review your 90-day progression map and verify next week\'s 3 quests actually serve your biggest goal.',
    whyHelps: 'Prevents busywork drift by reconnecting weekly habits to long-term direction.',
    steps: ['Open the 90-Day Map.', 'Review what worked and what felt drained.', 'Adjust next week\'s quests without guilt.'],
    measure: 'Weekly reviews completed.',
    evaluate: 'Check clarity rating (1–5) heading into Monday.',
    sourceId: 'identity_ea',
    triggers: ['Unclear expectations', 'Unrealistic expectations']
  }
];

export function recommendExperiments(state, count = 3) {
  const triggerCounts = {};
  (state.adaptations || [])
    .filter((a) => !a.isSample)
    .forEach((a) => {
      (a.triggers || []).forEach((t) => {
        if (t !== 'Other' && t !== 'Unsure') {
          triggerCounts[t] = (triggerCounts[t] || 0) + 1;
        }
      });
    });

  const goals = new Set(state.profile?.goals || []);
  const primary = state.profile?.primaryGoal || '';
  const wantsFitness = goals.has('fitness') || primary === 'fitness';
  const wantsSleep = goals.has('sleep') || primary === 'sleep';
  const activeIds = new Set((state.experiments?.active || []).map((e) => e.experimentId));
  const doneIds = new Set((state.experiments?.completed || []).map((e) => e.experimentId));

  const eligible = EXPERIMENTS.filter((e) => {
    if (activeIds.has(e.id)) return false;
    // Never recommend fitness experiments if user did not select fitness
    if (e.goalId === 'fitness' && !wantsFitness) return false;
    if (e.goalId === 'sleep' && !wantsSleep && goals.size > 0) return false;
    return true;
  });

  const scored = eligible.map((exp) => {
    let score = 0;
    const reasons = [];
    if (exp.goalId === primary) {
      score += 4;
      reasons.push('Matches your primary goal');
    } else if (goals.has(exp.goalId)) {
      score += 2;
      reasons.push('Supports one of your selected goals');
    }
    const matchingTrigger = (exp.triggers || []).find((t) => triggerCounts[t]);
    if (matchingTrigger) {
      score += 3 + Math.min(3, triggerCounts[matchingTrigger]);
      reasons.push(`Addresses "${matchingTrigger}" (${triggerCounts[matchingTrigger]} logged ${triggerCounts[matchingTrigger] === 1 ? 'time' : 'times'})`);
    }
    if ((state.profile?.dailyMinutes || 15) <= exp.dailyMinutes + 10) {
      score += 1;
    }
    if (doneIds.has(exp.id)) score -= 5;
    if (!reasons.length) {
      reasons.push(`Strong foundational experiment for ${exp.category}`);
    }
    return { exp, score, reason: reasons.join(' · ') };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, count);
}
