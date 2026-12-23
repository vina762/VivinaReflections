import type {
  AudioSeries,
  BlogCategory,
  CalendarChannel,
  CalendarStatus,
  ContentHubStatus,
  ContentStatus,
  DeliverableCompletionStatus,
  DeliverableType,
  JournalItem,
  LinkedContentCollection,
  MediaAssetType,
  ResourceType,
  StudioContentType,
  StudioQcChecklist,
  StudioSection,
  StudioWorkflowStatus,
  SupportPublicationStatus,
  TopicDevelopmentStatus,
  TopicPriority,
  VideoSeries,
} from '../types';
import { getTodayIsoDate, isValidIsoDate } from '../utils/supportVerification';

// Exact patterns & size limits synced with firebase-blueprint.json and firestore.rules
export const PATTERNS = {
  id: /^[a-zA-Z0-9_-]{1,128}$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  httpsUrl: /^https:\/\/[^\s]+$/,
  imageUrl: /^(|https:\/\/[^\s]+|\/src\/assets\/[^\s]+|\/assets\/[^\s]+)$/,
  youtubeId: /^(|[a-zA-Z0-9_-]{11})$/,
  isoDate: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const LIMITS = {
  email: 254,
  name: 120,
  subject: 160,
  message: 4000,
  source: 60,
  title: 200,
  slug: 120,
  excerpt: 500,
  pullQuote: 400,
  paragraph: 4000,
  bodyCount: 50,
  publishedLabel: 80,
  description: 600,
  transcriptSummary: 2500,
  transcript: 12000,
  videoDescription: 2500,
  exercisePrompt: 600,
  relatedArticleCount: 6,
  episodeNumber: 40,
  durationLabel: 20,
  url: 500,
  pathwayCount: 8,
  availabilityLabel: 80,
  organisation: 200,
  country: 80,
  serviceDescription: 600,
  phone: 60,
  operatingHours: 200,
  eligibility: 300,
  languages: 200,
  cost: 160,
  verificationSource: 300,
  lastVerifiedDate: 40,
  nextReviewDate: 40,
  notes: 600,
  adminNotes: 300,
  reviewNotes: 1000,
  subtitle: 200,
  formatLabel: 120,
  promptCount: 20,
  promptItem: 400,
  exercisePromptText: 800,
  exerciseGuidance: 1500,
  altText: 300,
  caption: 400,
  mimeType: 120,
  storagePath: 300,
  siteTitle: 100,
  tagline: 200,
  centralMessage: 400,
  announcementText: 300,
  emergencyBannerHeading: 120,
  emergencyBannerNote: 600,
  seoDescription: 320,
  calendarSeries: 120,
  calendarNotes: 2000,
  topicProblem: 600,
  topicCentralMessage: 600,
  topicAngle: 800,
  topicExercise: 1000,
  relatedTopicsCount: 10,
  relatedTopicItem: 120,
  hubNotes: 1500,
  deliverableNotes: 1500,
  studioPlatform: 60,
  studioSummary: 1000,
  studioSectionCount: 30,
  studioSectionId: 64,
  studioSectionHeading: 200,
  studioSectionBody: 8000,
  studioVisualCue: 1000,
  studioBodyText: 40000,
  studioMetadataJson: 12000,
  studioReviewerNote: 1000,
} as const;

export const VALID_BLOG_CATEGORIES: BlogCategory[] = [
  'Understanding Yourself',
  'Healing and Recovery',
  'Relationships',
  'Life Decisions',
  'Starting Again',
  'Personal Growth',
  'Emotional Wellbeing',
  "Life's Difficult Truths",
];

export const VALID_AUDIO_SERIES: AudioSeries[] = [
  'Conversations with Vivina',
  'Whispers to the Wounded',
  'Letters Never Sent',
  'Quiet Truths',
  'Unshackle Within',
  'Grace for Today',
];

export const VALID_VIDEO_SERIES: VideoSeries[] = [
  'Illustrated Life Stories',
  'Deep Reflections',
  'Conversations with Vivina',
  'Short Reflections',
  'Special Series',
];

export const VALID_RESOURCE_TYPES: ResourceType[] = [
  'Books',
  'Courses',
  'Tools',
  'Audio',
  'Video',
  'Support Organisations',
];

export const VALID_SUPPORT_CATEGORIES = [
  'Crisis & Emotional Support',
  'Grief & Loss Support',
  'Family & Relationship Support',
  'Community & Practical Support',
  'Youth & Helpline Services',
] as const;

export const VALID_SUPPORT_STATUSES: { value: SupportPublicationStatus; label: string }[] = [
  { value: 'draft', label: 'Draft (private)' },
  { value: 'published', label: 'Published (public — verified & current only)' },
  { value: 'needs_review', label: 'Needs review (hidden from public)' },
  { value: 'archived', label: 'Archived (hidden from public)' },
];

export const VALID_CONTENT_STATUSES: { value: ContentStatus; label: string }[] = [
  { value: 'draft', label: 'Draft (private)' },
  { value: 'in_review', label: 'In review (awaiting approval)' },
  { value: 'published', label: 'Published (public)' },
  { value: 'archived', label: 'Archived (hidden)' },
];

export const VALID_JOURNAL_TIERS: { value: JournalItem['tier']; label: string }[] = [
  { value: 'free', label: 'Free downloadable journal' },
  { value: 'free_exercise', label: 'Free exercise collection' },
  { value: 'free_audio', label: 'Free audio companion' },
  { value: 'upcoming_paid', label: 'Upcoming paid edition (not yet on sale)' },
];

export const VALID_MEDIA_TYPES: { value: MediaAssetType; label: string }[] = [
  { value: 'image', label: 'Image' },
  { value: 'audio', label: 'Audio' },
  { value: 'document', label: 'Document' },
];

export const VALID_CALENDAR_CHANNELS: CalendarChannel[] = [
  'Blog',
  'Audio',
  'Video',
  'Journal',
  'Newsletter',
  'Exercise',
  'Social',
];

export const VALID_CALENDAR_STATUSES: {
  value: CalendarStatus;
  label: string;
  dotClass: string;
  badgeClass: string;
  borderClass: string;
}[] = [
  {
    value: 'idea',
    label: 'Idea',
    dotClass: 'bg-[#8E8272]',
    badgeClass: 'bg-[#F3EFE8] text-[#554B43] border-[#D5C9B6]',
    borderClass: 'border-l-[#8E8272]',
  },
  {
    value: 'drafting',
    label: 'Drafting',
    dotClass: 'bg-[#5B7C99]',
    badgeClass: 'bg-[#EEF3F7] text-[#35526B] border-[#B8CBDC]',
    borderClass: 'border-l-[#5B7C99]',
  },
  {
    value: 'in_review',
    label: 'In review',
    dotClass: 'bg-[#C59B42]',
    badgeClass: 'bg-[#FCF5E5] text-[#7D5D1E] border-[#DFC07A]',
    borderClass: 'border-l-[#C59B42]',
  },
  {
    value: 'scheduled',
    label: 'Scheduled',
    dotClass: 'bg-[#566B50]',
    badgeClass: 'bg-[#EDF3EB] text-[#2F4A2B] border-[#B6C8B0]',
    borderClass: 'border-l-[#566B50]',
  },
  {
    value: 'published',
    label: 'Published',
    dotClass: 'bg-[#1F4020]',
    badgeClass: 'bg-[#1F4020] text-white border-[#1F4020]',
    borderClass: 'border-l-[#1F4020]',
  },
  {
    value: 'archived',
    label: 'Archived',
    dotClass: 'bg-[#A69C8E]',
    badgeClass: 'bg-[#EFEBE3] text-[#6B6256] border-[#D8D0C2]',
    borderClass: 'border-l-[#A69C8E]',
  },
];

export const CALENDAR_SERIES_SUGGESTIONS: string[] = [
  'Standalone',
  'Editorial Essay',
  'A Letter from Vivina',
  'Seven Days of Reflection',
  ...VALID_AUDIO_SERIES,
  ...VALID_VIDEO_SERIES.filter(
    (s) => !VALID_AUDIO_SERIES.includes(s as AudioSeries)
  ),
];

export function validateCalendarItemInput(input: {
  title: string;
  pillar: BlogCategory;
  publicationDate: string;
  deadlineDate: string;
  channels: CalendarChannel[];
  series: string;
  notes: string;
  status: CalendarStatus;
}): string | null {
  if (input.title.trim().length < 2) {
    return 'Please enter a content topic (at least 2 characters).';
  }
  if (input.title.trim().length > LIMITS.title) {
    return `Content topic must be ${LIMITS.title} characters or fewer.`;
  }
  if (!VALID_BLOG_CATEGORIES.includes(input.pillar)) {
    return 'Please choose a valid content pillar.';
  }
  if (!isValidIsoDate(input.publicationDate)) {
    return 'Please select a valid publication date (YYYY-MM-DD).';
  }
  if (input.deadlineDate.trim() && !isValidIsoDate(input.deadlineDate)) {
    return 'Deadline date must be a valid YYYY-MM-DD date or left blank.';
  }
  if (
    input.channels.length < 1 ||
    input.channels.length > VALID_CALENDAR_CHANNELS.length ||
    !input.channels.every((ch) => VALID_CALENDAR_CHANNELS.includes(ch))
  ) {
    return 'Please select at least one publication channel.';
  }
  if (input.series.trim().length > LIMITS.calendarSeries) {
    return `Series label must be ${LIMITS.calendarSeries} characters or fewer.`;
  }
  if (input.notes.trim().length > LIMITS.calendarNotes) {
    return `Notes must be ${LIMITS.calendarNotes} characters or fewer.`;
  }
  if (!VALID_CALENDAR_STATUSES.some((s) => s.value === input.status)) {
    return 'Please choose a valid publication status.';
  }
  return null;
}

export const VALID_TOPIC_PRIORITIES: {
  value: TopicPriority;
  label: string;
  badgeClass: string;
}[] = [
  { value: 'high', label: 'High', badgeClass: 'bg-[#FDF2F0] text-[#8B3A2B] border-[#8B3A2B]/35' },
  { value: 'medium', label: 'Medium', badgeClass: 'bg-[#FCF5E5] text-[#7D5D1E] border-[#DFC07A]' },
  { value: 'low', label: 'Low', badgeClass: 'bg-[#F3EFE8] text-[#554B43] border-[#D5C9B6]' },
];

export const VALID_TOPIC_STATUSES: {
  value: TopicDevelopmentStatus;
  label: string;
  badgeClass: string;
}[] = [
  { value: 'backlog', label: 'Backlog', badgeClass: 'bg-[#F3EFE8] text-[#554B43] border-[#D5C9B6]' },
  { value: 'researching', label: 'Researching', badgeClass: 'bg-[#EEF3F7] text-[#35526B] border-[#B8CBDC]' },
  { value: 'outlined', label: 'Outlined', badgeClass: 'bg-[#F5F1FA] text-[#553C7B] border-[#CFC0E4]' },
  { value: 'ready', label: 'Ready', badgeClass: 'bg-[#EDF3EB] text-[#2F4A2B] border-[#B6C8B0]' },
  { value: 'scheduled', label: 'Scheduled', badgeClass: 'bg-[#FCF5E5] text-[#7D5D1E] border-[#DFC07A]' },
  { value: 'published', label: 'Published', badgeClass: 'bg-[#1F4020] text-white border-[#1F4020]' },
  { value: 'archived', label: 'Archived', badgeClass: 'bg-[#EFEBE3] text-[#6B6256] border-[#D8D0C2]' },
];

export function validateTopicBankInput(input: {
  title: string;
  pillar: BlogCategory;
  audienceProblem: string;
  centralMessage: string;
  articleAngle: string;
  audioAngle: string;
  videoAngle: string;
  reflectionExercise: string;
  relatedTopics: string[];
  priority: TopicPriority;
  developmentStatus: TopicDevelopmentStatus;
}): string | null {
  if (input.title.trim().length < 2) {
    return 'Please enter a topic title (at least 2 characters).';
  }
  if (input.title.trim().length > LIMITS.title) {
    return `Topic title must be ${LIMITS.title} characters or fewer.`;
  }
  if (!VALID_BLOG_CATEGORIES.includes(input.pillar)) {
    return 'Please choose a valid content pillar.';
  }
  if (input.audienceProblem.trim().length > LIMITS.topicProblem) {
    return `Audience problem must be ${LIMITS.topicProblem} characters or fewer.`;
  }
  if (input.centralMessage.trim().length > LIMITS.topicCentralMessage) {
    return `Central message must be ${LIMITS.topicCentralMessage} characters or fewer.`;
  }
  if (input.articleAngle.trim().length > LIMITS.topicAngle) {
    return `Suggested article angle must be ${LIMITS.topicAngle} characters or fewer.`;
  }
  if (input.audioAngle.trim().length > LIMITS.topicAngle) {
    return `Suggested audio angle must be ${LIMITS.topicAngle} characters or fewer.`;
  }
  if (input.videoAngle.trim().length > LIMITS.topicAngle) {
    return `Suggested video angle must be ${LIMITS.topicAngle} characters or fewer.`;
  }
  if (input.reflectionExercise.trim().length > LIMITS.topicExercise) {
    return `Suggested reflection exercise must be ${LIMITS.topicExercise} characters or fewer.`;
  }
  if (input.relatedTopics.length > LIMITS.relatedTopicsCount) {
    return `Please keep related topics to ${LIMITS.relatedTopicsCount} or fewer.`;
  }
  if (!VALID_TOPIC_PRIORITIES.some((p) => p.value === input.priority)) {
    return 'Please choose a valid priority level.';
  }
  if (!VALID_TOPIC_STATUSES.some((s) => s.value === input.developmentStatus)) {
    return 'Please choose a valid development status.';
  }
  return null;
}

export const VALID_HUB_STATUSES: {
  value: ContentHubStatus;
  label: string;
  badgeClass: string;
}[] = [
  { value: 'active', label: 'In production', badgeClass: 'bg-[#EEF3F7] text-[#35526B] border-[#B8CBDC]' },
  { value: 'ready', label: 'Ready to launch', badgeClass: 'bg-[#EDF3EB] text-[#2F4A2B] border-[#B6C8B0]' },
  { value: 'published', label: 'Published', badgeClass: 'bg-[#1F4020] text-white border-[#1F4020]' },
  { value: 'archived', label: 'Archived', badgeClass: 'bg-[#EFEBE3] text-[#6B6256] border-[#D8D0C2]' },
];

export const VALID_DELIVERABLE_TYPES: {
  value: DeliverableType;
  label: string;
  shortLabel: string;
  linkedCollection: LinkedContentCollection;
  supportsMultiple: boolean;
}[] = [
  { value: 'blog_article', label: 'Blog article', shortLabel: 'Blog', linkedCollection: 'articles', supportsMultiple: true },
  { value: 'audio_episode', label: 'Audio episode', shortLabel: 'Audio', linkedCollection: 'audio_episodes', supportsMultiple: true },
  { value: 'main_video', label: 'Main video', shortLabel: 'Main video', linkedCollection: 'videos', supportsMultiple: true },
  { value: 'short_video', label: 'Short videos', shortLabel: 'Short video', linkedCollection: 'videos', supportsMultiple: true },
  { value: 'facebook_post', label: 'Facebook posts', shortLabel: 'Facebook', linkedCollection: '', supportsMultiple: true },
  { value: 'reflection_exercise', label: 'Reflection exercise', shortLabel: 'Exercise', linkedCollection: 'reflection_exercises', supportsMultiple: true },
  { value: 'newsletter', label: 'Newsletter', shortLabel: 'Newsletter', linkedCollection: '', supportsMultiple: true },
  { value: 'downloadable_resource', label: 'Downloadable resource', shortLabel: 'Resource', linkedCollection: 'resources', supportsMultiple: true },
];

export const VALID_DELIVERABLE_STATUSES: {
  value: DeliverableCompletionStatus;
  label: string;
  dotClass: string;
  badgeClass: string;
}[] = [
  { value: 'not_started', label: 'Not started', dotClass: 'bg-[#A69C8E]', badgeClass: 'bg-[#F3EFE8] text-[#554B43] border-[#D5C9B6]' },
  { value: 'in_progress', label: 'In progress', dotClass: 'bg-[#5B7C99]', badgeClass: 'bg-[#EEF3F7] text-[#35526B] border-[#B8CBDC]' },
  { value: 'in_review', label: 'In review', dotClass: 'bg-[#C59B42]', badgeClass: 'bg-[#FCF5E5] text-[#7D5D1E] border-[#DFC07A]' },
  { value: 'ready', label: 'Ready', dotClass: 'bg-[#566B50]', badgeClass: 'bg-[#EDF3EB] text-[#2F4A2B] border-[#B6C8B0]' },
  { value: 'completed', label: 'Completed', dotClass: 'bg-[#1F4020]', badgeClass: 'bg-[#1F4020] text-white border-[#1F4020]' },
];

export const VALID_LINKED_COLLECTIONS: LinkedContentCollection[] = [
  '',
  'articles',
  'audio_episodes',
  'videos',
  'reflection_exercises',
  'journals',
  'resources',
];

export function validateContentHubInput(input: {
  title: string;
  pillar: BlogCategory;
  audienceProblem: string;
  centralMessage: string;
  series: string;
  targetPublishDate: string;
  sourceTopicId: string;
  status: ContentHubStatus;
  notes: string;
}): string | null {
  if (input.title.trim().length < 2) {
    return 'Please enter a main topic title (at least 2 characters).';
  }
  if (input.title.trim().length > LIMITS.title) {
    return `Topic title must be ${LIMITS.title} characters or fewer.`;
  }
  if (!VALID_BLOG_CATEGORIES.includes(input.pillar)) {
    return 'Please choose a valid content pillar.';
  }
  if (input.targetPublishDate.trim() && !isValidIsoDate(input.targetPublishDate)) {
    return 'Target publication date must be YYYY-MM-DD or left blank.';
  }
  if (input.sourceTopicId.trim() && !PATTERNS.id.test(input.sourceTopicId.trim())) {
    return 'Source topic link is invalid.';
  }
  if (input.notes.trim().length > LIMITS.hubNotes) {
    return `Notes must be ${LIMITS.hubNotes} characters or fewer.`;
  }
  if (!VALID_HUB_STATUSES.some((s) => s.value === input.status)) {
    return 'Please choose a valid status.';
  }
  return null;
}

export function validateHubDeliverableInput(input: {
  title: string;
  deliverableType: DeliverableType;
  completionStatus: DeliverableCompletionStatus;
  dueDate: string;
  linkedCollection: LinkedContentCollection;
  linkedRecordId: string;
  externalUrl: string;
  notes: string;
}): string | null {
  if (input.title.trim().length < 2) {
    return 'Please enter a deliverable title (at least 2 characters).';
  }
  if (input.title.trim().length > LIMITS.title) {
    return `Deliverable title must be ${LIMITS.title} characters or fewer.`;
  }
  if (!VALID_DELIVERABLE_TYPES.some((t) => t.value === input.deliverableType)) {
    return 'Please choose a valid deliverable type.';
  }
  if (!VALID_DELIVERABLE_STATUSES.some((s) => s.value === input.completionStatus)) {
    return 'Please choose a valid completion status.';
  }
  if (input.dueDate.trim() && !isValidIsoDate(input.dueDate)) {
    return 'Due date must be YYYY-MM-DD or left blank.';
  }
  if (!VALID_LINKED_COLLECTIONS.includes(input.linkedCollection)) {
    return 'Invalid linked content collection.';
  }
  if (input.linkedRecordId.trim() && !PATTERNS.id.test(input.linkedRecordId.trim())) {
    return 'Invalid linked record ID.';
  }
  if (input.externalUrl.trim() && !PATTERNS.httpsUrl.test(input.externalUrl.trim())) {
    return 'External URL must start with https:// or be left blank.';
  }
  if (input.notes.trim().length > LIMITS.deliverableNotes) {
    return `Notes must be ${LIMITS.deliverableNotes} characters or fewer.`;
  }
  return null;
}

export function sanitizeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  const needsPrefix = /^[=+\-@\t\r]/.test(safe);
  return `"${needsPrefix ? "'" : ''}${safe}"`;
}

