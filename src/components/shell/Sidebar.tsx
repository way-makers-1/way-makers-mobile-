"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { HUB_ICONS, CloseIcon } from "@/components/ui/Icon";
import { visibleHubs, type HubConfig } from "@/lib/config/hubs";
import { cn } from "@/lib/utils/cn";

/**
 * Section navigation sidebar. Lists all hubs grouped into three sections.
 * The active hub is marked with `aria-current="page"` (so NVDA announces
 * "current page") and gets its accent color.
 *
 * On small screens it collapses into a drawer toggled from the TopBar.
 */
export function Sidebar({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { user, signInDemo } = useAuth();
  const pathname = usePathname();

  const sidebarRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;

    const t = window.setTimeout(() => {
      // Find the first focusable element (which will be the mobile Close button or first link)
      const firstFocusable = sidebarRef.current?.querySelector('a, button:not([tabindex="-1"]), [tabindex="0"]');
      if (firstFocusable) {
        (firstFocusable as HTMLElement).focus();
      } else {
        sidebarRef.current?.focus();
      }
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && window.innerWidth < 768) {
        const sidebar = sidebarRef.current;
        if (!sidebar) return;

        const focusables = sidebar.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]):not([tabindex="-1"]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", handleKeyDown);
      previouslyFocused.current?.focus();
    };
  }, [isOpen, onClose]);

  const role = user?.role ?? "member";
  const hubs = visibleHubs(role);

  const groups: { id: "main" | "account" | "resources"; labelKey: string }[] = [
    { id: "main", labelKey: "nav.section.main" },
    { id: "resources", labelKey: "nav.section.resources" },
    { id: "account", labelKey: "nav.section.account" },
  ];

  const isActive = (hub: HubConfig) => {
    if (hub.path === "/") return pathname === "/";
    return pathname === hub.path || pathname.startsWith(hub.path + "/");
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <button
          type="button"
          aria-label={t("nav.closeMenu")}
          tabIndex={-1}
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/40 md:hidden"
        />
      )}

      <aside
        ref={sidebarRef}
        tabIndex={-1}
        aria-label={t("a11y.sidebarLandmark")}
        className={cn(
          "fixed inset-y-0 start-0 z-40 w-72 flex-col border-e border-surface-border bg-surface transition-transform duration-200 focus:outline-none",
          "md:static md:translate-x-0 md:z-auto",
          isOpen ? "translate-x-0 flex" : "hidden md:flex",
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-surface-border px-5">
          <Link href="/" onClick={onClose} className="flex items-center gap-2.5 hover:opacity-85 transition-all">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-brand-fg font-bold"
            >
              W
            </span>
            <div className="leading-tight">
              <p className="font-bold text-ink">{t("app.name")}</p>
              <p className="text-xs text-ink-subtle">{t("app.tagline")}</p>
            </div>
          </Link>
          {/* Close button for mobile screen readers/keyboard */}
          <button
            type="button"
            onClick={onClose}
            aria-label={t("nav.closeMenu")}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand md:hidden"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Nav */}
        <nav aria-label={t("a11y.navLandmark")} className="flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group) => {
            const items = hubs.filter((h) => h.group === group.id);
            if (items.length === 0) return null;
            return (
              <section key={group.id} className="mb-5">
                <h2
                  className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wide text-ink-subtle"
                >
                  {t(group.labelKey)}
                </h2>
                <ul className="space-y-0.5">
                  {items.map((hub) => {
                    const Icon = HUB_ICONS[hub.key];
                    const active = isActive(hub);
                    return (
                      <li key={hub.key}>
                        <Link
                          href={hub.path}
                          onClick={onClose}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium",
                            "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                            active
                              ? "bg-surface-subtle text-ink"
                              : "text-ink-muted hover:bg-surface-subtle hover:text-ink",
                          )}
                          style={
                            active
                              ? { boxShadow: `inset 3px 0 0 ${hub.accentVar}` }
                              : undefined
                          }
                        >
                          <span
                            aria-hidden="true"
                            className="shrink-0"
                            style={active ? { color: hub.accentVar } : undefined}
                          >
                            <Icon size={20} />
                          </span>
                          <span>{t(hub.labelKey)}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-surface-border px-5 py-3 text-xs text-ink-subtle">
          {t("footer.builtWith")}
          <br />
          {t("footer.version")}
        </div>
      </aside>
    </>
  );
}

/** Convenience hook to manage drawer open/close on mobile. */
export function useSidebarState() {
  const [isOpen, setOpen] = useState(false);
  return { isOpen, open: () => setOpen(true), close: () => setOpen(false) };
}
