"use client";

import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/components/providers/I18nProvider";
import { useAuth } from "@/components/providers/AuthProvider";
import { Card, CardHeader, CardBody } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { hubForPath } from "@/lib/config/hubs";
import { useStore } from "@/components/providers/StoreProvider";
import type { NotificationCategory } from "@/lib/types";
import { cn } from "@/lib/utils/cn";

/**
 * Notifications Center — full implementation (Phase 1).
 * All notifications, categories, read status.
 */

import { PageHeader } from "@/components/ui/PageHeader";

type Filter = "all" | NotificationCategory;

export default function NotificationsPage() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { notifications, markNotificationRead, markAllNotificationsRead } = useStore();
  const hub = hubForPath("/notifications");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered =
    filter === "all"
      ? notifications
      : notifications.filter((n) => n.category === filter);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const filters: { id: Filter; label: string }[] = [
    { id: "all", label: t("notifications.all") },
    { id: "tasks", label: t("notifications.category.tasks") },
    { id: "learning", label: t("notifications.category.learning") },
    { id: "system", label: t("notifications.category.system") },
  ];

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={t("notifications.title")}
        description={`${t("notifications.subtitle")} ${unreadCount > 0 ? `(${t("dashboard.notifications.unread", { count: unreadCount })})` : ""}`}
        breadcrumbs={[{ label: t("notifications.title") }]}
        actions={
          unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              {t("notifications.markAllRead")}
            </Button>
          )
        }
      />

      {/* ── Filter Chips ────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label={t("common.filter")}>
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={filter === f.id}
            onClick={() => setFilter(f.id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
              filter === f.id
                ? "text-brand-fg"
                : "bg-surface-subtle text-ink-muted hover:text-ink",
            )}
            style={
              filter === f.id
                ? { backgroundColor: hub?.accentVar }
                : undefined
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* ── Notification List ───────────────────────────────── */}
      {filtered.length === 0 ? (
        <EmptyState message={t("notifications.empty")} />
      ) : (
        <Card>
          <CardBody className="p-0">
            <ul className="divide-y divide-surface-border" role="list">
              {filtered.map((notif) => (
                <li
                  key={notif.id}
                  onClick={() => !notif.read && markNotificationRead(notif.id)}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 transition-colors hover:bg-surface-subtle/50",
                    !notif.read && "bg-surface-subtle/30 cursor-pointer",
                  )}
                >
                  <div className="mt-0.5 shrink-0">
                    <Badge tone={notif.category === "system" ? "info" : notif.category === "tasks" ? "warning" : notif.category === "learning" ? "success" : "info"}>
                      {t(`notifications.category.${notif.category}`)}
                    </Badge>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className={cn("text-sm", !notif.read ? "font-semibold text-ink" : "text-ink-muted")}>
                      {notif.title}
                    </p>
                    <p className="text-sm text-ink-muted">{notif.body}</p>
                    <p className="text-xs text-ink-subtle">
                      {new Date(notif.created_at).toLocaleDateString(
                        "en-US",
                      )}
                    </p>
                  </div>
                  {notif.link && (
                    <Link
                      href={notif.link}
                      className="shrink-0 text-sm text-brand hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand rounded"
                    >
                      {t("common.viewDetails")}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
