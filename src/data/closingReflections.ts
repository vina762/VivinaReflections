import type { Article, BlogCategory, NavigateOptions, PageId, ResourceItem, ResourceType } from '../types';

export interface PracticalClosingData {
  experiencing: string;
  insight: string;
  reflectionQuestions: string[];
  nextSteps: { label: string; detail: string }[];
  compassTopic?: string;
  suggestedAction?: {
    label: string;
    page: PageId;
    options?: NavigateOptions;
  };
}

export const ARTICLE_CLOSINGS: Record<string, PracticalClosingData> = {
  'art-when-plans-fall-quiet': {
    experiencing:
      'Disorientation after an expected chapter closed—a career shift, a relationship ending, bereavement, or a goal that quietly fell out of reach—paired with pressure to figure out your next five years immediately.',
    insight:
      'Grief and clarity rarely arrive in the same week. Forcing certainty before you have named what actually ended tends to bury the hurt rather than resolve it.',
    reflectionQuestions: [
      'What specific expectation am I grieving—not just the event itself, but the future I pictured alongside it?',
      'Which parts of my daily life remain steady and dependable right now, even while the larger plan feels blank?',
      'If I stopped demanding a five-year answer this week, what honest observation could I accept today?',
    ],
    nextSteps: [
      {
        label: 'Write a two-line inventory',
        detail: 'On a single sheet, write one sentence for "What has ended" and one for "What still remains in my hands."',
      },
      {
        label: 'Shrink your time horizon',
        detail: 'Focus on getting through the next seven ordinary days with steady sleep, meals, and one calm conversation rather than solving the whole year.',
      },
      {
        label: 'Pair with a quiet exercise',
        detail: 'Open Part I of the Free Self-Reflection Journal when you have fifteen uninterrupted minutes.',
      },
    ],
    compassTopic: 'starting-again',
  },
  'art-conversations-we-avoid': {
    experiencing:
      'Lingering tension with a partner, friend, colleague, or family member where you keep smoothing things over on the surface while growing quieter or more resentful inside.',
    insight:
      'Postponing a hard conversation rarely keeps the peace; it only shifts the conflict inward, where it comes out later as exhaustion, curt replies, or emotional distance.',
    reflectionQuestions: [
      'What have I been hoping the other person would notice without my having to say it plainly?',
      'Am I waiting for a perfect moment, or am I avoiding the discomfort of hearing an answer I might not like?',
      'What is the simplest, calmest sentence that states what I experienced without accusing the other person of bad intent?',
    ],
    nextSteps: [
      {
        label: 'Draft three short sentences',
        detail: 'Write down: (1) what you observed, (2) how it affected you, and (3) one clear request or boundary going forward.',
      },
      {
        label: 'Choose a neutral time',
        detail: 'Ask to talk for twenty minutes when neither of you is tired, rushed, or already mid-argument.',
      },
      {
        label: 'Prepare to listen',
        detail: 'Decide beforehand that your goal is clarity and honesty—not winning the conversation or forcing immediate agreement.',
      },
    ],
    compassTopic: 'relationships',
  },
  'art-carrying-regret-without-living-there': {
    experiencing:
      'Replaying old decisions, missed opportunities, or words spoken in a harder season, often accompanied by self-blame that returns whenever life slows down at night.',
    insight:
      'Judging a past choice strictly with today’s hindsight is unfair and exhausting. Regret becomes useful only when it converts from repeated self-punishment into one specific change in how you live now.',
    reflectionQuestions: [
      'What limits—exhaustion, fear, lack of information, or youth—were genuinely present when I made that choice?',
      'Is there a real repair still possible (an apology, a correction, or a changed habit), or is this something I need to release?',
      'What value matters more to me today specifically because of what that regret taught me?',
    ],
    nextSteps: [
      {
        label: 'Separate lesson from loop',
        detail: 'Write down the one practical lesson from that memory. Each time the memory loops again, remind yourself: "I already kept the lesson."',
      },
      {
        label: 'Make one concrete repair',
        detail: 'If an honest apology or boundary change is within your reach—and won’t cause fresh harm—take that single step instead of endlessly rehearsing it.',
      },
    ],
    compassTopic: 'regret-past',
  },
  'art-naming-what-drains-you': {
    experiencing:
      'A steady low-grade fatigue where ordinary days leave you flat, irritable, or disconnected even when nothing dramatic appears wrong on the outside.',
    insight:
      'Energy leaks are easier to spot in patterns than in single bad days. Knowing the difference between tiring work you value and draining performance you keep tolerating changes what you fix first.',
    reflectionQuestions: [
      'Which interactions this past week left me steadier afterwards, and which left me shrinking or replaying what I said?',
      'Where am I saying yes out of habit, guilt, or fear of disapproval rather than honest capacity?',
      'What small activity restores me quietly—without requiring spending money or escaping my whole routine?',
    ],
    nextSteps: [
      {
        label: 'Run a five-day check-in',
        detail: 'Before bed for five weekdays, jot down one line each for: What gave warmth, What felt heavy, and What I needed more of.',
      },
      {
        label: 'Adjust one repeatable habit',
        detail: 'Remove or shorten one avoidable drain this week rather than trying to overhaul your entire schedule overnight.',
      },
    ],
    compassTopic: 'understanding-oneself',
  },
  'art-slow-decisions': {
    experiencing:
      'Pressure from family, peers, work, or inner anxiety to give a fast yes or no on a meaningful choice before you feel steady enough to think clearly.',
    insight:
      'Artificial urgency narrows your vision to short-term relief. Most decisions that truly matter can survive a calm pause of twenty-four hours to a week.',
    reflectionQuestions: [
      'What part of this pressure is genuinely time-sensitive, and what part is simply discomfort with leaving someone waiting?',
      'If I knew nobody would be angry either way, which option would I quietly lean toward?',
      'Will I still respect the reasoning behind this choice twelve months from now?',
    ],
    nextSteps: [
      {
        label: 'Use a calm holding sentence',
        detail: 'Practise replying: "I want to give this proper thought and get back to you by [specific day]."',
      },
      {
        label: 'Test your reasoning on paper',
        detail: 'Write two columns: "Why I want this" and "What I am afraid happens if I say no." Compare the weight of each column.',
      },
    ],
    compassTopic: 'difficult-decisions',
  },
  'art-tending-emotional-fatigue': {
    experiencing:
      'Deep tiredness that a full night’s sleep or a quiet weekend does not lift—often caused by staying composed, carrying others’ expectations, or managing prolonged stress alone.',
    insight:
      'Emotional fatigue is rarely solved by a single burst of rest; it heals when you steadily reduce invisible emotional labour and allow yourself smaller, honest limits.',
    reflectionQuestions: [
      'Where have I been acting as the steady, unbothered one even when I quietly needed support myself?',
      'Which daily standards or obligations could be lowered by twenty percent this week with no real harm?',
      'Who in my life can hold an honest sentence from me without immediately trying to fix it?',
    ],
    nextSteps: [
      {
        label: 'Drop one non-essential expectation',
        detail: 'Pick one task, reply, or commitment that drains you this week and postpone, simplify, or decline it cleanly.',
      },
      {
        label: 'Name it to one trusted person',
        detail: 'Send a brief, plain message: "I have been carrying a lot quietly lately and could use a calm catch-up this week."',
      },
    ],
    compassTopic: 'pain-disappointment',
  },
};

