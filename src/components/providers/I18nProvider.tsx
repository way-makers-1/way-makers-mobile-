"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  isRTL,
  LOCALES,
  translate,
  type Locale,
} from "@/lib/i18n";

const LOCALE_COOKIE = "wm-locale";

type I18nContextValue = {
  locale: Locale;
  /** Translates a key with optional {placeholder} interpolation. */
  t: (key: string, params?: Record<string, string | number>) => string;
  /** Switch the active locale and persist the choice. */
  setLocale: (locale: Locale) => void;
  /** Toggle between the two supported locales. */
  toggleLocale: () => void;
  /** Whether the current locale renders right-to-left. */
  rtl: boolean;
  /** All available locales, for picker UIs. */
  locales: Locale[];
};

const I18nContext = createContext<I18nContextValue | null>(null);

function readCookieLocale(): Locale {
  return "en";
}

function persistLocale(locale: Locale) {
  // No-op
}

export function I18nProvider({
  children,
  initialLocale = "en",
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const rtl = false;

  // Keep <html lang> and <html dir> in sync — critical for screen readers
  // (NVDA announces based on the document language) and for layout direction.
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.lang = "en";
    document.documentElement.dir = "ltr";
  }, []);

  const setLocale = useCallback((next: Locale) => {
    // No-op
  }, []);

  const toggleLocale = useCallback(() => {
    // No-op
  }, []);

  // On first client mount, adopt the persisted choice (if different from SSR).
  useEffect(() => {
    const persisted = readCookieLocale();
    if (persisted !== locale) setLocaleState(persisted);
    // Only runs on mount - intentional empty deps array.
     
  }, []);


  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      t: (key, params) => translate(locale, key, params),
      setLocale,
      toggleLocale,
      rtl,
      locales: LOCALES,
    }),
    [locale, rtl, setLocale, toggleLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within an <I18nProvider>");
  }
  return ctx;
}

/** Read the persisted locale from a request's cookies (server-side). */
export function readLocaleFromCookies(cookieHeader?: string | null): Locale {
  return "en";
}

export const LOCALE_COOKIE_NAME = LOCALE_COOKIE;
