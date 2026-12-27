import type { ArticleCategory, ArticleStatus, AutomationConfig, PublicSiteSettings } from './types';

export const ADMIN_BOOTSTRAP_EMAIL = 'shesirmahmud@gmail.com';

export const EDITORIAL_ILLUSTRATIONS = [
  {
    id: 'dhaka-skyline',
    title: 'ঢাকা ও নদী সেতুর ভোর (সম্পাদকীয় অলংকরণ)',
    url: '/src/assets/images/newsroom_editorial_dhaka_1798283478151.jpg',
    source: 'সংবাদ জানালা ডিজিটাল ডেস্ক',
    license: 'Original Editorial Illustration',
    caption: 'সংবাদ জানালার নিজস্ব সম্পাদকীয় অলংকরণ — এটি কোনো বাস্তব ঘটনার আলোকচিত্র নয়।',
    isAiIllustration: true,
    category: 'bangladesh' as ArticleCategory,
  },
  {
    id: 'global-network',
    title: 'বিশ্ব সংবাদ ও কূটনৈতিক সংযোগ (সম্পাদকীয় অলংকরণ)',
    url: '/src/assets/images/global_diplomacy_editorial_1798283479819.jpg',
    source: 'সংবাদ জানালা ডিজিটাল ডেস্ক',
    license: 'Original Editorial Illustration',
    caption: 'আন্তর্জাতিক ডেস্কের জন্য তৈরি সম্পাদকীয় অলংকরণ।',
    isAiIllustration: true,
    category: 'international' as ArticleCategory,
  },
  {
    id: 'economy-port',
    title: 'বাণিজ্য বন্দর ও অর্থনৈতিক সূচক (সম্পাদকীয় অলংকরণ)',
    url: '/src/assets/images/economy_finance_editorial_1798283479805.jpg',
    source: 'সংবাদ জানালা ডিজিটাল ডেস্ক',
    license: 'Original Editorial Illustration',
    caption: 'অর্থনীতি ও ব্যবসা বিভাগের জন্য সম্পাদকীয় অলংকরণ।',
    isAiIllustration: true,
    category: 'economy' as ArticleCategory,
  },
  {
    id: 'tech-network',
    title: 'ডিজিটাল নেটওয়ার্ক ও প্রযুক্তি (সম্পাদকীয় অলংকরণ)',
    url: '/src/assets/images/tech_innovation_editorial_1798283479816.jpg',
    source: 'সংবাদ জানালা ডিজিটাল ডেস্ক',
    license: 'Original Editorial Illustration',
    caption: 'তথ্যপ্রযুক্তি বিভাগের জন্য সম্পাদকীয় অলংকরণ।',
    isAiIllustration: true,
    category: 'technology' as ArticleCategory,
  },
  {
    id: 'sports-stadium',
    title: 'সন্ধ্যার ক্রিকেট স্টেডিয়াম (সম্পাদকীয় অলংকরণ)',
    url: '/src/assets/images/sports_cricket_editorial_1798283479831.jpg',
    source: 'সংবাদ জানালা ডিজিটাল ডেস্ক',
    license: 'Original Editorial Illustration',
    caption: 'খেলাধুলা বিভাগের জন্য সম্পাদকীয় অলংকরণ।',
    isAiIllustration: true,
    category: 'sports' as ArticleCategory,
  },
];

