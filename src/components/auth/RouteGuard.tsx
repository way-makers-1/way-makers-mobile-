"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/components/providers/I18nProvider";
import type { Role } from "@/lib/types";

/**
 * Client-side route guard. Redirects unauthenticated users to `/login`, and
 * users without the required role to `/`. Shows a brief loading state
 * while the auth session hydrates.
 *
 * NOTE: This is the UX layer of protection. The authoritative access control
 * lives in Row-Level Security policies on the database (see schema.sql) and in
 * `middleware.ts` for server-side route guarding.
 */
export function RouteGuard({
  children,
  requireRole,
}: {
  children: ReactNode;
  requireRole?: Role[];
}) {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace("/login");
      return;
    }
    if (user.approved === false) {
      router.replace("/pending-approval");
      return;
    }
    
    // OOS Phase 2: Force Member Handbook acceptance
    if (user.handbook_accepted_at === null && pathname !== "/handbook/onboarding") {
      router.replace("/handbook/onboarding");
      return;
    }

    if (requireRole && !requireRole.includes(user.role)) {
      router.replace("/");
    }
  }, [user, loading, requireRole, router, pathname]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-ink-muted" role="status" aria-live="polite">
          {t("common.loading")}
        </p>
      </div>
    );
  }

  if (user.approved === false) {
    return null;
  }

  if (user.handbook_accepted_at === null && pathname !== "/handbook/onboarding") {
    return null;
  }

  if (requireRole && !requireRole.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
