import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, Play, ExternalLink, Search, ShieldCheck } from 'lucide-react';
import { ADMIN_BOOTSTRAP_EMAIL, EDITORIAL_ILLUSTRATIONS, formatNewsDate } from '../../lib/constants';
import type { FreeMediaCandidate } from './ArticleEditorModal';
import type {
  ActivityLog,
  AdminUserRecord,
  AutomationConfig,
  CategoryRecord,
  ContactMessage,
  MediaAsset,
  PublicSiteSettings,
} from '../../lib/types';

export function AutomationSettingsPanel({
  config,
  onSave,
  onRunNow,
  running,
}: {
  config: AutomationConfig;
  onSave: (next: AutomationConfig) => Promise<void>;
  onRunNow: () => Promise<void>;
  running: boolean;
}) {
  const [form, setForm] = useState<AutomationConfig>(config);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setForm(config);
  }, [config]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    await onSave(form);
    setSavedMsg('অটোমেশন সেটিংস সংরক্ষিত হয়েছে।');
  };

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-[#DDE3EE] p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE3EE] pb-4">
        <div>
          <h2 className="text-lg font-bold text-[#071B3A]">অটোমেশন সেটিংস</h2>
          <p className="text-xs text-[#4A5B75] mt-0.5">ডিফল্ট প্রকাশনা মোড: অনুমোদন (Approval Required)</p>
        </div>
        <button
          type="button"
          onClick={onRunNow}
          disabled={running}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#E51B2A] text-white text-sm font-semibold hover:bg-[#C21422] disabled:opacity-60 cursor-pointer"
        >
          <Play className="h-4 w-4" />
          <span>{running ? 'চলছে...' : 'এখনই সংগ্রহ চালান'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="sm:col-span-2 flex items-center gap-3 p-3.5 bg-[#F4F6FA] border border-[#DDE3EE] text-sm font-semibold text-[#071B3A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          />
          <span>স্বয়ংক্রিয় সংবাদ সংগ্রহ চালু রাখুন (বন্ধ করলে কেবল ম্যানুয়ালি চলবে)</span>
        </label>

        <div>
          <label className="block text-xs font-semibold text-[#071B3A] mb-1">প্রকাশনা মোড</label>
          <select
            value={form.publishingMode}
            onChange={(e) =>
              setForm({
                ...form,
                publishingMode: e.target.value as AutomationConfig['publishingMode'],
                requireApproval: e.target.value === 'approval',
              })
            }
            className="w-full border border-[#CBD4E4] bg-white px-3 py-2.5 text-sm"
          >
            <option value="draft">মোড A — খসড়া (Draft Only)</option>
            <option value="approval">মোড B — অনুমোদন (ডিফল্ট)</option>
            <option value="scheduled">মোড C — নির্ধারিত সময় (Scheduled)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B3A] mb-1">সংগ্রহের বিরতি (মিনিট)</label>
          <input
            type="number"
            min={15}
            max={1440}
            value={form.fetchIntervalMinutes}
            onChange={(e) => setForm({ ...form, fetchIntervalMinutes: Number(e.target.value) || 60 })}
            className="w-full border border-[#CBD4E4] px-3 py-2.5 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B3A] mb-1">প্রতি বারে সর্বোচ্চ সংবাদ</label>
          <input
            type="number"
            min={1}
            max={25}
            value={form.maxStoriesPerRun}
            onChange={(e) => setForm({ ...form, maxStoriesPerRun: Number(e.target.value) || 10 })}
            className="w-full border border-[#CBD4E4] px-3 py-2.5 text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B3A] mb-1">অঞ্চল ফিল্টার</label>
          <select
            value={form.regionFilter}
            onChange={(e) => setForm({ ...form, regionFilter: e.target.value as AutomationConfig['regionFilter'] })}
            className="w-full border border-[#CBD4E4] bg-white px-3 py-2.5 text-sm"
          >
            <option value="all">বাংলাদেশ ও আন্তর্জাতিক</option>
            <option value="bangladesh">শুধু বাংলাদেশ</option>
            <option value="international">শুধু আন্তর্জাতিক</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B3A] mb-1">লেখার ভাষা</label>
          <select
            value={form.writingLanguage}
            onChange={(e) =>
              setForm({ ...form, writingLanguage: e.target.value as AutomationConfig['writingLanguage'] })
            }
            className="w-full border border-[#CBD4E4] bg-white px-3 py-2.5 text-sm"
          >
            <option value="bn">প্রাথমিক বাংলা</option>
            <option value="bn_en">বাংলা + সংক্ষিপ্ত ইংরেজি</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#071B3A] mb-1">প্রতিবেদনের দৈর্ঘ্য</label>
          <select
            value={form.articleLength}
            onChange={(e) => setForm({ ...form, articleLength: e.target.value as AutomationConfig['articleLength'] })}
            className="w-full border border-[#CBD4E4] bg-white px-3 py-2.5 text-sm"
          >
            <option value="short">সংক্ষিপ্ত (১৫০-২২০ শব্দ)</option>
            <option value="standard">মানক (২৫০-৪০০ শব্দ)</option>
            <option value="detailed">বিস্তারিত (৪৫০-৬৫০ শব্দ)</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-sm text-[#071B3A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.duplicateDetection}
            onChange={(e) => setForm({ ...form, duplicateDetection: e.target.checked })}
          />
          <span>ডুপ্লিকেট সংবাদ শনাক্তকরণ চালু</span>
        </label>

        <label className="flex items-center gap-2 text-sm text-[#071B3A] cursor-pointer">
          <input
            type="checkbox"
            checked={form.requireApproval}
            onChange={(e) => setForm({ ...form, requireApproval: e.target.checked })}
          />
          <span>প্রকাশের আগে সম্পাদকীয় অনুমোদন বাধ্যতামূলক</span>
        </label>
      </div>

      <div className="flex items-center gap-4 pt-2">
        <button type="submit" className="px-5 py-2.5 bg-[#071B3A] text-white text-sm font-semibold cursor-pointer">
          সেটিংস সংরক্ষণ করুন
        </button>
        {savedMsg && <span className="text-sm text-emerald-700 font-medium">{savedMsg}</span>}
      </div>
    </form>
  );
}

