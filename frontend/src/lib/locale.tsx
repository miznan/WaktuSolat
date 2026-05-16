'use client';
import { createContext, useContext, useState, useCallback } from 'react';
import type { Locale, T } from './i18n';
import { translations } from './i18n';

function readLocale(): Locale {
  if (typeof window === 'undefined') return 'en';
  const stored = localStorage.getItem('waktusolat_locale');
  return (stored === 'ms' ? 'ms' : 'en');
}

const LocaleContext = createContext<{
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: T;
}>({ locale: 'en', setLocale: () => {}, t: translations.en });

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readLocale);
  const setLocale = useCallback((l: Locale) => {
    localStorage.setItem('waktusolat_locale', l);
    setLocaleState(l);
  }, []);
  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: translations[locale] }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useT() {
  return useContext(LocaleContext);
}
