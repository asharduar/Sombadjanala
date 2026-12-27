import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Inbox,
  FileText,
  Rss,
  FolderOpen,
  Image as ImageIcon,
  Share2,
  Sliders,
  Settings,
  Users,
  History,
  Plus,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  XCircle,
  Trash2,
  Sparkles,
  RefreshCw,
  ArrowLeft,
  Download,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { SeoHead } from '../components/SeoHead';
import { ArticleEditorModal, type FreeMediaCandidate } from '../components/admin/ArticleEditorModal';
import { AdminSocialPanel } from '../components/admin/AdminSocialPanel';
import {
  ActivityLogsPanel,
  AutomationSettingsPanel,
  CategoriesPanel,
  MediaLibraryPanel,
  SiteAndSeoSettingsPanel,
  UsersAndMessagesPanel,
} from '../components/admin/AdminSettingsPanels';
import {
  CATEGORY_MAP,
  DEFAULT_AUTOMATION_CONFIG,
  DEFAULT_CATEGORIES,
  DEFAULT_SITE_SETTINGS,
  STATUS_LABELS,
  SUGGESTED_RSS_SOURCES,
  formatNewsDate,
  toBengaliDigits,
} from '../lib/constants';
import {
  addAdminEditor,
  addMediaAsset,
  addNewsSource,
  createArticle,
  createSocialPost,
  deleteMediaAsset,
  deleteNewsSource,
  fetchActivityLogs,
  fetchAdminUsers,
  fetchAllArticlesAdmin,
  fetchAutomationConfig,
  fetchCategories,
  fetchContactMessages,
  fetchInboxItems,
  fetchMediaLibrary,
  fetchPublicSiteSettings,
  fetchSocialPosts,
  fetchSources,
  initializePortalDefaults,
  logActivity,
  removeAdminEditor,
  removeArticle,
  saveAutomationConfig,
  saveCategory,
  saveInboxItemIfNew,
  savePublicSiteSettings,
  transitionArticleStatus,
  updateArticle,
  updateContactMessageStatus,
  updateInboxItemStatus,
  updateNewsSource,
} from '../lib/firestoreService';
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
} from '../lib/types';

type TabKey =
  | 'overview'
  | 'inbox'
  | 'pending'
  | 'drafts'
  | 'scheduled'
  | 'published'
  | 'all'
  | 'sources'
  | 'categories'
  | 'media'
  | 'facebook'
  | 'automation'
  | 'seo'
  | 'users'
  | 'logs';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
  { key: 'inbox', label: 'নিউজ ইনবক্স', icon: Inbox },
  { key: 'pending', label: 'অনুমোদনের অপেক্ষায়', icon: CheckCircle2 },
  { key: 'drafts', label: 'খসড়া', icon: FileText },
  { key: 'scheduled', label: 'নির্ধারিত সময়', icon: History },
  { key: 'published', label: 'প্রকাশিত সংবাদ', icon: FileText },
  { key: 'sources', label: 'সংবাদ উৎস (RSS)', icon: Rss },
  { key: 'categories', label: 'বিভাগসমূহ', icon: FolderOpen },
  { key: 'media', label: 'মিডিয়া লাইব্রেরি', icon: ImageIcon },
  { key: 'facebook', label: 'ফেসবুক পেজ', icon: Share2 },
  { key: 'automation', label: 'অটোমেশন সেটিংস', icon: Sliders },
  { key: 'seo', label: 'SEO ও সাইট সেটিংস', icon: Settings },
  { key: 'users', label: 'ব্যবহারকারী ও বার্তা', icon: Users },
  { key: 'logs', label: 'কার্যক্রম লগ', icon: History },
];