export function CategoriesPanel({
  categories,
  onSaveCategory,
}: {
  categories: CategoryRecord[];
  onSaveCategory: (cat: CategoryRecord) => Promise<void>;
}) {
  return (
    <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6">
      <h2 className="text-lg font-bold text-[#071B3A] mb-4">সংবাদ বিভাগসমূহ</h2>
      <div className="divide-y divide-[#E7ECF4]">
        {categories.map((cat) => (
          <div key={cat.slug} className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-[#071B3A]">
                {cat.nameBn} <span className="text-xs text-[#4A5B75] font-normal">({cat.nameEn})</span>
              </p>
              <p className="text-xs text-[#64748B] font-mono">/category/{cat.slug}</p>
            </div>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={cat.enabled}
                onChange={(e) => onSaveCategory({ ...cat, enabled: e.target.checked })}
              />
              <span>{cat.enabled ? 'সক্রিয়' : 'নিষ্ক্রিয়'}</span>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MediaLibraryPanel({
  mediaAssets,
  onAddMedia,
  onDeleteMedia,
  onSearchFreeMedia,
}: {
  mediaAssets: MediaAsset[];
  onAddMedia: (asset: Omit<MediaAsset, 'id' | 'uploadedBy' | 'createdAt'>) => Promise<void>;
  onDeleteMedia: (id: string) => Promise<void>;
  onSearchFreeMedia?: (query: string) => Promise<FreeMediaCandidate[]>;
}) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [source, setSource] = useState('');
  const [license, setLicense] = useState('');
  const [isAi, setIsAi] = useState(false);
  const [freeQuery, setFreeQuery] = useState('');
  const [freeResults, setFreeResults] = useState<FreeMediaCandidate[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchMsg, setSearchMsg] = useState('');

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !url.trim()) return;
    await onAddMedia({
      title,
      url,
      source: source || 'Authorized Source',
      license: license || 'Licensed / Public Domain',
      caption: '',
      isAiIllustration: isAi,
    });
    setTitle('');
    setUrl('');
    setSource('');
    setLicense('');
    setIsAi(false);
  };

  return (
    <div className="space-y-6">
      {onSearchFreeMedia && (
        <div className="bg-white border border-[#DDE3EE] p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold text-[#071B3A]">কপিরাইট-মুক্ত ছবি খুঁজুন (Wikimedia Commons)</h2>
            <p className="text-xs text-[#4A5B75] mt-0.5">
              শুধুমাত্র Creative Commons ও Public Domain লাইসেন্সযুক্ত ছবি স্বয়ংক্রিয় ক্রেডিটসহ যুক্ত করুন।
            </p>
          </div>
          <div className="flex gap-2">
            <input
              value={freeQuery}
              onChange={(e) => setFreeQuery(e.target.value)}
              placeholder="ইংরেজিতে লিখুন (যেমন: Dhaka, Bangladesh cricket, parliament, technology)"
              className="flex-1 border border-[#CBD4E4] px-3 py-2 text-sm"
            />
            <button
              type="button"
              disabled={searching}
              onClick={async () => {
                if (freeQuery.trim().length < 2) return;
                setSearching(true);
                setSearchMsg('');
                try {
                  const res = await onSearchFreeMedia(freeQuery.trim());
                  setFreeResults(res);
                  if (res.length === 0) {
                    setSearchMsg('কোনো লাইসেন্সড ছবি পাওয়া যায়নি। অন্য ইংরেজি শব্দ দিয়ে চেষ্টা করুন।');
                  }
                } catch (e) {
                  setSearchMsg(e instanceof Error ? e.message : 'ছবি খোঁজা যায়নি।');
                } finally {
                  setSearching(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#E51B2A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              <Search className="h-4 w-4" />
              <span>{searching ? 'খুঁজছে...' : 'খুঁজুন'}</span>
            </button>
          </div>
          {searchMsg && <p className="text-xs text-[#4A5B75]">{searchMsg}</p>}
          {freeResults.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {freeResults.map((img) => (
                <div key={img.id} className="border border-[#DDE3EE] overflow-hidden flex flex-col">
                  <img src={img.url} alt={img.title} referrerPolicy="no-referrer" className="w-full aspect-[4/3] object-cover" />
                  <div className="p-3 flex-1 flex flex-col gap-1.5">
                    <p className="text-xs font-bold text-[#071B3A] line-clamp-1">{img.title}</p>
                    <p className="text-[11px] text-[#4A5B75] line-clamp-1">সূত্র: {img.source}</p>
                    <p className="text-[11px] text-emerald-700 font-medium">{img.license}</p>
                    <button
                      type="button"
                      onClick={async () => {
                        await onAddMedia({
                          title: img.title,
                          url: img.url,
                          source: img.source,
                          license: img.license,
                          caption: img.caption,
                          isAiIllustration: false,
                        });
                      }}
                      className="mt-auto px-3 py-1.5 bg-[#071B3A] text-white text-xs font-semibold hover:bg-[#E51B2A] cursor-pointer"
                    >
                      লাইব্রেরিতে সংরক্ষণ করুন
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleAdd} className="bg-white border border-[#DDE3EE] p-5 space-y-3">
        <h2 className="text-base font-bold text-[#071B3A]">ম্যানুয়ালি অনুমোদিত ছবি যুক্ত করুন</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="ছবির শিরোনাম" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input required value={source} onChange={(e) => setSource(e.target.value)} placeholder="উৎস / আলোকচিত্রী" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input required value={license} onChange={(e) => setLicense(e.target.value)} placeholder="লাইসেন্স (যেমন: CC BY 4.0 / Public Domain)" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#071B3A]">
            <input type="checkbox" checked={isAi} onChange={(e) => setIsAi(e.target.checked)} />
            <span>এটি এআই-তৈরি সম্পাদকীয় অলংকরণ</span>
          </label>
          <button type="submit" className="px-4 py-2 bg-[#071B3A] text-white text-sm font-semibold cursor-pointer">
            যুক্ত করুন
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {EDITORIAL_ILLUSTRATIONS.map((img) => (
          <div key={img.id} className="bg-white border border-[#DDE3EE] overflow-hidden">
            <img src={img.url} alt={img.title} className="w-full aspect-[4/3] object-cover" />
            <div className="p-3">
              <p className="text-sm font-semibold text-[#071B3A]">{img.title}</p>
              <p className="text-xs text-[#4A5B75] mt-1">{img.license} · বিল্ট-ইন</p>
            </div>
          </div>
        ))}
        {mediaAssets
          .filter((m) => !EDITORIAL_ILLUSTRATIONS.some((e) => e.url === m.url))
          .map((m) => (
            <div key={m.id} className="bg-white border border-[#DDE3EE] overflow-hidden">
              <img src={m.url} alt={m.title} referrerPolicy="no-referrer" className="w-full aspect-[4/3] object-cover" />
              <div className="p-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#071B3A] truncate">{m.title}</p>
                  <p className="text-xs text-[#4A5B75] mt-0.5">{m.source} · {m.license}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteMedia(m.id)}
                  className="p-1.5 text-[#C21422] hover:bg-red-50 cursor-pointer"
                  aria-label="মুছে ফেলুন"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export function SiteAndSeoSettingsPanel({
  settings,
  onSave,
}: {
  settings: PublicSiteSettings;
  onSave: (next: PublicSiteSettings) => Promise<void>;
}) {
  const [form, setForm] = useState<PublicSiteSettings>(settings);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSave(form);
    setMsg('ওয়েবসাইট ও SEO সেটিংস সংরক্ষিত হয়েছে।');
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#DDE3EE] p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-bold text-[#071B3A]">ওয়েবসাইট ও SEO সেটিংস</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input value={form.siteNameBn} onChange={(e) => setForm({ ...form, siteNameBn: e.target.value })} placeholder="সাইটের বাংলা নাম" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input value={form.siteNameEn} onChange={(e) => setForm({ ...form, siteNameEn: e.target.value })} placeholder="Site Name (EN)" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input value={form.taglineBn} onChange={(e) => setForm({ ...form, taglineBn: e.target.value })} placeholder="ট্যাগলাইন (বাংলা)" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input value={form.contactEmail || ''} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} placeholder="যোগাযোগ ইমেইল" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input value={form.facebookUrl || ''} onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })} placeholder="Facebook Page URL" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <input value={form.officeAddressBn || ''} onChange={(e) => setForm({ ...form, officeAddressBn: e.target.value })} placeholder="অফিস ঠিকানা" className="border border-[#CBD4E4] px-3 py-2 text-sm" />
          <textarea rows={2} value={form.seoDescriptionBn || ''} onChange={(e) => setForm({ ...form, seoDescriptionBn: e.target.value })} placeholder="SEO Meta Description (বাংলা)" className="sm:col-span-2 border border-[#CBD4E4] px-3 py-2 text-sm" />
          <textarea rows={2} value={form.editorNoteBn || ''} onChange={(e) => setForm({ ...form, editorNoteBn: e.target.value })} placeholder="ফুটার সম্পাদকীয় নোট" className="sm:col-span-2 border border-[#CBD4E4] px-3 py-2 text-sm" />
        </div>
        <div className="flex items-center gap-4">
          <button type="submit" className="px-5 py-2.5 bg-[#071B3A] text-white text-sm font-semibold cursor-pointer">
            সংরক্ষণ করুন
          </button>
          {msg && <span className="text-sm text-emerald-700 font-medium">{msg}</span>}
        </div>
      </form>

      <div className="bg-white border border-[#DDE3EE] p-5 space-y-2 text-sm">
        <h3 className="font-bold text-[#071B3A] mb-2">স্বয়ংক্রিয় SEO ফাইলসমূহ</h3>
        <div className="flex flex-wrap gap-4">
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#E51B2A] font-medium hover:underline">
            <span>sitemap.xml</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#E51B2A] font-medium hover:underline">
            <span>robots.txt</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <a href="/rss.xml" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#E51B2A] font-medium hover:underline">
            <span>rss.xml</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}

export function UsersAndMessagesPanel({
  messages,
  onMarkMessage,
}: {
  admins: AdminUserRecord[];
  messages: ContactMessage[];
  isSuperAdmin: boolean;
  onAddEditor: (uid: string, email: string, name: string) => Promise<void>;
  onRemoveEditor: (uid: string) => Promise<void>;
  onMarkMessage: (id: string, status: 'read' | 'replied') => Promise<void>;
}) {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="text-lg font-bold text-[#071B3A]">একক মালিকানা সুরক্ষা (Owner-Only Admin Lock)</h2>
            <p className="text-sm text-[#4A5B75] mt-1 leading-relaxed">
              এই প্যানেলটি শুধুমাত্র <span className="font-mono font-semibold text-[#071B3A]">{ADMIN_BOOTSTRAP_EMAIL}</span> অ্যাকাউন্টের জন্য সংরক্ষিত। ডাটাবেস রুলস এবং ব্যাকএন্ড API উভয় স্তরেই অন্য কোনো অ্যাকাউন্টের অ্যাডমিন প্রবেশাধিকার সম্পূর্ণ বন্ধ রাখা হয়েছে।
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6">
        <h3 className="text-base font-bold text-[#071B3A] mb-3">পাঠকদের বার্তা ({messages.length})</h3>
        {messages.length === 0 ? (
          <p className="text-sm text-[#4A5B75]">কোনো বার্তা জমা হয়নি।</p>
        ) : (
          <div className="divide-y divide-[#E7ECF4] text-sm">
            {messages.map((m) => (
              <div key={m.id} className="py-4 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#071B3A]">{m.subject}</p>
                  <span className="text-xs text-[#4A5B75]">{m.status}</span>
                </div>
                <p className="text-xs text-[#4A5B75]">{m.name} · {m.email}</p>
                <p className="text-sm text-[#1E304C] pt-1 leading-relaxed">{m.message}</p>
                {m.status !== 'replied' && (
                  <div className="pt-2 flex gap-3 text-xs font-semibold">
                    <button type="button" onClick={() => onMarkMessage(m.id, 'read')} className="text-[#071B3A] hover:underline cursor-pointer">
                      পঠিত চিহ্নিত করুন
                    </button>
                    <button type="button" onClick={() => onMarkMessage(m.id, 'replied')} className="text-emerald-700 hover:underline cursor-pointer">
                      উত্তর দেওয়া হয়েছে
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function ActivityLogsPanel({ logs }: { logs: ActivityLog[] }) {
  return (
    <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6">
      <h2 className="text-lg font-bold text-[#071B3A] mb-4">কার্যক্রম লগ (Activity Logs)</h2>
      {logs.length === 0 ? (
        <p className="text-sm text-[#4A5B75]">এখনো কোনো কার্যক্রম নথিভুক্ত হয়নি।</p>
      ) : (
        <div className="divide-y divide-[#E7ECF4]">
          {logs.map((log) => (
            <div key={log.id} className="py-3 flex flex-wrap items-start justify-between gap-2 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[#071B3A]">{log.action}</p>
                {log.details && <p className="text-xs text-[#4A5B75] mt-0.5">{log.details}</p>}
                <p className="text-xs text-[#64748B] mt-0.5">{log.actorEmail}</p>
              </div>
              <div className="text-right text-xs shrink-0">
                <span
                  className={`font-semibold ${
                    log.status === 'error'
                      ? 'text-[#C21422]'
                      : log.status === 'warning'
                      ? 'text-amber-700'
                      : log.status === 'success'
                      ? 'text-emerald-700'
                      : 'text-[#4A5B75]'
                  }`}
                >
                  {log.status}
                </span>
                {typeof log.createdAt === 'object' && log.createdAt && 'toDate' in log.createdAt && (
                  <p className="text-[#64748B] mt-0.5">
                    {formatNewsDate((log.createdAt as { toDate: () => Date }).toDate().toISOString(), 'bn')}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
