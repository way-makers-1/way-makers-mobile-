"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { Button } from "@/components/ui/Button";

/**
 * Global 404 page. Uses "use client" to read locale from I18nProvider.
 * Next.js renders this when no route matches (must be at app/not-found.tsx).
 */
export default function NotFound() {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <p className="text-7xl font-bold text-ink-subtle" aria-hidden="true">
        404
      </p>
      <h1 className="mt-4 text-2xl font-bold text-ink">
        {t("error.notFound")}
      </h1>
      <p className="mt-2 text-ink-muted">{t("error.notFoundDesc")}</p>
      <Button href="/" className="mt-6">
        {t("error.goHome")}
      </Button>
    </div>
  );
}