export function toSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, LIMITS.slug);
}

export function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function sanitizeHttpsInput(val: string): string {
  const trimmed = val.trim();
  if (!trimmed) return '';
  return PATTERNS.httpsUrl.test(trimmed) ? trimmed.slice(0, LIMITS.url) : '';
}

export function sanitizeImageInput(val: string): string {
  const trimmed = val.trim();
  if (!trimmed) return '';
  return PATTERNS.imageUrl.test(trimmed) ? trimmed.slice(0, LIMITS.url) : '';
}

export function sanitizeYouTubeInput(val: string): string {
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (PATTERNS.youtubeId.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    const idParam = u.searchParams.get('v') || '';
    if (PATTERNS.youtubeId.test(idParam) && idParam.length === 11) return idParam;
    const parts = u.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1] || '';
    if (PATTERNS.youtubeId.test(last) && last.length === 11) return last;
  } catch {
    // ignore malformed URL
  }
  return '';
}

export function validateEnquiryInput(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  consent: boolean;
}): string | null {
  const name = clampString(input.name, LIMITS.name);
  const email = clampString(input.email, LIMITS.email).toLowerCase();
  const subject = clampString(input.subject, LIMITS.subject);
  const message = clampString(input.message, LIMITS.message);
  if (name.length < 2) return 'Please enter your name (at least 2 characters).';
  if (!PATTERNS.email.test(email)) return 'Please enter a valid email address.';
  if (subject.length < 2) return 'Please enter a brief subject.';
  if (message.length < 10) return 'Please share a brief message (at least 10 characters).';
  if (!input.consent) return 'Please agree to our privacy notice before submitting your enquiry.';
  return null;
}

