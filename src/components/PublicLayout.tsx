import { useEffect, useState, type ReactNode, type FormEvent } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, Search, X, Globe, Rss } from 'lucide-react';
import { DEFAULT_CATEGORIES, DEFAULT_SITE_SETTINGS } from '../lib/constants';
import { fetchCategories, fetchPublicSiteSettings } from '../lib/firestoreService';
import type { Article, CategoryRecord, PublicSiteSettings } from '../lib/types';
import { useLang } from '../contexts/LangContext';

interface PublicLayoutProps {
  children: ReactNode;
  breakingArticles?: Article[];
}

const HEADER_PRIMARY_SLUGS = ['bangladesh', 'international', 'economy', 'sports', 'technology'];

export function PublicLayout({ children, breakingArticles = [] }: PublicLayoutProps) {
  const { lang, toggleLang, t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState<CategoryRecord[]>(
    DEFAULT_CATEGORIES.map((c) => ({ id: c.slug, ...c }))
  );
  const [settings, setSettings] = useState<PublicSiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;
    void Promise.all([fetchCategories(), fetchPublicSiteSettings()]).then(([cats, cfg]) => {
      if (!active) return;
      setCategories(cats.filter((c) => c.enabled));
      setSettings(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearchOpen(false);
    setDrawerOpen(false);
    navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  const todayLabel = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  const primaryCats = HEADER_PRIMARY_SLUGS.map(
    (slug) => categories.find((c) => c.slug === slug) || DEFAULT_CATEGORIES.find((c) => c.slug === slug)!
  ).filter(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6FA] text-[#071B3A]">
      {/* Compact Sticky Top Bar — adheres to 3-zone header contract and <=15% mobile height */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#DDE3EE]">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <Link
            to="/"
            className="text-xl sm:text-2xl font-bold tracking-tight text-[#071B3A] whitespace-nowrap shrink-0 flex items-center"
          >
            <span>{lang === 'bn' ? settings.siteNameBn : settings.siteNameEn}</span>
          </Link>

          {/* Zone 2: 5 concise single-line nav links (desktop) */}
          <nav className="hidden lg:flex items-center gap-6 text-[15px] font-medium text-[#2A3B56]">
            {primaryCats.map((cat) => {
              const active = location.pathname === `/category/${cat.slug}`;
              return (
                <Link
                  key={cat.slug}
                  to={`/category/${cat.slug}`}
                  className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors hover:text-[#E51B2A] ${
                    active ? 'text-[#E51B2A] border-b-2 border-[#E51B2A]' : ''
                  }`}
                >
                  {lang === 'bn' ? cat.nameBn : cat.nameEn}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action + mobile drawer trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label={t('সংবাদ অনুসন্ধান', 'Search news')}
              className="inline-flex h-10 w-10 items-center justify-center text-[#071B3A] hover:text-[#E51B2A] transition-colors cursor-pointer lg:hidden"
            >
              <Search className="h-5 w-5" />
            </button>
            <Link
              to="/latest"
              className="inline-flex items-center justify-center px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#E51B2A] hover:bg-[#C21422] transition-colors whitespace-nowrap shrink-0"
            >
              {t('সর্বশেষ', 'Latest')}
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t('মেনু খুলুন', 'Open menu')}
              className="inline-flex h-10 w-10 items-center justify-center text-[#071B3A] hover:text-[#E51B2A] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Inline mobile search drop */}
        {searchOpen && (
          <form
            onSubmit={handleSearch}
            className="border-t border-[#DDE3EE] bg-white px-4 py-2.5 flex items-center gap-2 lg:hidden"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('খবর খুঁজুন...', 'Search news...')}
              className="flex-1 border border-[#CBD4E4] px-3 py-2 text-sm focus:border-[#071B3A] focus:outline-none"
              autoFocus
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#E51B2A] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t('খুঁজুন', 'Search')}
            </button>
          </form>
        )}
      </header>

      {/* Non-sticky Editorial Utility & Full Category Rail */}
      <div className="bg-[#071B3A] text-white border-b border-[#0F2B56]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs text-white/80 border-b border-white/10">
            <div className="flex items-center gap-3 min-w-0">
              <span className="truncate">{todayLabel}</span>
              <span aria-hidden="true" className="hidden sm:inline">·</span>
              <span className="hidden sm:inline truncate">
                {lang === 'bn' ? settings.taglineBn : settings.taglineEn}
              </span>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <form onSubmit={handleSearch} className="hidden lg:flex items-center gap-1.5">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('খবর খুঁজুন...', 'Search...')}
                  aria-label={t('সংবাদ অনুসন্ধান', 'Search news')}
                  className="w-44 bg-white/10 border border-white/20 px-2.5 py-1 text-xs text-white placeholder:text-white/60 focus:bg-white/15 focus:outline-none"
                />
                <button
                  type="submit"
                  className="p-1 text-white/85 hover:text-white cursor-pointer"
                  aria-label={t('খুঁজুন', 'Search')}
                >
                  <Search className="h-3.5 w-3.5" />
                </button>
              </form>
              <button
                type="button"
                onClick={toggleLang}
                className="inline-flex items-center gap-1 text-xs font-medium text-white hover:text-[#FCA5A5] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{lang === 'bn' ? 'English' : 'বাংলা'}</span>
              </button>
              <a
                href="/rss.xml"
                className="hidden sm:inline-flex items-center gap-1 text-xs text-white/80 hover:text-white whitespace-nowrap"
                title="RSS Feed"
              >
                <Rss className="h-3.5 w-3.5" />
                <span>RSS</span>
              </a>
            </div>
          </div>

          <nav
            aria-label={t('সব বিভাগ', 'All categories')}
            className="flex items-center gap-5 overflow-x-auto py-2.5 text-sm scrollbar-none"
          >
            <Link
              to="/latest"
              className={`whitespace-nowrap shrink-0 hover:text-[#FCA5A5] transition-colors ${
                location.pathname === '/latest' ? 'text-[#FCA5A5] font-semibold' : 'text-white/90'
              }`}
            >
              {t('সর্বশেষ', 'Latest')}
            </Link>
            {categories.map((cat) => {
              const active = location.pathname === `/category/${cat.slug}`;
              return (
                <Link
                  key={cat.slug}
                  to={`/category/${cat.slug}`}
                  className={`whitespace-nowrap shrink-0 hover:text-[#FCA5A5] transition-colors ${
                    active ? 'text-[#FCA5A5] font-semibold' : 'text-white/85'
                  }`}
                >
                  {lang === 'bn' ? cat.nameBn : cat.nameEn}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Breaking News Ticker — renders ONLY when real breaking published articles exist */}
      {breakingArticles.length > 0 && (
        <div className="bg-white border-b border-[#DDE3EE]">
          <div className="mx-auto max-w-[1240px] flex items-stretch overflow-hidden">
            <div className="bg-[#E51B2A] px-3.5 sm:px-5 py-2 text-xs sm:text-sm font-bold text-white whitespace-nowrap shrink-0 flex items-center">
              {t('ব্রেকিং নিউজ', 'Breaking')}
            </div>
            <div className="flex-1 overflow-hidden py-2 px-4">
              <div className="ticker-track items-center gap-10">
                {[...breakingArticles, ...breakingArticles].map((item, idx) => (
                  <Link
                    key={`${item.id}-${idx}`}
                    to={`/article/${item.slug}`}
                    className="text-sm font-medium text-[#071B3A] hover:text-[#E51B2A] whitespace-nowrap shrink-0"
                  >
                    {lang === 'en' && item.titleEn ? item.titleEn : item.title}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#071B3A]/60" onClick={() => setDrawerOpen(false)} />
          <div className="relative ml-auto flex h-full w-80 max-w-[85vw] flex-col bg-white p-5 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#DDE3EE]">
              <span className="text-lg font-bold text-[#071B3A]">
                {lang === 'bn' ? settings.siteNameBn : settings.siteNameEn}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={t('বন্ধ করুন', 'Close')}
                className="h-10 w-10 inline-flex items-center justify-center text-[#071B3A] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-4 border-b border-[#DDE3EE]">
              <Link
                to="/latest"
                className="block py-2.5 text-base font-semibold text-[#E51B2A]"
              >
                {t('সর্বশেষ সংবাদ', 'Latest News')}
              </Link>
              <div className="grid grid-cols-2 gap-1 mt-2">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    to={`/category/${cat.slug}`}
                    className="py-2 text-sm text-[#1E304C] hover:text-[#E51B2A]"
                  >
                    {lang === 'bn' ? cat.nameBn : cat.nameEn}
                  </Link>
                ))}
              </div>
            </div>

            <div className="py-4 space-y-2 text-sm text-[#4A5B75]">
              <Link to="/about" className="block py-1.5 hover:text-[#071B3A]">{t('আমাদের সম্পর্কে', 'About Us')}</Link>
              <Link to="/contact" className="block py-1.5 hover:text-[#071B3A]">{t('যোগাযোগ', 'Contact Us')}</Link>
              <Link to="/privacy" className="block py-1.5 hover:text-[#071B3A]">{t('গোপনীয়তা নীতি', 'Privacy Policy')}</Link>
              <Link to="/terms" className="block py-1.5 hover:text-[#071B3A]">{t('ব্যবহারের শর্তাবলি', 'Terms & Conditions')}</Link>
            </div>

            <div className="mt-auto pt-4 border-t border-[#DDE3EE] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={toggleLang}
                className="w-full px-3 py-2 border border-[#CBD4E4] text-sm font-medium text-[#071B3A] cursor-pointer"
              >
                {lang === 'bn' ? 'English UI' : 'বাংলা ভাষা'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Editorial Footer */}
      <footer className="bg-[#071B3A] text-white mt-14 border-t-4 border-[#E51B2A]">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-white/15">
            <div className="md:col-span-5">
              <Link to="/" className="text-2xl font-bold tracking-tight text-white">
                {lang === 'bn' ? settings.siteNameBn : settings.siteNameEn}
              </Link>
              <p className="mt-2 text-sm text-white/80">
                {lang === 'bn' ? settings.taglineBn : settings.taglineEn}
              </p>
              <p className="mt-4 text-xs leading-relaxed text-white/65 max-w-md">
                {settings.editorNoteBn}
              </p>
            </div>

            <div className="md:col-span-4">
              <h3 className="text-sm font-semibold text-white mb-3">{t('প্রধান বিভাগ', 'Sections')}</h3>
              <div className="grid grid-cols-2 gap-2 text-sm text-white/75">
                {categories.slice(0, 8).map((c) => (
                  <Link key={c.slug} to={`/category/${c.slug}`} className="hover:text-white transition-colors">
                    {lang === 'bn' ? c.nameBn : c.nameEn}
                  </Link>
                ))}
              </div>
            </div>

            <div className="md:col-span-3">
              <h3 className="text-sm font-semibold text-white mb-3">{t('প্রতিষ্ঠান ও নীতিমালা', 'Information')}</h3>
              <div className="flex flex-col gap-2 text-sm text-white/75">
                <Link to="/about" className="hover:text-white">{t('আমাদের সম্পর্কে', 'About Us')}</Link>
                <Link to="/contact" className="hover:text-white">{t('যোগাযোগ', 'Contact Us')}</Link>
                <Link to="/privacy" className="hover:text-white">{t('গোপনীয়তা নীতি', 'Privacy Policy')}</Link>
                <Link to="/terms" className="hover:text-white">{t('ব্যবহারের শর্তাবলি', 'Terms & Conditions')}</Link>
                <a href="/sitemap.xml" className="hover:text-white">XML Sitemap</a>
                <a href="/rss.xml" className="hover:text-white">RSS Feed</a>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/65">
            <span>
              © {new Date().getFullYear()} {settings.siteNameBn} ({settings.siteNameEn})। {t('সর্বস্বত্ব সংরক্ষিত।', 'All rights reserved.')}
            </span>
            <div className="flex items-center gap-4">
              {settings.facebookUrl && (
                <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  Facebook
                </a>
              )}
              {settings.twitterUrl && (
                <a href={settings.twitterUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  X
                </a>
              )}
              {settings.youtubeUrl && (
                <a href={settings.youtubeUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  YouTube
                </a>
              )}
              <span>{settings.officeAddressBn}</span>
              <Link to="/admin" className="text-white/40 hover:text-white/80 transition-colors">
                {t('সম্পাদকীয়', 'Desk')}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