export const DEFAULT_CATEGORIES: Array<{
  slug: ArticleCategory;
  nameBn: string;
  nameEn: string;
  descriptionBn: string;
  order: number;
  enabled: boolean;
}> = [
  { slug: 'bangladesh', nameBn: 'বাংলাদেশ', nameEn: 'Bangladesh', descriptionBn: 'জাতীয় ও আঞ্চলিক সর্বশেষ খবর', order: 1, enabled: true },
  { slug: 'international', nameBn: 'আন্তর্জাতিক', nameEn: 'International', descriptionBn: 'বিশ্ব রাজনীতি ও আন্তর্জাতিক ঘটনাবলি', order: 2, enabled: true },
  { slug: 'politics', nameBn: 'রাজনীতি', nameEn: 'Politics', descriptionBn: 'রাজনৈতিক বিশ্লেষণ ও নীতিমালা', order: 3, enabled: true },
  { slug: 'economy', nameBn: 'অর্থনীতি', nameEn: 'Economy', descriptionBn: 'বাজেট, ব্যাংকিং ও সামষ্টিক অর্থনীতি', order: 4, enabled: true },
  { slug: 'business', nameBn: 'ব্যবসা', nameEn: 'Business', descriptionBn: 'বাজার, বাণিজ্য ও শিল্পখাত', order: 5, enabled: true },
  { slug: 'sports', nameBn: 'খেলাধুলা', nameEn: 'Sports', descriptionBn: 'ক্রিকেট, ফুটবল ও বিশ্ব ক্রীড়াঙ্গন', order: 6, enabled: true },
  { slug: 'technology', nameBn: 'প্রযুক্তি', nameEn: 'Technology', descriptionBn: 'বিজ্ঞান, সফটওয়্যার ও ডিজিটাল উদ্ভাবন', order: 7, enabled: true },
  { slug: 'education', nameBn: 'শিক্ষা', nameEn: 'Education', descriptionBn: 'পরীক্ষা, ক্যাম্পাস ও শিক্ষানীতি', order: 8, enabled: true },
  { slug: 'entertainment', nameBn: 'বিনোদন', nameEn: 'Entertainment', descriptionBn: 'চলচ্চিত্র, সংস্কৃতি ও টেলিভিশন', order: 9, enabled: true },
  { slug: 'health', nameBn: 'স্বাস্থ্য', nameEn: 'Health', descriptionBn: 'জনস্বাস্থ্য, চিকিৎসা ও পরামর্শ', order: 10, enabled: true },
  { slug: 'weather', nameBn: 'আবহাওয়া', nameEn: 'Weather', descriptionBn: 'আবহাওয়ার পূর্বাভাস ও জলবায়ু', order: 11, enabled: true },
  { slug: 'special-reports', nameBn: 'বিশেষ প্রতিবেদন', nameEn: 'Special Reports', descriptionBn: 'গভীর অনুসন্ধান ও বিশেষ বিশ্লেষণ', order: 12, enabled: true },
];

export const CATEGORY_MAP: Record<string, { nameBn: string; nameEn: string; fallbackImage: string }> = {
  bangladesh: { nameBn: 'বাংলাদেশ', nameEn: 'Bangladesh', fallbackImage: EDITORIAL_ILLUSTRATIONS[0].url },
  international: { nameBn: 'আন্তর্জাতিক', nameEn: 'International', fallbackImage: EDITORIAL_ILLUSTRATIONS[1].url },
  politics: { nameBn: 'রাজনীতি', nameEn: 'Politics', fallbackImage: EDITORIAL_ILLUSTRATIONS[0].url },
  economy: { nameBn: 'অর্থনীতি', nameEn: 'Economy', fallbackImage: EDITORIAL_ILLUSTRATIONS[2].url },
  business: { nameBn: 'ব্যবসা', nameEn: 'Business', fallbackImage: EDITORIAL_ILLUSTRATIONS[2].url },
  sports: { nameBn: 'খেলাধুলা', nameEn: 'Sports', fallbackImage: EDITORIAL_ILLUSTRATIONS[4].url },
  technology: { nameBn: 'প্রযুক্তি', nameEn: 'Technology', fallbackImage: EDITORIAL_ILLUSTRATIONS[3].url },
  education: { nameBn: 'শিক্ষা', nameEn: 'Education', fallbackImage: EDITORIAL_ILLUSTRATIONS[0].url },
  entertainment: { nameBn: 'বিনোদন', nameEn: 'Entertainment', fallbackImage: EDITORIAL_ILLUSTRATIONS[1].url },
  health: { nameBn: 'স্বাস্থ্য', nameEn: 'Health', fallbackImage: EDITORIAL_ILLUSTRATIONS[1].url },
  weather: { nameBn: 'আবহাওয়া', nameEn: 'Weather', fallbackImage: EDITORIAL_ILLUSTRATIONS[0].url },
  'special-reports': { nameBn: 'বিশেষ প্রতিবেদন', nameEn: 'Special Reports', fallbackImage: EDITORIAL_ILLUSTRATIONS[1].url },
};

export const STATUS_LABELS: Record<ArticleStatus, { bn: string; en: string; cls: string }> = {
  draft: { bn: 'খসড়া', en: 'Draft', cls: 'text-slate-600' },
  pending_approval: { bn: 'অনুমোদনের অপেক্ষায়', en: 'Pending Approval', cls: 'text-amber-700' },
  scheduled: { bn: 'নির্ধারিত সময়', en: 'Scheduled', cls: 'text-blue-700' },
  published: { bn: 'প্রকাশিত', en: 'Published', cls: 'text-emerald-700' },
  rejected: { bn: 'বাতিল', en: 'Rejected', cls: 'text-red-700' },
  unpublished: { bn: 'অপ্রকাশিত', en: 'Unpublished', cls: 'text-slate-500' },
};

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  siteNameBn: 'সংবাদ জানালা',
  siteNameEn: 'Sangbad Janala',
  taglineBn: 'দেশ ও বিশ্বের খবর, সহজ ভাষায়।',
  taglineEn: 'News from home and the world, in simple language.',
  seoDescriptionBn:
    'সংবাদ জানালা — বাংলাদেশ ও বিশ্বের সর্বশেষ নির্ভরযোগ্য খবর, রাজনীতি, অর্থনীতি, খেলাধুলা, প্রযুক্তি ও বিশেষ প্রতিবেদন সহজ বাংলায়।',
  seoDescriptionEn:
    'Sangbad Janala — Reliable news from Bangladesh and around the world in clear, accessible Bengali.',
  contactEmail: 'contact@sangbadjanala.example',
  officeAddressBn: 'ঢাকা, বাংলাদেশ',
  facebookUrl: '',
  youtubeUrl: '',
  twitterUrl: '',
  editorNoteBn:
    'সংবাদ জানালা কোনো ভিত্তিহীন তথ্য, গুজব বা বানোয়াট উদ্ধৃতি প্রকাশ করে না। প্রতিটি সংবাদ মূল সূত্র উল্লেখসহ সম্পাদকীয় অনুমোদনের পর প্রকাশ করা হয়।',
};

