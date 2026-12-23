import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type {
  Article,
  AudioEpisode,
  BlogCategory,
  CalendarChannel,
  CalendarItem,
  CalendarStatus,
  ContentStatus,
  JournalItem,
  MediaAsset,
  MediaAssetType,
  ReflectionExercise,
  ResourceItem,
  SiteSettings,
  SupportEntry,
  SupportPublicationStatus,
  TopicBankItem,
  TopicDevelopmentStatus,
  TopicPriority,
  VideoEntry,
} from '../types';
import {
  ARTICLES,
  AUDIO_EPISODES,
  CENTRAL_MESSAGE,
  RESOURCES,
  VIDEO_ENTRIES,
} from '../data/content';
import { db, handleFirestoreError, OperationType } from './config';
import {
  clampString,
  LIMITS,
  sanitizeHttpsInput,
  sanitizeImageInput,
  sanitizeYouTubeInput,
  toSlug,
  VALID_CALENDAR_CHANNELS,
} from './validators';
import { isPubliclyCurrentSupportEntry } from '../utils/supportVerification';

export type PublishStatus = ContentStatus;

export type WorkflowCollection =
  | 'articles'
  | 'audio_episodes'
  | 'videos'
  | 'journals'
  | 'reflection_exercises'
  | 'resources';

export interface StoredArticle extends Article {
  status: ContentStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  authorUid: string;
}

export interface StoredAudioEpisode extends AudioEpisode {
  status: ContentStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  authorUid: string;
}

export interface StoredVideoEntry extends VideoEntry {
  status: ContentStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  authorUid: string;
}

export interface StoredJournal extends JournalItem {
  status: ContentStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  authorUid: string;
}

export interface StoredReflectionExercise extends ReflectionExercise {
  status: ContentStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  authorUid: string;
}

export interface StoredResourceItem extends ResourceItem {
  status: ContentStatus;
  reviewNotes?: string;
  reviewedByUid?: string;
  authorUid: string;
}

export interface StoredMediaAsset extends MediaAsset {
  status: 'draft' | 'published' | 'archived';
  authorUid: string;
}

export interface StoredSiteSettings extends SiteSettings {
  updatedByUid: string;
}

export interface StoredSupportEntry extends SupportEntry {
  updatedByUid: string;
}

export interface ContactEnquiryRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  consent: boolean;
  status: 'new' | 'reviewed' | 'archived';
  createdAt?: Timestamp | null;
}

export interface NewsletterRecord {
  id: string;
  name: string;
  email: string;
  consent: boolean;
  source: string;
  status: 'subscribed' | 'unsubscribed';
  createdAt?: Timestamp | null;
}

export interface AdminMemberRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'owner' | 'admin';
  notes: string;
  addedByUid: string;
}

export interface StoredCalendarItem extends CalendarItem {
  authorUid: string;
}

export interface StoredTopicBankItem extends TopicBankItem {
  authorUid: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteTitle: 'Vivina Reflections',
  tagline: 'Your Story Unfolds',
  centralMessage: CENTRAL_MESSAGE,
  contactEmail: '',
  announcementEnabled: false,
  announcementText: '',
  emergencyBannerHeading: 'Immediate safety & emergency guidance',
  emergencyBannerNote:
    'Vivina Reflections is a reflective reading platform, not an emergency service, crisis hotline, or clinical counselling provider. If you are in immediate danger, please contact your local emergency services, visit the nearest hospital, or reach out to a trusted person.',
  seoDescription:
    'A quiet place where people learn to understand themselves, heal gently, and navigate life with wisdom.',
  instagramUrl: '',
  youtubeUrl: '',
  podcastUrl: '',
};

export interface PublicSiteContent {
  articles: Article[];
  audioEpisodes: AudioEpisode[];
  videos: VideoEntry[];
  journals: JournalItem[];
  reflectionExercises: ReflectionExercise[];
  resources: ResourceItem[];
  verifiedSupport: SupportEntry[];
  siteSettings: SiteSettings | null;
  loadedFromFirestore: boolean;
}

function mapTollFreeFromDb(val: unknown): boolean | null {
  if (val === 'yes') return true;
  if (val === 'no') return false;
  return null;
}

function mapTollFreeToDb(val: boolean | null): 'yes' | 'no' | 'unknown' {
  if (val === true) return 'yes';
  if (val === false) return 'no';
  return 'unknown';
}

function mapContentStatusFromDb(val: unknown): ContentStatus {
  if (val === 'published' || val === 'in_review' || val === 'archived' || val === 'draft') {
    return val;
  }
  return 'draft';
}

function mapMediaTypeFromDb(val: unknown): MediaAssetType {
  if (val === 'audio' || val === 'document' || val === 'image') return val;
  return 'image';
}

function mapMediaStatusFromDb(val: unknown): StoredMediaAsset['status'] {
  if (val === 'published' || val === 'archived' || val === 'draft') return val;
  return 'draft';
}

function docToArticle(id: string, data: Record<string, unknown>): StoredArticle {
  return {
    id,
    slug: String(data.slug || id),
    title: String(data.title || ''),
    category: data.category as Article['category'],
    excerpt: String(data.excerpt || ''),
    body: Array.isArray(data.body) ? data.body.map(String) : [],
    pullQuote: typeof data.pullQuote === 'string' && data.pullQuote ? data.pullQuote : undefined,
    readingTimeMinutes: Number(data.readingTimeMinutes) || 4,
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    featured: Boolean(data.featured),
    pathwayIds: Array.isArray(data.pathwayIds) ? data.pathwayIds.map(String) : [],
    publishedLabel: String(data.publishedLabel || 'Published'),
    isSample: Boolean(data.isSample),
    status: mapContentStatusFromDb(data.status),
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : '',
    reviewedByUid: typeof data.reviewedByUid === 'string' ? data.reviewedByUid : '',
    authorUid: String(data.authorUid || ''),
  };
}