const CATEGORY_FALLBACKS: Record<BlogCategory, PracticalClosingData> = {
  'Understanding Yourself': {
    experiencing:
      'Feeling curious yet uncertain about recurring reactions, habits, or unspoken needs that keep shaping your days.',
    insight:
      'Self-awareness develops faster through neutral observation than through harsh criticism.',
    reflectionQuestions: [
      'What pattern stood out most clearly to me while reading this reflection?',
      'Where do I notice this same pattern showing up during an ordinary weekday?',
    ],
    nextSteps: [
      {
        label: 'Write three honest lines tonight',
        detail: 'Note what happened, what you felt underneath the surface, and what would have helped.',
      },
    ],
    compassTopic: 'understanding-oneself',
  },
  'Healing and Recovery': {
    experiencing:
      'Carrying soreness from disappointment, loss, or prolonged strain while trying to keep up with everyday life.',
    insight:
      'Healing moves at an honest pace; acknowledging what hurts reduces the energy spent pretending it does not.',
    reflectionQuestions: [
      'What hurt am I minimising simply because I am tired of dealing with it?',
      'What small form of gentleness or support would make tomorrow slightly lighter?',
    ],
    nextSteps: [
      {
        label: 'Lower one unnecessary demand',
        detail: 'Give yourself room to rest properly today without turning rest into something you have to earn.',
      },
    ],
    compassTopic: 'pain-disappointment',
  },
  Relationships: {
    experiencing:
      'Navigating expectations, misunderstandings, distance, or boundaries with someone who matters to you.',
    insight:
      'Calm, plain honesty protects both your self-respect and the possibility of real closeness.',
    reflectionQuestions: [
      'What boundary or honest feeling have I hesitated to put into simple words?',
      'How can I speak clearly without losing steadiness or kindness?',
    ],
    nextSteps: [
      {
        label: 'Clarify one boundary sentence',
        detail: 'Write out what you can realistically offer right now—and what you cannot.',
      },
    ],
    compassTopic: 'relationships',
  },
  'Life Decisions': {
    experiencing:
      'Weighing competing priorities or uncertain outcomes while feeling pulled in more than one direction.',
    insight:
      'Clear decisions come from honest values and adequate time, not from fear of disappointing everyone.',
    reflectionQuestions: [
      'Which option aligns better with the kind of life I want to sustain a year from now?',
      'What missing fact would make this decision much clearer?',
    ],
    nextSteps: [
      {
        label: 'Gather one missing fact',
        detail: 'Before deciding, verify one concrete detail or take a deliberate twenty-four-hour pause.',
      },
    ],
    compassTopic: 'difficult-decisions',
  },
  'Starting Again': {
    experiencing:
      'Standing between a closed chapter and an unfamiliar road that still feels uncertain.',
    insight:
      'Rebuilding happens through small, repeatable steps rather than one dramatic reset.',
    reflectionQuestions: [
      'What old assumption no longer fits the season I am entering?',
      'What single ordinary habit can anchor my mornings this week?',
    ],
    nextSteps: [
      {
        label: 'Choose one anchor habit',
        detail: 'Pick one steady daily action—a walk, a quiet cup of tea, ten minutes of writing—and protect it for seven days.',
      },
    ],
    compassTopic: 'starting-again',
  },
  'Personal Growth': {
    experiencing:
      'Wanting deeper steadiness, honesty, and maturity without falling into exhausting self-criticism.',
    insight:
      'Sustainable growth usually looks quiet: slightly calmer responses, clearer boundaries, and more honest priorities.',
    reflectionQuestions: [
      'Which habit from last year no longer matches who I am becoming?',
      'What realistic adjustment can I practise steadily instead of chasing perfection?',
    ],
    nextSteps: [
      {
        label: 'Pick one weekly practice',
        detail: 'Commit to a single manageable practice for the next seven days and review what changed.',
      },
    ],
    compassTopic: 'understanding-oneself',
  },
  'Emotional Wellbeing': {
    experiencing:
      'Feeling stretched thin, overwhelmed, or quietly disconnected from your usual calm.',
    insight:
      'Emotional balance depends as much on what you set down as on the new tools you add.',
    reflectionQuestions: [
      'What signal has my mood or body been giving me that I keep brushing past?',
      'Where could I simplify this week by saying a calm no or asking for help?',
    ],
    nextSteps: [
      {
        label: 'Pause for a two-column reset',
        detail: 'List what is outside your control today on the left, and one concrete step within your reach on the right.',
      },
    ],
    compassTopic: 'feeling-lost',
  },
  "Life's Difficult Truths": {
    experiencing:
      'Facing an uncomfortable reality, regret, or disappointment that does not have a neat ending.',
    insight:
      'Looking honestly at hard truths stops them from quietly steering your choices from the shadows.',
    reflectionQuestions: [
      'What truth have I been circling around because saying it plainly feels uncomfortable?',
      'What responsibility belongs to me here—and what belongs to someone else?',
    ],
    nextSteps: [
      {
        label: 'Name the truth neutrally',
        detail: 'Write one factual sentence describing the situation without exaggeration or harsh judgement.',
      },
    ],
    compassTopic: 'regret-past',
  },
};