export const DEFAULT_AUTOMATION_CONFIG: AutomationConfig = {
  enabled: false,
  publishingMode: 'approval',
  fetchIntervalMinutes: 60,
  maxStoriesPerRun: 10,
  regionFilter: 'all',
  writingLanguage: 'bn',
  articleLength: 'standard',
  duplicateDetection: true,
  requireApproval: true,
  facebookAutoQueue: false,
  youtubeEnabled: false,
  defaultScheduleDelayMinutes: 30,
};

export function toBengaliDigits(value: number | string): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)]);
}

export function formatNewsDate(dateValue: string | undefined, lang: 'bn' | 'en' = 'bn'): string {
  if (!dateValue) return '';
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return dateValue;
  try {
    return new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch {
    return d.toLocaleString();
  }
}

export function slugifyInput(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (cleaned.length >= 3) return cleaned.slice(0, 120);
  return `news-${Date.now().toString(36)}`;
}

export function isSafeHttpUrl(raw: string | undefined): boolean {
  if (!raw) return false;
  if (raw.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeVideoEmbedUrl(raw: string | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const watchId = parsed.searchParams.get('v');
      if (watchId && /^[a-zA-Z0-9_-]{6,20}$/.test(watchId)) {
        return `https://www.youtube-nocookie.com/embed/${watchId}?rel=0`;
      }
      const embedMatch = parsed.pathname.match(/^\/(embed|shorts|live)\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[2]}?rel=0`;
      }
    }
    if (host === 'youtube-nocookie.com') {
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}?rel=0`;
      }
    }
    if (host === 'youtu.be') {
      const shortId = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (shortId && /^[a-zA-Z0-9_-]{6,20}$/.test(shortId)) {
        return `https://www.youtube-nocookie.com/embed/${shortId}?rel=0`;
      }
    }
    if (host === 'vimeo.com') {
      const vimeoId = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (vimeoId && /^\d{5,15}$/.test(vimeoId)) {
        return `https://player.vimeo.com/video/${vimeoId}`;
      }
    }
    if (host === 'player.vimeo.com') {
      const vimeoMatch = parsed.pathname.match(/^\/video\/(\d{5,15})/);
      if (vimeoMatch) {
        return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export const SUGGESTED_RSS_SOURCES = [
  {
    name: 'BBC News Bangla',
    feedUrl: 'https://feeds.bbci.co.uk/bengali/rss.xml',
    websiteUrl: 'https://www.bbc.com/bengali',
    category: 'bangladesh',
    region: 'bangladesh' as const,
    language: 'bn' as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: 'BBC News World',
    feedUrl: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    websiteUrl: 'https://www.bbc.com/news/world',
    category: 'international',
    region: 'international' as const,
    language: 'en' as const,
    fetchIntervalMinutes: 60,
  },
  {
    name: 'DW Bengali',
    feedUrl: 'https://rss.dw.com/xml/rss-ben-all',
    websiteUrl: 'https://www.dw.com/bn',
    category: 'international',
    region: 'international' as const,
    language: 'bn' as const,
    fetchIntervalMinutes: 90,
  },
  {
    name: 'BBC Technology',
    feedUrl: 'https://feeds.bbci.co.uk/news/technology/rss.xml',
    websiteUrl: 'https://www.bbc.com/news/technology',
    category: 'technology',
    region: 'international' as const,
    language: 'en' as const,
    fetchIntervalMinutes: 120,
  },
  {
    name: 'BBC Sport',
    feedUrl: 'https://feeds.bbci.co.uk/sport/rss.xml',
    websiteUrl: 'https://www.bbc.com/sport',
    category: 'sports',
    region: 'international' as const,
    language: 'en' as const,
    fetchIntervalMinutes: 90,
  },
];
