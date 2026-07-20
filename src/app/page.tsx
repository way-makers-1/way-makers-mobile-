"use client";

import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/components/providers/I18nProvider";
import { RouteGuard } from "@/components/auth/RouteGuard";
import DashboardPage from "./(app)/Dashboard";
import LoginPage from "./(auth)/login/page";
import { SkipLink } from "@/components/a11y/SkipLink";
import { LiveRegion } from "@/components/a11y/LiveRegion";

/**
 * Root Gateway Page (/) — Bypasses all landing pages.
 * Displays the Dashboard directly if authenticated, and the Login form if guest.
 */
export default function RootGatewayPage() {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        <p className="text-sm text-slate-400" role="status" aria-live="polite">
          {t("common.loading")}
        </p>
      </div>
    );
  }

  if (user) {
    if (user.approved === false) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-10">
          <main id="auth-content" tabIndex={-1} className="w-full max-w-md">
            <div className="wm-card p-6 text-center space-y-4">
              <h1 className="text-2xl font-bold text-ink">
                {localeText(t("auth.pendingApprovalTitle"), "Pending Approval")}
              </h1>
              <p className="text-sm text-ink-muted">
                {localeText(t("auth.pendingApprovalSubtitle"), "Your account is pending admin approval.")}
              </p>
            </div>
          </main>
        </div>
      );
    }

    return (
      <RouteGuard>
        <DashboardPage />
      </RouteGuard>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-subtle px-4 py-10">
      <SkipLink href="#auth-content" translationKey="a11y.skipToContent" />
      <main id="auth-content" tabIndex={-1} className="w-full max-w-md">
        <LoginPage />
      </main>
      <LiveRegion />
    </div>
  );
}

// Fallback helper in case key is missing
function localeText(val: string | undefined, fallback: string) {
  return val && val !== "auth.pendingApprovalTitle" && val !== "auth.pendingApprovalSubtitle" ? val : fallback;
}