function docToAudio(id: string, data: Record<string, unknown>): StoredAudioEpisode {
  return {
    id,
    title: String(data.title || ''),
    series: data.series as AudioEpisode['series'],
    category:
      typeof data.category === 'string' && data.category
        ? (data.category as AudioEpisode['category'])
        : undefined,
    episodeNumber: String(data.episodeNumber || ''),
    description: String(data.description || ''),
    transcriptSummary: String(data.transcriptSummary || ''),
    transcript: typeof data.transcript === 'string' && data.transcript ? data.transcript : undefined,
    exercisePrompt:
      typeof data.exercisePrompt === 'string' && data.exercisePrompt
        ? data.exercisePrompt
        : undefined,
    relatedArticleIds: Array.isArray(data.relatedArticleIds)
      ? data.relatedArticleIds.map(String).slice(0, LIMITS.relatedArticleCount)
      : [],
    durationSeconds: Number(data.durationSeconds) || 0,
    durationLabel: String(data.durationLabel || '00:00'),
    audioUrl: typeof data.audioUrl === 'string' && data.audioUrl ? data.audioUrl : undefined,
    featured: Boolean(data.featured),
    pathwayIds: Array.isArray(data.pathwayIds) ? data.pathwayIds.map(String) : [],
    isSample: Boolean(data.isSample),
    status: mapContentStatusFromDb(data.status),
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : '',
    reviewedByUid: typeof data.reviewedByUid === 'string' ? data.reviewedByUid : '',
    authorUid: String(data.authorUid || ''),
  };
}

function docToVideo(id: string, data: Record<string, unknown>): StoredVideoEntry {
  return {
    id,
    title: String(data.title || ''),
    series: data.series as VideoEntry['series'],
    category:
      typeof data.category === 'string' && data.category
        ? (data.category as VideoEntry['category'])
        : undefined,
    description: String(data.description || ''),
    videoDescription:
      typeof data.videoDescription === 'string' && data.videoDescription
        ? data.videoDescription
        : undefined,
    transcript: typeof data.transcript === 'string' && data.transcript ? data.transcript : undefined,
    relatedArticleIds: Array.isArray(data.relatedArticleIds)
      ? data.relatedArticleIds.map(String).slice(0, LIMITS.relatedArticleCount)
      : [],
    youtubeId: typeof data.youtubeId === 'string' && data.youtubeId ? data.youtubeId : undefined,
    durationLabel: String(data.durationLabel || '00:00'),
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    featured: Boolean(data.featured),
    pathwayIds: Array.isArray(data.pathwayIds) ? data.pathwayIds.map(String) : [],
    isSample: Boolean(data.isSample),
    status: mapContentStatusFromDb(data.status),
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : '',
    reviewedByUid: typeof data.reviewedByUid === 'string' ? data.reviewedByUid : '',
    authorUid: String(data.authorUid || ''),
  };
}

function docToJournal(id: string, data: Record<string, unknown>): StoredJournal {
  const tier =
    data.tier === 'free' ||
    data.tier === 'upcoming_paid' ||
    data.tier === 'free_exercise' ||
    data.tier === 'free_audio'
      ? data.tier
      : 'free';
  return {
    id,
    title: String(data.title || ''),
    subtitle: String(data.subtitle || ''),
    description: String(data.description || ''),
    tier,
    availabilityLabel: String(data.availabilityLabel || ''),
    formatLabel: String(data.formatLabel || ''),
    imageUrl: typeof data.imageUrl === 'string' && data.imageUrl ? data.imageUrl : undefined,
    downloadUrl:
      typeof data.downloadUrl === 'string' && data.downloadUrl ? data.downloadUrl : undefined,
    prompts: Array.isArray(data.prompts) ? data.prompts.map(String).slice(0, LIMITS.promptCount) : [],
    featured: Boolean(data.featured),
    status: mapContentStatusFromDb(data.status),
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : '',
    reviewedByUid: typeof data.reviewedByUid === 'string' ? data.reviewedByUid : '',
    authorUid: String(data.authorUid || ''),
  };
}

function docToExercise(id: string, data: Record<string, unknown>): StoredReflectionExercise {
  return {
    id,
    title: String(data.title || ''),
    category:
      typeof data.category === 'string' && data.category
        ? (data.category as ReflectionExercise['category'])
        : undefined,
    prompt: String(data.prompt || ''),
    guidance: String(data.guidance || ''),
    estimatedMinutes: Math.max(1, Math.min(60, Number(data.estimatedMinutes) || 10)),
    pathwayIds: Array.isArray(data.pathwayIds) ? data.pathwayIds.map(String) : [],
    status: mapContentStatusFromDb(data.status),
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : '',
    reviewedByUid: typeof data.reviewedByUid === 'string' ? data.reviewedByUid : '',
    authorUid: String(data.authorUid || ''),
  };
}

function docToMediaAsset(id: string, data: Record<string, unknown>): StoredMediaAsset {
  return {
    id,
    title: String(data.title || ''),
    assetType: mapMediaTypeFromDb(data.assetType),
    url: String(data.url || ''),
    storagePath: typeof data.storagePath === 'string' ? data.storagePath : '',
    altText: String(data.altText || ''),
    caption: String(data.caption || ''),
    mimeType: String(data.mimeType || ''),
    sizeBytes: Math.max(0, Number(data.sizeBytes) || 0),
    status: mapMediaStatusFromDb(data.status),
    authorUid: String(data.authorUid || ''),
  };
}

