import type { AudioSeries, BlogCategory, VideoSeries } from '../types';

export interface SevenDayEntry {
  day: number;
  title: string;
  focus: string;
  readingMinutes: number;
  reflection: string;
  prompt: string;
  nextStep: string;
  category: BlogCategory;
  audioSeries: AudioSeries;
  videoSeries: VideoSeries;
  pathwayId: string;
}

export const SEVEN_DAYS: SevenDayEntry[] = [
  {
    day: 1,
    title: 'Pausing Without Fixing',
    focus: 'Allowing yourself to arrive honestly before deciding what comes next.',
    readingMinutes: 5,
    reflection:
      'When life feels unsettled, the first instinct is often to rush toward an answer. Yet clarity rarely arrives under hurry. Today asks nothing grand of you—only a few quiet minutes to notice how you are actually arriving, without correcting yourself or pretending things feel lighter than they do.',
    prompt:
      'If I stopped trying to solve anything for the next ten minutes, what honest sentence describes how this week has felt?',
    nextStep:
      'Write that sentence down on paper or in the private box below, then take one slow pause away from your phone before moving on.',
    category: 'Emotional Wellbeing',
    audioSeries: 'Grace for Today',
    videoSeries: 'Short Reflections',
    pathwayId: 'lost',
  },
  {
    day: 2,
    title: 'Naming What Actually Hurts',
    focus: 'Replacing vague heaviness with clear, ordinary language.',
    readingMinutes: 6,
    reflection:
      'Unspoken disappointment tends to spread across everything—sleep, patience, focus, and hope. Naming the exact hurt gives it edges. When you can say plainly whether you feel exhausted, let down, grieving, or uncertain, the weight stops echoing in the dark and becomes something you can meet with care.',
    prompt:
      'What specific loss, disappointment, or unmet expectation have I been calling "just stress" or brushing past lately?',
    nextStep:
      'Choose one plain word for what feels heaviest today. If you feel safe doing so, share it with someone you trust—or keep it quietly in your notebook.',
    category: 'Healing and Recovery',
    audioSeries: 'Whispers to the Wounded',
    videoSeries: 'Deep Reflections',
    pathwayId: 'hurting-heal',
  },
  {
    day: 3,
    title: 'Patterns You Learned Early',
    focus: 'Observing familiar habits without harsh self-judgement.',
    readingMinutes: 6,
    reflection:
      'Many reactions that exhaust us today once protected us. Over-explaining, staying silent, carrying everyone else’s comfort, or pulling away quickly—these often began as practical ways to stay safe. Understanding where a habit came from helps you thank it for its season and decide whether it still fits the life you want now.',
    prompt:
      'When I feel overwhelmed or criticised, what automatic reaction shows up first—and what might it have been trying to protect?',
    nextStep:
      'Notice that reaction once today without scolding yourself for it. Simply pause and say quietly: "I see why I do that, and I can choose slowly."',
    category: 'Understanding Yourself',
    audioSeries: 'Quiet Truths',
    videoSeries: 'Deep Reflections',
    pathwayId: 'understand-myself',
  },
  {
    day: 4,
    title: 'Honesty in Relationships',
    focus: 'Noticing where warmth lives and where quiet boundaries are overdue.',
    readingMinutes: 6,
    reflection:
      'Care does not require losing yourself. Healthy relationships can hold gentle truth, pauses, and reasonable limits. Today is about observing your connections calmly—not drafting dramatic ultimatums, simply noticing which conversations leave you steadier and which expectations keep draining your peace.',
    prompt:
      'What is one small boundary or honest sentence I have been postponing with someone—and how could I say it plainly and kindly?',
    nextStep:
      'Draft one short, respectful sentence on paper without feeling pressured to send it today. Read it aloud once to see how calm it sounds.',
    category: 'Relationships',
    audioSeries: 'Conversations with Vivina',
    videoSeries: 'Conversations with Vivina',
    pathwayId: 'relationships',
  },
  {
    day: 5,
    title: 'Carrying Regret Gently',
    focus: 'Keeping the lesson from yesterday without living inside it.',
    readingMinutes: 6,
    reflection:
      'Regret often replays old choices with today’s hindsight, forgetting how little information, support, or strength you had back then. Accountability says: "I learned something important." Shame says: "I am still stuck there." You are allowed to honour what you wish had gone differently while still offering steadiness to who you are becoming.',
    prompt:
      'What lesson can I keep from a past chapter—and what unfair expectation of my younger self am I willing to set down?',
    nextStep:
      'Write two short lines side by side: "What I wish I had done differently" and "What I know now that helps me choose better today."',
    category: "Life's Difficult Truths",
    audioSeries: 'Letters Never Sent',
    videoSeries: 'Illustrated Life Stories',
    pathwayId: 'past',
  },
  {
    day: 6,
    title: 'Small Decisions That Restore Trust',
    focus: 'Building self-trust through realistic, quiet commitments.',
    readingMinutes: 5,
    reflection:
      'When life has knocked your confidence, huge resolutions rarely last. Self-trust grows through small promises you genuinely keep—answering one message, stepping outside for daylight, going to bed twenty minutes earlier, or declining one obligation that exceeds your capacity.',
    prompt:
      'What is one realistic, ordinary decision I can make this week that my future self will quietly thank me for?',
    nextStep:
      'Pick the smallest version of that decision and put a gentle time on your day for it—no bigger than fifteen minutes.',
    category: 'Life Decisions',
    audioSeries: 'Quiet Truths',
    videoSeries: 'Short Reflections',
    pathwayId: 'understand-myself',
  },
  {
    day: 7,
    title: 'Beginning Again, Quietly',
    focus: 'Stepping into the next week with patience instead of perfection.',
    readingMinutes: 6,
    reflection:
      'Starting again does not mean erasing what happened or pretending the week resolved everything. Most lasting new chapters begin quietly, with honest footing and one grounded step at a time. Look back over the past six days and carry only what felt helpful and humane.',
    prompt:
      'Looking back over these seven days, what is one truth I want to keep close—and what gentle rhythm will support me next week?',
    nextStep:
      'Save or download your Seven Days workbook below if you want to keep your notes, or return to the Reflection Compass whenever a new season asks a different question.',
    category: 'Starting Again',
    audioSeries: 'Unshackle Within',
    videoSeries: 'Illustrated Life Stories',
    pathwayId: 'start-again',
  },
];
