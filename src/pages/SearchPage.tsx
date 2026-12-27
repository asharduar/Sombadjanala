import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { ArticleImage } from '../components/ArticleImage';
import { SeoHead } from '../components/SeoHead';
import { CATEGORY_MAP, formatNewsDate } from '../lib/constants';
import { fetchPublishedArticles } from '../lib/firestoreService';
import type { Article } from '../lib/types';
import { useLang } from '../contexts/LangContext';

export function SearchPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { lang, t } = useLang();
  const initialQ = params.get('q') || '';
  const [input, setInput] = useState(initialQ);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setInput(initialQ);
  }, [initialQ]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchPublishedArticles(100)
      .then((all) => {
        if (!active) return;
        const term = initialQ.trim().toLowerCase();
        if (!term) {
          setArticles(all);
        } else {
          setArticles(
            all.filter(
              (a) =>
                a.title.toLowerCase().includes(term) ||
                (a.titleEn || '').toLowerCase().includes(term) ||
                a.summary.toLowerCase().includes(term) ||
                a.content.toLowerCase().includes(term) ||
                (a.tags || []).some((tag) => tag.toLowerCase().includes(term))
            )
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialQ]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/search?q=${encodeURIComponent(input.trim())}`);
  };

  return (
    <PublicLayout>
      <SeoHead
        title={`${t('অনুসন্ধান', 'Search')}${initialQ ? `: ${initialQ}` : ''} — সংবাদ জানালা`}
        description="সংবাদ জানালার প্রকাশিত সংবাদ আর্কাইভে অনুসন্ধান করুন।"
        canonicalPath="/search"
      />
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6 py-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#071B3A] mb-5">
          {t('সংবাদ অনুসন্ধান', 'Search News')}
        </h1>

        <form onSubmit={handleSubmit} className="flex gap-2 mb-8">
          <input
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('শিরোনাম, বিষয় বা ট্যাগ লিখুন...', 'Search by headline, topic, or tag...')}
            className="flex-1 bg-white border border-[#CBD4E4] px-4 py-3 text-sm focus:border-[#071B3A] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-3 bg-[#E51B2A] text-white text-sm font-semibold hover:bg-[#C21422] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>{t('খুঁজুন', 'Search')}</span>
          </button>
        </form>

        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 bg-white border border-[#DDE3EE]" />
            ))}
          </div>
        ) : articles.length === 0 ? (
          <div className="bg-white border border-[#DDE3EE] p-10 text-center text-[#4A5B75]">
            {t('কোনো মিল পাওয়া যায়নি। ভিন্ন শব্দ দিয়ে চেষ্টা করুন।', 'No matching articles found. Try another search term.')}
          </div>
        ) : (
          <div className="space-y-4">
            {articles.map((art) => (
              <Link
                key={art.id}
                to={`/article/${art.slug}`}
                className="group bg-white border border-[#DDE3EE] p-4 grid grid-cols-12 gap-4 items-center hover:border-[#071B3A] transition-colors"
              >
                <div className="col-span-4 sm:col-span-3">
                  <ArticleImage
                    src={art.imageUrl}
                    alt={art.title}
                    category={art.category}
                    aspectClass="aspect-[4/3]"
                  />
                </div>
                <div className="col-span-8 sm:col-span-9">
                  <p className="text-xs text-[#E51B2A] font-medium mb-1">
                    {lang === 'bn' ? CATEGORY_MAP[art.category]?.nameBn || art.category : CATEGORY_MAP[art.category]?.nameEn || art.category}
                  </p>
                  <h2 className="text-base sm:text-lg font-bold text-[#071B3A] group-hover:text-[#E51B2A] line-clamp-2">
                    {lang === 'en' && art.titleEn ? art.titleEn : art.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-[#4A5B75] mt-1 line-clamp-2">{art.summary}</p>
                  <p className="text-xs text-[#64748B] mt-2">{formatNewsDate(art.publishedAt, lang)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
