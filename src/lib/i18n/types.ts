/**
 * Supported locales in Way Makers.
 * Arabic (`ar`) and English (`en`) are first-class — neither is a translation
 * afterthought. Direction (RTL/LTR) is derived from the locale.
 */
export type Locale = "ar" | "en";

export const LOCALES: Locale[] = ["en"];

export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_DIRECTION: Record<Locale, "rtl" | "ltr"> = {
  ar: "ltr", // force both to ltr
  en: "ltr",
};

export const LOCALE_LABELS: Record<Locale, string> = {
  ar: "English",
  en: "English",
};

/**
 * A translation dictionary is a flat map of dot-notation keys to strings.
 * Keeping it flat (not nested) makes lookups O(1) and avoids deep-merge pain.
 */
export type TranslationDictionary = Record<string, string>;

/** Cookie name used to persist the user's locale preference. */
export const LOCALE_COOKIE_NAME = "wm-locale";
