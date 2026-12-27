import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreError';
import {
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
} from './constants';
import type {
  ActivityLog,
  AdminUserRecord,
  Article,
  ArticleStatus,
  AutomationConfig,
  CategoryRecord,
  ContactMessage,
  InboxItem,
  MediaAsset,
  NewsSource,
  PublicSiteSettings,
  SocialPost,
} from './types';

function sortByTimestampDesc<T extends { createdAt?: unknown; publishedAt?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const getMs = (val: unknown, pub?: string) => {
      if (pub) {
        const ms = Date.parse(pub);
        if (!Number.isNaN(ms)) return ms;
      }
      if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds: number }).seconds === 'number') {
        return (val as { seconds: number }).seconds * 1000;
      }
      return 0;
    };
    return getMs(b.createdAt, b.publishedAt) - getMs(a.createdAt, a.publishedAt);
  });
}

// Public queries (strictly status == 'published' to satisfy Firestore list rule)
export async function fetchPublishedArticles(maxCount = 50): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(maxCount));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Article, 'id'>) }));
    return sortByTimestampDesc(items);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPublishedByCategory(category: string, maxCount = 30): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      where('category', '==', category),
      limit(maxCount)
    );
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Article, 'id'>) }));
    return sortByTimestampDesc(items);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchPublishedBySlug(slug: string): Promise<Article | null> {
  const path = 'articles';
  try {
    const q = query(
      collection(db, path),
      where('status', '==', 'published'),
      where('slug', '==', slug),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as Omit<Article, 'id'>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchCategories(): Promise<CategoryRecord[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('order', 'asc'), limit(30));
    const snap = await getDocs(q);
    if (snap.empty) {
      return DEFAULT_CATEGORIES.map((c) => ({ id: c.slug, ...c }));
    }
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CategoryRecord, 'id'>) }));
  } catch {
    return DEFAULT_CATEGORIES.map((c) => ({ id: c.slug, ...c }));
  }
}

