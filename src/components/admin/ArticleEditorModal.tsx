import { useState, type FormEvent } from 'react';
import { X, Sparkles, Image as ImageIcon, Search, Video } from 'lucide-react';
import {
  DEFAULT_CATEGORIES,
  EDITORIAL_ILLUSTRATIONS,
  getSafeVideoEmbedUrl,
  slugifyInput,
} from '../../lib/constants';
import type { Article, ArticleCategory, ArticleStatus, MediaAsset } from '../../lib/types';

export interface FreeMediaCandidate {
  id: string;
  title: string;
  url: string;
  source: string;
  license: string;
  caption: string;
  attributionUrl?: string;
}

interface ArticleEditorModalProps {
  article: Article | null;
  defaultStatus?: ArticleStatus;
  mediaAssets: MediaAsset[];
  authorNameDefault: string;
  onClose: () => void;
  onSave: (
    data: Omit<Article, 'id' | 'authorUid' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<void>;
  onGenerateAi: (payload: {
    sourceTitle: string;
    sourceSnippet: string;
    sourceName: string;
    sourceUrl?: string;
  }) => Promise<Partial<Article> | null>;
  onSearchFreeMedia?: (query: string) => Promise<FreeMediaCandidate[]>;
}

export function ArticleEditorModal({
  article,
  defaultStatus = 'pending_approval',
  mediaAssets,
  authorNameDefault,
  onClose,
  onSave,
  onGenerateAi,
  onSearchFreeMedia,
}: ArticleEditorModalProps) {
  const [title, setTitle] = useState(article?.title || '');
  const [titleEn, setTitleEn] = useState(article?.titleEn || '');
  const [slug, setSlug] = useState(article?.slug || '');
  const [summary, setSummary] = useState(article?.summary || '');
  const [content, setContent] = useState(article?.content || '');
  const [category, setCategory] = useState<ArticleCategory>(article?.category || 'bangladesh');
  const [authorName, setAuthorName] = useState(article?.authorName || authorNameDefault || 'সংবাদ জানালা ডেস্ক');
  const [status, setStatus] = useState<ArticleStatus>(article?.status || defaultStatus);
  const [featured, setFeatured] = useState(article?.featured || false);
  const [isBreaking, setIsBreaking] = useState(article?.isBreaking || false);
  const [imageUrl, setImageUrl] = useState(article?.imageUrl || EDITORIAL_ILLUSTRATIONS[0].url);
  const [imageCaption, setImageCaption] = useState(article?.imageCaption || EDITORIAL_ILLUSTRATIONS[0].caption);
  const [imageSource, setImageSource] = useState(article?.imageSource || EDITORIAL_ILLUSTRATIONS[0].source);
  const [imageLicense, setImageLicense] = useState(article?.imageLicense || EDITORIAL_ILLUSTRATIONS[0].license);
  const [isAiIllustration, setIsAiIllustration] = useState(article?.isAiIllustration ?? true);
  const [videoUrl, setVideoUrl] = useState(article?.videoUrl || '');
  const [videoCredit, setVideoCredit] = useState(article?.videoCredit || '');
  const [sourceName, setSourceName] = useState(article?.sourceName || '');
  const [sourceUrl, setSourceUrl] = useState(article?.sourceUrl || '');
  const [tagsInput, setTagsInput] = useState((article?.tags || []).join(', '));
  const [socialCaption, setSocialCaption] = useState(article?.socialCaption || '');
  const [verificationNote, setVerificationNote] = useState(article?.verificationNote || '');
  const [scheduledAt, setScheduledAt] = useState(article?.scheduledAt ? article.scheduledAt.slice(0, 16) : '');
  const [readTimeMinutes, setReadTimeMinutes] = useState(article?.readTimeMinutes || 2);

  const [aiNotes, setAiNotes] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [freeQuery, setFreeQuery] = useState('');
  const [freeResults, setFreeResults] = useState<FreeMediaCandidate[]>([]);
  const [freeSearching, setFreeSearching] = useState(false);
  const [freeMsg, setFreeMsg] = useState('');
  const [error, setError] = useState('');

  const availableImages = [
    ...EDITORIAL_ILLUSTRATIONS.map((i) => ({
      id: i.id,
      title: i.title,
      url: i.url,
      source: i.source,
      license: i.license,
      caption: i.caption,
      isAiIllustration: true,
    })),
    ...mediaAssets
      .filter((m) => !EDITORIAL_ILLUSTRATIONS.some((e) => e.url === m.url))
      .map((m) => ({
        id: m.id,
        title: m.title,
        url: m.url,
        source: m.source,
        license: m.license,
        caption: m.caption || '',
        isAiIllustration: m.isAiIllustration,
      })),
  ];

  const handleAiDraft = async () => {
    const srcTitle = title.trim() || 'News Report';
    const snippet = aiNotes.trim() || content.trim() || summary.trim();
    if (snippet.length < 10) {
      setError('এআই খসড়া তৈরির জন্য মূল তথ্যের সারসংক্ষেপ বা নোট লিখুন (কমপক্ষে ১০ অক্ষর)।');
      return;
    }
    setError('');
    setAiLoading(true);
    try {
      const result = await onGenerateAi({
        sourceTitle: srcTitle,
        sourceSnippet: snippet,
        sourceName: sourceName.trim() || 'সম্পাদকীয় নোট',
        sourceUrl: sourceUrl.trim(),
      });
      if (result) {
        if (result.title) setTitle(result.title);
        if (result.titleEn) setTitleEn(result.titleEn);
        if (result.slug) setSlug(result.slug);
        if (result.summary) setSummary(result.summary);
        if (result.content) setContent(result.content);
        if (result.category) setCategory(result.category as ArticleCategory);
        if (result.tags?.length) setTagsInput(result.tags.join(', '));
        if (result.socialCaption) setSocialCaption(result.socialCaption);
        if (result.verificationNote) setVerificationNote(result.verificationNote);
        if (result.readTimeMinutes) setReadTimeMinutes(result.readTimeMinutes);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'এআই প্রতিবেদন তৈরি করা যায়নি।');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent, overrideStatus?: ArticleStatus) => {
    e.preventDefault();
    setError('');
    const finalStatus = overrideStatus || status;
    if (title.trim().length < 2) {
      setError('সংবাদের শিরোনাম আবশ্যক।');
      return;
    }
    if (finalStatus === 'scheduled' && !scheduledAt) {
      setError('নির্ধারিত সময়ে প্রকাশের জন্য তারিখ ও সময় নির্বাচন করুন।');
      return;
    }
    const cleanSlug = slugifyInput(slug || titleEn || title);
    const tags = tagsInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          titleEn: titleEn.trim(),
          slug: cleanSlug,
          summary: summary.trim(),
          content: content.trim(),
          category,
          authorName: authorName.trim() || 'সংবাদ জানালা ডেস্ক',
          status: finalStatus,
          featured,
          isBreaking,
          imageUrl: imageUrl.trim(),
          imageCaption: imageCaption.trim(),
          imageSource: imageSource.trim(),
          imageLicense: imageLicense.trim(),
          isAiIllustration,
          videoUrl: videoUrl.trim(),
          videoCredit: videoCredit.trim(),
          sourceName: sourceName.trim(),
          sourceUrl: sourceUrl.trim(),
          tags,
          socialCaption: socialCaption.trim(),
          verificationNote: verificationNote.trim(),
          scheduledAt: finalStatus === 'scheduled' && scheduledAt ? new Date(scheduledAt).toISOString() : '',
          publishedAt: finalStatus === 'published' ? article?.publishedAt || new Date().toISOString() : '',
          readTimeMinutes,
        },
        article?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ ব্যর্থ হয়েছে।');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#071B3A]/70 p-0 sm:p-4">
      <div className="bg-white w-full max-w-4xl max-h-[94vh] flex flex-col border border-[#DDE3EE]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DDE3EE]">
          <h2 className="text-lg font-bold text-[#071B3A]">
            {article ? 'প্রতিবেদন সম্পাদনা' : 'নতুন সংবাদ প্রতিবেদন'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="h-10 w-10 inline-flex items-center justify-center text-[#4A5B75] hover:text-[#071B3A] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={(e) => handleSubmit(e)} className="flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#C21422]">{error}</div>
          )}

          {/* AI Assisted Bengali Writer */}
          <div className="border border-[#DDE3EE] bg-[#F4F6FA] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#071B3A]">
                <Sparkles className="h-4 w-4 text-[#E51B2A]" />
                <span>জেমিনি বাংলা সংবাদ লেখক (কেবল প্রদত্ত তথ্যের ভিত্তিতে)</span>
              </div>
              <button
                type="button"
                onClick={handleAiDraft}
                disabled={aiLoading}
                className="px-4 py-2 bg-[#071B3A] text-white text-xs font-semibold hover:bg-[#E51B2A] transition-colors disabled:opacity-60 cursor-pointer"
              >
                {aiLoading ? 'লিখছে...' : 'বাংলা খসড়া তৈরি করুন'}
              </button>
            </div>
            <textarea
              rows={3}
              value={aiNotes}
              onChange={(e) => setAiNotes(e.target.value)}
              placeholder="মূল সংবাদের যাচাইকৃত তথ্য, সূত্রের সারাংশ বা নোট এখানে পেস্ট করুন। এআই কোনো বানোয়াট উদ্ধৃতি বা তথ্য যোগ করবে না।"
              className="w-full bg-white border border-[#CBD4E4] px-3 py-2 text-sm focus:border-[#071B3A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">বাংলা শিরোনাম *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={240}
                className="w-full border border-[#CBD4E4] px-3 py-2.5 text-base font-medium focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">ইংরেজি শিরোনাম (ঐচ্ছিক)</label>
              <input
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                maxLength={240}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">SEO স্লাগ (a-z, 0-9, -)</label>
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-title"
                maxLength={160}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm font-mono focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">বিভাগ</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ArticleCategory)}
                className="w-full border border-[#CBD4E4] bg-white px-3 py-2.5 text-sm focus:border-[#071B3A] focus:outline-none"
              >
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameBn} ({c.nameEn})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">প্রতিবেদক / ডেস্ক</label>
              <input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                maxLength={120}
                className="w-full border border-[#CBD4E4] px-3 py-2.5 text-sm focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">সংক্ষিপ্ত সারসংক্ষেপ *</label>
              <textarea
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                maxLength={700}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">পূর্ণ বাংলা প্রতিবেদন *</label>
              <textarea
                rows={9}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                maxLength={30000}
                placeholder="প্রতিটি অনুচ্ছেদের মাঝে একটি খালি লাইন দিন।"
                className="w-full border border-[#CBD4E4] px-3 py-2.5 text-sm leading-relaxed focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">মূল সূত্রের নাম</label>
              <input
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="যেমন: BBC News Bangla"
                maxLength={160}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">মূল প্রতিবেদনের লিংক</label>
              <input
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                placeholder="https://..."
                maxLength={1000}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm focus:border-[#071B3A] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 border border-[#DDE3EE] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#071B3A]">ছবি ও লাইসেন্স তথ্য</label>
                <button
                  type="button"
                  onClick={() => setShowPicker((p) => !p)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E51B2A] hover:underline cursor-pointer"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  <span>{showPicker ? 'লুকান' : 'মিডিয়া লাইব্রেরি থেকে বেছে নিন'}</span>
                </button>
              </div>
              {showPicker && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2">
                  {availableImages.map((img) => (
                    <button
                      type="button"
                      key={img.id}
                      onClick={() => {
                        setImageUrl(img.url);
                        setImageCaption(img.caption);
                        setImageSource(img.source);
                        setImageLicense(img.license);
                        setIsAiIllustration(img.isAiIllustration);
                        setShowPicker(false);
                      }}
                      className={`border overflow-hidden text-left cursor-pointer ${
                        imageUrl === img.url ? 'border-[#E51B2A] ring-2 ring-[#E51B2A]/20' : 'border-[#DDE3EE]'
                      }`}
                    >
                      <img src={img.url} alt={img.title} className="w-full h-16 object-cover" />
                      <span className="block px-1.5 py-1 text-[10px] truncate">{img.title}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="অনুমোদিত ছবির URL"
                  className="border border-[#CBD4E4] px-3 py-2 text-xs"
                />
                <input
                  value={imageSource}
                  onChange={(e) => setImageSource(e.target.value)}
                  placeholder="ছবির উৎস"
                  className="border border-[#CBD4E4] px-3 py-2 text-xs"
                />
                <input
                  value={imageLicense}
                  onChange={(e) => setImageLicense(e.target.value)}
                  placeholder="লাইসেন্স (যেমন: Public Domain / Original)"
                  className="border border-[#CBD4E4] px-3 py-2 text-xs"
                />
                <input
                  value={imageCaption}
                  onChange={(e) => setImageCaption(e.target.value)}
                  placeholder="ক্যাপশন"
                  className="border border-[#CBD4E4] px-3 py-2 text-xs"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-[#071B3A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAiIllustration}
                  onChange={(e) => setIsAiIllustration(e.target.checked)}
                />
                <span>এটি সম্পাদকীয় অলংকরণ (বাস্তব আলোকচিত্র নয় — পাঠকের কাছে স্পষ্ট লেখা থাকবে)</span>
              </label>

              {onSearchFreeMedia && (
                <div className="pt-3 border-t border-[#E7ECF4] space-y-2.5">
                  <p className="text-xs font-semibold text-[#071B3A]">
                    কপিরাইট-মুক্ত আসল ছবি খুঁজুন (Wikimedia Commons — CC / Public Domain)
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={freeQuery}
                      onChange={(e) => setFreeQuery(e.target.value)}
                      placeholder={titleEn || 'যেমন: Dhaka metro rail, Bangladesh cricket, economy'}
                      className="flex-1 border border-[#CBD4E4] px-3 py-1.5 text-xs focus:border-[#071B3A] focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={freeSearching}
                      onClick={async () => {
                        const q = (freeQuery || titleEn || title).trim();
                        if (q.length < 2) return;
                        setFreeSearching(true);
                        setFreeMsg('');
                        try {
                          const list = await onSearchFreeMedia(q);
                          setFreeResults(list);
                          if (list.length === 0) {
                            setFreeMsg('কোনো লাইসেন্সড ছবি পাওয়া যায়নি। ইংরেজিতে সংক্ষিপ্ত কীওয়ার্ড দিয়ে চেষ্টা করুন।');
                          }
                        } catch (e) {
                          setFreeMsg(e instanceof Error ? e.message : 'ছবি খোঁজা যায়নি।');
                        } finally {
                          setFreeSearching(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#071B3A] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                    >
                      <Search className="h-3.5 w-3.5" />
                      <span>{freeSearching ? 'খুঁজছে...' : 'খুঁজুন'}</span>
                    </button>
                  </div>
                  {freeMsg && <p className="text-xs text-[#4A5B75]">{freeMsg}</p>}
                  {freeResults.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                      {freeResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setImageUrl(item.url);
                            setImageSource(item.source);
                            setImageLicense(item.license);
                            setImageCaption(item.caption);
                            setIsAiIllustration(false);
                          }}
                          className={`border text-left overflow-hidden cursor-pointer ${
                            imageUrl === item.url ? 'border-[#E51B2A] ring-2 ring-[#E51B2A]/20' : 'border-[#DDE3EE]'
                          }`}
                        >
                          <img
                            src={item.url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-20 object-cover"
                          />
                          <div className="p-1.5">
                            <p className="text-[10px] font-semibold text-[#071B3A] truncate">{item.title}</p>
                            <p className="text-[9px] text-emerald-700 truncate">{item.license}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="sm:col-span-2 border border-[#DDE3EE] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#071B3A]">
                <Video className="h-4 w-4 text-[#E51B2A]" />
                <span>সংবাদের সাথে ভিডিও যুক্ত করুন (YouTube / Vimeo এমবেড — কপিরাইট-নিরাপদ)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... বা https://youtu.be/..."
                  className="border border-[#CBD4E4] px-3 py-2 text-xs"
                />
                <input
                  value={videoCredit}
                  onChange={(e) => setVideoCredit(e.target.value)}
                  placeholder="ভিডিও সূত্র / চ্যানেলের নাম (যেমন: BBC News Bangla)"
                  maxLength={240}
                  className="border border-[#CBD4E4] px-3 py-2 text-xs"
                />
              </div>
              {videoUrl.trim() && !getSafeVideoEmbedUrl(videoUrl) && (
                <p className="text-xs text-[#C21422]">
                  শুধুমাত্র বৈধ YouTube বা Vimeo লিংক দিন। কপিরাইট এড়াতে অন্যের ভিডিও ডাউনলোড করে আপলোড করবেন না।
                </p>
              )}
              {getSafeVideoEmbedUrl(videoUrl) && (
                <p className="text-xs text-emerald-700">বৈধ ভিডিও লিংক শনাক্ত হয়েছে — সংবাদ পেজে এমবেড হিসেবে দেখাবে।</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">ট্যাগ (কমা দিয়ে আলাদা করুন)</label>
              <input
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="বাংলাদেশ, অর্থনীতি, বাজেট"
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">পড়ার সময় (মিনিট)</label>
              <input
                type="number"
                min={1}
                max={30}
                value={readTimeMinutes}
                onChange={(e) => setReadTimeMinutes(Number(e.target.value) || 2)}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm font-mono"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">যাচাইকরণ / সম্পাদকীয় নোট</label>
              <textarea
                rows={2}
                value={verificationNote}
                onChange={(e) => setVerificationNote(e.target.value)}
                maxLength={1200}
                placeholder="মূল সূত্রের উল্লেখ ও কোনো অসম্পূর্ণ তথ্য থাকলে তা এখানে লিখুন।"
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">ফেসবুক পোস্ট ক্যাপশন</label>
              <textarea
                rows={2}
                value={socialCaption}
                onChange={(e) => setSocialCaption(e.target.value)}
                maxLength={1500}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">অবস্থা</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ArticleStatus)}
                className="w-full border border-[#CBD4E4] bg-white px-3 py-2 text-sm"
              >
                <option value="draft">খসড়া (Draft)</option>
                <option value="pending_approval">অনুমোদনের অপেক্ষায় (Pending Approval)</option>
                <option value="scheduled">নির্ধারিত সময় (Scheduled)</option>
                <option value="published">প্রকাশিত (Published)</option>
                <option value="unpublished">অপ্রকাশিত (Unpublished)</option>
                <option value="rejected">বাতিল (Rejected)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#071B3A] mb-1">নির্ধারিত প্রকাশের সময়</label>
              <input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full border border-[#CBD4E4] px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-6 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <span>বিশেষ নির্বাচন (Featured Slider)</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={isBreaking} onChange={(e) => setIsBreaking(e.target.checked)} />
                <span>ব্রেকিং নিউজ টিকার</span>
              </label>
            </div>
          </div>

          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 py-4 bg-white border-t border-[#DDE3EE] flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 border border-[#CBD4E4] text-sm font-medium text-[#071B3A] cursor-pointer"
            >
              বাতিল
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, 'draft')}
              className="px-4 py-2.5 border border-[#071B3A] text-sm font-semibold text-[#071B3A] hover:bg-[#F4F6FA] disabled:opacity-60 cursor-pointer"
            >
              খসড়া সংরক্ষণ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2.5 bg-[#071B3A] text-white text-sm font-semibold hover:bg-[#0F2B56] disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={(e) => handleSubmit(e, 'published')}
              className="px-5 py-2.5 bg-[#E51B2A] text-white text-sm font-semibold hover:bg-[#C21422] disabled:opacity-60 cursor-pointer"
            >
              এখনই প্রকাশ করুন
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