function docToSiteSettings(data: Record<string, unknown>): StoredSiteSettings {
  return {
    siteTitle: String(data.siteTitle || DEFAULT_SITE_SETTINGS.siteTitle),
    tagline: String(data.tagline || DEFAULT_SITE_SETTINGS.tagline),
    centralMessage: String(data.centralMessage || DEFAULT_SITE_SETTINGS.centralMessage),
    contactEmail: String(data.contactEmail || ''),
    announcementEnabled: Boolean(data.announcementEnabled),
    announcementText: String(data.announcementText || ''),
    emergencyBannerHeading: String(
      data.emergencyBannerHeading || DEFAULT_SITE_SETTINGS.emergencyBannerHeading
    ),
    emergencyBannerNote: String(
      data.emergencyBannerNote || DEFAULT_SITE_SETTINGS.emergencyBannerNote
    ),
    seoDescription: String(data.seoDescription || DEFAULT_SITE_SETTINGS.seoDescription),
    instagramUrl: String(data.instagramUrl || ''),
    youtubeUrl: String(data.youtubeUrl || ''),
    podcastUrl: String(data.podcastUrl || ''),
    updatedByUid: String(data.updatedByUid || ''),
  };
}

function docToResource(id: string, data: Record<string, unknown>): StoredResourceItem {
  return {
    id,
    title: String(data.title || ''),
    type: data.type as ResourceItem['type'],
    description: String(data.description || ''),
    availabilityLabel: String(data.availabilityLabel || ''),
    isFree: Boolean(data.isFree),
    pathwayIds: Array.isArray(data.pathwayIds) ? data.pathwayIds.map(String) : [],
    externalUrl: typeof data.externalUrl === 'string' && data.externalUrl ? data.externalUrl : undefined,
    pendingVerification: Boolean(data.pendingVerification),
    status: mapContentStatusFromDb(data.status),
    reviewNotes: typeof data.reviewNotes === 'string' ? data.reviewNotes : '',
    reviewedByUid: typeof data.reviewedByUid === 'string' ? data.reviewedByUid : '',
    authorUid: String(data.authorUid || ''),
  };
}

function mapSupportStatusFromDb(val: unknown): SupportPublicationStatus {
  if (val === 'published' || val === 'needs_review' || val === 'archived' || val === 'draft') {
    return val;
  }
  return 'draft';
}

function docToSupport(id: string, data: Record<string, unknown>): StoredSupportEntry {
  return {
    id,
    organisation: String(data.organisation || ''),
    country: String(data.country || 'Kenya'),
    category: String(data.category || ''),
    serviceDescription: String(data.serviceDescription || ''),
    telephone: String(data.telephone || ''),
    whatsapp: String(data.whatsapp || ''),
    email: String(data.email || ''),
    website: String(data.website || ''),
    operatingHours: String(data.operatingHours || ''),
    eligibility: String(data.eligibility || ''),
    languages: String(data.languages || ''),
    cost: String(data.cost || ''),
    tollFree: mapTollFreeFromDb(data.tollFree),
    verificationSource: String(data.verificationSource || ''),
    lastVerifiedDate: String(data.lastVerifiedDate || ''),
    nextReviewDate: String(data.nextReviewDate || ''),
    publicationStatus: mapSupportStatusFromDb(data.publicationStatus),
    verified: data.verified === true,
    notes: String(data.notes || ''),
    updatedByUid: String(data.updatedByUid || ''),
  };
}

// -----------------------------------------------------------------------------
// Public one-time reads (bounded with limit(); zero unverified support leakage)
// -----------------------------------------------------------------------------
export async function fetchPublicContent(): Promise<PublicSiteContent> {
  const [articlesSnap, audioSnap, videoSnap, journalsSnap, exSnap, resSnap, supportSnap, settingsSnap] =
    await Promise.all([
      getDocs(query(collection(db, 'articles'), where('status', '==', 'published'), limit(50))).catch(
        () => null
      ),
      getDocs(
        query(collection(db, 'audio_episodes'), where('status', '==', 'published'), limit(50))
      ).catch(() => null),
      getDocs(query(collection(db, 'videos'), where('status', '==', 'published'), limit(50))).catch(
        () => null
      ),
      getDocs(query(collection(db, 'journals'), where('status', '==', 'published'), limit(50))).catch(
        () => null
      ),
      getDocs(
        query(collection(db, 'reflection_exercises'), where('status', '==', 'published'), limit(50))
      ).catch(() => null),
      getDocs(query(collection(db, 'resources'), where('status', '==', 'published'), limit(50))).catch(
        () => null
      ),
      getDocs(
        query(
          collection(db, 'support_directory'),
          where('verified', '==', true),
          where('publicationStatus', '==', 'published'),
          limit(100)
        )
      ).catch(() => null),
      getDoc(doc(db, 'site_settings', 'general')).catch(() => null),
    ]);

  const articles = articlesSnap
    ? articlesSnap.docs.map((d) => docToArticle(d.id, d.data() as Record<string, unknown>))
    : [];
  const audioEpisodes = audioSnap
    ? audioSnap.docs.map((d) => docToAudio(d.id, d.data() as Record<string, unknown>))
    : [];
  const videos = videoSnap
    ? videoSnap.docs.map((d) => docToVideo(d.id, d.data() as Record<string, unknown>))
    : [];
  const journals = journalsSnap
    ? journalsSnap.docs.map((d) => docToJournal(d.id, d.data() as Record<string, unknown>))
    : [];
  const reflectionExercises = exSnap
    ? exSnap.docs.map((d) => docToExercise(d.id, d.data() as Record<string, unknown>))
    : [];
  const resources = resSnap
    ? resSnap.docs.map((d) => docToResource(d.id, d.data() as Record<string, unknown>))
    : [];
  // NEVER fall back to fake/sample support listings, and NEVER expose expired records publicly.
  const verifiedSupport = supportSnap
    ? supportSnap.docs
        .map((d) => docToSupport(d.id, d.data() as Record<string, unknown>))
        .filter((entry) => isPubliclyCurrentSupportEntry(entry))
    : [];
  const siteSettings =
    settingsSnap && settingsSnap.exists()
      ? docToSiteSettings(settingsSnap.data() as Record<string, unknown>)
      : null;

  return {
    articles,
    audioEpisodes,
    videos,
    journals,
    reflectionExercises,
    resources,
    verifiedSupport,
    siteSettings,
    loadedFromFirestore: Boolean(
      articlesSnap || audioSnap || videoSnap || journalsSnap || exSnap || resSnap || supportSnap
    ),
  };
}