export function validateNewsletterInput(input: {
  name: string;
  email: string;
  consent: boolean;
}): string | null {
  const name = clampString(input.name, LIMITS.name);
  const email = clampString(input.email, LIMITS.email).toLowerCase();
  if (name.length > LIMITS.name) return 'Please keep your name under 120 characters.';
  if (!PATTERNS.email.test(email)) return 'Please enter a valid email address.';
  if (!input.consent) return 'Please tick the consent box to receive quiet reflections by email.';
  return null;
}

export function validateSupportVerification(entry: {
  organisation: string;
  serviceDescription: string;
  telephone: string;
  whatsapp: string;
  email: string;
  website: string;
  verificationSource: string;
  lastVerifiedDate: string;
  nextReviewDate: string;
  publicationStatus: SupportPublicationStatus;
  verified: boolean;
}): string | null {
  if (entry.email.trim() && !PATTERNS.email.test(entry.email.trim())) {
    return 'Please enter a valid email address or leave email blank.';
  }
  if (entry.website.trim() && !PATTERNS.httpsUrl.test(entry.website.trim())) {
    return 'Website must start with https:// or be left blank.';
  }
  if (entry.lastVerifiedDate.trim() && !isValidIsoDate(entry.lastVerifiedDate)) {
    return 'Date last verified must be a valid YYYY-MM-DD date or left blank.';
  }
  if (entry.nextReviewDate.trim() && !isValidIsoDate(entry.nextReviewDate)) {
    return 'Next review date must be a valid YYYY-MM-DD date or left blank.';
  }
  if (
    isValidIsoDate(entry.lastVerifiedDate) &&
    isValidIsoDate(entry.nextReviewDate) &&
    entry.nextReviewDate.trim() < entry.lastVerifiedDate.trim()
  ) {
    return 'Next review date cannot be earlier than the date last verified.';
  }

  const wantsPublished = entry.publicationStatus === 'published';
  if (wantsPublished && !entry.verified) {
    return 'Entries can only be published after ticking the direct verification confirmation.';
  }

  if (entry.verified || wantsPublished) {
    if (entry.organisation.trim().length < 2) {
      return 'Verified entries must include an organisation name.';
    }
    if (entry.serviceDescription.trim().length < 10) {
      return 'Verified entries must include a clear service description (at least 10 characters).';
    }
    if (entry.verificationSource.trim().length < 5) {
      return 'Verified entries must record the source of verification (e.g. official website or direct confirmation).';
    }
    if (!isValidIsoDate(entry.lastVerifiedDate)) {
      return 'Verified entries must include a valid date last verified (YYYY-MM-DD).';
    }
    if (!isValidIsoDate(entry.nextReviewDate)) {
      return 'Verified entries must include a valid next review date (YYYY-MM-DD).';
    }
    if (wantsPublished && entry.nextReviewDate.trim() < getTodayIsoDate()) {
      return 'This entry’s next review date has passed. Update the verification and review dates before publishing, or set status to Needs review.';
    }
    const hasContact =
      entry.telephone.trim().length >= 3 ||
      entry.whatsapp.trim().length >= 5 ||
      entry.email.trim().length >= 5 ||
      entry.website.trim().length >= 10;
    if (!hasContact) {
      return 'Verified entries must include at least one contact method (telephone, WhatsApp, email, or website).';
    }
  }
  return null;
}

