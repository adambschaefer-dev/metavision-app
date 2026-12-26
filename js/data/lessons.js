/* ADAPT 3.0 — Interactive Behavioral Psychology Learning Library (20 Lessons)
 * Every lesson cites verified records from sources.js and offers:
 * plain-language explanation, SVG diagram, scenario, quiz question,
 * practical activity, related experiment, and Add-as-Quest support.
 */

export const LESSONS = [
  {
    id: 'les_habits',
    title: 'Habit Formation & Cues',
    tag: 'Habits',
    readMin: 2,
    category: 'discipline',
    diagram: 'loop',
    summary: 'Habits build when a consistent action is repeatedly paired with a specific context cue—like time, place, or finishing another routine. Over time, the cue does more of the work so you rely less on raw willpower.',
    scenario: 'Sam always meant to read after dinner but ended up on the couch scrolling. When Sam placed a book on the pillow before dinner, reading started happening automatically.',
    question: 'What usually makes a new habit stick more reliably?',
    options: [
      'Waiting until motivation feels super high',
      'Pairing the action with a stable daily cue',
      'Making the first target as ambitious as possible'
    ],
    correctIndex: 1,
    feedback: 'Stable context cues turn deliberate choices into repeatable routines over time (Gardner et al., 2012).',
    activity: 'Pick one existing daily cue and attach a 2-minute habit right after it.',
    experimentId: 'exp_habit_stack',
    sourceIds: ['habits_gardner']
  },
  {
    id: 'les_neuroplasticity',
    title: 'Neuroplasticity (Realistic View)',
    tag: 'Brain Basics',
    readMin: 2,
    category: 'mind',
    diagram: 'nodes',
    summary: 'Your brain adapts through repeated practice—strengthening pathways you use often. Real change happens gradually over weeks of repetition, not from a single "hack" or app score.',
    scenario: 'A 20-minute study block feels awkward the first week. By week four of repeating the same start routine, settling in takes far less effort.',
    question: 'Which statement best reflects neuroplasticity?',
    options: [
      'An app can directly measure and rewire specific brain regions in one session',
      'Repeated practice gradually shapes how easily behaviors run',
      'Adults lose the ability to learn new habits after age 18'
    ],
    correctIndex: 1,
    feedback: 'Adults retain plasticity throughout life, and steady repetition—not instant fixes—builds durable skills.',
    activity: 'Repeat one small 10-minute focus or movement skill three days in a row.',
    experimentId: 'exp_active_recall',
    sourceIds: ['brain_ninds']
  },
  {
    id: 'les_procrastination',
    title: 'Procrastination & Mood Repair',
    tag: 'Focus',
    readMin: 2,
    category: 'discipline',
    diagram: 'cycle',
    summary: 'Procrastination is rarely pure laziness. Research often frames it as short-term mood repair: avoiding a task that feels stressful, confusing, or boring to get instant relief—even though stress grows later.',
    scenario: 'Maya avoids starting a research paper because it feels overwhelming. Watching two videos lowers tension for 10 minutes, then raises panic at 11 PM.',
    question: 'Why does shrinking the starting step help beat procrastination?',
    options: [
      'It removes all effort from the assignment',
      'It lowers the emotional friction of getting started',
      'It guarantees perfect grades'
    ],
    correctIndex: 1,
    feedback: 'Lowering the emotional threat of starting interrupts avoidance loops (Sirois, 2023).',
    activity: 'Name the feeling behind one task you are avoiding and do just 2 minutes of it.',
    experimentId: 'exp_two_minute_rule',
    sourceIds: ['procrastination_sirois']
  },
  {
    id: 'les_motivation',
    title: 'Sustainable Motivation (SDT)',
    tag: 'Motivation',
    readMin: 2,
    category: 'purpose',
    diagram: 'pillars',
    summary: 'Self-Determination Theory highlights three needs that fuel lasting motivation: Autonomy (choosing your path), Competence (feeling capable), and Relatedness (feeling connected).',
    scenario: 'Picking a workout you genuinely enjoy with a friend usually outlasts forcing yourself into a punishing routine out of guilt.',
    question: 'Which three needs support self-directed motivation?',
    options: [
      'Pressure, guilt, and comparison',
      'Autonomy, competence, and relatedness',
      'Perfectionism, streaks, and urgency'
    ],
    correctIndex: 1,
    feedback: 'Guilt-driven motivation burns out quickly; autonomy and visible competence last much longer.',
    activity: 'Rewrite one "I have to" goal into a meaningful "I choose to" statement.',
    experimentId: 'exp_values_alignment',
    sourceIds: ['motivation_sdt']
  },
  {
    id: 'les_emotion_reg',
    title: 'Emotional Regulation & Labeling',
    tag: 'Emotions',
    readMin: 2,
    category: 'emotional',
    diagram: 'wave',
    summary: 'Putting feelings into concrete words ("I feel frustrated and drained")—known as affect labeling—can calm immediate reactivity and give you space to pick a thoughtful next step.',
    scenario: 'Before snapping in a group chat, pausing to notice "I am tired and worried about looking unfair" shifts how you respond.',
    question: 'What is affect labeling?',
    options: [
      'Suppressing emotions until they disappear',
      'Putting what you feel into clear words',
      'Diagnosing a mental health condition'
    ],
    correctIndex: 1,
    feedback: 'Naming emotions gently helps regulate intensity without ignoring the feeling (Lieberman et al., 2007).',
    activity: 'Next time stress spikes, write down two exact words describing the feeling.',
    experimentId: 'exp_emotion_label',
    sourceIds: ['emotion_labeling', 'anger_nhs']
  },
  {
    id: 'les_exec_fn',
    title: 'Executive Functioning Skills',
    tag: 'Planning',
    readMin: 2,
    category: 'mind',
    diagram: 'pillars',
    summary: 'Executive function covers working memory, inhibitory control, and cognitive flexibility—the mental toolkit for planning, starting, and staying on track. Offloading plans onto paper frees working memory.',
    scenario: 'Instead of juggling 12 tasks mentally, writing tomorrow\'s top 3 priorities stops decision fatigue before morning even starts.',
    question: 'Why does writing plans down support executive function?',
    options: [
      'It reduces load on working memory',
      'It permanently increases IQ',
      'It eliminates all distractions'
    ],
    correctIndex: 0,
    feedback: 'Externalizing plans makes next steps visible and eases mental juggling (Diamond, 2013).',
    activity: 'Write tomorrow\'s top 3 priority quests before ending today.',
    experimentId: 'exp_plan_tonight',
    sourceIds: ['exec_harvard', 'exec_diamond']
  },
  {
    id: 'les_cog_flex',
    title: 'Cognitive Flexibility',
    tag: 'Adaptability',
    readMin: 2,
    category: 'discipline',
    diagram: 'branch',
    summary: 'Cognitive flexibility is the ability to update your plan when rules or energy shift. Treating a failed plan as feedback—not a personal flaw—is the heart of ADAPT.',
    scenario: 'After missing two evenings of studying, switching to 20-minute morning blocks gets the week back on track.',
    question: 'Which response shows cognitive flexibility?',
    options: [
      'Giving up on the whole week after missing Monday',
      'Adjusting the time or size of the task to fit reality',
      'Doubling the workload to punish yourself'
    ],
    correctIndex: 1,
    feedback: 'Adapting strategy to new conditions keeps long-term momentum intact (Dajani & Uddin, 2015).',
    activity: 'Use Low Energy Mode or run one Adaptation Cycle when plans shift.',
    experimentId: 'exp_shorter_sessions',
    sourceIds: ['cog_flex']
  },
  {
    id: 'les_impl_intentions',
    title: 'When-Then Planning',
    tag: 'Strategy',
    readMin: 2,
    category: 'discipline',
    diagram: 'branch',
    summary: 'Implementation intentions pair a specific situation with a specific action ("When X happens, I will do Y"). Combined with naming likely obstacles, they bridge the gap between wanting and doing.',
    scenario: '"When I get home after class, I will put my gym shoes on before sitting on the bed."',
    question: 'Which plan is a strong implementation intention?',
    options: [
      '"I will try to work out more this month."',
      '"When I finish dinner at 7 PM, I will walk for 10 minutes."',
      '"I need to stop being lazy."'
    ],
    correctIndex: 1,
    feedback: 'Specific cues plus concrete actions dramatically beat vague intentions (Wang et al., 2021).',
    activity: 'Write one when-then strategy in the Adaptation Engine today.',
    experimentId: 'exp_gym_prep',
    sourceIds: ['impl_wang']
  },
  {
    id: 'les_env',
    title: 'Environmental Influences',
    tag: 'Environment',
    readMin: 2,
    category: 'discipline',
    diagram: 'loop',
    summary: 'Your physical environment quietly makes some choices effortless and others harder. Rearranging friction—keeping helpful tools visible and distractions out of reach—often outperforms willpower.',
    scenario: 'Putting the phone charger across the room reduces late-night scrolling more reliably than promising "only 5 minutes."',
    question: 'What is the most effective way to reduce an automatic distraction?',
    options: [
      'Keep it next to you and test your willpower',
      'Add physical distance or friction to the distraction',
      'Blame yourself whenever you slip'
    ],
    correctIndex: 1,
    feedback: 'Shaping context cues supports behavior change with less daily mental strain.',
    activity: 'Change one physical object in your workspace to lower friction today.',
    experimentId: 'exp_env_reset',
    sourceIds: ['habits_gardner', 'digital_smartphones']
  },
  {
    id: 'les_social',
    title: 'Social Influences & Norms',
    tag: 'Social',
    readMin: 2,
    category: 'purpose',
    diagram: 'nodes',
    summary: 'People naturally calibrate behavior to the groups around them. Supportive accountability helps; constant social pressure or comparison drains focus.',
    scenario: 'Joining a quiet study group makes completing 90 minutes feel normal instead of a solo grind.',
    question: 'How can you use social influence constructively?',
    options: [
      'Share progress with one supportive friend',
      'Compare yourself daily to highlight reels online',
      'Hide your goals so nobody can ask'
    ],
    correctIndex: 0,
    feedback: 'Constructive social cues reinforce follow-through without relying on guilt.',
    activity: 'Send one friend a supportive accountability check-in today.',
    experimentId: 'exp_accountability_check',
    sourceIds: ['social_norms']
  },
  {
    id: 'les_stress',
    title: 'Stress & Recovery Cycles',
    tag: 'Wellbeing',
    readMin: 2,
    category: 'body',
    diagram: 'wave',
    summary: 'Short bursts of stress mobilize focus, but sustained overload harms sleep, memory, and mood. Deliberate recovery—sleep, movement, breathing, and rest days—keeps effort sustainable.',
    scenario: 'During finals week, taking one 15-minute walk breaks spiraling tension and sharpens recall afterward.',
    question: 'Which habit best helps recover from sustained stress?',
    options: [
      'Skipping sleep to keep pushing',
      'Scheduling brief screen-free rest and steady sleep',
      'Doom-scrolling during every break'
    ],
    correctIndex: 1,
    feedback: 'Active recovery restores attention and emotional balance better than passive exhaustion.',
    activity: 'Schedule one 15-minute screen-free recovery break today.',
    experimentId: 'exp_scheduled_recovery',
    sourceIds: ['stress_nimh']
  },
  {
    id: 'les_perfectionism',
    title: 'Perfectionism vs. High Standards',
    tag: 'Mindset',
    readMin: 2,
    category: 'emotional',
    diagram: 'balance',
    summary: 'Healthy standards focus on learning and progress. Perfectionistic concerns—fearing mistakes and tying worth to flawless output—often stall action altogether.',
    scenario: 'Refusing to send a draft until it feels flawless causes a missed deadline, while shipping a solid draft lets you iterate.',
    question: 'What separates perfectionistic concerns from healthy effort?',
    options: [
      'Fear of mistakes and all-or-nothing self-judgment',
      'Caring about doing meaningful work',
      'Asking for feedback on a rough draft'
    ],
    correctIndex: 0,
    feedback: 'Aiming for a "70% first version" reduces avoidance and improves final quality (Inglés et al., 2016).',
    activity: 'Finish one rough "70% version" draft before polishing.',
    experimentId: 'exp_manage_expectations',
    sourceIds: ['perfectionism_ingles']
  },
  {
    id: 'les_self_compassion',
    title: 'Self-Compassion After Setbacks',
    tag: 'Resilience',
    readMin: 2,
    category: 'emotional',
    diagram: 'balance',
    summary: 'Research shows self-compassion isn\'t letting yourself off the hook—it replaces harsh shame with honest, supportive coaching so you return faster after mistakes.',
    scenario: 'After missing 3 workouts, thinking "I blew it" stops you for a month. Thinking "Tough week—what\'s a realistic 10-minute return?" keeps you moving.',
    question: 'How does self-compassion affect recovery from setbacks?',
    options: [
      'It reduces shame-based avoidance and supports returning',
      'It makes people stop caring about goals',
      'It ignores mistakes completely'
    ],
    correctIndex: 0,
    feedback: 'Kind honesty protects motivation better than self-criticism (Neff, 2009).',
    activity: 'Write 3 sentences coaching yourself the way you would coach a close friend.',
    experimentId: 'exp_self_compassion_reset',
    sourceIds: ['self_compassion_neff']
  },
  {
    id: 'les_delay',
    title: 'Delayed Gratification & Choice Bundling',
    tag: 'Self-Control',
    readMin: 2,
    category: 'finances',
    diagram: 'scale',
    summary: 'Humans naturally discount distant rewards ("delay discounting"). Viewing one choice as part of a larger pattern makes long-term payoffs—savings, skills, health—feel more tangible.',
    scenario: 'Pausing $25 impulse buys for 24 hours makes the long-term savings goal visibly compete with the instant click.',
    question: 'Why do instant rewards often beat bigger future rewards?',
    options: [
      'We tend to undervalue payoffs that feel far away',
      'Future goals are never worth waiting for',
      'Willpower never fluctuates with fatigue'
    ],
    correctIndex: 0,
    feedback: 'Delay discounting fades when future progress is made concrete and visible (Ashe & Wilson, 2020).',
    activity: 'Put one nonessential purchase on a 24-hour waitlist.',
    experimentId: 'exp_24h_delay',
    sourceIds: ['delay_discounting']
  },
  {
    id: 'les_decisions',
    title: 'Decision-Making & Shortcuts',
    tag: 'Thinking',
    readMin: 2,
    category: 'mind',
    diagram: 'branch',
    summary: 'Mental shortcuts (heuristics) help us navigate busy days quickly, but they can bias judgment—like assuming one bad week predicts the entire year.',
    scenario: 'After failing one quiz, noticing the "all-or-nothing" shortcut lets you look at actual study data instead of spiraling.',
    question: 'Why is reviewing actual records helpful after a rough week?',
    options: [
      'It counters biased snap judgments with real evidence',
      'It guarantees zero mistakes in the future',
      'It removes all uncertainty'
    ],
    correctIndex: 0,
    feedback: 'Checking real counts reduces distortion under stress (Tversky & Kahneman, 1974).',
    activity: 'Check your My Patterns tab to look at actual counts before judging your week.',
    experimentId: 'exp_task_breakdown',
    sourceIds: ['decision_biases']
  },
  {
    id: 'les_values',
    title: 'Personal Values & Direction',
    tag: 'Purpose',
    readMin: 2,
    category: 'purpose',
    diagram: 'pillars',
    summary: 'Goals are destinations you check off; values are directions you live by (like curiosity, honesty, health, or care). Connecting daily habits to personal values lowers aimlessness.',
    scenario: 'Choosing a career skill block because you value independence feels steadier than doing it only to impress strangers.',
    question: 'How do values differ from goals?',
    options: [
      'Values are ongoing directions; goals are specific milestones',
      'Values can only be completed once',
      'Values are assigned by other people'
    ],
    correctIndex: 0,
    feedback: 'Values keep you oriented even when specific goals evolve (Ionescu et al., 2024).',
    activity: 'Pick one value and take one 5-minute action aligned with it today.',
    experimentId: 'exp_values_alignment',
    sourceIds: ['personal_values']
  },
  {
    id: 'les_identity',
    title: 'Identity Development (18–24)',
    tag: 'Growth',
    readMin: 2,
    category: 'purpose',
    diagram: 'nodes',
    summary: 'Early adulthood is naturally a period of exploration and testing commitments. Feeling uncertain doesn\'t mean you\'re broken—it means you\'re collecting evidence about what fits you.',
    scenario: 'Trying three internships, clubs, or side projects clarifies your direction faster than overthinking alone.',
    question: 'What is normal during emerging adulthood (ages 18–24)?',
    options: [
      'Having every life goal permanently figured out at 19',
      'Active exploration, experimenting, and refining values',
      'Avoiding change entirely'
    ],
    correctIndex: 1,
    feedback: 'Identity develops iteratively through real-world action and reflection (Potterton et al., 2022).',
    activity: 'Review your 90-Day Map and adjust one milestone to reflect who you are becoming.',
    experimentId: 'exp_weekly_north_star',
    sourceIds: ['identity_ea']
  },
  {
    id: 'les_mistakes',
    title: 'Learning from Mistakes',
    tag: 'Resilience',
    readMin: 2,
    category: 'discipline',
    diagram: 'cycle',
    summary: 'People who treat errors as informative feedback tend to pay closer attention to what happened and adjust more effectively on the next attempt.',
    scenario: 'Instead of closing the app after missing a quest, opening Observe → Understand turns the miss into usable data.',
    question: 'What makes a mistake useful for future performance?',
    options: [
      'Ignoring it completely',
      'Inspecting the context and testing one adjustment',
      'Replaying self-criticism all night'
    ],
    correctIndex: 1,
    feedback: 'Error attention paired with growth framing supports post-error adjustment (Moser et al., 2011).',
    activity: 'Follow up on one saved strategy in the Adaptation Engine today.',
    experimentId: 'exp_two_minute_rule',
    sourceIds: ['mistakes_moser']
  },
  {
    id: 'les_sleep',
    title: 'Sleep & Recovery Foundations',
    tag: 'Body',
    readMin: 2,
    category: 'body',
    diagram: 'wave',
    summary: 'Consistent sleep supports memory, mood regulation, impulse control, and physical recovery. Even small shifts toward regular wake times help steady energy.',
    scenario: 'Moving the phone charger away from the bed adds 35 minutes of rest without needing an earlier bedtime alarm.',
    question: 'Which factor strongly supports steady sleep quality?',
    options: [
      'Consistent wake time and calmer screen-free wind-down',
      'Catching up with 4-hour weekend naps only',
      'Scrolling bright feeds right up to sleep'
    ],
    correctIndex: 0,
    feedback: 'Regular sleep schedules benefit focus, mood, and long-term health (Chattu et al., 2018).',
    activity: 'Test a 30-minute screen wind-down tonight.',
    experimentId: 'exp_evening_winddown',
    sourceIds: ['sleep_chattu']
  },
  {
    id: 'les_digital',
    title: 'Digital Distractions & Attention',
    tag: 'Focus',
    readMin: 2,
    category: 'mind',
    diagram: 'loop',
    summary: 'Smartphones are built to capture rapid attention. Frequent switching breaks sustained concentration—making physical separation one of the simplest high-impact adjustments.',
    scenario: 'Leaving a phone in a backpack during a 25-minute block cuts checking urges dramatically.',
    question: 'Which change best protects deep focus?',
    options: [
      'Face-up notifications on silent',
      'Phone placed out of reach in another room or bag',
      'Checking every 5 minutes to "stay updated"'
    ],
    correctIndex: 1,
    feedback: 'Reducing proximity and interruptions protects working memory (Wilmer et al., 2017; Small et al., 2020).',
    activity: 'Run one 25-minute Focus Timer session with your phone out of reach.',
    experimentId: 'exp_phone_free',
    sourceIds: ['digital_smartphones', 'digital_tech']
  },
  {
    id: 'les_substances',
    title: 'Nicotine & Cannabis Basics',
    tag: 'Health Info',
    readMin: 2,
    category: 'body',
    diagram: 'scale',
    summary: 'Educational overview only (not medical advice or treatment): nicotine creates rapid reward-pathway reinforcement and dependence, while cannabis can temporarily affect attention, memory, and sleep patterns.',
    scenario: 'Someone curious about morning grogginess logs evening habits calmly for a week to notice real-world patterns without judgment.',
    question: 'What is ADAPT\'s role regarding nicotine or cannabis?',
    options: [
      'It is a medical treatment and diagnostic tool',
      'It provides plain-language education and optional self-reflection only',
      'It predicts exact receptor recovery dates'
    ],
    correctIndex: 1,
    feedback: 'ADAPT is educational only. For personal health or quit support, speak with a qualified healthcare professional or call/text 988 in the US/Canada.',
    activity: 'If relevant, log one neutral observation about how evening habits affect next-day energy.',
    experimentId: 'exp_evening_winddown',
    sourceIds: ['nida_cannabis', 'nida_nicotine']
  }
];
