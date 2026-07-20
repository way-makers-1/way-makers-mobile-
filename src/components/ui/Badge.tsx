import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Tone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info";

const TONE_CLASSES: Record<Tone, string> = {
  neutral: "bg-surface-subtle text-ink-muted border-surface-border",
  brand: "bg-brand/10 text-brand border-brand/20",
  success: "bg-success/10 text-success border-success/20",
  warning: "bg-warning/10 text-warning border-warning/20",
  danger: "bg-danger/10 text-danger border-danger/20",
  info: "bg-info/10 text-info border-info/20",
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: Tone;
  /** Render as a dot prefix (status indicator). */
  dot?: boolean;
  children: ReactNode;
};

export function Badge({
  tone = "neutral",
  dot = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONE_CLASSES[tone],
        className,
      )}
      {...props}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={cn("h-1.5 w-1.5 rounded-full", `bg-${tone === "neutral" ? "ink-muted" : tone}`)}
        />
      )}
      {children}
    </span>
  );
}
