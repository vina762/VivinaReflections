import type {
  StudioContentType,
  StudioQcChecklist,
  StudioWorkflowStatus,
} from '../types';

export interface StudioStatusMeta {
  value: StudioWorkflowStatus;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
}

export const STUDIO_WORKFLOW_STATUSES: StudioStatusMeta[] = [
  {
    value: 'planned',
    label: 'Planned',
    shortLabel: 'Planned',
    description: 'Topic queued and awaiting outline creation.',
    badgeClass: 'bg-[#F5F0E7] text-[#554B43] border-[#A68A5B]/35',
  },
  {
    value: 'outline',
    label: 'Outline',
    shortLabel: 'Outline',
    description: 'Structured outline drafted for editorial review.',
    badgeClass: 'bg-[#F2ECE0] text-[#7D5D1E] border-[#A68A5B]/55',
  },
  {
    value: 'draft',
    label: 'Draft',
    shortLabel: 'Draft',
    description: 'Initial full draft created; never publicly visible.',
    badgeClass: 'bg-[#EEF3F7] text-[#35526B] border-[#B8CBDC]',
  },
  {
    value: 'editing',
    label: 'Editing',
    shortLabel: 'Editing',
    description: 'Actively being refined by the administrator.',
    badgeClass: 'bg-[#F7F1E4] text-[#7D5D1E] border-[#D6BA7A]',
  },
  {
    value: 'under_review',
    label: 'Under Review',
    shortLabel: 'Under Review',
    description: 'Ready for the 9-point editorial quality-control review.',
    badgeClass: 'bg-[#FCF5E5] text-[#7D5D1E] border-[#C59B42]/65',
  },
  {
    value: 'approved',
    label: 'Approved',
    shortLabel: 'Approved',
    description: 'Passed all 9 quality checks and approved by administrator.',
    badgeClass: 'bg-[#E9EFE6] text-[#2F4A2B] border-[#596B55]/45',
  },
  {
    value: 'scheduled',
    label: 'Scheduled',
    shortLabel: 'Scheduled',
    description: 'Approved and assigned a publication date.',
    badgeClass: 'bg-[#E2ECE0] text-[#1F4020] border-[#596B55]/55',
  },
  {
    value: 'published',
    label: 'Published',
    shortLabel: 'Published',
    description: 'Sent through the authorised publishing workflow.',
    badgeClass: 'bg-[#596B55] text-white border-[#596B55]',
  },
  {
    value: 'archived',
    label: 'Archived',
    shortLabel: 'Archived',
    description: 'Retired from active planning and kept for reference.',
    badgeClass: 'bg-[#EFECE6] text-[#6B6256] border-[#C9BFA9]',
  },
];

