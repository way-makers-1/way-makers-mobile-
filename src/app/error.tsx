"use client";

import { useI18n } from "@/components/providers/I18nProvider";
import { Button } from "@/components/ui/Button";

/**
 * Route-level error boundary.
 * Next.js renders this whenever an unhandled error is thrown inside a route
 * segment (but NOT inside the root layout — see global-error.tsx for that).
 *
 * Must be "use client" and accept the `error` prop to register as an error
 * boundary.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <p className="text-7xl font-bold text-ink-subtle" aria-hidden="true">
        [!]
      </p>
      <h1 className="mt-4 text-2xl font-bold text-ink">
        {t("error.generic")}
      </h1>
      <p className="mt-2 text-ink-muted">
        {error.message || "Something went wrong"}
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>{t("error.retry")}</Button>
        <Button href="/" variant="secondary">
          {t("error.goHome")}
        </Button>
      </div>
    </div>
  );
}
