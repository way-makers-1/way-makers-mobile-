"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import { CoinIcon, MenuIcon } from "@/components/ui/Icon";
import { hubForPath } from "@/lib/config/hubs";

/**
 * Top bar shown on every authenticated page. Shows the current hub's identity,
 * quick navigation actions in the exact required order (Home -> Search -> Profile -> Notifications -> Settings),
 * account info (coins balance), and global mobile menu toggle.
 */
export function TopBar({ isMenuOpen, onOpenMenu }: { isMenuOpen: boolean; onOpenMenu: () => void }) {
  const { t } = useI18n();
  const { user } = useAuth();
  const pathname = usePathname();
  const hub = hubForPath(pathname);

  return (
    <header
      aria-label={t("a11y.bannerLandmark") || "Top Banner"}
      className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-surface-border bg-surface/95 px-4 backdrop-blur md:px-6"
    >
      {/* Mobile menu button */}
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label={isMenuOpen ? (t("nav.closeMenu") || "Close navigation menu") : (t("nav.openMenu") || "Open navigation menu")}
        aria-expanded={isMenuOpen}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-ink hover:bg-surface-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-brand md:hidden"
      >
        <MenuIcon />
      </button>

      {/* Current hub identity */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        {hub && (
          <span
            aria-hidden="true"
            className="hidden h-7 w-1.5 rounded-full sm:block"
            style={{ backgroundColor: hub.accentVar }}
          />
        )}
        <h1 className="truncate text-base font-semibold text-ink">
          {hub ? t(hub.labelKey) : (t("app.name") || "Waymakers")}
        </h1>
      </div>

      {/* Right controls - Account utility (Coins balance). Navigation is canonically in PrimaryHubsBar */}
      {user && (
        <div className="flex items-center gap-2 ms-auto">
          {/* Coins balance */}
          <div className="flex items-center gap-1.5 rounded-full bg-surface-subtle px-3.5 py-1.5 border border-surface-border/60 shadow-2xs">
            <CoinIcon className="text-warning shrink-0" />
            <span className="text-xs font-bold text-ink">
              {(user.coins_balance ?? 0).toLocaleString()}
            </span>
            <span className="text-[10px] text-ink-subtle">{t("coins.unit") || "Coins"}</span>
          </div>
        </div>
      )}
    </header>
  );
}
