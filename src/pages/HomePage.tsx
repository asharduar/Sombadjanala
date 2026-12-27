import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, Play, Globe2, Newspaper, Video } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { ArticleImage } from '../components/ArticleImage';
import { SeoHead } from '../components/SeoHead';
import {
  CATEGORY_MAP,
  EDITORIAL_ILLUSTRATIONS,
  formatNewsDate,
  getSafeVideoEmbedUrl,
  toBengaliDigits,
} from '../lib/constants';
import { fetchPublishedArticles } from '../lib/firestoreService';
import type { Article } from '../lib/types';
import { useLang } from '../contexts/LangContext';

const SECTION_SLUGS = ['bangladesh', 'international', 'politics', 'economy', 'sports', 'technology'] as const;

export function HomePage() {
  const { lang, t } = useLang();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sliderIdx, setSliderIdx] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedArticles(60)
      .then((list) => {
        if (active) {
          setArticles(list);
          setError('');
        }
      })
      .catch(() => {
        if (active) setError(t('সংবাদ লোড করা সম্ভব হয়নি।', 'Unable to load published articles right now.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  const breaking = articles.filter((a) => a.isBreaking).slice(0, 6);
  const featuredList = articles.filter((a) => a.featured);
  const sliderItems = (featuredList.length > 0 ? featuredList : articles).slice(0, 5);
  const leadArticle = articles[0];
  const secondaryTop = articles.slice(1, 5);
  const currentSlide = sliderItems[sliderIdx % Math.max(1, sliderItems.length)];

  const getTitle = (a: Article) => (lang === 'en' && a.titleEn ? a.titleEn : a.title);
  const getSummary = (a: Article) => (lang === 'en' && a.summaryEn ? a.summaryEn : a.summary);
  const getCatLabel = (slug: string) =>
    lang === 'bn' ? CATEGORY_MAP[slug]?.nameBn || slug : CATEGORY_MAP[slug]?.nameEn || slug;

  return (
    <PublicLayout breakingArticles={breaking}>
      <SeoHead
        title="সংবাদ জানালা — দেশ ও বিশ্বের খবর, সহজ ভাষায়"
        description="বাংলাদেশ ও বিশ্বের সর্বশেষ নির্ভরযোগ্য খবর, রাজনীতি, অর্থনীতি, খেলাধুলা, প্রযুক্তি ও বিশেষ প্রতিবেদন সহজ বাংলায়।"
        canonicalPath="/"
      />

      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-6 sm:py-8">
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse">
            <div className="lg:col-span-8 bg-white border border-[#DDE3EE] h-[420px]" />
            <div className="lg:col-span-4 bg-white border border-[#DDE3EE] h-[420px]" />
          </div>
        ) : error ? (
          <div className="bg-white border border-[#DDE3EE] p-8 text-center">
            <p className="text-[#E51B2A] font-semibold mb-2">{error}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 bg-[#071B3A] text-white text-sm font-medium cursor-pointer"
            >
              {t('আবার চেষ্টা করুন', 'Retry')}
            </button>
          </div>
        ) : articles.length === 0 ? (
          /* Clean Reader-Facing Newspaper Front Page */
          <div className="space-y-8">
            <section className="bg-white border border-[#DDE3EE] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center">
                <p className="text-xs font-semibold text-[#E51B2A] tracking-wide mb-3">
                  {t('বাংলাদেশ ও আন্তর্জাতিক সংবাদ', 'National & Global News')}
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#071B3A] leading-tight [text-wrap:balance]">
                  {t('দেশ ও বিশ্বের খবর, সহজ ভাষায়।', 'News from home and the world, in simple language.')}
                </h1>
                <p className="mt-4 text-base text-[#4A5B75] leading-relaxed max-w-xl">
                  {t(
                    'বাংলাদেশ, আন্তর্জাতিক রাজনীতি, অর্থনীতি, খেলাধুলা, প্রযুক্তি ও বিশেষ প্রতিবেদন পড়তে এবং দেখতে সংবাদ জানালার সাথে থাকুন। নতুন প্রতিবেদন প্রকাশ হলেই এখানে সাথে সাথে দেখা যাবে।',
                    'Stay with Sangbad Janala for clear reporting and videos across Bangladesh, world affairs, economy, sports, and technology. New stories appear here as soon as they are published.'
                  )}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    to="/category/bangladesh"
                    className="inline-flex items-center gap-2 px-5 py-3 bg-[#E51B2A] text-white text-sm font-semibold hover:bg-[#C21422] transition-colors"
                  >
                    <span>{t('বাংলাদেশ বিভাগ', 'Bangladesh')}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/category/international"
                    className="inline-flex items-center px-5 py-3 border border-[#071B3A] text-[#071B3A] text-sm font-semibold hover:bg-[#071B3A] hover:text-white transition-colors"
                  >
                    {t('আন্তর্জাতিক খবর', 'International')}
                  </Link>
                </div>
              </div>
              <div className="lg:col-span-5 relative min-h-[260px]">
                <ArticleImage
                  src={EDITORIAL_ILLUSTRATIONS[0].url}
                  alt={EDITORIAL_ILLUSTRATIONS[0].title}
                  category="bangladesh"
                  aspectClass="h-full min-h-[260px]"
                  isAiIllustration
                  showDisclosure
                />
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white border border-[#DDE3EE] p-6">
                <Newspaper className="h-5 w-5 text-[#E51B2A] mb-3" />
                <h2 className="text-lg font-bold text-[#071B3A] mb-2">
                  {t('সহজ ও নির্ভরযোগ্য খবর', 'Clear & Trusted News')}
                </h2>
                <p className="text-sm text-[#4A5B75] leading-relaxed">
                  {t(
                    'প্রতিটি সংবাদ মূল সূত্র উল্লেখসহ নিরপেক্ষ ও প্রাঞ্জল বাংলায় উপস্থাপন করা হয় যাতে সহজেই পড়া যায়।',
                    'Every story is written in clear, neutral Bengali with transparent source attribution.'
                  )}
                </p>
              </div>
              <div className="bg-white border border-[#DDE3EE] p-6">
                <Globe2 className="h-5 w-5 text-[#E51B2A] mb-3" />
                <h2 className="text-lg font-bold text-[#071B3A] mb-2">
                  {t('দেশ ও বিশ্বের সব বিভাগ', 'National & World Sections')}
                </h2>
                <p className="text-sm text-[#4A5B75] leading-relaxed">
                  {t(
                    'বাংলাদেশ, আন্তর্জাতিক, অর্থনীতি, খেলাধুলা, প্রযুক্তি ও বিনোদন—সব গুরুত্বপূর্ণ খবর এক জায়গায়।',
                    'Bangladesh, world news, economy, sports, technology, and entertainment—all in one clean place.'
                  )}
                </p>
              </div>
              <div className="bg-white border border-[#DDE3EE] p-6">
                <Video className="h-5 w-5 text-[#E51B2A] mb-3" />
                <h2 className="text-lg font-bold text-[#071B3A] mb-2">
                  {t('ছবি ও ভিডিওসহ প্রতিবেদন', 'Stories with Photos & Video')}
                </h2>
                <p className="text-sm text-[#4A5B75] leading-relaxed">
                  {t(
                    'প্রাসঙ্গিক ছবি ও যাচাইকৃত ভিডিও প্রতিবেদন পড়ার পাশাপাশি সরাসরি এই পেজেই দেখার সুবিধা রয়েছে।',
                    'Read complete news stories alongside relevant photos and embedded video reports right on the page.'
                  )}
                </p>
              </div>
            </section>

            {/* Editorial Visual Library Preview */}
            <section>
              <div className="flex items-center justify-between border-b border-[#071B3A] pb-2 mb-5">
                <h2 className="text-xl font-bold text-[#071B3A]">
                  {t('সংবাদ বিভাগের অলংকরণসমূহ', 'Editorial Desk Illustrations')}
                </h2>
                <span className="text-xs text-[#4A5B75]">
                  {t('বাস্তব আলোকচিত্র নয় — সম্পাদকীয় অলংকরণ', 'Not news photographs — original artwork')}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {EDITORIAL_ILLUSTRATIONS.slice(1).map((item) => (
                  <Link key={item.id} to={`/category/${item.category}`} className="group bg-white border border-[#DDE3EE] overflow-hidden">
                    <ArticleImage
                      src={item.url}
                      alt={item.title}
                      category={item.category}
                      aspectClass="aspect-[4/3]"
                      isAiIllustration
                      showDisclosure
                    />
                    <div className="p-4">
                      <p className="text-xs text-[#E51B2A] font-medium mb-1">{getCatLabel(item.category)}</p>
                      <h3 className="text-sm font-semibold text-[#071B3A] group-hover:text-[#E51B2A] transition-colors">
                        {item.title}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        ) : (
          /* Real Published Broadsheet Layout */
          <div className="space-y-10">
            {/* Hero Headline Grid */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {leadArticle && (
                <article className="lg:col-span-7 bg-white border border-[#DDE3EE] flex flex-col group overflow-hidden">
                  <Link to={`/article/${leadArticle.slug}`} className="flex flex-col h-full">
                    <div className="relative">
                      <ArticleImage
                        src={leadArticle.imageUrl}
                        alt={getTitle(leadArticle)}
                        category={leadArticle.category}
                        aspectClass="aspect-[16/9]"
                        isAiIllustration={leadArticle.isAiIllustration}
                        showDisclosure
                      />
                      {getSafeVideoEmbedUrl(leadArticle.videoUrl) && (
                        <span className="absolute top-3 left-3 inline-flex items-center gap-1 bg-[#E51B2A] px-2.5 py-1 text-xs font-semibold text-white">
                          <Play className="h-3.5 w-3.5 fill-white" />
                          <span>{t('ভিডিও', 'Video')}</span>
                        </span>
                      )}
                    </div>
                    <div className="p-5 sm:p-7 flex flex-col flex-1">
                      <div className="flex items-center gap-2 text-xs text-[#4A5B75] mb-2.5">
                        <span className="font-semibold text-[#E51B2A]">{getCatLabel(leadArticle.category)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatNewsDate(leadArticle.publishedAt, lang)}</span>
                      </div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-[#071B3A] leading-snug group-hover:text-[#E51B2A] transition-colors [text-wrap:balance]">
                        {getTitle(leadArticle)}
                      </h1>
                      <p className="mt-3 text-sm sm:text-base text-[#4A5B75] leading-relaxed line-clamp-3">
                        {getSummary(leadArticle)}
                      </p>
                      <div className="mt-auto pt-4 flex items-center gap-2 text-xs text-[#4A5B75]">
                        <span>{leadArticle.authorName}</span>
                        {leadArticle.sourceName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{t('সূত্র:', 'Source:')} {leadArticle.sourceName}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </Link>
                </article>
              )}

              {/* Right Column: Latest Lead Stack */}
              <div className="lg:col-span-5 bg-white border border-[#DDE3EE] p-5 sm:p-6 flex flex-col">
                <div className="flex items-center justify-between border-b border-[#071B3A] pb-2 mb-4">
                  <h2 className="text-lg font-bold text-[#071B3A]">{t('সর্বশেষ খবর', 'Latest News')}</h2>
                  <Link to="/latest" className="text-xs font-semibold text-[#E51B2A] hover:underline">
                    {t('সব দেখুন', 'View all')}
                  </Link>
                </div>
                <div className="divide-y divide-[#E7ECF4] flex-1">
                  {secondaryTop.length > 0 ? (
                    secondaryTop.map((art) => (
                      <Link
                        key={art.id}
                        to={`/article/${art.slug}`}
                        className="group grid grid-cols-12 gap-3.5 py-3.5 first:pt-0 last:pb-0 items-start"
                      >
                        <div className="col-span-8 min-w-0">
                          <p className="text-xs text-[#E51B2A] font-medium mb-1">{getCatLabel(art.category)}</p>
                          <h3 className="text-[15px] font-semibold text-[#071B3A] leading-snug line-clamp-2 group-hover:text-[#E51B2A] transition-colors">
                            {getTitle(art)}
                          </h3>
                          <p className="text-xs text-[#4A5B75] mt-1">{formatNewsDate(art.publishedAt, lang)}</p>
                        </div>
                        <div className="col-span-4">
                          <ArticleImage
                            src={art.imageUrl}
                            alt={getTitle(art)}
                            category={art.category}
                            aspectClass="aspect-[4/3]"
                            isAiIllustration={art.isAiIllustration}
                          />
                        </div>
                      </Link>
                    ))
                  ) : (
                    <p className="text-sm text-[#4A5B75] py-6">
                      {t('আরও সংবাদ প্রকাশিত হলে এখানে প্রদর্শিত হবে।', 'Additional stories will appear here as they are published.')}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Featured Slider */}
            {sliderItems.length > 1 && currentSlide && (
              <section className="bg-[#071B3A] text-white overflow-hidden">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-6">
                    <ArticleImage
                      src={currentSlide.imageUrl}
                      alt={getTitle(currentSlide)}
                      category={currentSlide.category}
                      aspectClass="aspect-[16/10] lg:h-full"
                      isAiIllustration={currentSlide.isAiIllustration}
                      showDisclosure
                    />
                  </div>
                  <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-semibold text-[#FCA5A5] mb-2">
                        {t('বিশেষ নির্বাচন', 'Featured')} · {getCatLabel(currentSlide.category)}
                      </p>
                      <Link to={`/article/${currentSlide.slug}`} className="hover:underline">
                        <h2 className="text-2xl sm:text-3xl font-bold leading-snug">
                          {getTitle(currentSlide)}
                        </h2>
                      </Link>
                      <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed line-clamp-3">
                        {getSummary(currentSlide)}
                      </p>
                    </div>
                    <div className="mt-6 flex items-center justify-between border-t border-white/15 pt-4">
                      <span className="text-xs text-white/70 font-mono tabular-nums">
                        {lang === 'bn'
                          ? `${toBengaliDigits(sliderIdx + 1)} / ${toBengaliDigits(sliderItems.length)}`
                          : `${sliderIdx + 1} / ${sliderItems.length}`}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSliderIdx((i) => (i - 1 + sliderItems.length) % sliderItems.length)}
                          aria-label={t('আগের সংবাদ', 'Previous story')}
                          className="h-9 w-9 border border-white/30 inline-flex items-center justify-center hover:bg-white hover:text-[#071B3A] transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setSliderIdx((i) => (i + 1) % sliderItems.length)}
                          aria-label={t('পরবর্তী সংবাদ', 'Next story')}
                          className="h-9 w-9 border border-white/30 inline-flex items-center justify-center hover:bg-white hover:text-[#071B3A] transition-colors cursor-pointer"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Category Sections (render only sections that have real published articles) */}
            {SECTION_SLUGS.map((slug) => {
              const items = articles.filter((a) => a.category === slug).slice(0, 4);
              if (items.length === 0) return null;
              return (
                <section key={slug}>
                  <div className="flex items-center justify-between border-b-2 border-[#071B3A] pb-2 mb-5">
                    <h2 className="text-xl font-bold text-[#071B3A]">{getCatLabel(slug)}</h2>
                    <Link
                      to={`/category/${slug}`}
                      className="inline-flex items-center gap-1 text-sm font-semibold text-[#E51B2A] hover:underline"
                    >
                      <span>{t('আরও খবর', 'More')}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {items.map((art) => (
                      <article key={art.id} className="group bg-white border border-[#DDE3EE] flex flex-col overflow-hidden">
                        <Link to={`/article/${art.slug}`} className="flex flex-col h-full">
                          <div className="relative">
                            <ArticleImage
                              src={art.imageUrl}
                              alt={getTitle(art)}
                              category={art.category}
                              aspectClass="aspect-[4/3]"
                              isAiIllustration={art.isAiIllustration}
                            />
                            {getSafeVideoEmbedUrl(art.videoUrl) && (
                              <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-[#E51B2A] px-2 py-0.5 text-[11px] font-semibold text-white">
                                <Play className="h-3 w-3 fill-white" />
                                <span>{t('ভিডিও', 'Video')}</span>
                              </span>
                            )}
                          </div>
                          <div className="p-4 flex flex-col flex-1">
                            <h3 className="text-base font-bold text-[#071B3A] leading-snug line-clamp-2 group-hover:text-[#E51B2A] transition-colors">
                              {getTitle(art)}
                            </h3>
                            <p className="mt-2 text-xs text-[#4A5B75] line-clamp-2 leading-relaxed">
                              {getSummary(art)}
                            </p>
                            <span className="mt-auto pt-3 text-xs text-[#64748B]">
                              {formatNewsDate(art.publishedAt, lang)}
                            </span>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
