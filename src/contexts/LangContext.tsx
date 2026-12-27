import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { AppLang } from '../lib/types';

interface LangContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  t: (bn: string, en: string) => string;
}

const LangContext = createContext<LangContextValue | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(() => {
    try {
      const saved = window.localStorage.getItem('sj_lang');
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem('sj_lang', lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  const setLang = (next: AppLang) => setLangState(next);
  const toggleLang = () => setLangState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  const t = (bn: string, en: string) => (lang === 'bn' ? bn : en);

  return (
    <LangContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used inside LangProvider');
  return ctx;
}
