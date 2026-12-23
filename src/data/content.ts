import type {
  Article,
  AudioEpisode,
  AudioSeries,
  BlogCategory,
  JournalItem,
  Pathway,
  ResourceItem,
  ResourceType,
  SupportEntry,
  VideoEntry,
  VideoSeries,
} from '../types';

export const IMAGES = {
  hero: '/src/assets/images/hero_reflection_1797940611860.jpg',
  heroCouple: '/src/assets/images/hero_couple_thirties_1797942220378.jpg',
  acaciaSunrise: '/src/assets/images/acacia_sunrise_welcome_1797941791365.jpg',
  healing: '/src/assets/images/editorial_healing_1797940612865.jpg',
  relationships: '/src/assets/images/editorial_relationships_1797940613669.jpg',
  startingAgain: '/src/assets/images/editorial_starting_again_1797940612435.jpg',
  listen: '/src/assets/images/editorial_listen_1797940612931.jpg',
  journal: '/src/assets/images/editorial_journal_1797940614267.jpg',
} as const;

export const CENTRAL_MESSAGE =
  'A quiet place where people learn to understand themselves, heal gently, and navigate life with wisdom.';

export const BLOG_CATEGORIES: BlogCategory[] = [
  'Understanding Yourself',
  'Healing and Recovery',
  'Relationships',
  'Life Decisions',
  'Starting Again',
  'Personal Growth',
  'Emotional Wellbeing',
  "Life's Difficult Truths",
];

export const AUDIO_SERIES: AudioSeries[] = [
  'Conversations with Vivina',
  'Whispers to the Wounded',
  'Letters Never Sent',
  'Quiet Truths',
  'Unshackle Within',
  'Grace for Today',
];

export const VIDEO_SERIES: VideoSeries[] = [
  'Illustrated Life Stories',
  'Deep Reflections',
  'Conversations with Vivina',
  'Short Reflections',
  'Special Series',
];

export const RESOURCE_TYPES: ResourceType[] = [
  'Books',
  'Courses',
  'Tools',
  'Audio',
  'Video',
  'Support Organisations',
];

export const SUPPORT_COUNTRIES = ['Kenya'];

export const SUPPORT_CATEGORIES = [
  'Crisis & Emotional Support',
  'Grief & Loss Support',
  'Family & Relationship Support',
  'Community & Practical Support',
  'Youth & Helpline Services',
];

