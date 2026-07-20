import { type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Empty state — consistent placeholder for sections that don't have data yet.
 * The spec is explicit that early-phase pages should show meaningful empty
 * states ("empty state ready for Phase 5 data"), so this is reused everywhere.
 */
export function EmptyState({
  icon,
  title,
  message,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title?: ReactNode;
  /** Alias for `title`, accepted for convenience at call sites. */
  message?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  const heading = title ?? message;
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-surface-border bg-surface-subtle/40 px-6 py-10 text-center",
        className,
      )}
    >
      {icon && (
        <div
          aria-hidden="true"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-subtle"
        >
          {icon}
        </div>
      )}
      <div className="space-y-1">
        <p className="font-medium text-ink">{heading}</p>
        {description && (
          <p className="text-sm text-ink-muted">{description}</p>
        )}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}
