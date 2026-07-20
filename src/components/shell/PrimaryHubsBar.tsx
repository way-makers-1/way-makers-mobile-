"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { useStore } from "@/components/providers/StoreProvider";
import {
  DashboardIcon,
  SearchIcon,
  ProfileIcon,
  BellIcon,
  SettingsIcon,
  TasksIcon,
  LearningIcon,
  TeamsIcon,
  MarketplaceIcon,
  FilesIcon,
  HelpIcon,
  AdminIcon,
} from "@/components/ui/Icon";
import { GlobalSearchModal } from "@/components/shell/GlobalSearchModal";

export interface HubLinkItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  isSearch?: boolean;
  badgeCount?: number;
}

/**
 * Canonical top navigation bar displaying all platform pages sequentially.
 * Replaces SPA tab buttons with real HTML links (<Link>) for full browser back button support.
 * Ensures zero pages disappear or are hidden across the platform.
 *
 * Follows exact requested sequential order:
 * 1. Home
 * 2. Search (triggering GlobalSearchModal)
 * 3. Profile
 * 4. Notifications
 * 5. Settings
 * 6. Tasks
 * 7. Learning
 * 8. Team Spaces (16)
 * 9. Marketplace
 * 10. Files & Storage
 * 11. Help & FAQ
 * 12. Admin Console (conditional)
 */
export function PrimaryHubsBar() {
  const pathname = usePathname() || "/";
  const { user } = useAuth();
  const { notifications } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const isAdmin = ["admin", "super_admin", "owner"].includes(user?.role || "") || user?.email === "ahmedibrahimnmr@gmail.com";
  const canSeeManagement = isAdmin || user?.role === "team_lead" || user?.team_id === "team-management";
  const visibleTeamsCount = canSeeManagement ? 16 : 15;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const hubItems: HubLinkItem[] = [
    { href: "/", label: "Home", icon: <DashboardIcon size={16} /> },
    { href: "#search", label: "Search", icon: <SearchIcon size={16} />, isSearch: true },
    { href: "/profile", label: "Profile", icon: <ProfileIcon size={16} /> },
    {
      href: "/notifications",
      label: "Notifications",
      icon: <BellIcon size={16} />,
      badgeCount: unreadCount,
    },
    { href: "/settings", label: "Settings", icon: <SettingsIcon size={16} /> },
    { href: "/tasks", label: "Tasks", icon: <TasksIcon size={16} /> },
    { href: "/learning", label: "Learning", icon: <LearningIcon size={16} /> },
    { href: "/teams", label: `Team Spaces (${visibleTeamsCount})`, icon: <TeamsIcon size={16} /> },
    { href: "/marketplace", label: "Marketplace", icon: <MarketplaceIcon size={16} /> },
    { href: "/files", label: "Files & Storage", icon: <FilesIcon size={16} /> },
    { href: "/help", label: "Help & FAQ", icon: <HelpIcon size={16} /> },
  ];

  if (isAdmin) {
    hubItems.push({
      href: "/admin",
      label: "Admin Console",
      icon: <AdminIcon size={16} />,
    });
  }

  return (
    <>
      <nav
        role="navigation"
        aria-label="Primary Platform Hubs"
        className="w-full border-b border-surface-border bg-surface/95 backdrop-blur-md shadow-sm mb-6"
      >
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <ul className="flex flex-wrap items-center gap-1.5 py-3 overflow-x-auto no-scrollbar">
            {hubItems.map((item) => {
              if (item.isSearch) {
                return (
                  <li key="search-btn" className="shrink-0">
                    <button
                      type="button"
                      onClick={() => setSearchOpen(true)}
                      aria-label="Search platform (Ctrl+K)"
                      className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 outline-none bg-surface-subtle/80 text-ink-muted hover:bg-surface-subtle hover:text-brand border border-surface-border/60 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 shadow-2xs"
                    >
                      <span aria-hidden="true" className="shrink-0">
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                      <kbd className="hidden sm:inline-block ms-1 px-1.5 py-0.5 text-[10px] font-mono bg-surface border border-surface-border rounded text-ink-subtle">
                        Ctrl+K
                      </kbd>
                    </button>
                  </li>
                );
              }

              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);

              return (
                <li key={item.href} className="shrink-0">
                  <Link
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 ${
                      isActive
                        ? "bg-brand text-brand-fg shadow-md scale-[1.02] border border-brand"
                        : "bg-surface-subtle/60 text-ink hover:bg-surface-subtle hover:text-brand border border-surface-border/50"
                    }`}
                  >
                    <span aria-hidden="true" className="shrink-0">
                      {item.icon}
                    </span>
                    <span>{item.label}</span>
                    {typeof item.badgeCount === "number" && item.badgeCount > 0 && (
                      <span className="ms-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-extrabold text-white">
                        {item.badgeCount > 99 ? "99+" : item.badgeCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>

      {/* Global Search Modal overlay */}
      <GlobalSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