export const PATHWAYS: Pathway[] = [
  {
    id: 'hurting-heal',
    number: '01',
    title: 'I am hurting and need to heal.',
    shortLabel: 'Healing',
    description:
      'For moments of quiet grief, fresh disappointment, or pain that feels too heavy to explain out loud.',
    gentleNote: 'You do not have to rush your recovery or explain every tear before you rest.',
    recommendedBlogCategories: ['Healing and Recovery', 'Emotional Wellbeing'],
    recommendedAudioSeries: ['Whispers to the Wounded', 'Grace for Today'],
    recommendedVideoSeries: ['Deep Reflections', 'Short Reflections'],
    primaryAction: { label: 'Read healing reflections', page: 'blog', filter: 'Healing and Recovery' },
    secondaryAction: { label: 'Listen to Whispers to the Wounded', page: 'listen', filter: 'Whispers to the Wounded' },
  },
  {
    id: 'relationships',
    number: '02',
    title: 'I am struggling with relationships.',
    shortLabel: 'Relationships',
    description:
      'Reflections on boundaries, silence, trust, family expectations, and learning how to stay honest with yourself and others.',
    gentleNote: 'Not every rift is solved in one conversation. Clarity begins with steady reflection.',
    recommendedBlogCategories: ['Relationships', 'Life Decisions'],
    recommendedAudioSeries: ['Conversations with Vivina', 'Letters Never Sent'],
    recommendedVideoSeries: ['Conversations with Vivina', 'Illustrated Life Stories'],
    primaryAction: { label: 'Explore relationship essays', page: 'blog', filter: 'Relationships' },
    secondaryAction: { label: 'Watch Conversations with Vivina', page: 'watch', filter: 'Conversations with Vivina' },
  },
  {
    id: 'past',
    number: '03',
    title: 'I cannot move beyond my past.',
    shortLabel: 'Release',
    description:
      'When regret, old decisions, or unfinished chapters keep replaying in your mind louder than the present.',
    gentleNote: 'Looking back with honesty does not mean living in yesterday forever.',
    recommendedBlogCategories: ["Life's Difficult Truths", 'Healing and Recovery'],
    recommendedAudioSeries: ['Letters Never Sent', 'Unshackle Within'],
    recommendedVideoSeries: ['Illustrated Life Stories', 'Deep Reflections'],
    primaryAction: { label: 'Read on difficult truths', page: 'blog', filter: "Life's Difficult Truths" },
    secondaryAction: { label: 'Listen to Letters Never Sent', page: 'listen', filter: 'Letters Never Sent' },
  },
  {
    id: 'lost',
    number: '04',
    title: 'I feel lost or disconnected.',
    shortLabel: 'Stillness',
    description:
      'For seasons when routine continues on the outside, yet inside you feel numb, uncertain, or far from yourself.',
    gentleNote: 'Feeling unsure about your next step is not failure; it is often an invitation to listen closely.',
    recommendedBlogCategories: ['Understanding Yourself', 'Emotional Wellbeing'],
    recommendedAudioSeries: ['Quiet Truths', 'Grace for Today'],
    recommendedVideoSeries: ['Short Reflections', 'Special Series'],
    primaryAction: { label: 'Open the Free Journal', page: 'journey' },
    secondaryAction: { label: 'Listen to Quiet Truths', page: 'listen', filter: 'Quiet Truths' },
  },
  {
    id: 'start-again',
    number: '05',
    title: 'I need to start again.',
    shortLabel: 'Rebuilding',
    description:
      'Steady, practical encouragement for rebuilding after loss, change, relocation, or a chapter that closed unexpectedly.',
    gentleNote: 'Starting again is rarely a dramatic leap. Most often, it begins with one ordinary, honest morning.',
    recommendedBlogCategories: ['Starting Again', 'Life Decisions'],
    recommendedAudioSeries: ['Unshackle Within', 'Grace for Today'],
    recommendedVideoSeries: ['Illustrated Life Stories', 'Special Series'],
    primaryAction: { label: 'Read Starting Again essays', page: 'blog', filter: 'Starting Again' },
    secondaryAction: { label: 'Explore Your Journey', page: 'journey' },
  },
  {
    id: 'understand-myself',
    number: '06',
    title: 'I need to understand myself better.',
    shortLabel: 'Clarity',
    description:
      'Questions and reflections to uncover your patterns, unspoken needs, values, and quiet strengths.',
    gentleNote: 'Self-understanding is built slowly, through gentle observation rather than harsh judgement.',
    recommendedBlogCategories: ['Understanding Yourself', 'Personal Growth'],
    recommendedAudioSeries: ['Quiet Truths', 'Conversations with Vivina'],
    recommendedVideoSeries: ['Deep Reflections', 'Short Reflections'],
    primaryAction: { label: 'Read self-understanding essays', page: 'blog', filter: 'Understanding Yourself' },
    secondaryAction: { label: 'Download Free Journal', page: 'journey' },
  },
  {
    id: 'hope',
    number: '07',
    title: 'I need encouragement and hope.',
    shortLabel: 'Hope',
    description:
      'Grounded words for tired days—honest enough to acknowledge reality, yet steady enough to remind you forward motion is possible.',
    gentleNote: 'Hope does not ask you to pretend everything is easy; it reminds you this hour is not the whole story.',
    recommendedBlogCategories: ['Personal Growth', 'Starting Again'],
    recommendedAudioSeries: ['Grace for Today', 'Whispers to the Wounded'],
    recommendedVideoSeries: ['Short Reflections', 'Illustrated Life Stories'],
    primaryAction: { label: 'Listen to Grace for Today', page: 'listen', filter: 'Grace for Today' },
    secondaryAction: { label: 'Watch Short Reflections', page: 'watch', filter: 'Short Reflections' },
  },
  {
    id: 'talk-to-someone',
    number: '08',
    title: 'I need someone to talk to.',
    shortLabel: 'Support',
    description:
      'Access our support directory framework and emergency guidance. We are preparing verified country listings, starting with Kenya.',
    gentleNote: 'If you are in immediate danger or acute crisis, please reach out to local emergency services or a trusted person near you right away.',
    recommendedBlogCategories: ['Emotional Wellbeing', 'Healing and Recovery'],
    recommendedAudioSeries: ['Whispers to the Wounded', 'Conversations with Vivina'],
    recommendedVideoSeries: ['Conversations with Vivina'],
    primaryAction: { label: 'Visit Find Support', page: 'support' },
    secondaryAction: { label: 'Write via Contact', page: 'contact' },
  },
];