// -----------------------------------------------------------------------------
// Public write-only submissions (pre-validated on Express + persisted to Firestore)
// -----------------------------------------------------------------------------
export async function submitEnquiry(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
  consent: boolean;
  website: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  const response = await fetch('/api/enquiries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await response.json()) as { ok?: boolean; message?: string; error?: string; honeypot?: boolean };
  if (!response.ok) {
    return { ok: false, error: data.error || 'Could not send your enquiry right now.' };
  }
  // Silently discard honeypot bot submissions
  if (payload.website.trim().length > 0) {
    return { ok: true, message: 'Thank you — your message has been received.' };
  }

  try {
    await addDoc(collection(db, 'enquiries'), {
      name: clampString(payload.name, LIMITS.name),
      email: clampString(payload.email, LIMITS.email).toLowerCase(),
      subject: clampString(payload.subject, LIMITS.subject),
      message: clampString(payload.message, LIMITS.message),
      consent: true,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      message:
        'Thank you — your enquiry has been saved securely for administrator review. It is never publicly visible.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'enquiries');
  }
}

export async function submitNewsletterSignup(payload: {
  name: string;
  email: string;
  consent: boolean;
  website: string;
  source: string;
}): Promise<{ ok: boolean; message?: string; error?: string }> {
  const response = await fetch('/api/newsletter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await response.json()) as { ok?: boolean; message?: string; error?: string };
  if (!response.ok) {
    return { ok: false, error: data.error || 'Could not complete your sign-up right now.' };
  }
  if (payload.website.trim().length > 0) {
    return {
      ok: true,
      message: 'Thank you — your subscription request has been received.',
    };
  }

  try {
    await addDoc(collection(db, 'newsletter_subscribers'), {
      name: clampString(payload.name, LIMITS.name),
      email: clampString(payload.email, LIMITS.email).toLowerCase(),
      consent: true,
      source: clampString(payload.source || 'website', LIMITS.source),
      status: 'subscribed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      message:
        'Thank you — you have been added to our private letter list. You may unsubscribe at any time.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'newsletter_subscribers');
  }
}

// -----------------------------------------------------------------------------
// Admin Queries & Counts
// -----------------------------------------------------------------------------
export interface AdminDashboardCounts {
  articles: number;
  audio: number;
  videos: number;
  journals: number;
  exercises: number;
  resources: number;
  media: number;
  support: number;
  enquiries: number;
  subscribers: number;
  calendar: number;
  topicBank: number;
  admins: number;
}

export async function verifyAdminSessionWithServer(
  idToken: string
): Promise<{ ok: boolean; email?: string; verifiedAt?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    const data = (await res.json()) as {
      ok?: boolean;
      email?: string;
      verifiedAt?: string;
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Server verification rejected.' };
    }
    return { ok: true, email: data.email, verifiedAt: data.verifiedAt };
  } catch {
    return { ok: false, error: 'Could not reach server verification endpoint.' };
  }
}

export async function fetchAdminCounts(): Promise<AdminDashboardCounts> {
  const [
    articles,
    audio,
    videos,
    journals,
    exercises,
    resources,
    media,
    support,
    enquiries,
    subscribers,
    calendar,
    topicBank,
    admins,
  ] = await Promise.all([
    getCountFromServer(collection(db, 'articles')),
    getCountFromServer(collection(db, 'audio_episodes')),
    getCountFromServer(collection(db, 'videos')),
    getCountFromServer(collection(db, 'journals')),
    getCountFromServer(collection(db, 'reflection_exercises')),
    getCountFromServer(collection(db, 'resources')),
    getCountFromServer(collection(db, 'media_assets')),
    getCountFromServer(collection(db, 'support_directory')),
    getCountFromServer(collection(db, 'enquiries')),
    getCountFromServer(collection(db, 'newsletter_subscribers')),
    getCountFromServer(collection(db, 'editorial_calendar')),
    getCountFromServer(collection(db, 'topic_bank')),
    getCountFromServer(collection(db, 'admins')),
  ]);

  return {
    articles: articles.data().count,
    audio: audio.data().count,
    videos: videos.data().count,
    journals: journals.data().count,
    exercises: exercises.data().count,
    resources: resources.data().count,
    media: media.data().count,
    support: support.data().count,
    enquiries: enquiries.data().count,
    subscribers: subscribers.data().count,
    calendar: calendar.data().count,
    topicBank: topicBank.data().count,
    admins: admins.data().count,
  };
}

export async function listAdminArticles(): Promise<StoredArticle[]> {
  try {
    const snap = await getDocs(query(collection(db, 'articles'), limit(100)));
    return snap.docs.map((d) => docToArticle(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'articles');
  }
}

export async function listAdminAudio(): Promise<StoredAudioEpisode[]> {
  try {
    const snap = await getDocs(query(collection(db, 'audio_episodes'), limit(100)));
    return snap.docs.map((d) => docToAudio(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'audio_episodes');
  }
}

export async function listAdminVideos(): Promise<StoredVideoEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'videos'), limit(100)));
    return snap.docs.map((d) => docToVideo(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'videos');
  }
}

export async function listAdminJournals(): Promise<StoredJournal[]> {
  try {
    const snap = await getDocs(query(collection(db, 'journals'), limit(100)));
    return snap.docs.map((d) => docToJournal(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'journals');
  }
}

export async function listAdminExercises(): Promise<StoredReflectionExercise[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reflection_exercises'), limit(100)));
    return snap.docs.map((d) => docToExercise(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reflection_exercises');
  }
}

export async function listAdminMediaAssets(): Promise<StoredMediaAsset[]> {
  try {
    const snap = await getDocs(query(collection(db, 'media_assets'), limit(100)));
    return snap.docs.map((d) => docToMediaAsset(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'media_assets');
  }
}

export async function fetchSiteSettings(): Promise<StoredSiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', 'general'));
    if (snap.exists()) {
      return docToSiteSettings(snap.data() as Record<string, unknown>);
    }
    return { ...DEFAULT_SITE_SETTINGS, updatedByUid: '' };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'site_settings/general');
  }
}

export async function listAdminResources(): Promise<StoredResourceItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'resources'), limit(100)));
    return snap.docs.map((d) => docToResource(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'resources');
  }
}

