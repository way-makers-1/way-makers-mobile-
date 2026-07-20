import type { HubKey } from "@/components/ui/Icon";
import type { Role } from "@/lib/types";

/**
 * Central definition of every hub (top-level section) in the platform.
 * The spec requires 12 distinct areas, each with "its own identity, navigation,
 * workflows, and purpose" and a distinct visual identity. This single source
 * of truth drives the sidebar, the page shells, and the accent colors.
 *
 * `admin` is gated to the `admin` role and not shown to regular members.
 */
export interface HubConfig {
  key: HubKey;
  /** Route path. */
  path: string;
  /** i18n key for the label. */
  labelKey: string;
  /** Tailwind color token name from the `hub.*` palette. */
  accentVar: string;
  /** Whether this hub requires the admin role. */
  adminOnly?: boolean;
  /** Nav group for sidebar organization. */
  group: "main" | "account" | "resources";
}

export const HUBS: HubConfig[] = [
  {
    key: "dashboard",
    path: "/",
    labelKey: "nav.dashboard",
    accentVar: "var(--hub-dashboard)",
    group: "main",
  },
  {
    key: "tasks",
    path: "/tasks",
    labelKey: "nav.tasks",
    accentVar: "var(--hub-tasks)",
    group: "main",
  },
  {
    key: "learning",
    path: "/learning",
    labelKey: "nav.learning",
    accentVar: "var(--hub-learning)",
    group: "main",
  },
  {
    key: "library",
    path: "/library",
    labelKey: "Knowledge Library",
    accentVar: "var(--hub-learning)",
    group: "main",
  },
  {
    key: "teams",
    path: "/teams",
    labelKey: "nav.teams",
    accentVar: "var(--hub-teams)",
    group: "main",
  },
  {
    key: "marketplace",
    path: "/marketplace",
    labelKey: "nav.marketplace",
    accentVar: "var(--hub-marketplace)",
    group: "resources",
  },
  {
    key: "notifications",
    path: "/notifications",
    labelKey: "nav.notifications",
    accentVar: "var(--hub-notifications)",
    group: "account",
  },
  {
    key: "profile",
    path: "/profile",
    labelKey: "nav.profile",
    accentVar: "var(--hub-profile)",
    group: "account",
  },
  {
    key: "help",
    path: "/help",
    labelKey: "nav.help",
    accentVar: "var(--hub-help)",
    group: "resources",
  },
  {
    key: "files",
    path: "/files",
    labelKey: "nav.files",
    accentVar: "var(--hub-files)",
    group: "resources",
  },
  {
    key: "admin",
    path: "/admin",
    labelKey: "nav.admin",
    accentVar: "var(--hub-admin)",
    adminOnly: true,
    group: "account",
  },
  {
    key: "community",
    path: "/community",
    labelKey: "nav.community",
    accentVar: "var(--hub-learning)",
    group: "main",
  },
  {
    key: "settings",
    path: "/settings",
    labelKey: "nav.settings",
    accentVar: "var(--hub-profile)",
    group: "account",
  },
];

/** Hubs visible to a given role (admin-only hubs filtered out for members). */
export function visibleHubs(role: Role): HubConfig[] {
  const allowedKeys: HubKey[] = [
    "dashboard",
    "tasks",
    "learning",
    "library",
    "teams",
    "files",
    "marketplace",
    "help",
    "community",
    "admin",
  ];
  let list = HUBS.filter((h) => allowedKeys.includes(h.key));
  if (role !== "admin" && role !== "super_admin" && role !== "owner") {
    list = list.filter((h) => !h.adminOnly);
  }
  return list.sort((a, b) => allowedKeys.indexOf(a.key) - allowedKeys.indexOf(b.key));
}

/** Find the hub that owns a pathname (for active highlighting + accent). */
export function hubForPath(pathname: string): HubConfig | undefined {
  return HUBS.find((h) => pathname === h.path || pathname.startsWith(h.path + "/"));
}