export const ARTICLES: Article[] = [
  {
    id: 'art-when-plans-fall-quiet',
    slug: 'when-plans-fall-quiet',
    title: 'When the Life You Planned Falls Quiet',
    category: 'Starting Again',
    excerpt:
      'What happens in the pause between the chapter that ended and the one you have not yet learned how to name.',
    pullQuote:
      'You are allowed to grieve the doorway that closed even as you learn how to stand in the hallway.',
    body: [
      'Most of us carry an unspoken timetable. We imagine that by a certain season, the important questions will be settled—that work, family, and peace of mind will sit neatly side by side. When life overturns that expectation, the shock is rarely just about what happened. It is also about the future we had quietly rehearsed in our minds.',
      'In the early days after a sharp turn, people often urge themselves to be brave immediately. They look for quick lessons, tidy explanations, or a new five-year plan before they have even caught their breath. Yet wisdom rarely grows out of panic. Trying to force certainty too early only hides the grief underneath.',
      'A gentler beginning is to tell the truth about where you stand today. What has actually ended? What remains steady in your hands right now? You may discover that even when the larger map is missing, the next honest step—resting, eating well, calling someone trustworthy, writing down one clear sentence—is still within reach.',
      'Your story does not lose its dignity simply because it took a turn you never chose. Many enduring lives are shaped not by uninterrupted ease, but by the quiet courage to begin again with softer eyes and deeper discernment.',
    ],
    readingTimeMinutes: 5,
    imageUrl: IMAGES.healing,
    featured: true,
    pathwayIds: ['hurting-heal', 'start-again', 'lost'],
    publishedLabel: 'Sample reflection',
    isSample: true,
  },
  {
    id: 'art-conversations-we-avoid',
    slug: 'conversations-we-avoid',
    title: 'The Quiet Cost of Conversations We Keep Postponing',
    category: 'Relationships',
    excerpt:
      'Silence can feel polite in the short term, yet unspoken hurt slowly redraws the distance between two people.',
    pullQuote:
      'Honesty offered gently is an act of respect—both for the relationship and for your own peace.',
    body: [
      'Many caring people stay silent because they want to keep the peace. They swallow small disappointments, explain away dismissive remarks, and wait for the right evening to speak up. Months pass, and suddenly the distance feels wider than the original disagreement.',
      'When we withhold our truth for too long, resentment begins to speak for us—in curt replies, tired sighs, or emotional withdrawal. The other person senses the coldness without fully understanding what caused it, and trust thins quietly on both sides.',
      'Difficult conversations do not require harshness. Begin by naming what you experienced without rehearsing a verdict. Keep the focus on what you noticed, what mattered to you, and what kind of clarity or boundary you need moving forward.',
      'Not every conversation will bring the outcome you hoped for. Still, speaking plainly and calmly frees you from carrying an invisible ledger—and lets you meet the relationship as it truly is.',
    ],
    readingTimeMinutes: 4,
    imageUrl: IMAGES.relationships,
    featured: true,
    pathwayIds: ['relationships', 'understand-myself'],
    publishedLabel: 'Sample reflection',
    isSample: true,
  },
  {
    id: 'art-carrying-regret-without-living-there',
    slug: 'carrying-regret-without-living-there',
    title: 'Learning to Hold Regret Without Living Inside It',
    category: "Life's Difficult Truths",
    excerpt:
      'Regret can sharpen our judgement when we listen to it briefly—and keep us trapped when we treat it as a life sentence.',
    pullQuote:
      'You cannot rewrite the choices made by a younger version of yourself, but you can choose who answers the present.',
    body: [
      'Regret visits almost every thoughtful person. Sometimes it arrives loudly after a major turning point; other times it lingers quietly over small words left unsaid or opportunities declined years ago.',
      'It is tempting to swing between two extremes: pretending the mistake did not matter, or punishing ourselves endlessly as proof that we care. Neither brings healing. Real maturity sits in the middle—owning what we could have done differently while recognizing the limits of what we knew at the time.',
      'Ask what the regret is trying to teach you rather than what it wants to take from you. Does it point toward a value you now want to protect? An apology that can honestly be offered? Or simply compassion for a season when you were tired, afraid, or inexperienced?',
      'Once you have received the lesson, you do not have to keep re-entering the courtroom. Release the habit of replaying yesterday, and put that energy into the person you are becoming today.',
    ],
    readingTimeMinutes: 6,
    imageUrl: IMAGES.startingAgain,
    featured: true,
    pathwayIds: ['past', 'hurting-heal', 'hope'],
    publishedLabel: 'Sample reflection',
    isSample: true,
  },
  {
    id: 'art-naming-what-drains-you',
    slug: 'naming-what-drains-you',
    title: 'Notice What Quietly Drains You—and What Restores You',
    category: 'Understanding Yourself',
    excerpt:
      'Before changing your entire routine, spend one ordinary week paying honest attention to your energy and emotions.',
    body: [
      'Self-understanding often sounds grand, as though it requires dramatic retreats or complicated frameworks. In practice, it begins with noticing small signals during ordinary weekdays.',
      'Which conversations leave you feeling steadier, and which leave you shrinking? What tasks genuinely tire you simply because they require focus, versus those that exhaust you because they ask you to pretend?',
      'Writing down three short lines each evening—what gave warmth, what felt heavy, and what you needed more of—gradually builds a clearer picture of your inner world than months of vague worry.',
    ],
    readingTimeMinutes: 4,
    featured: false,
    pathwayIds: ['understand-myself', 'lost'],
    publishedLabel: 'Sample reflection',
    isSample: true,
  },
  {
    id: 'art-slow-decisions',
    slug: 'slow-decisions',
    title: 'Making Clear Decisions When Others Expect an Immediate Answer',
    category: 'Life Decisions',
    excerpt:
      'Urgency often borrows the voice of wisdom. A short pause can protect years of future peace.',
    body: [
      'Pressure tends to make every choice sound permanent and urgent. Yet very few life decisions improve when made from fear of disappointing someone else.',
      'When you are invited into a major commitment or asked to choose a new direction, practise giving yourself permission to pause. A calm sentence—"I want to think carefully and respond tomorrow"—protects both honesty and clarity.',
      'Measure a decision not only by how relieved it makes you feel tonight, but by whether you will still respect your reasoning a year from now.',
    ],
    readingTimeMinutes: 4,
    featured: false,
    pathwayIds: ['understand-myself', 'start-again', 'relationships'],
    publishedLabel: 'Sample reflection',
    isSample: true,
  },
  {
    id: 'art-tending-emotional-fatigue',
    slug: 'tending-emotional-fatigue',
    title: 'When You Are Tired in a Way Sleep Alone Does Not Fix',
    category: 'Emotional Wellbeing',
    excerpt:
      'Emotional fatigue is rarely eased by a single weekend. It asks for smaller burdens, honest boundaries, and steady gentleness.',
    body: [
      'There is a specific weariness that comes from holding too much together for too long—being the reliable one, smoothing every tension, keeping private worries out of sight.',
      'When that fatigue settles in, even small interruptions feel sharp. That reaction is not a character flaw; it is your inner reserve signaling that it needs genuine restoration.',
      'Start by removing one unnecessary expectation this week. Ask where you can be simpler, slower, and more honest with the people who care about you.',
    ],
    readingTimeMinutes: 5,
    featured: false,
    pathwayIds: ['hurting-heal', 'lost', 'hope'],
    publishedLabel: 'Sample reflection',
    isSample: true,
  },
];

