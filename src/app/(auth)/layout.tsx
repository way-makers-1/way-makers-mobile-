import { type ReactNode } from "react";
import { SkipLink } from "@/components/a11y/SkipLink";
import { LiveRegion } from "@/components/a11y/LiveRegion";
import { getTranslations } from "@/lib/i18n/server";

/**
 * Auth pages (login/signup) get a simpler, centered layout — no sidebar.
 * This matches the spec's intent that each section has its own environment.
 */
export default async function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = await getTranslations();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-10">
      <SkipLink href="#auth-content" translationKey="a11y.skipToContent" />
      <main id="auth-content" tabIndex={-1} className="w-full max-w-md">
        {children}
      </main>
      <LiveRegion />
    </div>
  );
}
