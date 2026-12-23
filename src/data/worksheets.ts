import type { BlogCategory } from '../types';
import type { WorksheetSection } from '../utils/worksheets';

export interface CompanionWorksheet {
  id: string;
  title: string;
  subtitle: string;
  category: BlogCategory;
  estimatedMinutes: number;
  description: string;
  sections: WorksheetSection[];
}

export const COMPANION_WORKSHEETS: CompanionWorksheet[] = [
  {
    id: 'pause-and-clarity',
    title: 'The Pause & Clarity Sheet',
    subtitle: 'A calm one-page worksheet for sorting out what feels noisy or urgent.',
    category: 'Emotional Wellbeing',
    estimatedMinutes: 15,
    description:
      'Use this sheet when your mind is crowded with competing worries. It separates facts, feelings, and what actually needs attention today.',
    sections: [
      {
        heading: '01. Setting down the noise',
        guidance: 'List what is weighing on your attention without editing or ranking it.',
        prompts: [
          'What three things are taking up the most quiet space in my mind today?',
          'Which of these feels heavy right now, and why?',
        ],
        lineCount: 4,
      },
      {
        heading: '02. One clear distinction',
        guidance: 'Separate urgent pressure from genuine responsibility.',
        prompts: [
          'What truly belongs to me to handle this week?',
          'What can wait—or does not belong to me at all?',
        ],
        lineCount: 4,
      },
    ],
  },
  {
    id: 'gentle-boundaries',
    title: 'Gentle Boundary Conversation Planner',
    subtitle: 'Draft calm, respectful words before a difficult conversation.',
    category: 'Relationships',
    estimatedMinutes: 20,
    description:
      'Prepare for honest conversations without rehearsing conflict. Focused on plain language, care, and realistic follow-through.',
    sections: [
      {
        heading: '01. Naming what matters',
        guidance: 'Clarity keeps boundaries steady and kind.',
        prompts: [
          'What expectation or pattern has been wearing me down?',
          'What do I genuinely need in order to remain present and respectful?',
        ],
        lineCount: 4,
      },
      {
        heading: '02. Plain words to practice',
        guidance: 'Aim for one short, clear statement without over-explaining.',
        prompts: [
          'Write one calm sentence starting with: "I care about our relationship, and going forward I need..."',
          'If the other person disagrees, how will I steady myself without retreating into guilt?',
        ],
        lineCount: 4,
      },
    ],
  },
  {
    id: 'control-and-release',
    title: 'Releasing What Is Out of My Control',
    subtitle: 'A grounded reflection sheet for regret, waiting seasons, and uncertainty.',
    category: "Life's Difficult Truths",
    estimatedMinutes: 15,
    description:
      'Sort what you can still influence from outcomes belonging to yesterday or to other people—so your energy goes where it counts.',
    sections: [
      {
        heading: '01. Two honest columns',
        guidance: 'Write clearly so your mind stops rehearsing impossible fixes.',
        prompts: [
          'Things genuinely within my control today (my tone, my next step, my rest):',
          'Things outside my control (past decisions, someone else’s reaction, uncertain timing):',
        ],
        lineCount: 4,
      },
      {
        heading: '02. Keeping the lesson',
        guidance: 'Release rumination without dismissing what you learned.',
        prompts: [
          'What quiet wisdom am I carrying forward from this experience?',
        ],
        lineCount: 4,
      },
    ],
  },
  {
    id: 'thirty-day-quiet-reset',
    title: 'Starting Again — 30-Day Quiet Reset',
    subtitle: 'A realistic monthly rhythm for rebuilding steadily after change or loss.',
    category: 'Starting Again',
    estimatedMinutes: 25,
    description:
      'No drastic reinvention—just three anchoring habits, honest energy limits, and one person or place that steadies you.',
    sections: [
      {
        heading: '01. Honoring this season',
        guidance: 'Meet your current capacity honestly before setting goals.',
        prompts: [
          'What am I leaving behind from the last season?',
          'What does a manageable, dignified ordinary day look like right now?',
        ],
        lineCount: 4,
      },
      {
        heading: '02. Three small anchors',
        guidance: 'Choose modest habits you can keep even on tired days.',
        prompts: [
          'One morning habit (under 10 minutes) that grounds my mind:',
          'One weekly connection, walk, or quiet practice that restores my energy:',
          'One small boundary that protects my rest over the next thirty days:',
        ],
        lineCount: 3,
      },
    ],
  },
];