export async function fetchPublicSiteSettings(): Promise<PublicSiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    return { ...DEFAULT_SITE_SETTINGS, ...(snap.data() as Partial<PublicSiteSettings>) };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function submitContactMessage(payload: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<string> {
  const path = 'contactMessages';
  try {
    const ref = await addDoc(collection(db, path), {
      name: payload.name.trim().slice(0, 120),
      email: payload.email.trim().slice(0, 160),
      subject: payload.subject.trim().slice(0, 200),
      message: payload.message.trim().slice(0, 3000),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// Admin Article CRUD
export async function fetchAllArticlesAdmin(maxCount = 100): Promise<Article[]> {
  const path = 'articles';
  try {
    const q = query(collection(db, path), limit(maxCount));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Article, 'id'>) }));
    return sortByTimestampDesc(items);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createArticle(
  payload: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const path = 'articles';
  try {
    const cleanTags = (payload.tags || [])
      .map((t) => t.trim().slice(0, 60))
      .filter(Boolean)
      .slice(0, 10);
    const ref = await addDoc(collection(db, path), {
      title: payload.title.trim().slice(0, 240),
      titleEn: (payload.titleEn || '').trim().slice(0, 240),
      slug: payload.slug.trim().slice(0, 160),
      summary: payload.summary.trim().slice(0, 700),
      summaryEn: (payload.summaryEn || '').trim().slice(0, 700),
      content: payload.content.trim().slice(0, 30000),
      contentEn: (payload.contentEn || '').trim().slice(0, 30000),
      category: payload.category,
      authorName: payload.authorName.trim().slice(0, 120),
      authorUid: payload.authorUid,
      status: payload.status,
      featured: Boolean(payload.featured),
      isBreaking: Boolean(payload.isBreaking),
      imageUrl: (payload.imageUrl || '').trim().slice(0, 1000),
      imageCaption: (payload.imageCaption || '').trim().slice(0, 300),
      imageSource: (payload.imageSource || '').trim().slice(0, 200),
      imageLicense: (payload.imageLicense || '').trim().slice(0, 200),
      isAiIllustration: Boolean(payload.isAiIllustration),
      videoUrl: (payload.videoUrl || '').trim().slice(0, 1000),
      videoCredit: (payload.videoCredit || '').trim().slice(0, 240),
      sourceName: (payload.sourceName || '').trim().slice(0, 160),
      sourceUrl: (payload.sourceUrl || '').trim().slice(0, 1000),
      tags: cleanTags,
      socialCaption: (payload.socialCaption || '').trim().slice(0, 1500),
      verificationNote: (payload.verificationNote || '').trim().slice(0, 1200),
      scheduledAt: (payload.scheduledAt || '').slice(0, 64),
      publishedAt:
        payload.status === 'published'
          ? payload.publishedAt || new Date().toISOString()
          : (payload.publishedAt || '').slice(0, 64),
      readTimeMinutes: Math.min(60, Math.max(1, Number(payload.readTimeMinutes) || 2)),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateArticle(
  id: string,
  updates: Partial<Omit<Article, 'id' | 'authorUid' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `articles/${id}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.title !== undefined) clean.title = updates.title.trim().slice(0, 240);
    if (updates.titleEn !== undefined) clean.titleEn = updates.titleEn.trim().slice(0, 240);
    if (updates.slug !== undefined) clean.slug = updates.slug.trim().slice(0, 160);
    if (updates.summary !== undefined) clean.summary = updates.summary.trim().slice(0, 700);
    if (updates.summaryEn !== undefined) clean.summaryEn = updates.summaryEn.trim().slice(0, 700);
    if (updates.content !== undefined) clean.content = updates.content.trim().slice(0, 30000);
    if (updates.contentEn !== undefined) clean.contentEn = updates.contentEn.trim().slice(0, 30000);
    if (updates.category !== undefined) clean.category = updates.category;
    if (updates.authorName !== undefined) clean.authorName = updates.authorName.trim().slice(0, 120);
    if (updates.status !== undefined) clean.status = updates.status;
    if (updates.featured !== undefined) clean.featured = Boolean(updates.featured);
    if (updates.isBreaking !== undefined) clean.isBreaking = Boolean(updates.isBreaking);
    if (updates.imageUrl !== undefined) clean.imageUrl = updates.imageUrl.trim().slice(0, 1000);
    if (updates.imageCaption !== undefined) clean.imageCaption = updates.imageCaption.trim().slice(0, 300);
    if (updates.imageSource !== undefined) clean.imageSource = updates.imageSource.trim().slice(0, 200);
    if (updates.imageLicense !== undefined) clean.imageLicense = updates.imageLicense.trim().slice(0, 200);
    if (updates.isAiIllustration !== undefined) clean.isAiIllustration = Boolean(updates.isAiIllustration);
    if (updates.videoUrl !== undefined) clean.videoUrl = updates.videoUrl.trim().slice(0, 1000);
    if (updates.videoCredit !== undefined) clean.videoCredit = updates.videoCredit.trim().slice(0, 240);
    if (updates.sourceName !== undefined) clean.sourceName = updates.sourceName.trim().slice(0, 160);
    if (updates.sourceUrl !== undefined) clean.sourceUrl = updates.sourceUrl.trim().slice(0, 1000);
    if (updates.tags !== undefined) {
      clean.tags = updates.tags
        .map((t) => t.trim().slice(0, 60))
        .filter(Boolean)
        .slice(0, 10);
    }
    if (updates.socialCaption !== undefined) clean.socialCaption = updates.socialCaption.trim().slice(0, 1500);
    if (updates.verificationNote !== undefined) clean.verificationNote = updates.verificationNote.trim().slice(0, 1200);
    if (updates.scheduledAt !== undefined) clean.scheduledAt = updates.scheduledAt.slice(0, 64);
    if (updates.publishedAt !== undefined) clean.publishedAt = updates.publishedAt.slice(0, 64);
    if (updates.readTimeMinutes !== undefined) {
      clean.readTimeMinutes = Math.min(60, Math.max(1, Number(updates.readTimeMinutes) || 2));
    }
    await updateDoc(doc(db, 'articles', id), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function transitionArticleStatus(
  id: string,
  status: ArticleStatus,
  scheduledAt?: string
): Promise<void> {
  const updates: Partial<Article> = { status };
  if (status === 'published') updates.publishedAt = new Date().toISOString();
  if (status === 'scheduled' && scheduledAt) updates.scheduledAt = scheduledAt;
  await updateArticle(id, updates);
}

export async function removeArticle(id: string): Promise<void> {
  const path = `articles/${id}`;
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Categories Admin
export async function saveCategory(cat: Omit<CategoryRecord, 'id' | 'updatedAt'>): Promise<void> {
  const path = `categories/${cat.slug}`;
  try {
    await setDoc(doc(db, 'categories', cat.slug), {
      slug: cat.slug,
      nameBn: cat.nameBn.trim().slice(0, 80),
      nameEn: cat.nameEn.trim().slice(0, 80),
      descriptionBn: (cat.descriptionBn || '').trim().slice(0, 300),
      order: Number(cat.order) || 1,
      enabled: Boolean(cat.enabled),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Sources Admin
export async function fetchSources(): Promise<NewsSource[]> {
  const path = 'sources';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NewsSource, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addNewsSource(source: {
  name: string;
  feedUrl: string;
  websiteUrl?: string;
  category: string;
  region: 'bangladesh' | 'international';
  language: 'bn' | 'en';
  fetchIntervalMinutes: number;
  enabled: boolean;
}): Promise<string> {
  const path = 'sources';
  try {
    const ref = await addDoc(collection(db, path), {
      name: source.name.trim().slice(0, 140),
      feedUrl: source.feedUrl.trim().slice(0, 1000),
      websiteUrl: (source.websiteUrl || '').trim().slice(0, 1000),
      category: source.category.slice(0, 64),
      region: source.region,
      language: source.language,
      enabled: source.enabled,
      fetchIntervalMinutes: Math.min(1440, Math.max(5, Number(source.fetchIntervalMinutes) || 60)),
      lastStatus: 'idle',
      lastError: '',
      lastFetchedAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateNewsSource(id: string, updates: Partial<NewsSource>): Promise<void> {
  const path = `sources/${id}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.name !== undefined) clean.name = updates.name.trim().slice(0, 140);
    if (updates.feedUrl !== undefined) clean.feedUrl = updates.feedUrl.trim().slice(0, 1000);
    if (updates.websiteUrl !== undefined) clean.websiteUrl = updates.websiteUrl.trim().slice(0, 1000);
    if (updates.category !== undefined) clean.category = updates.category.slice(0, 64);
    if (updates.region !== undefined) clean.region = updates.region;
    if (updates.language !== undefined) clean.language = updates.language;
    if (updates.enabled !== undefined) clean.enabled = Boolean(updates.enabled);
    if (updates.fetchIntervalMinutes !== undefined) {
      clean.fetchIntervalMinutes = Math.min(1440, Math.max(5, Number(updates.fetchIntervalMinutes) || 60));
    }
    if (updates.lastFetchedAt !== undefined) clean.lastFetchedAt = updates.lastFetchedAt.slice(0, 64);
    if (updates.lastStatus !== undefined) clean.lastStatus = updates.lastStatus;
    if (updates.lastError !== undefined) clean.lastError = updates.lastError.slice(0, 500);
    await updateDoc(doc(db, 'sources', id), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteNewsSource(id: string): Promise<void> {
  const path = `sources/${id}`;
  try {
    await deleteDoc(doc(db, 'sources', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// RSS Inbox Admin
export async function fetchInboxItems(maxCount = 80): Promise<InboxItem[]> {
  const path = 'inboxItems';
  try {
    const snap = await getDocs(query(collection(db, path), limit(maxCount)));
    return sortByTimestampDesc(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InboxItem, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveInboxItemIfNew(
  item: Omit<InboxItem, 'id' | 'createdAt' | 'updatedAt' | 'status'>,
  existingKeys: Set<string>
): Promise<boolean> {
  if (existingKeys.has(item.dedupeKey)) return false;
  const path = `inboxItems/${item.dedupeKey}`;
  try {
    const ref = doc(db, 'inboxItems', item.dedupeKey);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      existingKeys.add(item.dedupeKey);
      return false;
    }
    await setDoc(ref, {
      title: item.title.slice(0, 300),
      link: item.link.slice(0, 1000),
      dedupeKey: item.dedupeKey.slice(0, 128),
      sourceId: (item.sourceId || '').slice(0, 128),
      sourceName: item.sourceName.slice(0, 140),
      publishedAt: (item.publishedAt || '').slice(0, 64),
      snippet: (item.snippet || '').slice(0, 2000),
      region: item.region,
      suggestedCategory: (item.suggestedCategory || 'international').slice(0, 64),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    existingKeys.add(item.dedupeKey);
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateInboxItemStatus(
  id: string,
  status: 'new' | 'generated' | 'ignored',
  generatedArticleId?: string
): Promise<void> {
  const path = `inboxItems/${id}`;
  try {
    const clean: Record<string, unknown> = { status, updatedAt: serverTimestamp() };
    if (generatedArticleId) clean.generatedArticleId = generatedArticleId;
    await updateDoc(doc(db, 'inboxItems', id), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Media Library Admin
export async function fetchMediaLibrary(): Promise<MediaAsset[]> {
  const path = 'mediaLibrary';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return sortByTimestampDesc(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MediaAsset, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addMediaAsset(asset: Omit<MediaAsset, 'id' | 'createdAt'>): Promise<string> {
  const path = 'mediaLibrary';
  try {
    const ref = await addDoc(collection(db, path), {
      title: asset.title.trim().slice(0, 200),
      url: asset.url.trim().slice(0, 1000),
      source: asset.source.trim().slice(0, 200),
      license: asset.license.trim().slice(0, 200),
      caption: (asset.caption || '').trim().slice(0, 400),
      isAiIllustration: Boolean(asset.isAiIllustration),
      uploadedBy: asset.uploadedBy,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  const path = `mediaLibrary/${id}`;
  try {
    await deleteDoc(doc(db, 'mediaLibrary', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Site & Automation Settings
export async function savePublicSiteSettings(settings: PublicSiteSettings): Promise<void> {
  const path = 'settings/site';
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      siteNameBn: settings.siteNameBn.trim().slice(0, 100),
      siteNameEn: settings.siteNameEn.trim().slice(0, 100),
      taglineBn: settings.taglineBn.trim().slice(0, 200),
      taglineEn: (settings.taglineEn || '').trim().slice(0, 200),
      seoDescriptionBn: (settings.seoDescriptionBn || '').trim().slice(0, 320),
      seoDescriptionEn: (settings.seoDescriptionEn || '').trim().slice(0, 320),
      contactEmail: (settings.contactEmail || '').trim().slice(0, 160),
      officeAddressBn: (settings.officeAddressBn || '').trim().slice(0, 300),
      facebookUrl: (settings.facebookUrl || '').trim().slice(0, 500),
      youtubeUrl: (settings.youtubeUrl || '').trim().slice(0, 500),
      twitterUrl: (settings.twitterUrl || '').trim().slice(0, 500),
      editorNoteBn: (settings.editorNoteBn || '').trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchAutomationConfig(): Promise<AutomationConfig> {
  const path = 'automationSettings/config';
  try {
    const snap = await getDoc(doc(db, 'automationSettings', 'config'));
    if (!snap.exists()) return DEFAULT_AUTOMATION_CONFIG;
    return { ...DEFAULT_AUTOMATION_CONFIG, ...(snap.data() as Partial<AutomationConfig>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveAutomationConfig(config: AutomationConfig): Promise<void> {
  const path = 'automationSettings/config';
  try {
    await setDoc(doc(db, 'automationSettings', 'config'), {
      enabled: Boolean(config.enabled),
      publishingMode: config.publishingMode,
      fetchIntervalMinutes: Math.min(1440, Math.max(15, Number(config.fetchIntervalMinutes) || 60)),
      maxStoriesPerRun: Math.min(25, Math.max(1, Number(config.maxStoriesPerRun) || 10)),
      regionFilter: config.regionFilter,
      writingLanguage: config.writingLanguage,
      articleLength: config.articleLength,
      duplicateDetection: Boolean(config.duplicateDetection),
      requireApproval: Boolean(config.requireApproval),
      facebookAutoQueue: Boolean(config.facebookAutoQueue),
      youtubeEnabled: false,
      defaultScheduleDelayMinutes: Math.min(10080, Math.max(0, Number(config.defaultScheduleDelayMinutes) || 30)),
      lastRunAt: (config.lastRunAt || '').slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// Social Posts
export async function fetchSocialPosts(): Promise<SocialPost[]> {
  const path = 'socialPosts';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return sortByTimestampDesc(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SocialPost, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createSocialPost(
  post: Omit<SocialPost, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const path = 'socialPosts';
  try {
    const ref = await addDoc(collection(db, path), {
      articleId: post.articleId.slice(0, 128),
      articleTitle: post.articleTitle.slice(0, 240),
      articleSlug: (post.articleSlug || '').slice(0, 160),
      platform: post.platform,
      caption: post.caption.slice(0, 2000),
      imageUrl: (post.imageUrl || '').slice(0, 1000),
      linkUrl: (post.linkUrl || '').slice(0, 1000),
      status: post.status,
      scheduledAt: (post.scheduledAt || '').slice(0, 64),
      publishedAt: (post.publishedAt || '').slice(0, 64),
      externalPostId: (post.externalPostId || '').slice(0, 200),
      errorMessage: (post.errorMessage || '').slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateSocialPost(id: string, updates: Partial<SocialPost>): Promise<void> {
  const path = `socialPosts/${id}`;
  try {
    const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.caption !== undefined) clean.caption = updates.caption.slice(0, 2000);
    if (updates.status !== undefined) clean.status = updates.status;
    if (updates.scheduledAt !== undefined) clean.scheduledAt = updates.scheduledAt.slice(0, 64);
    if (updates.publishedAt !== undefined) clean.publishedAt = updates.publishedAt.slice(0, 64);
    if (updates.externalPostId !== undefined) clean.externalPostId = updates.externalPostId.slice(0, 200);
    if (updates.errorMessage !== undefined) clean.errorMessage = updates.errorMessage.slice(0, 600);
    await updateDoc(doc(db, 'socialPosts', id), clean);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Activity Logs
export async function fetchActivityLogs(maxCount = 60): Promise<ActivityLog[]> {
  const path = 'activityLogs';
  try {
    const snap = await getDocs(query(collection(db, path), limit(maxCount)));
    return sortByTimestampDesc(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function logActivity(entry: {
  action: string;
  actorEmail: string;
  actorUid: string;
  targetType?: string;
  targetId?: string;
  status: 'success' | 'warning' | 'error' | 'info';
  details?: string;
}): Promise<void> {
  const path = 'activityLogs';
  try {
    await addDoc(collection(db, path), {
      action: entry.action.slice(0, 160),
      actorEmail: entry.actorEmail.slice(0, 160),
      actorUid: entry.actorUid.slice(0, 128),
      targetType: (entry.targetType || '').slice(0, 80),
      targetId: (entry.targetId || '').slice(0, 128),
      status: entry.status,
      details: (entry.details || '').slice(0, 1000),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Activity log write skipped:', err);
  }
}

// Admin User Management & Contact Messages
export async function fetchAdminUsers(): Promise<AdminUserRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminUserRecord, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function addAdminEditor(uid: string, email: string, displayName: string, addedBy: string): Promise<void> {
  const cleanUid = uid.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanUid) throw new Error('Valid Firebase UID is required.');
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: email.trim().toLowerCase().slice(0, 160),
      displayName: displayName.trim().slice(0, 120),
      role: 'editor',
      addedBy,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function removeAdminEditor(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchContactMessages(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return sortByTimestampDesc(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }))
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateContactMessageStatus(id: string, status: 'new' | 'read' | 'replied'): Promise<void> {
  const path = `contactMessages/${id}`;
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Explicit admin-initiated starter setup (categories + site settings + default automation config + editorial illustrations)
export async function initializePortalDefaults(adminUid: string): Promise<void> {
  for (const cat of DEFAULT_CATEGORIES) {
    await saveCategory(cat);
  }
  await savePublicSiteSettings(DEFAULT_SITE_SETTINGS);
  await saveAutomationConfig(DEFAULT_AUTOMATION_CONFIG);
  const existingMedia = await fetchMediaLibrary();
  if (existingMedia.length === 0) {
    const { EDITORIAL_ILLUSTRATIONS } = await import('./constants');
    for (const img of EDITORIAL_ILLUSTRATIONS) {
      await addMediaAsset({
        title: img.title,
        url: img.url,
        source: img.source,
        license: img.license,
        caption: img.caption,
        isAiIllustration: true,
        uploadedBy: adminUid,
      });
    }
  }
}