export const AUDIO_EPISODES: AudioEpisode[] = [
  {
    id: 'aud-conversations-01',
    title: 'Staying Steady When a Chapter Ends Unannounced',
    series: 'Conversations with Vivina',
    category: 'Starting Again',
    episodeNumber: 'Episode 01',
    description:
      'A calm, grounded reflection on meeting sudden change without losing respect for the ground already walked.',
    transcriptSummary:
      'Planned episode notes: separating sudden loss from personal failure, noticing what remains steady, and naming one practical next step for the week ahead. Recording not yet uploaded.',
    exercisePrompt:
      'On a single sheet, write one line for "What has ended" and one line for "What remains steady in my hands today."',
    relatedArticleIds: ['art-when-plans-fall-quiet', 'art-slow-decisions'],
    durationSeconds: 760,
    durationLabel: '12:40',
    featured: true,
    pathwayIds: ['start-again', 'hurting-heal', 'relationships'],
    isSample: true,
  },
  {
    id: 'aud-whispers-01',
    title: 'For the Evening When You Feel Unheard',
    series: 'Whispers to the Wounded',
    category: 'Healing and Recovery',
    episodeNumber: 'Episode 01',
    description:
      'Quiet companion words for the tender hours when explaining your pain feels exhausting.',
    transcriptSummary:
      'Planned episode notes: acknowledging quiet grief, letting go of the need to defend your feelings, and lowering unnecessary pressure before rest. Recording not yet uploaded.',
    exercisePrompt:
      'Complete this sentence quietly before bed: "Tonight I give myself permission to stop carrying ________."',
    relatedArticleIds: ['art-tending-emotional-fatigue', 'art-when-plans-fall-quiet'],
    durationSeconds: 510,
    durationLabel: '08:30',
    featured: true,
    pathwayIds: ['hurting-heal', 'hope', 'talk-to-someone'],
    isSample: true,
  },
  {
    id: 'aud-letters-01',
    title: 'A Letter to the Version of You Who Tried Their Best',
    series: 'Letters Never Sent',
    category: "Life's Difficult Truths",
    episodeNumber: 'Episode 01',
    description:
      'Putting into words the honesty and clarity that often go unspoken between yesterday and today.',
    transcriptSummary:
      'Planned episode notes: reflecting on a past season with clear eyes—owning lessons learned without keeping old self-punishment alive. Recording not yet uploaded.',
    exercisePrompt:
      'Write one practical lesson a past mistake taught you, followed by one sentence releasing the need to keep replaying it.',
    relatedArticleIds: ['art-carrying-regret-without-living-there'],
    durationSeconds: 615,
    durationLabel: '10:15',
    featured: false,
    pathwayIds: ['past', 'relationships'],
    isSample: true,
  },
  {
    id: 'aud-quiet-01',
    title: 'Why Discomfort Often Arrives Before Honesty',
    series: 'Quiet Truths',
    category: 'Understanding Yourself',
    episodeNumber: 'Episode 01',
    description:
      'Short, direct truths about self-awareness, emotional habits, and the freedom of seeing clearly.',
    transcriptSummary:
      'Planned episode notes: distinguishing productive honesty from harsh self-criticism, and sitting briefly with an uncomfortable question until clarity emerges. Recording not yet uploaded.',
    exercisePrompt:
      'For three evenings this week, write one line each for: What gave warmth, What felt heavy, and What felt honest.',
    relatedArticleIds: ['art-naming-what-drains-you', 'art-conversations-we-avoid'],
    durationSeconds: 440,
    durationLabel: '07:20',
    featured: true,
    pathwayIds: ['understand-myself', 'lost'],
    isSample: true,
  },
  {
    id: 'aud-unshackle-01',
    title: 'Laying Down Expectations You Never Agreed to Carry',
    series: 'Unshackle Within',
    category: 'Emotional Wellbeing',
    episodeNumber: 'Episode 01',
    description:
      'Stepping free from invisible rules, family pressure, and the exhaustion of constant performance.',
    transcriptSummary:
      'Planned episode notes: identifying inherited obligations versus chosen values, and practising calm boundaries in everyday life. Recording not yet uploaded.',
    exercisePrompt:
      'Name one expectation you are fulfilling out of guilt rather than genuine capacity, and draft one calm boundary sentence.',
    relatedArticleIds: ['art-tending-emotional-fatigue', 'art-slow-decisions'],
    durationSeconds: 690,
    durationLabel: '11:30',
    featured: false,
    pathwayIds: ['past', 'start-again'],
    isSample: true,
  },
  {
    id: 'aud-grace-01',
    title: 'Enough Strength for This Ordinary Morning',
    series: 'Grace for Today',
    category: 'Personal Growth',
    episodeNumber: 'Episode 01',
    description:
      'A brief morning encouragement focused on patience, steadiness, and taking life one honest hour at a time.',
    transcriptSummary:
      'Planned episode notes: setting down tomorrow’s hypothetical worries and greeting today with calm presence. Recording not yet uploaded.',
    exercisePrompt:
      'Choose one single anchor habit you will protect for the next seven mornings—no bigger than ten quiet minutes.',
    relatedArticleIds: ['art-when-plans-fall-quiet', 'art-naming-what-drains-you'],
    durationSeconds: 360,
    durationLabel: '06:00',
    featured: false,
    pathwayIds: ['hope', 'hurting-heal', 'lost'],
    isSample: true,
  },
];

