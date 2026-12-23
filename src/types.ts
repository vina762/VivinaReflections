export type ContentLanguage = 'en' | 'sw';

export type PageId =
  | 'home'
  | 'start-here'
  | 'compass'
  | 'seven-days'
  | 'shelf'
  | 'blog'
  | 'listen'
  | 'watch'
  | 'journey'
  | 'support'
  | 'resources'
  | 'about'
  | 'contact'
  | 'privacy'
  | 'terms'
  | 'disclaimer'
  | 'affiliate-disclosure'
  | 'admin'
  | 'not-found';

export type BlogCategory =
  | 'Understanding Yourself'
  | 'Healing and Recovery'
  | 'Relationships'
  | 'Life Decisions'
  | 'Starting Again'
  | 'Personal Growth'
  | 'Emotional Wellbeing'
  | "Life's Difficult Truths";

export type AudioSeries =
  | 'Conversations with Vivina'
  | 'Whispers to the Wounded'
  | 'Letters Never Sent'
  | 'Quiet Truths'
  | 'Unshackle Within'
  | 'Grace for Today';

export type VideoSeries =
  | 'Illustrated Life Stories'
  | 'Deep Reflections'
  | 'Conversations with Vivina'
  | 'Short Reflections'
  | 'Special Series';

export type ResourceType =
  | 'Books'
  | 'Courses'
  | 'Tools'
  | 'Audio'
  | 'Video'
  | 'Support Organisations';

export interface Pathway {
  id: string;
  number: string;
  title: string;
  shortLabel: string;
  description: string;
  gentleNote: string;
  recommendedBlogCategories: BlogCategory[];
  recommendedAudioSeries: AudioSeries[];
  recommendedVideoSeries: VideoSeries[];
  primaryAction: {
    label: string;
    page: PageId;
    filter?: string;
  };
  secondaryAction?: {
    label: string;
    page: PageId;
    filter?: string;
  };
}

export interface Article {
  id: string;
  slug: string;
  title: string;
  category: BlogCategory;
  excerpt: string;
  body: string[];
  pullQuote?: string;
  readingTimeMinutes: number;
  imageUrl?: string;
  featured: boolean;
  pathwayIds: string[];
  publishedLabel: string;
  language?: ContentLanguage;
  isSample: boolean;
}

export interface AudioEpisode {
  id: string;
  title: string;
  series: AudioSeries;
  category?: BlogCategory;
  episodeNumber: string;
  description: string;
  transcriptSummary: string;
  transcript?: string;
  exercisePrompt?: string;
  relatedArticleIds?: string[];
  durationSeconds: number;
  durationLabel: string;
  audioUrl?: string;
  featured: boolean;
  pathwayIds: string[];
  language?: ContentLanguage;
  isSample: boolean;
}

export interface VideoEntry {
  id: string;
  title: string;
  series: VideoSeries;
  category?: BlogCategory;
  description: string;
  videoDescription?: string;
  transcript?: string;
  relatedArticleIds?: string[];
  youtubeId?: string;
  durationLabel: string;
  imageUrl?: string;
  featured: boolean;
  pathwayIds: string[];
  language?: ContentLanguage;
  isSample: boolean;
}

export type ContentStatus = 'draft' | 'in_review' | 'published' | 'archived';

export interface JournalItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tier: 'free' | 'upcoming_paid' | 'free_exercise' | 'free_audio';
  availabilityLabel: string;
  formatLabel: string;
  imageUrl?: string;
  downloadUrl?: string;
  prompts?: string[];
  featured: boolean;
}

export interface ReflectionExercise {
  id: string;
  title: string;
  category?: BlogCategory;
  prompt: string;
  guidance: string;
  estimatedMinutes: number;
  pathwayIds: string[];
  language?: ContentLanguage;
}

export type MediaAssetType = 'image' | 'audio' | 'document';

export interface MediaAsset {
  id: string;
  title: string;
  assetType: MediaAssetType;
  url: string;
  storagePath?: string;
  altText: string;
  caption: string;
  mimeType: string;
  sizeBytes: number;
}

export interface SiteSettings {
  siteTitle: string;
  tagline: string;
  centralMessage: string;
  contactEmail: string;
  announcementEnabled: boolean;
  announcementText: string;
  emergencyBannerHeading: string;
  emergencyBannerNote: string;
  seoDescription: string;
  instagramUrl: string;
  youtubeUrl: string;
  podcastUrl: string;
}

export interface ResourceItem {
  id: string;
  title: string;
  type: ResourceType;
  description: string;
  availabilityLabel: string;
  isFree: boolean;
  pathwayIds: string[];
  externalUrl?: string;
  pendingVerification: boolean;
}

export type SupportPublicationStatus =
  | 'draft'
  | 'published'
  | 'needs_review'
  | 'archived';