export async function listAdminSupport(): Promise<StoredSupportEntry[]> {
  try {
    const snap = await getDocs(query(collection(db, 'support_directory'), limit(100)));
    return snap.docs.map((d) => docToSupport(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'support_directory');
  }
}

export async function listAdminEnquiries(): Promise<ContactEnquiryRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'enquiries'), limit(100)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        subject: String(data.subject || ''),
        message: String(data.message || ''),
        consent: Boolean(data.consent),
        status:
          data.status === 'reviewed' || data.status === 'archived' ? data.status : 'new',
        createdAt: (data.createdAt as Timestamp | null | undefined) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'enquiries');
  }
}

export async function listAdminSubscribers(): Promise<NewsletterRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'newsletter_subscribers'), limit(200)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        name: String(data.name || ''),
        email: String(data.email || ''),
        consent: Boolean(data.consent),
        source: String(data.source || 'website'),
        status: data.status === 'unsubscribed' ? 'unsubscribed' : 'subscribed',
        createdAt: (data.createdAt as Timestamp | null | undefined) ?? null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'newsletter_subscribers');
  }
}

export async function listAdmins(): Promise<AdminMemberRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'admins'), limit(50)));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        uid: d.id,
        email: String(data.email || ''),
        displayName: String(data.displayName || ''),
        role: data.role === 'owner' ? 'owner' : 'admin',
        notes: String(data.notes || ''),
        addedByUid: String(data.addedByUid || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }
}

// -----------------------------------------------------------------------------
// Admin Mutations
// -----------------------------------------------------------------------------
export async function saveArticle(
  adminUid: string,
  draft: Omit<StoredArticle, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'articles';
  const cleanBody = draft.body
    .map((p) => clampString(p, LIMITS.paragraph))
    .filter(Boolean)
    .slice(0, LIMITS.bodyCount);
  const payload = {
    slug: toSlug(draft.slug || draft.title) || 'reflection',
    title: clampString(draft.title, LIMITS.title),
    category: draft.category,
    excerpt: clampString(draft.excerpt, LIMITS.excerpt),
    body: cleanBody.length > 0 ? cleanBody : ['Draft reflection text.'],
    pullQuote: clampString(draft.pullQuote || '', LIMITS.pullQuote),
    readingTimeMinutes: Math.max(1, Math.min(120, Math.round(draft.readingTimeMinutes || 4))),
    imageUrl: sanitizeImageInput(draft.imageUrl || ''),
    featured: Boolean(draft.featured),
    pathwayIds: draft.pathwayIds.slice(0, LIMITS.pathwayCount),
    publishedLabel: clampString(draft.publishedLabel || 'Published', LIMITS.publishedLabel),
    isSample: Boolean(draft.isSample),
    status: draft.status,
    reviewNotes: clampString(draft.reviewNotes || '', LIMITS.reviewNotes),
    reviewedByUid: draft.reviewedByUid || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteArticle(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `articles/${id}`);
  }
}

export async function saveAudioEpisode(
  adminUid: string,
  draft: Omit<StoredAudioEpisode, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'audio_episodes';
  const payload = {
    title: clampString(draft.title, LIMITS.title),
    series: draft.series,
    category: draft.category || '',
    episodeNumber: clampString(draft.episodeNumber, LIMITS.episodeNumber),
    description: clampString(draft.description, LIMITS.description),
    transcriptSummary: clampString(draft.transcriptSummary, LIMITS.transcriptSummary),
    transcript: clampString(draft.transcript || '', LIMITS.transcript),
    exercisePrompt: clampString(draft.exercisePrompt || '', LIMITS.exercisePrompt),
    relatedArticleIds: (draft.relatedArticleIds || []).slice(0, LIMITS.relatedArticleCount),
    durationSeconds: Math.max(0, Math.min(14400, Math.round(draft.durationSeconds || 0))),
    durationLabel: clampString(draft.durationLabel || '00:00', LIMITS.durationLabel),
    audioUrl: sanitizeHttpsInput(draft.audioUrl || ''),
    featured: Boolean(draft.featured),
    pathwayIds: draft.pathwayIds.slice(0, LIMITS.pathwayCount),
    isSample: Boolean(draft.isSample),
    status: draft.status,
    reviewNotes: clampString(draft.reviewNotes || '', LIMITS.reviewNotes),
    reviewedByUid: draft.reviewedByUid || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAudioEpisode(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'audio_episodes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `audio_episodes/${id}`);
  }
}

export async function saveVideoEntry(
  adminUid: string,
  draft: Omit<StoredVideoEntry, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'videos';
  const payload = {
    title: clampString(draft.title, LIMITS.title),
    series: draft.series,
    category: draft.category || '',
    description: clampString(draft.description, LIMITS.description),
    videoDescription: clampString(draft.videoDescription || '', LIMITS.videoDescription),
    transcript: clampString(draft.transcript || '', LIMITS.transcript),
    relatedArticleIds: (draft.relatedArticleIds || []).slice(0, LIMITS.relatedArticleCount),
    youtubeId: sanitizeYouTubeInput(draft.youtubeId || ''),
    durationLabel: clampString(draft.durationLabel || '00:00', LIMITS.durationLabel),
    imageUrl: sanitizeImageInput(draft.imageUrl || ''),
    featured: Boolean(draft.featured),
    pathwayIds: draft.pathwayIds.slice(0, LIMITS.pathwayCount),
    isSample: Boolean(draft.isSample),
    status: draft.status,
    reviewNotes: clampString(draft.reviewNotes || '', LIMITS.reviewNotes),
    reviewedByUid: draft.reviewedByUid || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteVideoEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'videos', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `videos/${id}`);
  }
}