export const VIDEO_ENTRIES: VideoEntry[] = [
  {
    id: 'vid-illustrated-01',
    title: 'The Second Morning: Learning to Walk a New Road',
    series: 'Illustrated Life Stories',
    category: 'Starting Again',
    description:
      'An illustrated story exploring grief, quiet endurance, and discovering small signs of new life after an unexpected turn.',
    videoDescription:
      'Planned visual reflection: soft sunrise scenes transitioning into an ordinary morning walk, paired with calm narration about accepting a closed chapter and choosing one steady next step. YouTube embed link not yet added.',
    relatedArticleIds: ['art-when-plans-fall-quiet'],
    durationLabel: '09:15',
    imageUrl: IMAGES.startingAgain,
    featured: true,
    pathwayIds: ['start-again', 'past', 'hope'],
    isSample: true,
  },
  {
    id: 'vid-deep-01',
    title: 'Making Peace With What Did Not Become What You Hoped',
    series: 'Deep Reflections',
    category: 'Healing and Recovery',
    description:
      'A thoughtful long-form reflection on disappointment, honest mourning, and finding steadiness beyond unmet expectations.',
    videoDescription:
      'Planned spoken reflection exploring the difference between healthy mourning and prolonged self-blame after unmet expectations. YouTube embed link not yet added.',
    relatedArticleIds: ['art-carrying-regret-without-living-there', 'art-tending-emotional-fatigue'],
    durationLabel: '14:20',
    imageUrl: IMAGES.healing,
    featured: true,
    pathwayIds: ['hurting-heal', 'past', 'understand-myself'],
    isSample: true,
  },
  {
    id: 'vid-conversations-01',
    title: 'When Silence Enters the Room: Honest Boundaries',
    series: 'Conversations with Vivina',
    category: 'Relationships',
    description:
      'Exploring how mature dialogue and gentle boundaries protect dignity in close relationships.',
    videoDescription:
      'Planned seated conversation outlining how unspoken hurt accumulates into distance, with three practical sentence structures for calm boundary talks. YouTube embed link not yet added.',
    relatedArticleIds: ['art-conversations-we-avoid'],
    durationLabel: '11:45',
    imageUrl: IMAGES.relationships,
    featured: true,
    pathwayIds: ['relationships', 'talk-to-someone'],
    isSample: true,
  },
  {
    id: 'vid-short-01',
    title: 'One Question to Ask When Your Mind Feels Crowded',
    series: 'Short Reflections',
    category: 'Life Decisions',
    description:
      'A calm three-minute pause to separate urgent noise from what truly needs your attention.',
    videoDescription:
      'Planned brief visual pause inviting the viewer to separate urgent external pressure from genuinely time-sensitive decisions. YouTube embed link not yet added.',
    relatedArticleIds: ['art-slow-decisions', 'art-naming-what-drains-you'],
    durationLabel: '03:10',
    imageUrl: IMAGES.hero,
    featured: false,
    pathwayIds: ['lost', 'hope', 'understand-myself'],
    isSample: true,
  },
  {
    id: 'vid-special-01',
    title: 'Foundations of Starting Over — Series Introduction',
    series: 'Special Series',
    category: 'Starting Again',
    description:
      'An overview of the upcoming multi-part reflection series on rebuilding life with patience and wisdom.',
    videoDescription:
      'Planned series introduction outlining the themes of emotional inventory, pacing grief, setting clear boundaries, and rebuilding repeatable daily routines. YouTube embed link not yet added.',
    relatedArticleIds: ['art-when-plans-fall-quiet'],
    durationLabel: '08:05',
    imageUrl: IMAGES.listen,
    featured: false,
    pathwayIds: ['start-again', 'lost'],
    isSample: true,
  },
];

