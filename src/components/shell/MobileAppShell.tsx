"use client";

import { type ReactNode } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { Icon } from "@/components/ui/Icon";
import { AppUpdater } from "@/components/mobile/AppUpdater";

const MOBILE_TABS = [
  { key: "dashboard", path: "/", icon: "dashboard", labelKey: "nav.dashboard" },
  { key: "community", path: "/community", icon: "community", labelKey: "nav.community" },
  { key: "tasks", path: "/tasks", icon: "tasks", labelKey: "nav.tasks" },
  { key: "profile", path: "/profile", icon: "profile", labelKey: "nav.profile" },
] as const;

export function MobileAppShell({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();

  return (
    <div className="flex h-screen flex-col bg-surface overflow-hidden">
      <AppUpdater />

      {/* Top App Bar */}
      <header className="flex h-14 items-center justify-center border-b border-surface-border bg-surface px-4 shadow-sm shrink-0">
        <div className="text-lg font-bold text-ink">Way Makers</div>
      </header>

      {/* Main Content Area (Scrollable) */}
      <main
        id="main-content"
        className="flex-1 overflow-y-auto px-4 py-4 pb-24"
        tabIndex={-1}
        role="main"
      >
        {children}
      </main>

      {/* Bottom Navigation Bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 flex h-16 w-full items-center justify-around border-t border-surface-border bg-surface pb-safe pt-1 shadow-lg"
        role="tablist"
        aria-label={t("a11y.navLandmark") || "Bottom Navigation"}
      >
        {MOBILE_TABS.map((tab) => {
          const isActive = pathname === tab.path || (tab.path !== "/" && pathname.startsWith(tab.path));
          
          return (
            <Link
              key={tab.key}
              href={tab.path}
              className={`flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 p-2 focus:outline-none focus:ring-2 focus:ring-primary ${
                isActive ? "text-primary" : "text-ink-subtle"
              }`}
              role="tab"
              aria-selected={isActive}
              aria-label={t(tab.labelKey)}
            >
              <Icon name={tab.icon as any} className={`h-6 w-6 ${isActive ? "opacity-100" : "opacity-70"}`} />
              <span className={`text-[10px] font-medium ${isActive ? "opacity-100" : "opacity-70"}`}>
                {t(tab.labelKey) || tab.labelKey}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
