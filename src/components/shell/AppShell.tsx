"use client";

import { useState, useEffect, type ReactNode } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { SkipLink } from "@/components/a11y/SkipLink";
import { LiveRegion } from "@/components/a11y/LiveRegion";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";
import { PrimaryHubsBar } from "@/components/shell/PrimaryHubsBar";
import { QuickActionsButton } from "@/components/shell/QuickActionsButton";
import { MobileAppShell } from "@/components/shell/MobileAppShell";
import { Capacitor } from "@capacitor/core";

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isMobileNative, setIsMobileNative] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setIsMobileNative(Capacitor.isNativePlatform());
    setMounted(true);
  }, []);

  if (!mounted) {
    return <div className="min-h-screen bg-surface" />; // Prevent hydration mismatch
  }

  if (isMobileNative) {
    return (
      <>
        <MobileAppShell>{children}</MobileAppShell>
        <LiveRegion />
      </>
    );
  }

  return (
    <div className="min-h-screen">
      <SkipLink href="#main-content" translationKey="a11y.skipToContent" />
      <SkipLink href="#primary-nav" translationKey="a11y.skipToNav" />

      <div className="flex min-h-screen">
        <div id="primary-nav" tabIndex={-1} className="sr-only">
          {t("a11y.navLandmark")}
        </div>
        <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar isMenuOpen={menuOpen} onOpenMenu={() => setMenuOpen(!menuOpen)} />
          <PrimaryHubsBar />

          <main
            id="main-content"
            tabIndex={-1}
            aria-label={t("a11y.mainLandmark")}
            className="flex-1 px-4 py-2 outline-none md:px-8 md:py-4"
          >
            {children}
          </main>

          <footer
            aria-label={t("a11y.footerLandmark")}
            className="border-t border-surface-border bg-surface px-4 py-4 text-center text-xs text-ink-subtle md:px-8"
          >
            {t("footer.builtWith")} — {t("footer.version")} · English
          </footer>
        </div>
      </div>

      {/* Polite live region — updated by features (notifications, coins, etc.) */}
      <LiveRegion />
      
      {/* Floating Quick Action Button */}
      <QuickActionsButton />
    </div>
  );
}