export const RESOURCE_CLOSINGS: Record<string, PracticalClosingData> = {
  'res-books-placeholder': {
    experiencing:
      'Wanting thoughtful, grounded reading recommendations without wading through noisy self-help trends or rushed lists.',
    insight:
      'One honest chapter read slowly beside a notebook often brings more lasting clarity than skimming five books in a month.',
    reflectionQuestions: [
      'What specific question or season am I hoping a good book would help me think through right now?',
      'Am I looking for quiet understanding, practical structure, or a story that mirrors what I have lived through?',
    ],
    nextSteps: [
      {
        label: 'Start with published reflections',
        detail: 'Read one essay in The Blog on your current season while verified book titles are added to this shelf.',
      },
      {
        label: 'Check back after updates',
        detail: 'Only titles reviewed by the administrator will be published here with verified links.',
      },
    ],
    compassTopic: 'understanding-oneself',
    suggestedAction: { label: 'Browse The Blog', page: 'blog' },
  },
  'res-courses-placeholder': {
    experiencing:
      'Wanting a calmer, structured path through healing, self-understanding, or starting over rather than scattered advice.',
    insight:
      'Structure helps most when it slows you down enough to practise one insight between lessons instead of collecting information.',
    reflectionQuestions: [
      'How much quiet time per week could I realistically protect for structured reflection right now?',
      'Which single topic would make the biggest practical difference to my daily peace this month?',
    ],
    nextSteps: [
      {
        label: 'Begin with free weekly rhythm',
        detail: 'Pair one essay from The Blog with one Free Self-Reflection Journal section each week.',
      },
      {
        label: 'Use the Reflection Compass',
        detail: 'Pick your current topic to assemble a free, self-paced set of readings, audio, and exercises immediately.',
      },
    ],
    compassTopic: 'starting-again',
    suggestedAction: { label: 'Open Reflection Compass', page: 'compass' },
  },
  'res-tools-journal': {
    experiencing:
      'Having thoughts that circle repeatedly in your head without landing anywhere clear or actionable.',
    insight:
      'Putting vague worry into concrete sentences on paper slows mental looping and helps you tell facts apart from fears.',
    reflectionQuestions: [
      'What unspoken thought has taken up the most quiet space in my mind this week?',
      'Which single prompt feels most honest to answer first—without needing to finish the whole sheet?',
    ],
    nextSteps: [
      {
        label: 'Download and print (or save PDF)',
        detail: 'Keep the sheet beside your bed or desk and answer just two prompts at a time.',
      },
      {
        label: 'Revisit in two weeks',
        detail: 'Read your own words back calmly after fourteen days to notice what shifted and what still needs care.',
      },
    ],
    compassTopic: 'feeling-lost',
    suggestedAction: { label: 'Open Your Journey', page: 'journey' },
  },
  'res-audio-series': {
    experiencing:
      'Feeling too tired to read a long article, or needing calm companionship during a commute, walk, or quiet evening.',
    insight:
      'Listening reduces the effort required to stay present—letting a steady reflection meet you without demanding notes or answers.',
    reflectionQuestions: [
      'At what point in my ordinary day does my mind feel most cluttered or lonely?',
      'Which audio series fits today’s energy best: comfort, honesty, forgiveness, or morning steadiness?',
    ],
    nextSteps: [
      {
        label: 'Start with notes and exercises',
        detail: 'Open an episode under ten minutes to read its notes and try the companion reflection exercise while recordings are uploaded.',
      },
      {
        label: 'Pause with one line',
        detail: 'After listening, write down the one sentence or question that stayed with you.',
      },
    ],
    compassTopic: 'pain-disappointment',
    suggestedAction: { label: 'Open Listen Library', page: 'listen' },
  },
  'res-video-series': {
    experiencing:
      'Preferring visual storytelling and calm paced reflections that make complex life experiences easier to recognise.',
    insight:
      'Seeing a familiar struggle framed calmly in someone else’s story often lowers the shame that keeps us silent.',
    reflectionQuestions: [
      'Which scene or theme across our video series resonates closest with what I am working through right now?',
      'What would change if I spoke to myself with the same patience I feel watching someone else rebuild?',
    ],
    nextSteps: [
      {
        label: 'Watch one reflection intentionally',
        detail: 'Set your phone aside for a single short video instead of letting multiple clips auto-play.',
      },
      {
        label: 'Follow up with a written note',
        detail: 'Jot one takeaway before returning to the rest of your day.',
      },
    ],
    compassTopic: 'starting-again',
    suggestedAction: { label: 'Open Watch Library', page: 'watch' },
  },
  'res-support-directory': {
    experiencing:
      'Realising that private reflection alone is not enough right now, and wanting reliable, trustworthy human support.',
    insight:
      'Asking for help early—before exhaustion turns into crisis—is practical wisdom, not weakness. Verification matters when choosing where to reach out.',
    reflectionQuestions: [
      'Is this a moment that needs immediate local emergency help, ongoing counselling, or simply one trusted friend listening?',
      'Who is one reliable person I could contact today to let them know I need support?',
    ],
    nextSteps: [
      {
        label: 'Review verified listings only',
        detail: 'Check Find Support for organisations published only after administrator verification—never rely on unverified numbers.',
      },
      {
        label: 'Act immediately in crisis',
        detail: 'If you or someone nearby is in immediate danger, contact local emergency services or go to the nearest hospital right away.',
      },
    ],
    compassTopic: 'hope-support',
    suggestedAction: { label: 'Visit Find Support', page: 'support' },
  },
};

const RESOURCE_TYPE_FALLBACKS: Record<ResourceType, PracticalClosingData> = {
  Books: RESOURCE_CLOSINGS['res-books-placeholder'],
  Courses: RESOURCE_CLOSINGS['res-courses-placeholder'],
  Tools: RESOURCE_CLOSINGS['res-tools-journal'],
  Audio: RESOURCE_CLOSINGS['res-audio-series'],
  Video: RESOURCE_CLOSINGS['res-video-series'],
  'Support Organisations': RESOURCE_CLOSINGS['res-support-directory'],
};

export function getArticleClosing(article: Article): PracticalClosingData {
  return ARTICLE_CLOSINGS[article.id] || CATEGORY_FALLBACKS[article.category];
}

export function getResourceClosing(resource: ResourceItem): PracticalClosingData {
  return RESOURCE_CLOSINGS[resource.id] || RESOURCE_TYPE_FALLBACKS[resource.type];
}
