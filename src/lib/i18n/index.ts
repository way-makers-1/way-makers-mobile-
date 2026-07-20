import en from "./messages/en";
import {
  DEFAULT_LOCALE,
  LOCALE_DIRECTION,
  type Locale,
  type TranslationDictionary,
} from "./types";

export const messages: Record<Locale, TranslationDictionary> = { ar: en, en };

export type { Locale } from "./types";
export {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALES,
  LOCALE_DIRECTION,
  LOCALE_LABELS,
} from "./types";

/**
 * Translate a key for the given locale, interpolating `{placeholders}`.
 *
 * If a key is missing in the target locale, it falls back to the default
 * locale (Arabic), then to the key itself — so the UI never shows `undefined`.
 */
export function translate(
  locale: Locale,
  key: string,
  params?: Record<string, string | number>,
): string {
  const raw =
    messages[locale]?.[key] ??
    messages[DEFAULT_LOCALE]?.[key] ??
    key;

  if (!params) return raw;

  return raw.replace(/\{(\w+)\}/g, (_match, name: string) => {
    const value = params[name];
    return value === undefined ? `{${name}}` : String(value);
  });
}

export function isRTL(locale: Locale): boolean {
  return LOCALE_DIRECTION[locale] === "rtl";
}

/** Direction-aware "start"/"end" helpers for inline layout decisions. */
export function startSide(locale: Locale): "left" | "right" {
  return isRTL(locale) ? "right" : "left";
}

export function endSide(locale: Locale): "left" | "right" {
  return isRTL(locale) ? "left" : "right";
}