export const JOURNALS: JournalItem[] = [
  {
    id: 'jrn-free-self-reflection',
    title: 'Free Self-Reflection Journal',
    subtitle: 'Included free for every visitor',
    description:
      'A calm, printable starter journal with twelve thoughtfully paced prompts to help you pause, notice what you are carrying, and begin naming what matters most.',
    tier: 'free',
    availabilityLabel: 'Free download',
    formatLabel: 'Printable HTML / Save as PDF',
    imageUrl: IMAGES.journal,
    prompts: [
      'What has felt heavier than usual over the past month, and have I given myself permission to name it honestly?',
      'Where am I expecting myself to stay strong without asking for rest or clarity?',
      'Which relationships or routines leave me feeling grounded after I step away from them?',
      'What is one small, ordinary step that would make this coming week slightly kinder and clearer?',
    ],
    featured: true,
  },
  {
    id: 'jrn-7-day-change',
    title: 'The 7-Day Change Journal',
    subtitle: 'Future edition — not yet on sale',
    description:
      'A structured seven-day companion designed for moments when you feel stuck and want a gentle, realistic rhythm for change.',
    tier: 'upcoming_paid',
    availabilityLabel: 'Future release · Coming later',
    formatLabel: 'Digital workbook (in preparation)',
    featured: true,
  },
  {
    id: 'jrn-healing-recovery',
    title: 'Healing and Recovery Journal',
    subtitle: 'Future edition — not yet on sale',
    description:
      'Slow, compassionate reflection pages created for seasons of grief, loss, disappointment, and emotional recovery.',
    tier: 'upcoming_paid',
    availabilityLabel: 'Future release · Coming later',
    formatLabel: 'Digital workbook (in preparation)',
    featured: false,
  },
  {
    id: 'jrn-starting-again',
    title: 'Starting Again Workbook',
    subtitle: 'Future edition — not yet on sale',
    description:
      'Practical reflection templates to help sort through values, decisions, boundaries, and steady next steps after a major life turn.',
    tier: 'upcoming_paid',
    availabilityLabel: 'Future release · Coming later',
    formatLabel: 'Digital workbook (in preparation)',
    featured: false,
  },
  {
    id: 'jrn-relationship-reflection',
    title: 'Relationship Reflection Journal',
    subtitle: 'Future edition — not yet on sale',
    description:
      'Guided pages for reflecting on communication, trust, expectations, unspoken grief, and healthy boundaries with loved ones.',
    tier: 'upcoming_paid',
    availabilityLabel: 'Future release · Coming later',
    formatLabel: 'Digital workbook (in preparation)',
    featured: false,
  },
  {
    id: 'jrn-free-exercises',
    title: 'Free Reflection Exercises',
    subtitle: 'Available to read & practise here',
    description:
      'Short, unhurried grounding prompts you can use with any notebook in ten quiet minutes.',
    tier: 'free_exercise',
    availabilityLabel: 'Free resource',
    formatLabel: 'Interactive prompts',
    prompts: [
      'The Two-Column Pause: On the left, write what is outside your control today. On the right, write the one small thing that truly belongs to you right now.',
      'The Evening Check-In: Write three single sentences — What felt honest today? What felt heavy? What deserves gratitude?',
      'The Gentle Boundary Sentence: Finish this line quietly — "Right now, I need less ________ and a little more ________."',
    ],
    featured: false,
  },
  {
    id: 'jrn-guided-audio',
    title: 'Guided Audio Journeys',
    subtitle: 'Listening companions',
    description:
      'Calm spoken reflection tracks designed to pair with your journaling sessions. Sample episode outlines are available in the Listen library while recordings are prepared.',
    tier: 'free_audio',
    availabilityLabel: 'Free preview · Series growing',
    formatLabel: 'Audio library',
    featured: false,
  },
];