export async function saveResourceItem(
  adminUid: string,
  draft: Omit<StoredResourceItem, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'resources';
  const payload = {
    title: clampString(draft.title, LIMITS.title),
    type: draft.type,
    description: clampString(draft.description, LIMITS.description),
    availabilityLabel: clampString(draft.availabilityLabel, LIMITS.availabilityLabel),
    isFree: Boolean(draft.isFree),
    pathwayIds: draft.pathwayIds.slice(0, LIMITS.pathwayCount),
    externalUrl: sanitizeHttpsInput(draft.externalUrl || ''),
    pendingVerification: Boolean(draft.pendingVerification),
    status: draft.status,
    reviewNotes: clampString(draft.reviewNotes || '', LIMITS.reviewNotes),
    reviewedByUid: draft.reviewedByUid || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function transitionContentStatus(
  collectionName: WorkflowCollection,
  id: string,
  adminUid: string,
  status: ContentStatus,
  reviewNotes?: string
): Promise<void> {
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (reviewNotes !== undefined) {
    payload.reviewNotes = clampString(reviewNotes, LIMITS.reviewNotes);
  }
  if (status === 'published' || reviewNotes !== undefined) {
    payload.reviewedByUid = adminUid;
  }
  try {
    await updateDoc(doc(db, collectionName, id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${collectionName}/${id}`);
  }
}

export async function saveJournal(
  adminUid: string,
  draft: Omit<StoredJournal, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'journals';
  const cleanPrompts = (draft.prompts || [])
    .map((p) => clampString(p, LIMITS.promptItem))
    .filter(Boolean)
    .slice(0, LIMITS.promptCount);
  const payload = {
    title: clampString(draft.title, LIMITS.title),
    subtitle: clampString(draft.subtitle, LIMITS.subtitle),
    description: clampString(draft.description, LIMITS.description),
    tier: draft.tier,
    availabilityLabel: clampString(draft.availabilityLabel, LIMITS.availabilityLabel),
    formatLabel: clampString(draft.formatLabel, LIMITS.formatLabel),
    imageUrl: sanitizeImageInput(draft.imageUrl || ''),
    downloadUrl: sanitizeHttpsInput(draft.downloadUrl || ''),
    prompts: cleanPrompts,
    featured: Boolean(draft.featured),
    status: draft.status,
    reviewNotes: clampString(draft.reviewNotes || '', LIMITS.reviewNotes),
    reviewedByUid: draft.reviewedByUid || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteJournal(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'journals', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `journals/${id}`);
  }
}

export async function saveReflectionExercise(
  adminUid: string,
  draft: Omit<StoredReflectionExercise, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'reflection_exercises';
  const payload = {
    title: clampString(draft.title, LIMITS.title),
    category: draft.category || '',
    prompt: clampString(draft.prompt, LIMITS.exercisePromptText),
    guidance: clampString(draft.guidance, LIMITS.exerciseGuidance),
    estimatedMinutes: Math.max(1, Math.min(60, Math.round(draft.estimatedMinutes || 10))),
    pathwayIds: draft.pathwayIds.slice(0, LIMITS.pathwayCount),
    status: draft.status,
    reviewNotes: clampString(draft.reviewNotes || '', LIMITS.reviewNotes),
    reviewedByUid: draft.reviewedByUid || '',
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteReflectionExercise(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'reflection_exercises', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `reflection_exercises/${id}`);
  }
}

export async function saveMediaAsset(
  adminUid: string,
  draft: Omit<StoredMediaAsset, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'media_assets';
  const payload = {
    title: clampString(draft.title, LIMITS.title),
    assetType: draft.assetType,
    url: sanitizeImageInput(draft.url) || sanitizeHttpsInput(draft.url),
    storagePath: clampString(draft.storagePath || '', LIMITS.storagePath),
    altText: clampString(draft.altText, LIMITS.altText),
    caption: clampString(draft.caption, LIMITS.caption),
    mimeType: clampString(draft.mimeType, LIMITS.mimeType),
    sizeBytes: Math.max(0, Math.min(104_857_600, Math.round(draft.sizeBytes || 0))),
    status: draft.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media_assets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `media_assets/${id}`);
  }
}

export async function saveSiteSettings(adminUid: string, settings: SiteSettings): Promise<void> {
  const path = 'site_settings/general';
  try {
    await setDoc(doc(db, 'site_settings', 'general'), {
      siteTitle: clampString(settings.siteTitle, LIMITS.siteTitle),
      tagline: clampString(settings.tagline, LIMITS.tagline),
      centralMessage: clampString(settings.centralMessage, LIMITS.centralMessage),
      contactEmail: clampString(settings.contactEmail, LIMITS.email).toLowerCase(),
      announcementEnabled: Boolean(settings.announcementEnabled),
      announcementText: clampString(settings.announcementText, LIMITS.announcementText),
      emergencyBannerHeading: clampString(
        settings.emergencyBannerHeading,
        LIMITS.emergencyBannerHeading
      ),
      emergencyBannerNote: clampString(settings.emergencyBannerNote, LIMITS.emergencyBannerNote),
      seoDescription: clampString(settings.seoDescription, LIMITS.seoDescription),
      instagramUrl: sanitizeHttpsInput(settings.instagramUrl),
      youtubeUrl: sanitizeHttpsInput(settings.youtubeUrl),
      podcastUrl: sanitizeHttpsInput(settings.podcastUrl),
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteResourceItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'resources', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `resources/${id}`);
  }
}

export async function saveSupportEntry(
  adminUid: string,
  draft: Omit<StoredSupportEntry, 'id' | 'updatedByUid'> & { id?: string }
): Promise<string> {
  const path = 'support_directory';
  const payload = {
    organisation: clampString(draft.organisation, LIMITS.organisation),
    country: clampString(draft.country || 'Kenya', LIMITS.country),
    category: draft.category,
    serviceDescription: clampString(draft.serviceDescription, LIMITS.serviceDescription),
    telephone: clampString(draft.telephone, LIMITS.phone),
    whatsapp: clampString(draft.whatsapp, LIMITS.phone),
    email: clampString(draft.email, LIMITS.email).toLowerCase(),
    website: sanitizeHttpsInput(draft.website),
    operatingHours: clampString(draft.operatingHours, LIMITS.operatingHours),
    eligibility: clampString(draft.eligibility, LIMITS.eligibility),
    languages: clampString(draft.languages, LIMITS.languages),
    cost: clampString(draft.cost, LIMITS.cost),
    tollFree: mapTollFreeToDb(draft.tollFree),
    verificationSource: clampString(draft.verificationSource, LIMITS.verificationSource),
    lastVerifiedDate: clampString(draft.lastVerifiedDate, LIMITS.lastVerifiedDate),
    nextReviewDate: clampString(draft.nextReviewDate, LIMITS.nextReviewDate),
    publicationStatus: draft.publicationStatus,
    verified: Boolean(draft.verified),
    notes: clampString(draft.notes, LIMITS.notes),
    updatedByUid: adminUid,
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function flagSupportEntryForReview(
  adminUid: string,
  entry: StoredSupportEntry
): Promise<void> {
  await saveSupportEntry(adminUid, {
    ...entry,
    publicationStatus: 'needs_review',
  });
}

export async function deleteSupportEntry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'support_directory', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `support_directory/${id}`);
  }
}

export async function updateEnquiryStatus(
  id: string,
  status: ContactEnquiryRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'enquiries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `enquiries/${id}`);
  }
}

export async function deleteEnquiry(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'enquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `enquiries/${id}`);
  }
}

export async function updateSubscriberStatus(
  id: string,
  status: NewsletterRecord['status']
): Promise<void> {
  try {
    await updateDoc(doc(db, 'newsletter_subscribers', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `newsletter_subscribers/${id}`);
  }
}

export async function deleteSubscriber(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'newsletter_subscribers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `newsletter_subscribers/${id}`);
  }
}

export async function addAdminMember(
  ownerUid: string,
  member: { uid: string; email: string; displayName: string; notes: string }
): Promise<void> {
  const uid = member.uid.trim();
  try {
    await setDoc(doc(db, 'admins', uid), {
      email: clampString(member.email, LIMITS.email).toLowerCase(),
      displayName: clampString(member.displayName, LIMITS.name),
      role: 'admin',
      notes: clampString(member.notes, LIMITS.adminNotes),
      addedByUid: ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${uid}`);
  }
}

export async function removeAdminMember(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${uid}`);
  }
}

function docToCalendarItem(id: string, data: Record<string, unknown>): StoredCalendarItem {
  const rawChannels = Array.isArray(data.channels)
    ? data.channels.filter(
        (ch): ch is CalendarChannel =>
          typeof ch === 'string' && VALID_CALENDAR_CHANNELS.includes(ch as CalendarChannel)
      )
    : [];
  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    pillar: (typeof data.pillar === 'string' ? data.pillar : 'Understanding Yourself') as BlogCategory,
    publicationDate: typeof data.publicationDate === 'string' ? data.publicationDate : '',
    deadlineDate: typeof data.deadlineDate === 'string' ? data.deadlineDate : '',
    channels: rawChannels.length > 0 ? rawChannels : ['Blog'],
    series: typeof data.series === 'string' ? data.series : '',
    notes: typeof data.notes === 'string' ? data.notes : '',
    status: (typeof data.status === 'string' ? data.status : 'idea') as CalendarStatus,
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
  };
}

export async function listAdminCalendarItems(): Promise<StoredCalendarItem[]> {
  try {
    const snap = await getDocs(query(collection(db, 'editorial_calendar'), limit(300)));
    return snap.docs
      .map((d) => docToCalendarItem(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => a.publicationDate.localeCompare(b.publicationDate));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'editorial_calendar');
  }
}

export async function saveCalendarItem(
  adminUid: string,
  draft: Omit<StoredCalendarItem, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'editorial_calendar';
  const cleanChannels = Array.from(
    new Set(draft.channels.filter((ch) => VALID_CALENDAR_CHANNELS.includes(ch)))
  ).slice(0, VALID_CALENDAR_CHANNELS.length);

  const payload = {
    title: clampString(draft.title, LIMITS.title),
    pillar: draft.pillar,
    publicationDate: clampString(draft.publicationDate, 40),
    deadlineDate: clampString(draft.deadlineDate, 40),
    channels: cleanChannels.length > 0 ? cleanChannels : (['Blog'] as CalendarChannel[]),
    series: clampString(draft.series, LIMITS.calendarSeries),
    notes: clampString(draft.notes, LIMITS.calendarNotes),
    status: draft.status,
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateCalendarItemStatus(
  id: string,
  status: CalendarStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'editorial_calendar', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `editorial_calendar/${id}`);
  }
}

export async function deleteCalendarItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'editorial_calendar', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `editorial_calendar/${id}`);
  }
}

function docToTopicBankItem(id: string, data: Record<string, unknown>): StoredTopicBankItem {
  const related = Array.isArray(data.relatedTopics)
    ? data.relatedTopics
        .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        .map((t) => clampString(t, LIMITS.relatedTopicItem))
        .slice(0, LIMITS.relatedTopicsCount)
    : [];
  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    pillar: (typeof data.pillar === 'string' ? data.pillar : 'Understanding Yourself') as BlogCategory,
    audienceProblem: typeof data.audienceProblem === 'string' ? data.audienceProblem : '',
    centralMessage: typeof data.centralMessage === 'string' ? data.centralMessage : '',
    articleAngle: typeof data.articleAngle === 'string' ? data.articleAngle : '',
    audioAngle: typeof data.audioAngle === 'string' ? data.audioAngle : '',
    videoAngle: typeof data.videoAngle === 'string' ? data.videoAngle : '',
    reflectionExercise: typeof data.reflectionExercise === 'string' ? data.reflectionExercise : '',
    relatedTopics: related,
    priority: (typeof data.priority === 'string' ? data.priority : 'medium') as TopicPriority,
    developmentStatus: (
      typeof data.developmentStatus === 'string' ? data.developmentStatus : 'backlog'
    ) as TopicDevelopmentStatus,
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
  };
}

export async function listAdminTopicBank(): Promise<StoredTopicBankItem[]> {
  try {
    // Supports storing well over 90 days (up to 300 entries in a single bounded query)
    const snap = await getDocs(query(collection(db, 'topic_bank'), limit(300)));
    const priorityRank: Record<TopicPriority, number> = { high: 0, medium: 1, low: 2 };
    return snap.docs
      .map((d) => docToTopicBankItem(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => {
        const pDiff = priorityRank[a.priority] - priorityRank[b.priority];
        return pDiff !== 0 ? pDiff : a.title.localeCompare(b.title);
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'topic_bank');
  }
}

export async function saveTopicBankItem(
  adminUid: string,
  draft: Omit<StoredTopicBankItem, 'id' | 'authorUid'> & { id?: string }
): Promise<string> {
  const path = 'topic_bank';
  const cleanRelated = Array.from(
    new Set(
      draft.relatedTopics
        .map((t) => clampString(t, LIMITS.relatedTopicItem))
        .filter((t) => t.length > 0)
    )
  ).slice(0, LIMITS.relatedTopicsCount);

  const payload = {
    title: clampString(draft.title, LIMITS.title),
    pillar: draft.pillar,
    audienceProblem: clampString(draft.audienceProblem, LIMITS.topicProblem),
    centralMessage: clampString(draft.centralMessage, LIMITS.topicCentralMessage),
    articleAngle: clampString(draft.articleAngle, LIMITS.topicAngle),
    audioAngle: clampString(draft.audioAngle, LIMITS.topicAngle),
    videoAngle: clampString(draft.videoAngle, LIMITS.topicAngle),
    reflectionExercise: clampString(draft.reflectionExercise, LIMITS.topicExercise),
    relatedTopics: cleanRelated,
    priority: draft.priority,
    developmentStatus: draft.developmentStatus,
    updatedAt: serverTimestamp(),
  };

  try {
    if (draft.id) {
      await updateDoc(doc(db, path, draft.id), payload);
      return draft.id;
    }
    const ref = await addDoc(collection(db, path), {
      ...payload,
      authorUid: adminUid,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, draft.id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateTopicBankStatus(
  id: string,
  developmentStatus: TopicDevelopmentStatus
): Promise<void> {
  try {
    await updateDoc(doc(db, 'topic_bank', id), {
      developmentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `topic_bank/${id}`);
  }
}

export async function deleteTopicBankItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'topic_bank', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `topic_bank/${id}`);
  }
}

// Explicit one-click admin action to import sample editorial content as drafts or published.
// Never runs automatically on mount. NEVER seeds support_directory.
export async function seedSampleEditorialContent(adminUid: string): Promise<number> {
  let created = 0;

  for (const article of ARTICLES) {
    const ref = doc(db, 'articles', article.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        slug: article.slug,
        title: article.title,
        category: article.category,
        excerpt: article.excerpt,
        body: article.body,
        pullQuote: article.pullQuote || '',
        readingTimeMinutes: article.readingTimeMinutes,
        imageUrl: article.imageUrl || '',
        featured: article.featured,
        pathwayIds: article.pathwayIds,
        publishedLabel: article.publishedLabel,
        isSample: true,
        status: 'published',
        authorUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  for (const ep of AUDIO_EPISODES.slice(0, 3)) {
    const ref = doc(db, 'audio_episodes', ep.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        title: ep.title,
        series: ep.series,
        category: ep.category || '',
        episodeNumber: ep.episodeNumber,
        description: ep.description,
        transcriptSummary: ep.transcriptSummary,
        transcript: ep.transcript || '',
        exercisePrompt: ep.exercisePrompt || '',
        relatedArticleIds: ep.relatedArticleIds || [],
        durationSeconds: ep.durationSeconds,
        durationLabel: ep.durationLabel,
        audioUrl: ep.audioUrl || '',
        featured: ep.featured,
        pathwayIds: ep.pathwayIds,
        isSample: true,
        status: 'published',
        authorUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  for (const vid of VIDEO_ENTRIES.slice(0, 1)) {
    const ref = doc(db, 'videos', vid.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        title: vid.title,
        series: vid.series,
        category: vid.category || '',
        description: vid.description,
        videoDescription: vid.videoDescription || '',
        transcript: vid.transcript || '',
        relatedArticleIds: vid.relatedArticleIds || [],
        youtubeId: vid.youtubeId || '',
        durationLabel: vid.durationLabel,
        imageUrl: vid.imageUrl || '',
        featured: vid.featured,
        pathwayIds: vid.pathwayIds,
        isSample: true,
        status: 'published',
        authorUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created += 1;
    }
  }

  // Keep total initial manual seed <= 10 docs per quota guidelines
  void RESOURCES;
  return created;
}
