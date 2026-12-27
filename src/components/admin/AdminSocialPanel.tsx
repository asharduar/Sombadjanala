import { useEffect, useState } from 'react';
import { Copy, Check, Send, Sparkles, Lock } from 'lucide-react';
import type { Article, SocialPost } from '../../lib/types';
import { formatNewsDate } from '../../lib/constants';

interface AdminSocialPanelProps {
  publishedArticles: Article[];
  socialPosts: SocialPost[];
  fbStatus: {
    configured: boolean;
    hasPageId: boolean;
    hasAccessToken: boolean;
    apiVersion: string;
    youtubeEnabled: boolean;
  } | null;
  onGenerateCaption: (article: Article) => Promise<string>;
  onPublishOrQueue: (payload: {
    article: Article;
    caption: string;
    scheduledAt?: string;
    mode: 'publish_now' | 'save_manual';
  }) => Promise<void>;
}

export function AdminSocialPanel({
  publishedArticles,
  socialPosts,
  fbStatus,
  onGenerateCaption,
  onPublishOrQueue,
}: AdminSocialPanelProps) {
  const [selectedId, setSelectedId] = useState(publishedArticles[0]?.id || '');
  const [caption, setCaption] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!selectedId && publishedArticles[0]) {
      setSelectedId(publishedArticles[0].id);
      setCaption(
        publishedArticles[0].socialCaption ||
          `${publishedArticles[0].title}\n\n${publishedArticles[0].summary}`
      );
    }
  }, [publishedArticles, selectedId]);

  const selectedArticle = publishedArticles.find((a) => a.id === selectedId) || publishedArticles[0];
  const articleUrl = selectedArticle ? `${window.location.origin}/article/${selectedArticle.slug}` : '';

  const handleSelectArticle = (id: string) => {
    setSelectedId(id);
    const art = publishedArticles.find((a) => a.id === id);
    if (art) {
      setCaption(art.socialCaption || `${art.title}\n\n${art.summary}`);
    }
    setMessage('');
  };

  const handleAiCaption = async () => {
    if (!selectedArticle) return;
    setBusy(true);
    setMessage('');
    try {
      const text = await onGenerateCaption(selectedArticle);
      if (text) setCaption(text);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'ক্যাপশন তৈরি ব্যর্থ হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleAction = async (mode: 'publish_now' | 'save_manual') => {
    if (!selectedArticle) return;
    const text = (caption || selectedArticle.socialCaption || selectedArticle.title).trim();
    setBusy(true);
    setMessage('');
    try {
      await onPublishOrQueue({
        article: selectedArticle,
        caption: text,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
        mode,
      });
      setMessage(
        mode === 'save_manual'
          ? 'ম্যানুয়াল পোস্ট খসড়া কিউতে সংরক্ষিত হয়েছে।'
          : 'ফেসবুক পেজে প্রকাশের অনুরোধ সম্পন্ন হয়েছে।'
      );
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'প্রকাশ ব্যর্থ হয়েছে।');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Meta Graph API Status */}
      <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#071B3A]">ফেসবুক পেজ ইন্টিগ্রেশন (Meta Graph API)</h2>
            <p className="text-sm text-[#4A5B75] mt-1">
              {fbStatus?.configured
                ? `সংযুক্ত রয়েছে — সার্ভার থেকে API সংস্করণ ${fbStatus.apiVersion} ব্যবহৃত হচ্ছে।`
                : 'ফেসবুক পেজ API কী এখনো সার্ভারে যুক্ত করা হয়নি। কোনো পোস্ট স্বয়ংক্রিয়ভাবে প্রকাশিত হবে না — নিচের ম্যানুয়াল কপি/শেয়ার ওয়ার্কফ্লো ব্যবহার করুন।'}
            </p>
          </div>
          <span
            className={`text-xs font-semibold px-2.5 py-1 border ${
              fbStatus?.configured
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-amber-300 bg-amber-50 text-amber-800'
            }`}
          >
            {fbStatus?.configured ? 'সংযুক্ত' : 'সেটআপ বাকি'}
          </span>
        </div>

        {!fbStatus?.configured && (
          <div className="mt-4 bg-[#F4F6FA] border border-[#DDE3EE] p-4 text-xs text-[#364964] leading-relaxed space-y-1.5">
            <p className="font-semibold text-[#071B3A]">সংযোগ সেটআপ নির্দেশিকা (সার্ভার এনভায়রনমেন্ট ভেরিয়েবল):</p>
            <p>১. Meta Developer App থেকে আপনার ফেসবুক পেজের <code className="font-mono">pages_manage_posts</code> ও <code className="font-mono">pages_read_engagement</code> অনুমতিসহ Long-Lived Page Access Token তৈরি করুন।</p>
            <p>২. AI Studio Secrets / সার্ভার এনভায়রনমেন্টে <code className="font-mono">FACEBOOK_PAGE_ID</code> এবং <code className="font-mono">FACEBOOK_PAGE_ACCESS_TOKEN</code> যোগ করুন। কখনোই ফ্রন্টএন্ড কোডে টোকেন রাখবেন না।</p>
          </div>
        )}

        {typeof window !== 'undefined' && window.location.hostname.startsWith('ais-dev-') && (
          <div className="mt-4 bg-amber-50 border border-amber-300 p-4 text-xs text-amber-900 leading-relaxed">
            <p className="font-semibold">গুরুত্বপূর্ণ সতর্কতা — প্রিভিউ লিংক ফেসবুকে শেয়ার করবেন না</p>
            <p className="mt-1">
              আপনি এখন প্রাইভেট ডেভেলপমেন্ট প্রিভিউ লিংকে আছেন। এই লিংক ফেসবুকে শেয়ার করলে Google AI Studio লগইন পেজ দেখা যাবে। সবসময় অ্যাপটি <strong>Publish</strong> করে পাওয়া পাবলিক লিংক থেকে সংবাদ শেয়ার করুন।
            </p>
          </div>
        )}
      </div>

      {/* Composer */}
      <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-bold text-[#071B3A]">ফেসবুক পোস্ট তৈরি ও প্রিভিউ</h3>
        {publishedArticles.length === 0 ? (
          <p className="text-sm text-[#4A5B75]">
            ফেসবুক পোস্ট তৈরি করার আগে কমপক্ষে একটি সংবাদ ওয়েবসাইটে প্রকাশ করুন।
          </p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#071B3A] mb-1">প্রকাশিত সংবাদ নির্বাচন করুন</label>
                <select
                  value={selectedArticle?.id || ''}
                  onChange={(e) => handleSelectArticle(e.target.value)}
                  className="w-full border border-[#CBD4E4] bg-white px-3 py-2.5 text-sm"
                >
                  {publishedArticles.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-[#071B3A]">বাংলা ক্যাপশন</label>
                  <button
                    type="button"
                    onClick={handleAiCaption}
                    disabled={busy}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#E51B2A] hover:underline cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>এআই ক্যাপশন</span>
                  </button>
                </div>
                <textarea
                  rows={5}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={selectedArticle?.socialCaption || selectedArticle?.summary || ''}
                  className="w-full border border-[#CBD4E4] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#071B3A] mb-1">নির্ধারিত সময় (ঐচ্ছিক)</label>
                <input
                  type="datetime-local"
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="w-full border border-[#CBD4E4] px-3 py-2 text-sm"
                />
              </div>

              {message && <p className="text-sm font-medium text-[#071B3A]">{message}</p>}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    const baseCaption = (caption || `${selectedArticle?.title}\n\n${selectedArticle?.summary}`).trim();
                    const creditLine =
                      selectedArticle?.imageSource && !selectedArticle.isAiIllustration
                        ? `\nছবি: ${selectedArticle.imageSource}${
                            selectedArticle.imageLicense ? ` (${selectedArticle.imageLicense})` : ''
                          }`
                        : '';
                    handleCopyText(`${baseCaption}${creditLine}\n\nবিস্তারিত পড়ুন: ${articleUrl}`, 'composer');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#071B3A] text-sm font-semibold text-[#071B3A] cursor-pointer"
                >
                  {copiedId === 'composer' ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
                  <span>{copiedId === 'composer' ? 'কপি হয়েছে' : 'সম্পূর্ণ পোস্ট কপি (Facebook)'}</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction('save_manual')}
                  className="px-4 py-2.5 bg-[#071B3A] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
                >
                  ম্যানুয়াল কিউতে রাখুন
                </button>
                <button
                  type="button"
                  disabled={busy || !fbStatus?.configured}
                  onClick={() => handleAction('publish_now')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#E51B2A] text-white text-sm font-semibold disabled:opacity-40 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>ফেসবুকে প্রকাশ করুন</span>
                </button>
              </div>
            </div>

            {/* Live Preview */}
            {selectedArticle && (
              <div className="lg:col-span-5 border border-[#DDE3EE] bg-[#F4F6FA] p-4">
                <p className="text-xs font-semibold text-[#4A5B75] mb-3">পোস্ট প্রিভিউ</p>
                <div className="bg-white border border-[#DDE3EE] overflow-hidden">
                  <div className="p-3.5 text-sm text-[#071B3A] whitespace-pre-line leading-relaxed">
                    {caption || selectedArticle.socialCaption || selectedArticle.summary}
                  </div>
                  {selectedArticle.imageUrl && (
                    <img
                      src={selectedArticle.imageUrl}
                      alt={selectedArticle.title}
                      className="w-full aspect-[16/9] object-cover"
                    />
                  )}
                  <div className="p-3 bg-[#F8FAFC] border-t border-[#DDE3EE]">
                    <p className="text-[11px] text-[#4A5B75] truncate">{articleUrl}</p>
                    <p className="text-sm font-bold text-[#071B3A] mt-0.5 line-clamp-2">{selectedArticle.title}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Publishing History */}
      <div className="bg-white border border-[#DDE3EE] p-5 sm:p-6">
        <h3 className="text-base font-bold text-[#071B3A] mb-3">পোস্ট ইতিহাস ও স্ট্যাটাস</h3>
        {socialPosts.length === 0 ? (
          <p className="text-sm text-[#4A5B75]">এখনো কোনো ফেসবুক পোস্ট তৈরি করা হয়নি।</p>
        ) : (
          <div className="divide-y divide-[#E7ECF4]">
            {socialPosts.map((p) => (
              <div key={p.id} className="py-3 flex flex-wrap items-start justify-between gap-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#071B3A]">{p.articleTitle}</p>
                  <p className="text-xs text-[#4A5B75] mt-0.5 line-clamp-2">{p.caption}</p>
                  {p.errorMessage && <p className="text-xs text-[#C21422] mt-1">{p.errorMessage}</p>}
                  {p.externalPostId && (
                    <p className="text-xs text-emerald-700 font-mono mt-1">Post ID: {p.externalPostId}</p>
                  )}
                </div>
                <div className="text-right text-xs text-[#4A5B75] shrink-0">
                  <p className="font-semibold text-[#071B3A]">{p.status}</p>
                  {p.publishedAt && <p>{formatNewsDate(p.publishedAt, 'bn')}</p>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* YouTube Future Module (Phase 4 Disabled) */}
      <div className="bg-white border border-[#DDE3EE] p-5 flex items-start gap-3 opacity-80">
        <Lock className="h-5 w-5 text-[#4A5B75] shrink-0 mt-0.5" />
        <div>
          <h3 className="text-sm font-bold text-[#071B3A]">ইউটিউব ইন্টিগ্রেশন (ফেজ ৪ — নিষ্ক্রিয়)</h3>
          <p className="text-xs text-[#4A5B75] mt-1">
            ভবিষ্যৎ সম্প্রসারণের জন্য নির্ধারিত। ফেজ ১-এ এটি ইচ্ছাকৃতভাবে বন্ধ রাখা হয়েছে।
          </p>
        </div>
      </div>
    </div>
  );
}