export const RESOURCES: ResourceItem[] = [
  {
    id: 'res-books-placeholder',
    title: 'Curated Reading List for Difficult Seasons',
    type: 'Books',
    description:
      'A thoughtful shelf of books covering grief, self-understanding, boundaries, and wise living. Specific verified titles and publisher links will be added by the administrator.',
    availabilityLabel: 'Curated shelf in preparation',
    isFree: true,
    pathwayIds: ['hurting-heal', 'understand-myself', 'past'],
    pendingVerification: true,
  },
  {
    id: 'res-courses-placeholder',
    title: 'Structured Reflection Courses',
    type: 'Courses',
    description:
      'Future self-paced reflection courses exploring emotional clarity, healthy relationships, and starting again.',
    availabilityLabel: 'Future release',
    isFree: false,
    pathwayIds: ['start-again', 'understand-myself'],
    pendingVerification: true,
  },
  {
    id: 'res-tools-journal',
    title: 'Printable Self-Reflection Prompt Sheet',
    type: 'Tools',
    description:
      'Our free downloadable starter journal formatted cleanly for quiet reading, printing, or writing beside your notebook.',
    availabilityLabel: 'Free tool available now',
    isFree: true,
    pathwayIds: ['lost', 'understand-myself', 'hurting-heal'],
    pendingVerification: false,
  },
  {
    id: 'res-audio-series',
    title: 'Vivina Reflections Audio Library',
    type: 'Audio',
    description:
      'Six quiet audio series including Conversations with Vivina, Whispers to the Wounded, and Grace for Today.',
    availabilityLabel: 'Free listening library',
    isFree: true,
    pathwayIds: ['hope', 'hurting-heal', 'past'],
    pendingVerification: false,
  },
  {
    id: 'res-video-series',
    title: 'Vivina Reflections Video Library',
    type: 'Video',
    description:
      'Five curated series bringing together illustrated life stories, deep reflections, and calm conversations.',
    availabilityLabel: 'Free video library',
    isFree: true,
    pathwayIds: ['relationships', 'start-again', 'hope'],
    pendingVerification: false,
  },
  {
    id: 'res-support-directory',
    title: 'Verified Country Support Directory',
    type: 'Support Organisations',
    description:
      'Starting with Kenya, this directory will list only verified support organisations, helplines, and community services once reviewed by an administrator.',
    availabilityLabel: 'Awaiting verification',
    isFree: true,
    pathwayIds: ['talk-to-someone', 'hurting-heal'],
    pendingVerification: true,
  },
];

