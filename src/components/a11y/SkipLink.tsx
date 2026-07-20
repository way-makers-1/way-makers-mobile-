"use client";

import { type ReactNode } from "react";
import { useI18n } from "@/components/providers/I18nProvider";

/**
 * Skip link — the first focusable element on every page. Keyboard users tab
 * past repetitive navigation straight to content. A core WCAG 2.4.1 requirement.
 * Supports translationKey for dynamic client-side language switching.
 */
export function SkipLink({
  href = "#main-content",
  children,
  translationKey,
}: {
  href?: string;
  children?: ReactNode;
  translationKey?: string;
}) {
  const { t } = useI18n();
  const label = translationKey ? t(translationKey) : children;

  return (
    <a href={href} className="wm-skip-link">
      {label}
    </a>
  );
}