export const VALID_STUDIO_CONTENT_TYPES: StudioContentType[] = [
  'outline',
  'article',
  'audio_script',
  'video_script',
  'short_video_script',
  'reflection_exercise',
  'social_pack',
  'newsletter',
  'seo_metadata',
];

export const VALID_STUDIO_STATUSES: StudioWorkflowStatus[] = [
  'planned',
  'outline',
  'draft',
  'editing',
  'under_review',
  'approved',
  'scheduled',
  'published',
  'archived',
];

export function validateStudioItemInput(input: {
  hubId: string;
  topicTitle: string;
  title: string;
  contentType: StudioContentType;
  category: BlogCategory;
  status: StudioWorkflowStatus;
  sections: StudioSection[];
  bodyText: string;
  metadataJson: string;
  scheduledDate: string;
  publishedDate: string;
  qcChecklist: StudioQcChecklist;
  approvedByUid: string;
  isCreate: boolean;
}): string | null {
  if (!PATTERNS.id.test(input.hubId.trim())) {
    return 'Please link this item to a valid Central Topic before saving.';
  }
  if (input.topicTitle.trim().length < 2 || input.topicTitle.trim().length > LIMITS.title) {
    return 'Topic title must be between 2 and 200 characters.';
  }
  if (input.title.trim().length < 2 || input.title.trim().length > LIMITS.title) {
    return 'Item title must be between 2 and 200 characters.';
  }
  if (!VALID_STUDIO_CONTENT_TYPES.includes(input.contentType)) {
    return 'Please select a valid content type.';
  }
  if (!VALID_BLOG_CATEGORIES.includes(input.category)) {
    return 'Please select a valid content category.';
  }
  if (!VALID_STUDIO_STATUSES.includes(input.status)) {
    return 'Please select a valid workflow status.';
  }
  if (
    input.isCreate &&
    !['planned', 'outline', 'draft', 'editing'].includes(input.status)
  ) {
    return 'New Content Studio items must start as Planned, Outline, Draft, or Editing.';
  }
  if (input.sections.length > LIMITS.studioSectionCount) {
    return `Please keep sections to ${LIMITS.studioSectionCount} or fewer.`;
  }
  if (input.bodyText.length > LIMITS.studioBodyText) {
    return `Body text exceeds the ${LIMITS.studioBodyText.toLocaleString()} character limit.`;
  }
  if (input.metadataJson.length > LIMITS.studioMetadataJson) {
    return `Metadata exceeds the ${LIMITS.studioMetadataJson.toLocaleString()} character limit.`;
  }
  if (input.scheduledDate.trim() && !isValidIsoDate(input.scheduledDate)) {
    return 'Scheduled date must be a valid YYYY-MM-DD date or left blank.';
  }
  if (input.publishedDate.trim() && !isValidIsoDate(input.publishedDate)) {
    return 'Published date must be a valid YYYY-MM-DD date or left blank.';
  }
  if (['approved', 'scheduled', 'published'].includes(input.status)) {
    const allChecked = Object.values(input.qcChecklist).every(Boolean);
    if (!allChecked) {
      return 'Complete all 9 Vivina Reflections quality-control checks before approving, scheduling, or publishing.';
    }
    if (!PATTERNS.id.test(input.approvedByUid.trim())) {
      return 'An authorised administrator approval record is required for this status.';
    }
  }
  return null;
}

