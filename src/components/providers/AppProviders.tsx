"use client";

import { type ReactNode } from "react";
import { I18nProvider } from "@/components/providers/I18nProvider";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";

import { StoreProvider } from "@/components/providers/StoreProvider";

/**
 * Single entry point that wires up every client-side provider in the right
 * order. `I18nProvider` wraps `AuthProvider` so the auth UI can read the locale
 * during rendering.
 */
export function AppProviders({
  children,
  locale = DEFAULT_LOCALE,
}: {
  children: ReactNode;
  locale?: Locale;
}) {
  return (
    <I18nProvider initialLocale={locale}>
      <AuthProvider>
        <StoreProvider>{children}</StoreProvider>
      </AuthProvider>
    </I18nProvider>
  );
}
