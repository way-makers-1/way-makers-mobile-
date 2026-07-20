import { cookies } from "next/headers";
import { translate } from "./index";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./types";

const LOCALE_COOKIE = "wm-locale";

/**
 * Read the persisted locale from a request's cookie header (server-side).
 * Pure function — no client-only APIs, safe for Server Components.
 */
export function readLocaleFromCookies(cookieHeader?: string | null): Locale {
  if (!cookieHeader) return DEFAULT_LOCALE;
  const match = cookieHeader
    .split("; ")
    .find((row) => row.startsWith(`${LOCALE_COOKIE}=`));
  const value = match?.split("=")[1] as Locale | undefined;
  return value && LOCALES.includes(value) ? value : DEFAULT_LOCALE;
}

export { LOCALE_COOKIE as LOCALE_COOKIE_NAME };

/**
 * Server-side translation helper for Server Components.
 * Reads the locale from the request cookie (set by middleware/provider) and
 * returns a bound `t()` plus the resolved locale + direction.
 */
export async function getTranslations() {
  const cookieStore = await cookies();
  const locale: Locale = readLocaleFromCookies(cookieStore.toString());

  return {
    locale,
    dir: "ltr",
    t: (key: string, params?: Record<string, string | number>) =>
      translate(locale, key, params),
  };
}
