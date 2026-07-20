import { type ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { RouteGuard } from "@/components/auth/RouteGuard";

/**
 * Every authenticated section (dashboard, learning, tasks, ...) lives under
 * this route group. They all share the AppShell (sidebar + topbar) and are
 * protected by RouteGuard. Auth pages live outside this group and get their
 * own minimal layout.
 */
export default function AppGroupLayout({ children }: { children: ReactNode }) {
  return (
    <RouteGuard>
      <AppShell>{children}</AppShell>
    </RouteGuard>
  );
}
