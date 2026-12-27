export type ArticleCategory =
  | 'bangladesh'
  | 'international'
  | 'politics'
  | 'economy'
  | 'business'
  | 'sports'
  | 'technology'
  | 'education'
  | 'entertainment'
  | 'health'
  | 'weather'
  | 'special-reports';

export type ArticleStatus =
  | 'draft'
  | 'pending_approval'
  | 'scheduled'
  | 'published'
  | 'rejected'
  | 'unpublished';

export type PublishingMode = 'draft' | 'approval' | 'scheduled';
export type AppLang = 'bn' | 'en';

export interface Article {
  id: string;
  title: string;
  titleEn?: string;
  slug: string;
  summary: string;
  summaryEn?: string;
  content: string;
  contentEn?: string;
  category: ArticleCategory;
  authorName: string;
  authorUid: string;
  status: ArticleStatus;
  featured: boolean;
  isBreaking: boolean;
  imageUrl?: string;
  imageCaption?: string;
  imageSource?: string;
  imageLicense?: string;
  isAiIllustration: boolean;
  videoUrl?: string;
  videoCredit?: string;
  sourceName?: string;
  sourceUrl?: string;
  tags: string[];
  socialCaption?: string;
  verificationNote?: string;
  scheduledAt?: string;
  publishedAt?: string;
  readTimeMinutes?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CategoryRecord {
  id: string;
  slug: ArticleCategory | string;
  nameBn: string;
  nameEn: string;
  descriptionBn?: string;
  order: number;
  enabled: boolean;
  updatedAt?: unknown;
}

export interface NewsSource {
  id: string;
  name: string;
  feedUrl: string;
  websiteUrl?: string;
  category: ArticleCategory | string;
  region: 'bangladesh' | 'international';
  language: 'bn' | 'en';
  enabled: boolean;
  fetchIntervalMinutes: number;
  lastFetchedAt?: string;
  lastStatus?: 'idle' | 'ok' | 'error';
  lastError?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InboxItem {
  id: string;
  title: string;
  link: string;
  dedupeKey: string;
  sourceId?: string;
  sourceName: string;
  publishedAt?: string;
  snippet?: string;
  region: 'bangladesh' | 'international';
  suggestedCategory?: string;
  status: 'new' | 'generated' | 'ignored';
  generatedArticleId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MediaAsset {
  id: string;
  title: string;
  url: string;
  source: string;
  license: string;
  caption?: string;
  isAiIllustration: boolean;
  uploadedBy: string;
  createdAt?: unknown;
}

export interface PublicSiteSettings {
  siteNameBn: string;
  siteNameEn: string;
  taglineBn: string;
  taglineEn: string;
  seoDescriptionBn?: string;
  seoDescriptionEn?: string;
  contactEmail?: string;
  officeAddressBn?: string;
  facebookUrl?: string;
  youtubeUrl?: string;
  twitterUrl?: string;
  editorNoteBn?: string;
  updatedAt?: unknown;
}

export interface AutomationConfig {
  enabled: boolean;
  publishingMode: PublishingMode;
  fetchIntervalMinutes: number;
  maxStoriesPerRun: number;
  regionFilter: 'all' | 'bangladesh' | 'international';
  writingLanguage: 'bn' | 'bn_en';
  articleLength: 'short' | 'standard' | 'detailed';
  duplicateDetection: boolean;
  requireApproval: boolean;
  facebookAutoQueue: boolean;
  youtubeEnabled: boolean;
  defaultScheduleDelayMinutes: number;
  lastRunAt?: string;
  updatedAt?: unknown;
}

export interface SocialPost {
  id: string;
  articleId: string;
  articleTitle: string;
  articleSlug?: string;
  platform: 'facebook' | 'youtube';
  caption: string;
  imageUrl?: string;
  linkUrl?: string;
  status: 'draft' | 'scheduled' | 'published' | 'failed' | 'manual_ready';
  scheduledAt?: string;
  publishedAt?: string;
  externalPostId?: string;
  errorMessage?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ActivityLog {
  id: string;
  action: string;
  actorEmail: string;
  actorUid: string;
  targetType?: string;
  targetId?: string;
  status: 'success' | 'warning' | 'error' | 'info';
  details?: string;
  createdAt?: unknown;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  displayName?: string;
  role: 'super_admin' | 'editor';
  addedBy?: string;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  createdAt?: unknown;
}
