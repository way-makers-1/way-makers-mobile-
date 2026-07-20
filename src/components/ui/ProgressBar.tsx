import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";

type ProgressBarProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "role" | "aria-valuenow"
> & {
  /** Current value, 0–`max`. */
  value: number;
  /** Maximum value. Defaults to 100. */
  max?: number;
  /** Accessible label, required — NVDA reads this as "label: X percent". */
  label: string;
  /** Optional visible label rendered above the bar. */
  showLabel?: boolean;
  /** Bar color (CSS color). Defaults to brand. */
  color?: string;
  size?: "sm" | "md" | "lg";
};

const SIZE_CLASSES = {
  sm: "h-1.5",
  md: "h-2.5",
  lg: "h-3.5",
};

/**
 * Accessible progress bar using the native `progressbar` role with
 * aria-valuenow / aria-valuemin / aria-valuemax so screen readers announce it.
 */
export function ProgressBar({
  value,
  max = 100,
  label,
  showLabel = false,
  color,
  size = "md",
  className,
  ...props
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(value, max));
  const percent = Math.round((clamped / max) * 100);

  return (
    <div className={cn("w-full", className)} {...props}>
      {showLabel && (
        <div className="mb-1 flex items-center justify-between text-sm">
          <span className="text-ink-muted">{label}</span>
          <span className="font-medium">{percent}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className={cn(
          "w-full overflow-hidden rounded-full bg-surface-subtle",
          SIZE_CLASSES[size],
        )}
      >
        <div
          className="h-full rounded-full transition-[width] duration-500 ease-out"
          style={{
            width: `${percent}%`,
            backgroundColor: color ?? "var(--brand)",
          }}
        />
      </div>
    </div>
  );
}