export const STUDIO_CONTENT_TYPES: {
  value: StudioContentType;
  code: string;
  label: string;
  shortLabel: string;
  description: string;
  stageLabel: string;
}[] = [
  {
    value: 'outline',
    code: 'A',
    label: 'Article Outline Generator',
    shortLabel: 'Article Outline',
    description: 'Proposed title, introduction, headings, arguments, examples, practical insights, and conclusion.',
    stageLabel: 'Stage 2',
  },
  {
    value: 'article',
    code: 'B',
    label: 'Detailed Article Writer',
    shortLabel: 'Full Article',
    description: 'Turns an approved outline into a thoughtful, grounded Vivina Reflections article.',
    stageLabel: 'Stage 3',
  },
  {
    value: 'audio_script',
    code: 'C',
    label: 'Conversational Audio Script',
    shortLabel: 'Audio Script',
    description: 'Natural spoken narration with pauses and questions for Conversations with Vivina.',
    stageLabel: 'Stage 4',
  },
  {
    value: 'video_script',
    code: 'D',
    label: 'Narrated Video Script',
    shortLabel: 'Narrated Video',
    description: 'Voice-over narration with scene-by-scene visual direction, transitions, and emotional pacing.',
    stageLabel: 'Stage 4',
  },
  {
    value: 'short_video_script',
    code: 'E',
    label: 'Short-form Video Scripts',
    shortLabel: 'Short Videos',
    description: 'Purpose-built scripts for YouTube Shorts, Facebook Reels, and TikTok.',
    stageLabel: 'Stage 5',
  },
  {
    value: 'reflection_exercise',
    code: 'F',
    label: 'Reflection Exercise Generator',
    shortLabel: 'Reflection Exercise',
    description: 'Practical, non-intrusive reflection prompts and grounded next-step activities.',
    stageLabel: 'Stage 5',
  },
  {
    value: 'social_pack',
    code: 'G',
    label: 'Social Media Content Pack',
    shortLabel: 'Social Pack',
    description: 'Platform-adapted copy for Facebook, Instagram, LinkedIn, quotes, carousels, and video captions.',
    stageLabel: 'Stage 5',
  },
  {
    value: 'seo_metadata',
    code: 'H',
    label: 'SEO & Publishing Metadata',
    shortLabel: 'SEO & Metadata',
    description: 'Search titles, meta descriptions, slugs, YouTube metadata, thumbnail concepts, and internal links.',
    stageLabel: 'Stage 6',
  },
  {
    value: 'newsletter',
    code: 'N',
    label: 'Newsletter Adaptation',
    shortLabel: 'Newsletter',
    description: 'Quiet email adaptation drawn from an approved article for Vivina Reflections subscribers.',
    stageLabel: 'Stage 5',
  },
];

export const STUDIO_QC_ITEMS: {
  key: keyof StudioQcChecklist;
  question: string;
}[] = [
  { key: 'realHumanConcern', question: 'Does this address a real human concern?' },
  { key: 'sufficientlyDeveloped', question: 'Is the content sufficiently developed?' },
  { key: 'genuineUnderstanding', question: 'Does it provide genuine understanding?' },
  { key: 'noGenericCliches', question: 'Does it avoid repeating familiar motivational phrases?' },
  { key: 'compassionateTone', question: 'Is it compassionate and non-judgemental?' },
  { key: 'practicalValue', question: 'Does it offer practical value?' },
  { key: 'vivinaVoice', question: 'Does it sound like Vivina Reflections?' },
  { key: 'accurateClaims', question: 'Are its claims and examples accurate?' },
  { key: 'meaningfulNextStep', question: 'Does it offer a meaningful next step?' },
];

export function emptyStudioQcChecklist(): StudioQcChecklist {
  return {
    realHumanConcern: false,
    sufficientlyDeveloped: false,
    genuineUnderstanding: false,
    noGenericCliches: false,
    compassionateTone: false,
    practicalValue: false,
    vivinaVoice: false,
    accurateClaims: false,
    meaningfulNextStep: false,
  };
}

export function isAllStudioQcComplete(qc: StudioQcChecklist): boolean {
  return STUDIO_QC_ITEMS.every((item) => qc[item.key] === true);
}

export function countStudioQcComplete(qc: StudioQcChecklist): number {
  return STUDIO_QC_ITEMS.filter((item) => qc[item.key] === true).length;
}

export function getStudioStatusMeta(status: StudioWorkflowStatus): StudioStatusMeta {
  return (
    STUDIO_WORKFLOW_STATUSES.find((s) => s.value === status) ||
    STUDIO_WORKFLOW_STATUSES[0]
  );
}

export function getStudioContentTypeMeta(type: StudioContentType) {
  return (
    STUDIO_CONTENT_TYPES.find((t) => t.value === type) ||
    STUDIO_CONTENT_TYPES[0]
  );
}

export function isStudioItemStale(
  item: { sourceItemId: string; sourceVersionAtCreation: number },
  allItems: { id: string; version: number }[]
): boolean {
  if (!item.sourceItemId) return false;
  const source = allItems.find((candidate) => candidate.id === item.sourceItemId);
  if (!source) return false;
  return source.version > item.sourceVersionAtCreation;
}
