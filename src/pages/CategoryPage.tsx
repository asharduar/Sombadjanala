import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { ArticleImage } from '../components/ArticleImage';
import { SeoHead } from '../components/SeoHead';
import { CATEGORY_MAP, formatNewsDate, getSafeVideoEmbedUrl } from '../lib/constants';
import { fetchPublishedArticles, fetchPublishedByCategory } from '../lib/firestoreService';
import type { Article } from '../lib/types';
import { useLang } from '../contexts/LangContext';

export function CategoryPage({ latestOnly = false }: { latestOnly?: boolean }) {
  const { slug = 'bangladesh' } = useParams();
  const { lang, t } = useLang();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  const meta = latestOnly
    ? { nameBn: 'সর্বশেষ সংবাদ', nameEn: 'Latest News' }
    : CATEGORY_MAP[slug] || { nameBn: slug, nameEn: slug };

  useEffect(() => {
    let active = true;
    setLoading(true);
    const loader = latestOnly ? fetchPublishedArticles(50) : fetchPublishedByCategory(slug, 40);
    loader
      .then((list) => {
        if (active) setArticles(list);
      })
      .catch(() => {
        if (active) setArticles([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug, latestOnly]);

  const pageTitle = `${lang === 'bn' ? meta.nameBn : meta.nameEn} — ${t('সংবাদ জানালা', 'Sangbad Janala')}`;

  return (
    <PublicLayout>
      <SeoHead
        title={pageTitle}
        description={`${lang === 'bn' ? meta.nameBn : meta.nameEn} বিভাগের সর্বশেষ প্রকাশিত সংবাদ পড়ুন সংবাদ জানালায়।`}
        canonicalPath={latestOnly ? '/latest' : `/category/${slug}`}
      />
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-8">
        <nav aria-label="Breadcrumb" className="text-xs text-[#4A5B75] mb-3 flex items-center gap-2">
          <Link to="/" className="hover:text-[#E51B2A]">{t('প্রচ্ছদ', 'Home')}</Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#071B3A] font-medium">{lang === 'bn' ? meta.nameBn : meta.nameEn}</span>
        </nav>

        <div className="border-b-2 border-[#071B3A] pb-3 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#071B3A]">
            {lang === 'bn' ? meta.nameBn : meta.nameEn}
          </h1>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 bg-white border border-[#DDE3EE]" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="bg-white border border-[#DDE3EE] p-10 text-center">
            <p className="text-base font-semibold text-[#071B3A]">
              {t('এই বিভাগে এখনো কোনো প্রকাশিত সংবাদ নেই।', 'No published articles in this section yet.')}
            </p>
            <p className="text-sm text-[#4A5B75] mt-2">
              {t('নতুন প্রতিবেদন প্রকাশিত হলেই এখানে স্বয়ংক্রিয়ভাবে দেখানো হবে।', 'New reports in this section will appear here automatically once published.')}
            </p>
            <Link to="/" className="inline-block mt-5 px-4 py-2 bg-[#071B3A] text-white text-sm font-medium">
              {t('প্রচ্ছদে ফিরে যান', 'Back to Home')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {articles.map((art) => (
              <article key={art.id} className="group bg-white border border-[#DDE3EE] flex flex-col overflow-hidden">
                <Link to={`/article/${art.slug}`} className="flex flex-col h-full">
                  <div className="relative">
                    <ArticleImage
                      src={art.imageUrl}
                      alt={lang === 'en' && art.titleEn ? art.titleEn : art.title}
                      category={art.category}
                      aspectClass="aspect-[16/10]"
                      isAiIllustration={art.isAiIllustration}
                      showDisclosure
                    />
                    {getSafeVideoEmbedUrl(art.videoUrl) && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 bg-[#E51B2A] px-2 py-0.5 text-[11px] font-semibold text-white">
                        <Play className="h-3 w-3 fill-white" />
                        <span>{t('ভিডিও', 'Video')}</span>
                      </span>
                    )}
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <div className="text-xs text-[#4A5B75] mb-2 flex items-center gap-2">
                      <span className="text-[#E51B2A] font-medium">
                        {lang === 'bn' ? CATEGORY_MAP[art.category]?.nameBn || art.category : CATEGORY_MAP[art.category]?.nameEn || art.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatNewsDate(art.publishedAt, lang)}</span>
                    </div>
                    <h2 className="text-lg font-bold text-[#071B3A] leading-snug group-hover:text-[#E51B2A] transition-colors">
                      {lang === 'en' && art.titleEn ? art.titleEn : art.title}
                    </h2>
                    <p className="mt-2 text-sm text-[#4A5B75] line-clamp-3 leading-relaxed">
                      {lang === 'en' && art.summaryEn ? art.summaryEn : art.summary}
                    </p>
                    <div className="mt-auto pt-4 text-xs text-[#64748B]">
                      {art.authorName}
                      {art.sourceName ? ` · ${t('সূত্র:', 'Source:')} ${art.sourceName}` : ''}
                    </div>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
