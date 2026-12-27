import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Copy, ExternalLink, Share2, Video } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { ArticleImage } from '../components/ArticleImage';
import { SeoHead } from '../components/SeoHead';
import {
  CATEGORY_MAP,
  formatNewsDate,
  getSafeVideoEmbedUrl,
  isSafeHttpUrl,
  toBengaliDigits,
} from '../lib/constants';
import { fetchPublishedByCategory, fetchPublishedBySlug } from '../lib/firestoreService';
import type { Article } from '../lib/types';
import { useLang } from '../contexts/LangContext';

export function ArticlePage() {
  const { slug = '' } = useParams();
  const { lang, t } = useLang();
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedBySlug(slug)
      .then(async (found) => {
        if (!active) return;
        setArticle(found);
        if (found) {
          const peers = await fetchPublishedByCategory(found.category, 6);
          if (active) setRelated(peers.filter((p) => p.id !== found.id).slice(0, 4));
        }
      })
      .catch(() => {
        if (active) setArticle(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleShareFull = async (shareTitle: string, shareSummary: string, url: string) => {
    const fullText = `${shareTitle}\n\n${shareSummary}\n\nবিস্তারিত পড়ুন: ${url}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: shareTitle, text: `${shareTitle}\n\n${shareSummary}`, url });
        return;
      } catch {
        // User canceled or browser denied share dialog; fall back to copy
      }
    }
    try {
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard restriction
    }
  };

  if (loading) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-[920px] px-4 py-12 animate-pulse">
          <div className="h-10 bg-white border border-[#DDE3EE] w-3/4 mb-4" />
          <div className="h-80 bg-white border border-[#DDE3EE] mb-6" />
          <div className="h-40 bg-white border border-[#DDE3EE]" />
        </div>
      </PublicLayout>
    );
  }

  if (!article) {
    return (
      <PublicLayout>
        <SeoHead
          title={`${t('প্রতিবেদন পাওয়া যায়নি', 'Article Not Found')} — সংবাদ জানালা`}
          description="অনুরোধকৃত সংবাদটি পাওয়া যায়নি বা এখনো প্রকাশিত হয়নি।"
        />
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <div className="bg-white border border-[#DDE3EE] p-10">
            <h1 className="text-2xl font-bold text-[#071B3A] mb-3">
              {t('সংবাদটি পাওয়া যায়নি', 'Article not found')}
            </h1>
            <p className="text-sm text-[#4A5B75] mb-6">
              {t('লিংকটি সঠিক কি না যাচাই করুন অথবা প্রচ্ছদে ফিরে যান।', 'Please check the link or return to the homepage.')}
            </p>
            <Link to="/" className="px-5 py-2.5 bg-[#071B3A] text-white text-sm font-semibold">
              {t('প্রচ্ছদে ফিরে যান', 'Back to Home')}
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const title = lang === 'en' && article.titleEn ? article.titleEn : article.title;
  const summary = lang === 'en' && article.summaryEn ? article.summaryEn : article.summary;
  const bodyText = lang === 'en' && article.contentEn ? article.contentEn : article.content;
  const paragraphs = bodyText
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const catLabel =
    lang === 'bn'
      ? CATEGORY_MAP[article.category]?.nameBn || article.category
      : CATEGORY_MAP[article.category]?.nameEn || article.category;

  const shareUrl = `${window.location.origin}/article/${article.slug}`;
  const videoEmbedUrl = getSafeVideoEmbedUrl(article.videoUrl);
  const fbShare = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(
    `${title}\n\n${summary}`
  )}`;
  const xShare = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.summary,
    datePublished: article.publishedAt || new Date().toISOString(),
    dateModified: article.publishedAt || new Date().toISOString(),
    author: { '@type': 'Person', name: article.authorName },
    publisher: { '@type': 'Organization', name: 'সংবাদ জানালা' },
    mainEntityOfPage: shareUrl,
    inLanguage: 'bn',
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${title} — সংবাদ জানালা`}
        description={summary}
        canonicalPath={`/article/${article.slug}`}
        imageUrl={article.imageUrl}
        type="article"
        jsonLd={jsonLd}
      />

      <div className="mx-auto max-w-[1140px] px-4 sm:px-6 py-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4A5B75] mb-5 flex items-center gap-2 flex-wrap">
          <Link to="/" className="hover:text-[#E51B2A]">{t('প্রচ্ছদ', 'Home')}</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/category/${article.category}`} className="hover:text-[#E51B2A]">{catLabel}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#071B3A] line-clamp-1">{title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-8 bg-white border border-[#DDE3EE] p-6 sm:p-10">
            <div className="flex items-center gap-2 text-xs text-[#4A5B75] mb-3">
              <Link to={`/category/${article.category}`} className="text-[#E51B2A] font-semibold hover:underline">
                {catLabel}
              </Link>
              <span aria-hidden="true">·</span>
              <span>{formatNewsDate(article.publishedAt, lang)}</span>
              {article.readTimeMinutes && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {lang === 'bn'
                      ? `${toBengaliDigits(article.readTimeMinutes)} মিনিট পাঠ`
                      : `${article.readTimeMinutes} min read`}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-bold text-[#071B3A] leading-tight [text-wrap:balance]">
              {title}
            </h1>

            <p className="mt-4 text-base sm:text-lg text-[#364964] leading-relaxed border-b border-[#DDE3EE] pb-5">
              {summary}
            </p>

            {/* Author & Share Toolbar */}
            <div className="py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#DDE3EE] mb-6">
              <div className="text-sm">
                <span className="font-semibold text-[#071B3A]">{article.authorName}</span>
                {article.sourceName && (
                  <span className="text-[#4A5B75]"> · {t('মূল সূত্র:', 'Original source:')} {article.sourceName}</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleShareFull(title, summary, shareUrl)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#071B3A] text-white text-xs font-medium hover:bg-[#E51B2A] transition-colors cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>{t('শেয়ার করুন', 'Share')}</span>
                </button>
                <a
                  href={fbShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-[#CBD4E4] text-xs font-medium text-[#071B3A] hover:bg-[#071B3A] hover:text-white transition-colors"
                >
                  Facebook
                </a>
                <a
                  href={xShare}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-[#CBD4E4] text-xs font-medium text-[#071B3A] hover:bg-[#071B3A] hover:text-white transition-colors"
                >
                  X
                </a>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#CBD4E4] text-xs font-medium text-[#071B3A] hover:bg-[#F4F6FA] transition-colors cursor-pointer"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? t('কপি হয়েছে', 'Copied') : t('লিংক কপি', 'Copy link')}</span>
                </button>
              </div>
            </div>

            {/* Featured Media with mandatory disclosure */}
            <figure className="mb-7">
              <ArticleImage
                src={article.imageUrl}
                alt={title}
                category={article.category}
                aspectClass="aspect-[16/9]"
                isAiIllustration={article.isAiIllustration}
                showDisclosure
              />
              <figcaption className="mt-2 text-xs text-[#4A5B75] flex flex-wrap items-center justify-between gap-2">
                <span>
                  {article.imageCaption ||
                    (article.isAiIllustration
                      ? t('সম্পাদকীয় অলংকরণ — বাস্তব ঘটনার আলোকচিত্র নয়।', 'Editorial illustration — not a news photograph.')
                      : title)}
                </span>
                {(article.imageSource || article.imageLicense) && (
                  <span className="text-[#64748B]">
                    {[article.imageSource, article.imageLicense].filter(Boolean).join(' · ')}
                  </span>
                )}
              </figcaption>
            </figure>

            {/* Optional Copyright-Safe Embedded Video */}
            {videoEmbedUrl && (
              <figure className="mb-7">
                <div className="relative w-full aspect-video bg-[#071B3A] overflow-hidden border border-[#DDE3EE]">
                  <iframe
                    src={videoEmbedUrl}
                    title={title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    loading="lazy"
                    className="h-full w-full"
                  />
                </div>
                <figcaption className="mt-2 flex items-center gap-1.5 text-xs text-[#4A5B75]">
                  <Video className="h-3.5 w-3.5 text-[#E51B2A] shrink-0" />
                  <span>
                    {t('সম্পর্কিত ভিডিও', 'Related Video')}
                    {article.videoCredit ? ` · ${t('সূত্র:', 'Credit:')} ${article.videoCredit}` : ''}
                  </span>
                </figcaption>
              </figure>
            )}

            {/* Body Prose */}
            <div className="article-prose max-w-[68ch]">
              {paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Source Attribution & Verification Note */}
            {(article.sourceName || article.sourceUrl || article.verificationNote) && (
              <div className="mt-8 border border-[#DDE3EE] bg-[#F4F6FA] p-5 text-sm text-[#364964] space-y-2">
                <p className="font-semibold text-[#071B3A]">
                  {t('সূত্র ও সম্পাদকীয় নোট', 'Attribution & Editorial Note')}
                </p>
                {article.verificationNote && <p className="leading-relaxed">{article.verificationNote}</p>}
                {article.sourceUrl && isSafeHttpUrl(article.sourceUrl) && (
                  <a
                    href={article.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#E51B2A] font-medium hover:underline"
                  >
                    <span>{t('মূল প্রতিবেদন দেখুন', 'Read original source')}: {article.sourceName || article.sourceUrl}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            )}

            {/* Tags as clean unboxed typography */}
            {article.tags && article.tags.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#DDE3EE] flex flex-wrap items-center gap-2 text-xs text-[#4A5B75]">
                <span className="font-semibold text-[#071B3A]">{t('বিষয়সমূহ:', 'Topics:')}</span>
                {article.tags.map((tag, idx) => (
                  <span key={`${tag}-${idx}`} className="inline-flex items-center gap-2">
                    <Link to={`/search?q=${encodeURIComponent(tag)}`} className="hover:text-[#E51B2A]">
                      {tag}
                    </Link>
                    {idx < article.tags.length - 1 && <span aria-hidden="true">·</span>}
                  </span>
                ))}
              </div>
            )}
          </article>

          {/* Related News Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-[#DDE3EE] p-5">
              <h2 className="text-lg font-bold text-[#071B3A] border-b border-[#071B3A] pb-2 mb-4">
                {t('সম্পর্কিত সংবাদ', 'Related Stories')}
              </h2>
              {related.length === 0 ? (
                <p className="text-sm text-[#4A5B75]">
                  {t('এই বিভাগে আর কোনো প্রকাশিত সংবাদ নেই।', 'No other stories in this section yet.')}
                </p>
              ) : (
                <div className="divide-y divide-[#E7ECF4]">
                  {related.map((r) => (
                    <Link key={r.id} to={`/article/${r.slug}`} className="group block py-3.5 first:pt-0 last:pb-0">
                      <h3 className="text-sm font-semibold text-[#071B3A] leading-snug group-hover:text-[#E51B2A]">
                        {lang === 'en' && r.titleEn ? r.titleEn : r.title}
                      </h3>
                      <p className="text-xs text-[#64748B] mt-1">{formatNewsDate(r.publishedAt, lang)}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white border border-[#DDE3EE] p-5 text-xs text-[#4A5B75] leading-relaxed">
              <div className="flex items-center gap-2 text-[#071B3A] font-semibold mb-2">
                <Share2 className="h-4 w-4 text-[#E51B2A]" />
                <span>{t('তথ্য সংশোধনী বা মতামত', 'Corrections & Feedback')}</span>
              </div>
              <p className="mb-3">
                {t(
                  'কোনো তথ্যে অসংগতি দেখলে অনুগ্রহ করে যোগাযোগ পাতার মাধ্যমে আমাদের সম্পাদকীয় ডেস্ককে জানান।',
                  'If you notice any factual inaccuracy, please contact our editorial desk through the contact page.'
                )}
              </p>
              <Link to="/contact" className="text-[#E51B2A] font-semibold hover:underline">
                {t('যোগাযোগ করুন', 'Contact Editorial Desk')}
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