// Strictly NO invented support organisations or phone numbers.
// These empty template records show the exact fields awaiting admin verification and are NOT marked verified.
export const SUPPORT_TEMPLATES: SupportEntry[] = [
  {
    id: 'tpl-ke-crisis',
    organisation: '',
    country: 'Kenya',
    category: 'Crisis & Emotional Support',
    serviceDescription: '',
    telephone: '',
    whatsapp: '',
    email: '',
    website: '',
    operatingHours: '',
    eligibility: '',
    languages: '',
    cost: '',
    tollFree: null,
    verificationSource: '',
    lastVerifiedDate: '',
    nextReviewDate: '',
    publicationStatus: 'draft',
    verified: false,
    notes: 'Editable template awaiting administrator verification before publication.',
  },
  {
    id: 'tpl-ke-family',
    organisation: '',
    country: 'Kenya',
    category: 'Family & Relationship Support',
    serviceDescription: '',
    telephone: '',
    whatsapp: '',
    email: '',
    website: '',
    operatingHours: '',
    eligibility: '',
    languages: '',
    cost: '',
    tollFree: null,
    verificationSource: '',
    lastVerifiedDate: '',
    nextReviewDate: '',
    publicationStatus: 'draft',
    verified: false,
    notes: 'Editable template awaiting administrator verification before publication.',
  },
  {
    id: 'tpl-ke-grief',
    organisation: '',
    country: 'Kenya',
    category: 'Grief & Loss Support',
    serviceDescription: '',
    telephone: '',
    whatsapp: '',
    email: '',
    website: '',
    operatingHours: '',
    eligibility: '',
    languages: '',
    cost: '',
    tollFree: null,
    verificationSource: '',
    lastVerifiedDate: '',
    nextReviewDate: '',
    publicationStatus: 'draft',
    verified: false,
    notes: 'Editable template awaiting administrator verification before publication.',
  },
];

export const FREE_JOURNAL_SECTIONS = [
  {
    heading: 'Part I — Pausing Honestly',
    intro: 'Take a quiet breath before writing. There are no grades or perfect sentences here.',
    prompts: [
      'What has occupied most of my thoughts over the past seven days?',
      'What emotion sits underneath the surface when the house or room becomes quiet?',
      'What have I been carrying silently because I did not want to burden anyone else?',
    ],
  },
  {
    heading: 'Part II — Understanding Patterns',
    intro: 'Observe yourself with steady kindness, like listening to an old friend.',
    prompts: [
      'When I feel disappointed or overwhelmed, how do I usually respond first?',
      'Which conversations or environments leave me feeling calm and respected?',
      'Which unspoken expectations might be quietly exhausting me right now?',
    ],
  },
  {
    heading: 'Part III — Releasing & Holding Loosely',
    intro: 'You do not have to solve an entire season on one page.',
    prompts: [
      'What situation am I still trying to control that is no longer within my hands?',
      'What lesson from a past regret am I ready to keep—and what shame am I ready to set down?',
      'If I offered a trusted friend advice in my exact position, what would I say gently?',
    ],
  },
  {
    heading: 'Part IV — One Honest Step Forward',
    intro: 'Small, steady actions build quiet courage over time.',
    prompts: [
      'What remains stable, good, or trustworthy in my life today—even if it feels small?',
      'What is one boundary or habit that would protect my peace this coming week?',
      'Write one simple intention for the next morning.',
    ],
  },
];