export function AdminPage() {
  const { user, authReady, isAdmin, isSuperAdmin, adminCheckLoading, signInWithGoogle, logout, getIdToken } =
    useAuth();

  const [tab, setTab] = useState<TabKey>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [banner, setBanner] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [articles, setArticles] = useState<Article[]>([]);
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>(DEFAULT_CATEGORIES.map((c) => ({ id: c.slug, ...c })));
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(DEFAULT_SITE_SETTINGS);
  const [automation, setAutomation] = useState<AutomationConfig>(DEFAULT_AUTOMATION_CONFIG);
  const [socialPosts, setSocialPosts] = useState<SocialPost[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [fbStatus, setFbStatus] = useState<{
    configured: boolean;
    hasPageId: boolean;
    hasAccessToken: boolean;
    apiVersion: string;
    youtubeEnabled: boolean;
  } | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [runningRss, setRunningRss] = useState(false);
  const [generatingItemId, setGeneratingItemId] = useState('');

  // New RSS source form state
  const [newSrcName, setNewSrcName] = useState('');
  const [newSrcUrl, setNewSrcUrl] = useState('');
  const [newSrcRegion, setNewSrcRegion] = useState<'bangladesh' | 'international'>('bangladesh');
  const [newSrcLang, setNewSrcLang] = useState<'bn' | 'en'>('bn');
  const [newSrcCategory, setNewSrcCategory] = useState('bangladesh');

  const notify = (msg: string) => {
    setBanner(msg);
    setErrorMsg('');
    setTimeout(() => setBanner(''), 5000);
  };

  const notifyError = (msg: string) => {
    setErrorMsg(msg);
    setBanner('');
  };

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [arts, srcs, inbx, cats, med, site, auto, soc, lg, adm, msgs] = await Promise.all([
        fetchAllArticlesAdmin(100),
        fetchSources(),
        fetchInboxItems(80),
        fetchCategories(),
        fetchMediaLibrary(),
        fetchPublicSiteSettings(),
        fetchAutomationConfig(),
        fetchSocialPosts(),
        fetchActivityLogs(60),
        fetchAdminUsers(),
        fetchContactMessages(),
      ]);
      setArticles(arts);
      setSources(srcs);
      setInbox(inbx);
      setCategories(cats);
      setMedia(med);
      setSiteSettings(site);
      setAutomation(auto);
      setSocialPosts(soc);
      setLogs(lg);
      setAdminUsers(adm);
      setMessages(msgs);

      const token = await getIdToken();
      if (token) {
        const res = await fetch('/api/facebook/status', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          setFbStatus(await res.json());
        }
      }
    } catch (e) {
      notifyError(e instanceof Error ? e.message : 'ডাটাবেস তথ্য লোড করতে সমস্যা হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, getIdToken]);

  useEffect(() => {
    if (authReady && isAdmin) {
      void loadAll();
    }
  }, [authReady, isAdmin, loadAll]);

  const callAdminApi = async <T,>(url: string, body?: unknown): Promise<T> => {
    const token = await getIdToken();
    if (!token) throw new Error('আবার লগইন করুন।');
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status} ত্রুটি`);
    }
    return data;
  };

  const handleFetchSource = async (src: NewsSource, existingKeys: Set<string>): Promise<number> => {
    try {
      const result = await callAdminApi<{
        count: number;
        items: Array<{
          title: string;
          link: string;
          dedupeKey: string;
          sourceId: string;
          sourceName: string;
          publishedAt: string;
          snippet: string;
          region: 'bangladesh' | 'international';
          suggestedCategory: string;
        }>;
      }>('/api/rss/fetch', {
        feedUrl: src.feedUrl,
        sourceName: src.name,
        sourceId: src.id,
        region: src.region,
        defaultCategory: src.category || (src.region === 'bangladesh' ? 'bangladesh' : 'international'),
        maxItems: automation.maxStoriesPerRun,
      });

      let added = 0;
      for (const item of result.items) {
        const saved = await saveInboxItemIfNew(item, existingKeys);
        if (saved) added += 1;
      }

      await updateNewsSource(src.id, {
        lastFetchedAt: new Date().toISOString(),
        lastStatus: 'ok',
        lastError: '',
      });
      await logActivity({
        action: `RSS সংগ্রহ সম্পন্ন: ${src.name}`,
        actorEmail: user?.email || '',
        actorUid: user?.uid || '',
        targetType: 'source',
        targetId: src.id,
        status: 'success',
        details: `${result.count} টি আইটেম পাওয়া গেছে, ${added} টি নতুন যুক্ত হয়েছে।`,
      });
      return added;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'সংগ্রহ ব্যর্থ হয়েছে';
      await updateNewsSource(src.id, {
        lastFetchedAt: new Date().toISOString(),
        lastStatus: 'error',
        lastError: msg.slice(0, 480),
      });
      await logActivity({
        action: `RSS সংগ্রহ ব্যর্থ: ${src.name}`,
        actorEmail: user?.email || '',
        actorUid: user?.uid || '',
        targetType: 'source',
        targetId: src.id,
        status: 'error',
        details: msg,
      });
      throw e;
    }
  };

  const handleRunRssAll = async () => {
    const enabledSources = sources.filter((s) => s.enabled);
    if (enabledSources.length === 0) {
      notifyError('প্রথমে অন্তত একটি সক্রিয় RSS উৎস যুক্ত করুন।');
      setTab('sources');
      return;
    }
    setRunningRss(true);
    setErrorMsg('');
    const existingKeys = new Set(inbox.map((i) => i.dedupeKey));
    let totalAdded = 0;
    let failures = 0;
    for (const src of enabledSources) {
      try {
        totalAdded += await handleFetchSource(src, existingKeys);
      } catch {
        failures += 1;
      }
    }
    await loadAll();
    setRunningRss(false);
    if (failures > 0) {
      notifyError(`${totalAdded} টি নতুন সংবাদ যুক্ত হয়েছে; ${failures} টি উৎস থেকে সংগ্রহ করা যায়নি।`);
    } else {
      notify(`সংগ্রহ সম্পন্ন: ${totalAdded} টি নতুন সংবাদ ইনবক্সে যুক্ত হয়েছে।`);
    }
  };

  const handleGenerateFromInbox = async (item: InboxItem) => {
    if (!user) return;
    setGeneratingItemId(item.id);
    setErrorMsg('');
    try {
      const generated = await callAdminApi<Partial<Article>>('/api/ai/generate-article', {
        sourceTitle: item.title,
        sourceSnippet: item.snippet || item.title,
        sourceName: item.sourceName,
        sourceUrl: item.link,
        region: item.region,
        writingLanguage: automation.writingLanguage,
        articleLength: automation.articleLength,
      });

      const targetStatus: ArticleStatus =
        automation.publishingMode === 'draft'
          ? 'draft'
          : 'pending_approval';

      const newId = await createArticle({
        title: generated.title || item.title,
        titleEn: generated.titleEn || '',
        slug: generated.slug || `report-${Date.now().toString(36)}`,
        summary: generated.summary || item.snippet?.slice(0, 280) || '',
        summaryEn: generated.summaryEn || '',
        content: generated.content || item.snippet || '',
        contentEn: generated.contentEn || '',
        category: (generated.category as Article['category']) || (item.suggestedCategory as Article['category']) || 'international',
        authorName: 'সংবাদ জানালা ডেস্ক',
        authorUid: user.uid,
        status: targetStatus,
        featured: false,
        isBreaking: false,
        imageUrl: CATEGORY_MAP[String(generated.category || item.suggestedCategory)]?.fallbackImage || '',
        imageCaption: 'সংবাদ জানালার সম্পাদকীয় অলংকরণ — বাস্তব ঘটনার আলোকচিত্র নয়।',
        imageSource: 'সংবাদ জানালা ডিজিটাল ডেস্ক',
        imageLicense: 'Original Editorial Illustration',
        isAiIllustration: true,
        sourceName: item.sourceName,
        sourceUrl: item.link,
        tags: generated.tags || [],
        socialCaption: generated.socialCaption || '',
        verificationNote: generated.verificationNote || `মূল সূত্র: ${item.sourceName}`,
        readTimeMinutes: generated.readTimeMinutes || 2,
      });

      await updateInboxItemStatus(item.id, 'generated', newId);
      await logActivity({
        action: 'এআই বাংলা খসড়া তৈরি',
        actorEmail: user.email || '',
        actorUid: user.uid,
        targetType: 'article',
        targetId: newId,
        status: 'success',
        details: `${generated.title || item.title} (${targetStatus})`,
      });
      await loadAll();
      notify('এআই বাংলা খসড়া তৈরি হয়েছে — অনুমোদনের তালিকায় দেখুন।');
      setTab(targetStatus === 'draft' ? 'drafts' : 'pending');
    } catch (e) {
      notifyError(e instanceof Error ? e.message : 'এআই প্রতিবেদন তৈরি করা যায়নি।');
    } finally {
      setGeneratingItemId('');
    }
  };

  const handleSaveArticle = async (
    data: Omit<Article, 'id' | 'authorUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!user) return;
    if (existingId) {
      await updateArticle(existingId, data);
      await logActivity({
        action: 'প্রতিবেদন হালনাগাদ',
        actorEmail: user.email || '',
        actorUid: user.uid,
        targetType: 'article',
        targetId: existingId,
        status: 'success',
        details: `${data.title} (${data.status})`,
      });
      notify('প্রতিবেদন সফলভাবে হালনাগাদ হয়েছে।');
    } else {
      const id = await createArticle({ ...data, authorUid: user.uid });
      await logActivity({
        action: data.status === 'published' ? 'নতুন সংবাদ প্রকাশিত' : 'নতুন প্রতিবেদন সংরক্ষিত',
        actorEmail: user.email || '',
        actorUid: user.uid,
        targetType: 'article',
        targetId: id,
        status: 'success',
        details: data.title,
      });
      notify(data.status === 'published' ? 'সংবাদটি সফলভাবে প্রকাশিত হয়েছে।' : 'প্রতিবেদন সংরক্ষিত হয়েছে।');
    }
    await loadAll();
  };

  const handleQuickStatus = async (art: Article, nextStatus: ArticleStatus) => {
    if (!user) return;
    await transitionArticleStatus(art.id, nextStatus);
    await logActivity({
      action: `সংবাদের অবস্থা পরিবর্তন: ${nextStatus}`,
      actorEmail: user.email || '',
      actorUid: user.uid,
      targetType: 'article',
      targetId: art.id,
      status: 'success',
      details: art.title,
    });
    await loadAll();
    notify(`“${art.title}” — অবস্থা পরিবর্তিত হয়েছে: ${STATUS_LABELS[nextStatus].bn}`);
  };

  const handleDeleteArticle = async (art: Article) => {
    if (!user) return;
    await removeArticle(art.id);
    await logActivity({
      action: 'প্রতিবেদন মুছে ফেলা হয়েছে',
      actorEmail: user.email || '',
      actorUid: user.uid,
      targetType: 'article',
      targetId: art.id,
      status: 'warning',
      details: art.title,
    });
    await loadAll();
    notify('প্রতিবেদনটি মুছে ফেলা হয়েছে।');
  };

  const handleAddSource = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSrcName.trim() || !newSrcUrl.trim()) return;
    await addNewsSource({
      name: newSrcName,
      feedUrl: newSrcUrl,
      category: newSrcCategory,
      region: newSrcRegion,
      language: newSrcLang,
      fetchIntervalMinutes: 60,
      enabled: true,
    });
    setNewSrcName('');
    setNewSrcUrl('');
    await loadAll();
    notify('নতুন RSS উৎস যুক্ত হয়েছে।');
  };

  const handleExportBackup = () => {
    const backup = {
      exportedAt: new Date().toISOString(),
      portal: 'সংবাদ জানালা (Sangbad Janala)',
      articles,
      sources,
      categories,
      siteSettings,
      automation,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sangbad-janala-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Auth loading & Sign-in gates
  if (!authReady || adminCheckLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6FA] text-[#071B3A] text-sm">
        যাচাই করা হচ্ছে...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center px-4 py-12">
        <SeoHead title="অ্যাডমিন লগইন — সংবাদ জানালা" description="সংবাদ জানালার নিরাপদ সম্পাদকীয় প্যানেল।" />
        <div className="max-w-md w-full bg-white border border-[#DDE3EE] p-8 space-y-6">
          <div>
            <Link to="/" className="text-xs font-semibold text-[#4A5B75] hover:text-[#E51B2A] inline-flex items-center gap-1 mb-4">
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>সংবাদ পোর্টালে ফিরুন</span>
            </Link>
            <h1 className="text-2xl font-bold text-[#071B3A]">সংবাদ জানালা — অ্যাডমিন লগইন</h1>
            <p className="text-sm text-[#4A5B75] mt-2 leading-relaxed">
              সম্পাদকীয় ড্যাশবোর্ডে প্রবেশ করতে আপনার অনুমোদিত ও যাচাইকৃত Google অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full py-3 px-4 bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#E51B2A] transition-colors cursor-pointer"
          >
            Google দিয়ে সাইন ইন করুন
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-white border border-[#DDE3EE] p-8 space-y-4">
          <h1 className="text-xl font-bold text-[#C21422]">প্রবেশাধিকার সংরক্ষিত</h1>
          <p className="text-sm text-[#4A5B75] leading-relaxed">
            আপনার অ্যাকাউন্ট ({user.email}) এই নিউজরুমের অ্যাডমিন তালিকায় নেই। সুপার অ্যাডমিনের মাধ্যমে অনুমতি নিন।
          </p>
          <p className="text-xs text-[#64748B] font-mono break-all">UID: {user.uid}</p>
          <div className="flex gap-3 pt-2">
            <Link to="/" className="px-4 py-2 border border-[#CBD4E4] text-sm font-medium text-[#071B3A]">
              প্রচ্ছদে ফিরুন
            </Link>
            <button type="button" onClick={() => void logout()} className="px-4 py-2 bg-[#071B3A] text-white text-sm font-semibold cursor-pointer">
              লগআউট
            </button>
          </div>
        </div>
      </div>
    );
  }

  const publishedArticles = articles.filter((a) => a.status === 'published');
  const draftArticles = articles.filter((a) => a.status === 'draft');
  const pendingArticles = articles.filter((a) => a.status === 'pending_approval');
  const scheduledArticles = articles.filter((a) => a.status === 'scheduled');
  const failedTasks = logs.filter((l) => l.status === 'error');

  const filteredArticles =
    tab === 'pending'
      ? pendingArticles
      : tab === 'drafts'
      ? draftArticles
      : tab === 'scheduled'
      ? scheduledArticles
      : tab === 'published'
      ? publishedArticles
      : articles;

  const isArticleTab = ['pending', 'drafts', 'scheduled', 'published', 'all'].includes(tab);

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex">
      <SeoHead title="অ্যাডমিন ড্যাশবোর্ড — সংবাদ জানালা" description="সংবাদ জানালার সম্পাদকীয় ও অটোমেশন প্যানেল।" />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#071B3A] text-white border-r border-[#0F2B56]">
        <div className="p-5 border-b border-white/10">
          <Link to="/" className="text-xl font-bold tracking-tight text-white">
            সংবাদ জানালা
          </Link>
          <p className="text-xs text-white/65 mt-0.5">নিউজরুম অ্যাডমিন</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-3">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`w-full flex items-center gap-3 px-5 py-2.5 text-sm text-left transition-colors cursor-pointer ${
                tab === key ? 'bg-[#E51B2A] text-white font-semibold' : 'text-white/80 hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10 space-y-2">
          <p className="text-xs text-white/70 truncate">{user.email}</p>
          <div className="flex items-center gap-2">
            <Link to="/" className="flex-1 text-center py-2 border border-white/25 text-xs hover:bg-white/10">
              সাইট দেখুন
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="p-2 border border-white/25 hover:bg-white/10 cursor-pointer"
              aria-label="লগআউট"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] h-full bg-[#071B3A] text-white flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <span className="font-bold">সংবাদ জানালা</span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-2 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 py-2">
              {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setTab(key);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-5 py-3 text-sm text-left ${
                    tab === key ? 'bg-[#E51B2A] font-semibold' : 'text-white/85'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </nav>
            <div className="p-4 border-t border-white/10 flex gap-2">
              <Link to="/" className="flex-1 text-center py-2 border border-white/25 text-xs">সাইট দেখুন</Link>
              <button type="button" onClick={() => void logout()} className="px-3 py-2 bg-white/10 text-xs">লগআউট</button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white border-b border-[#DDE3EE] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden h-10 w-10 inline-flex items-center justify-center text-[#071B3A] cursor-pointer"
              aria-label="মেনু"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base sm:text-lg font-bold text-[#071B3A] truncate">
              {NAV_ITEMS.find((n) => n.key === tab)?.label || 'ড্যাশবোর্ড'}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportBackup}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 border border-[#CBD4E4] text-xs font-semibold text-[#071B3A] hover:bg-[#F4F6FA] cursor-pointer"
              title="JSON ব্যাকআপ ডাউনলোড"
            >
              <Download className="h-3.5 w-3.5" />
              <span>ব্যাকআপ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingArticle(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#E51B2A] text-white text-xs sm:text-sm font-semibold hover:bg-[#C21422] whitespace-nowrap cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>নতুন সংবাদ</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1200px] w-full mx-auto space-y-5">
          {banner && (
            <div className="bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-900">
              {banner}
            </div>
          )}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 px-4 py-3 text-sm text-[#C21422]">{errorMsg}</div>
          )}

          {loading && (
            <p className="text-xs text-[#4A5B75]">ডাটাবেস থেকে তথ্য হালনাগাদ হচ্ছে...</p>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'প্রকাশিত সংবাদ', val: publishedArticles.length, go: 'published' as TabKey },
                  { label: 'অনুমোদনের অপেক্ষায়', val: pendingArticles.length, go: 'pending' as TabKey },
                  { label: 'খসড়া প্রতিবেদন', val: draftArticles.length, go: 'drafts' as TabKey },
                  { label: 'নির্ধারিত প্রকাশনা', val: scheduledArticles.length, go: 'scheduled' as TabKey },
                  { label: 'সংবাদ উৎস (RSS)', val: sources.length, go: 'sources' as TabKey },
                  { label: 'ব্যর্থ অটোমেশন কাজ', val: failedTasks.length, go: 'logs' as TabKey },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setTab(stat.go)}
                    className="bg-white border border-[#DDE3EE] p-5 text-left hover:border-[#071B3A] transition-colors cursor-pointer"
                  >
                    <p className="text-xs text-[#4A5B75]">{stat.label}</p>
                    <p className="text-3xl font-bold text-[#071B3A] mt-2 font-mono tabular-nums">
                      {toBengaliDigits(stat.val)}
                    </p>
                  </button>
                ))}
              </div>

              <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-[#071B3A]">দ্রুত কার্যক্রম</h2>
                  <p className="text-xs text-[#4A5B75] mt-1">
                    প্রথমবার ব্যবহারে বিভাগ ও ডিফল্ট সেটিংস প্রস্তুত করুন অথবা RSS উৎস থেকে নতুন খবর সংগ্রহ করুন।
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await initializePortalDefaults(user.uid);
                      await loadAll();
                      notify('বিভাগসমূহ, সাইট সেটিংস ও সম্পাদকীয় অলংকরণ প্রস্তুত করা হয়েছে।');
                    }}
                    className="px-4 py-2.5 border border-[#071B3A] text-sm font-semibold text-[#071B3A] cursor-pointer"
                  >
                    ডিফল্ট সেটআপ করুন
                  </button>
                  <button
                    type="button"
                    onClick={handleRunRssAll}
                    disabled={runningRss}
                    className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#071B3A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                  >
                    <RefreshCw className={`h-4 w-4 ${runningRss ? 'animate-spin' : ''}`} />
                    <span>{runningRss ? 'সংগ্রহ হচ্ছে...' : 'এখনই RSS সংগ্রহ করুন'}</span>
                  </button>
                </div>
              </div>

              <ActivityLogsPanel logs={logs.slice(0, 8)} />
            </div>
          )}

          {/* NEWS INBOX */}
          {tab === 'inbox' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DDE3EE] p-4">
                <p className="text-sm text-[#4A5B75]">
                  RSS উৎস থেকে সংগৃহীত নতুন সংবাদ ({toBengaliDigits(inbox.filter((i) => i.status === 'new').length)} টি অপেক্ষমাণ)
                </p>
                <button
                  type="button"
                  onClick={handleRunRssAll}
                  disabled={runningRss}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#071B3A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`h-4 w-4 ${runningRss ? 'animate-spin' : ''}`} />
                  <span>{runningRss ? 'সংগ্রহ হচ্ছে...' : 'সংগ্রহ চালান'}</span>
                </button>
              </div>
              {inbox.length === 0 ? (
                <div className="bg-white border border-[#DDE3EE] p-8 text-center text-sm text-[#4A5B75]">
                  ইনবক্সে এখনো কোনো সংবাদ নেই। প্রথমে “সংবাদ উৎস (RSS)” থেকে একটি ফিড যুক্ত করে সংগ্রহ চালান।
                </div>
              ) : (
                <div className="space-y-3">
                  {inbox.map((item) => (
                    <div key={item.id} className="bg-white border border-[#DDE3EE] p-4 sm:p-5 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5B75]">
                        <span className="font-semibold text-[#E51B2A]">{item.sourceName}</span>
                        <span>·</span>
                        <span>{item.region === 'bangladesh' ? 'বাংলাদেশ' : 'আন্তর্জাতিক'}</span>
                        <span>·</span>
                        <span>{item.status}</span>
                      </div>
                      <h3 className="text-base font-bold text-[#071B3A]">{item.title}</h3>
                      {item.snippet && <p className="text-sm text-[#4A5B75] line-clamp-2">{item.snippet}</p>}
                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        {item.status === 'new' && (
                          <>
                            <button
                              type="button"
                              disabled={generatingItemId === item.id}
                              onClick={() => handleGenerateFromInbox(item)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#E51B2A] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              <span>
                                {generatingItemId === item.id ? 'তৈরি হচ্ছে...' : 'এআই বাংলা খসড়া তৈরি করুন'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await updateInboxItemStatus(item.id, 'ignored');
                                await loadAll();
                              }}
                              className="px-3.5 py-2 border border-[#CBD4E4] text-xs font-medium text-[#4A5B75] cursor-pointer"
                            >
                              বাদ দিন
                            </button>
                          </>
                        )}
                        <a
                          href={item.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-[#071B3A] hover:underline px-2"
                        >
                          মূল সূত্র দেখুন
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ARTICLES MANAGEMENT */}
          {isArticleTab && (
            <div className="space-y-4">
              {filteredArticles.length === 0 ? (
                <div className="bg-white border border-[#DDE3EE] p-8 text-center text-sm text-[#4A5B75]">
                  এই তালিকায় এখনো কোনো প্রতিবেদন নেই।
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredArticles.map((art) => (
                    <div key={art.id} className="bg-white border border-[#DDE3EE] p-4 sm:p-5 flex flex-col gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5B75] mb-1">
                            <span className="text-[#E51B2A] font-medium">
                              {CATEGORY_MAP[art.category]?.nameBn || art.category}
                            </span>
                            <span>·</span>
                            <span className={`font-semibold ${STATUS_LABELS[art.status]?.cls || ''}`}>
                              {STATUS_LABELS[art.status]?.bn || art.status}
                            </span>
                            {art.publishedAt && (
                              <>
                                <span>·</span>
                                <span>{formatNewsDate(art.publishedAt, 'bn')}</span>
                              </>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[#071B3A]">{art.title}</h3>
                          <p className="text-xs text-[#4A5B75] mt-1 line-clamp-2">{art.summary}</p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E7ECF4]">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingArticle(art);
                            setEditorOpen(true);
                          }}
                          className="px-3.5 py-2 border border-[#071B3A] text-xs font-semibold text-[#071B3A] cursor-pointer"
                        >
                          সম্পাদনা
                        </button>
                        {art.status !== 'published' && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStatus(art, 'published')}
                            className="inline-flex items-center gap-1 px-3.5 py-2 bg-[#E51B2A] text-white text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>অনুমোদন ও প্রকাশ</span>
                          </button>
                        )}
                        {art.status === 'published' && (
                          <>
                            <Link
                              to={`/article/${art.slug}`}
                              className="px-3.5 py-2 border border-[#CBD4E4] text-xs font-semibold text-[#071B3A]"
                            >
                              দেখুন
                            </Link>
                            <button
                              type="button"
                              onClick={() => void handleQuickStatus(art, 'unpublished')}
                              className="px-3.5 py-2 border border-[#CBD4E4] text-xs font-medium text-[#4A5B75] cursor-pointer"
                            >
                              অপ্রকাশিত করুন
                            </button>
                          </>
                        )}
                        {art.status === 'pending_approval' && (
                          <button
                            type="button"
                            onClick={() => void handleQuickStatus(art, 'rejected')}
                            className="inline-flex items-center gap-1 px-3.5 py-2 border border-red-200 text-xs font-semibold text-[#C21422] cursor-pointer"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            <span>বাতিল</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleDeleteArticle(art)}
                          className="ml-auto inline-flex items-center gap-1 px-3 py-2 text-xs text-[#C21422] hover:bg-red-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* RSS SOURCES */}
          {tab === 'sources' && (
            <div className="space-y-6">
              <form onSubmit={handleAddSource} className="bg-white border border-[#DDE3EE] p-5 space-y-4">
                <h2 className="text-base font-bold text-[#071B3A]">নতুন RSS সংবাদ উৎস যুক্ত করুন</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <input required value={newSrcName} onChange={(e) => setNewSrcName(e.target.value)} placeholder="উৎসের নাম" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
                  <input required type="url" value={newSrcUrl} onChange={(e) => setNewSrcUrl(e.target.value)} placeholder="https://example.com/rss.xml" className="sm:col-span-2 border border-[#CBD4E4] px-3 py-2 text-sm" />
                  <select value={newSrcRegion} onChange={(e) => setNewSrcRegion(e.target.value as 'bangladesh' | 'international')} className="border border-[#CBD4E4] bg-white px-3 py-2 text-sm">
                    <option value="bangladesh">বাংলাদেশ</option>
                    <option value="international">আন্তর্জাতিক</option>
                  </select>
                  <button type="submit" className="bg-[#071B3A] text-white text-sm font-semibold px-4 py-2 cursor-pointer">
                    যুক্ত করুন
                  </button>
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  <select value={newSrcLang} onChange={(e) => setNewSrcLang(e.target.value as 'bn' | 'en')} className="border border-[#CBD4E4] bg-white px-2.5 py-1.5">
                    <option value="bn">বাংলা ফিড</option>
                    <option value="en">ইংরেজি ফিড</option>
                  </select>
                  <select value={newSrcCategory} onChange={(e) => setNewSrcCategory(e.target.value)} className="border border-[#CBD4E4] bg-white px-2.5 py-1.5">
                    {DEFAULT_CATEGORIES.map((c) => (
                      <option key={c.slug} value={c.slug}>{c.nameBn}</option>
                    ))}
                  </select>
                </div>
              </form>

              {/* Suggested trusted RSS feeds */}
              <div className="bg-white border border-[#DDE3EE] p-5">
                <h3 className="text-sm font-bold text-[#071B3A] mb-3">প্রস্তাবিত পাবলিক RSS উৎস (এক ক্লিকে যোগ করুন)</h3>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_RSS_SOURCES.map((s) => (
                    <button
                      key={s.feedUrl}
                      type="button"
                      onClick={async () => {
                        if (sources.some((x) => x.feedUrl === s.feedUrl)) {
                          notify('এই উৎসটি ইতোমধ্যেই যুক্ত রয়েছে।');
                          return;
                        }
                        await addNewsSource({ ...s, enabled: true });
                        await loadAll();
                        notify(`${s.name} যুক্ত হয়েছে।`);
                      }}
                      className="px-3 py-1.5 border border-[#CBD4E4] text-xs font-medium text-[#071B3A] hover:border-[#E51B2A] cursor-pointer"
                    >
                      + {s.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {sources.map((src) => (
                  <div key={src.id} className="bg-white border border-[#DDE3EE] p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#071B3A]">{src.name}</p>
                        <p className="text-xs text-[#4A5B75] font-mono break-all">{src.feedUrl}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold ${
                          src.lastStatus === 'error'
                            ? 'text-[#C21422]'
                            : src.lastStatus === 'ok'
                            ? 'text-emerald-700'
                            : 'text-[#4A5B75]'
                        }`}
                      >
                        {src.lastStatus === 'error' ? 'ত্রুটি' : src.lastStatus === 'ok' ? 'সফল' : 'অপেক্ষমাণ'}
                      </span>
                    </div>
                    {src.lastError && <p className="text-xs text-[#C21422]">{src.lastError}</p>}
                    <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={src.enabled}
                          onChange={async (e) => {
                            await updateNewsSource(src.id, { enabled: e.target.checked });
                            await loadAll();
                          }}
                        />
                        <span>{src.enabled ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={async () => {
                          setRunningRss(true);
                          try {
                            const count = await handleFetchSource(src, new Set(inbox.map((i) => i.dedupeKey)));
                            notify(`${src.name}: ${count} টি নতুন সংবাদ পাওয়া গেছে।`);
                          } catch (e) {
                            notifyError(e instanceof Error ? e.message : 'সংগ্রহ ব্যর্থ');
                          } finally {
                            await loadAll();
                            setRunningRss(false);
                          }
                        }}
                        className="font-semibold text-[#071B3A] hover:underline cursor-pointer"
                      >
                        এখনই আনুন
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteNewsSource(src.id);
                          await loadAll();
                        }}
                        className="ml-auto font-semibold text-[#C21422] cursor-pointer"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <CategoriesPanel
              categories={categories}
              onSaveCategory={async (cat) => {
                await saveCategory(cat);
                await loadAll();
                notify('বিভাগ হালনাগাদ হয়েছে।');
              }}
            />
          )}

          {tab === 'media' && (
            <MediaLibraryPanel
              mediaAssets={media}
              onSearchFreeMedia={async (query) => {
                const res = await callAdminApi<{ items: FreeMediaCandidate[] }>('/api/media/search-free', { query });
                return res.items || [];
              }}
              onAddMedia={async (asset) => {
                await addMediaAsset({ ...asset, uploadedBy: user.uid });
                await loadAll();
                notify('মিডিয়া যুক্ত হয়েছে।');
              }}
              onDeleteMedia={async (id) => {
                await deleteMediaAsset(id);
                await loadAll();
                notify('মিডিয়া মুছে ফেলা হয়েছে।');
              }}
            />
          )}

          {tab === 'facebook' && (
            <AdminSocialPanel
              publishedArticles={publishedArticles}
              socialPosts={socialPosts}
              fbStatus={fbStatus}
              onGenerateCaption={async (art) => {
                const res = await callAdminApi<{ caption: string }>('/api/ai/generate-caption', {
                  title: art.title,
                  summary: art.summary,
                  sourceName: art.sourceName || 'সংবাদ জানালা',
                });
                return res.caption;
              }}
              onPublishOrQueue={async ({ article, caption, scheduledAt, mode }) => {
                const linkUrl = `${window.location.origin}/article/${article.slug}`;
                if (mode === 'save_manual') {
                  await createSocialPost({
                    articleId: article.id,
                    articleTitle: article.title,
                    articleSlug: article.slug,
                    platform: 'facebook',
                    caption,
                    imageUrl: article.imageUrl || '',
                    linkUrl,
                    status: 'manual_ready',
                    scheduledAt: scheduledAt || '',
                  });
                  await loadAll();
                  return;
                }
                const apiRes = await callAdminApi<{ externalPostId: string; scheduled: boolean }>(
                  '/api/facebook/publish',
                  {
                    caption,
                    linkUrl,
                    imageUrl:
                      article.imageUrl?.startsWith('https://') || article.imageUrl?.startsWith('/src/assets/')
                        ? article.imageUrl
                        : '',
                    scheduledPublishTime: scheduledAt ? Math.floor(Date.parse(scheduledAt) / 1000) : undefined,
                  }
                );
                await createSocialPost({
                  articleId: article.id,
                  articleTitle: article.title,
                  articleSlug: article.slug,
                  platform: 'facebook',
                  caption,
                  imageUrl: article.imageUrl || '',
                  linkUrl,
                  status: apiRes.scheduled ? 'scheduled' : 'published',
                  publishedAt: apiRes.scheduled ? '' : new Date().toISOString(),
                  scheduledAt: scheduledAt || '',
                  externalPostId: apiRes.externalPostId,
                });
                await loadAll();
              }}
            />
          )}

          {tab === 'automation' && (
            <AutomationSettingsPanel
              config={automation}
              running={runningRss}
              onRunNow={handleRunRssAll}
              onSave={async (next) => {
                await saveAutomationConfig(next);
                setAutomation(next);
                await logActivity({
                  action: 'অটোমেশন সেটিংস পরিবর্তন',
                  actorEmail: user.email || '',
                  actorUid: user.uid,
                  status: 'info',
                  details: `মোড: ${next.publishingMode}, সক্রিয়: ${next.enabled}`,
                });
                await loadAll();
              }}
            />
          )}

          {tab === 'seo' && (
            <SiteAndSeoSettingsPanel
              settings={siteSettings}
              onSave={async (next) => {
                await savePublicSiteSettings(next);
                setSiteSettings(next);
              }}
            />
          )}

          {tab === 'users' && (
            <UsersAndMessagesPanel
              admins={adminUsers}
              messages={messages}
              isSuperAdmin={isSuperAdmin}
              onAddEditor={async (uid, email, name) => {
                await addAdminEditor(uid, email, name, user.uid);
                await loadAll();
                notify('নতুন সম্পাদক যুক্ত হয়েছে।');
              }}
              onRemoveEditor={async (uid) => {
                await removeAdminEditor(uid);
                await loadAll();
                notify('সম্পাদক অপসারণ করা হয়েছে।');
              }}
              onMarkMessage={async (id, status) => {
                await updateContactMessageStatus(id, status);
                await loadAll();
              }}
            />
          )}

          {tab === 'logs' && <ActivityLogsPanel logs={logs} />}
        </main>
      </div>

      {editorOpen && (
        <ArticleEditorModal
          article={editingArticle}
          defaultStatus={automation.publishingMode === 'draft' ? 'draft' : 'pending_approval'}
          mediaAssets={media}
          authorNameDefault={user.displayName || 'সংবাদ জানালা ডেস্ক'}
          onClose={() => {
            setEditorOpen(false);
            setEditingArticle(null);
          }}
          onSave={handleSaveArticle}
          onSearchFreeMedia={async (query) => {
            const res = await callAdminApi<{ items: FreeMediaCandidate[] }>('/api/media/search-free', { query });
            return res.items || [];
          }}
          onGenerateAi={async (payload) => {
            return callAdminApi<Partial<Article>>('/api/ai/generate-article', {
              ...payload,
              region: 'bangladesh',
              writingLanguage: automation.writingLanguage,
              articleLength: automation.articleLength,
            });
          }}
        />
      )}
    </div>
  );
}