export interface SupportEntry {
  id: string;
  organisation: string;
  country: string;
  category: string;
  serviceDescription: string;
  telephone: string;
  whatsapp: string;
  email: string;
  website: string;
  operatingHours: string;
  eligibility: string;
  languages: string;
  cost: string;
  tollFree: boolean | null;
  verificationSource: string;
  lastVerifiedDate: string;
  nextReviewDate: string;
  publicationStatus: SupportPublicationStatus;
  verified: boolean;
  notes: string;
}

export type CalendarChannel =
  | 'Blog'
  | 'Audio'
  | 'Video'
  | 'Journal'
  | 'Newsletter'
  | 'Exercise'
  | 'Social';

export type CalendarStatus =
  | 'idea'
  | 'drafting'
  | 'in_review'
  | 'scheduled'
  | 'published'
  | 'archived';

export interface CalendarItem {
  id: string;
  title: string;
  pillar: BlogCategory;
  publicationDate: string; // YYYY-MM-DD
  deadlineDate: string; // YYYY-MM-DD or ''
  channels: CalendarChannel[];
  series: string;
  notes: string;
  status: CalendarStatus;
}

export type TopicPriority = 'high' | 'medium' | 'low';

export type TopicDevelopmentStatus =
  | 'backlog'
  | 'researching'
  | 'outlined'
  | 'ready'
  | 'scheduled'
  | 'published'
  | 'archived';

export interface TopicBankItem {
  id: string;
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
}

export type ContentHubStatus = 'active' | 'ready' | 'published' | 'archived';

export type DeliverableType =
  | 'blog_article'
  | 'audio_episode'
  | 'main_video'
  | 'short_video'
  | 'facebook_post'
  | 'reflection_exercise'
  | 'newsletter'
  | 'downloadable_resource';

export type DeliverableCompletionStatus =
  | 'not_started'
  | 'in_progress'
  | 'in_review'
  | 'ready'
  | 'completed';

export type LinkedContentCollection =
  | ''
  | 'articles'
  | 'audio_episodes'
  | 'videos'
  | 'reflection_exercises'
  | 'journals'
  | 'resources';

export interface ContentHub {
  id: string;
  title: string;
  pillar: BlogCategory;
  audienceProblem: string;
  centralMessage: string;
  series: string;
  targetPublishDate: string; // YYYY-MM-DD or ''
  sourceTopicId: string;
  status: ContentHubStatus;
  notes: string;
}

export interface HubDeliverable {
  id: string;
  hubId: string;
  deliverableType: DeliverableType;
  title: string;
  completionStatus: DeliverableCompletionStatus;
  dueDate: string; // YYYY-MM-DD or ''
  linkedCollection: LinkedContentCollection;
  linkedRecordId: string;
  externalUrl: string;
  notes: string;
}

export type StudioContentType =
  | 'outline'
  | 'article'
  | 'audio_script'
  | 'video_script'
  | 'short_video_script'
  | 'reflection_exercise'
  | 'social_pack'
  | 'newsletter'
  | 'seo_metadata';

export type StudioWorkflowStatus =
  | 'planned'
  | 'outline'
  | 'draft'
  | 'editing'
  | 'under_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'archived';

export interface StudioSection {
  id: string;
  heading: string;
  body: string;
  visualCue: string;
}

export interface StudioQcChecklist {
  realHumanConcern: boolean;
  sufficientlyDeveloped: boolean;
  genuineUnderstanding: boolean;
  noGenericCliches: boolean;
  compassionateTone: boolean;
  practicalValue: boolean;
  vivinaVoice: boolean;
  accurateClaims: boolean;
  meaningfulNextStep: boolean;
}

export interface StudioMetadata {
  seoTitle?: string;
  metaDescription?: string;
  slug?: string;
  focusKeyword?: string;
  relatedKeywords?: string[];
  excerpt?: string;
  tags?: string[];
  youtubeTitle?: string;
  youtubeDescription?: string;
  youtubeTags?: string[];
  thumbnailConcept?: string;
  internalLinks?: string[];
  suggestedDuration?: string;
  alternativeTitles?: string[];
  relatedArticles?: string[];
  emotionalProgression?: string;
  callToAction?: string;
}

export interface StudioItem {
  id: string;
  hubId: string;
  topicTitle: string;
  contentType: StudioContentType;
  category: BlogCategory;
  platform: string;
  title: string;
  summary: string;
  sections: StudioSection[];
  bodyText: string;
  metadataJson: string;
  sourceItemId: string;
  sourceVersionAtCreation: number;
  status: StudioWorkflowStatus;
  scheduledDate: string; // YYYY-MM-DD or ''
  publishedDate: string; // YYYY-MM-DD or ''
  version: number;
  qcChecklist: StudioQcChecklist;
  reviewerNote: string;
  approvedByUid: string;
  approvedAtDate: string; // YYYY-MM-DD or ''
  linkedCmsCollection: LinkedContentCollection;
  linkedCmsRecordId: string;
  aiGenerated: boolean;
}

export interface NavigateOptions {
  filter?: string;
  articleId?: string;
  slug?: string;
  pathwayId?: string;
  topic?: string;
  day?: number;
}
