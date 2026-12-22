import type {
  AudioSeries,
  BlogCategory,
  ResourceType,
  VideoSeries,
} from '../types';

// Exact patterns & size limits synced with firebase-blueprint.json and firestore.rules
export const PATTERNS = {
  id: /^[a-zA-Z0-9_-]{1,128}$/,
  slug: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  httpsUrl: /^https:\/\/[^\s]+$/,
  imageUrl: /^(|https:\/\/[^\s]+|\/src\/assets\/[^\s]+|\/assets\/[^\s]+)$/,
  youtubeId: /^(|[a-zA-Z0-9_-]{11})$/,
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
  phone: 60,
  operatingHours: 200,
  eligibility: 300,
  lastVerifiedDate: 40,
  notes: 600,
  adminNotes: 300,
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
  telephone: string;
  whatsapp: string;
  email: string;
  website: string;
  lastVerifiedDate: string;
  verified: boolean;
}): string | null {
  if (entry.email.trim() && !PATTERNS.email.test(entry.email.trim())) {
    return 'Please enter a valid email address or leave email blank.';
  }
  if (entry.website.trim() && !PATTERNS.httpsUrl.test(entry.website.trim())) {
    return 'Website must start with https:// or be left blank.';
  }
  if (entry.verified) {
    if (entry.organisation.trim().length < 2) {
      return 'Verified entries must include an organisation name.';
    }
    if (entry.lastVerifiedDate.trim().length < 4) {
      return 'Verified entries must include a verification date (e.g. 2026-12-22).';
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
