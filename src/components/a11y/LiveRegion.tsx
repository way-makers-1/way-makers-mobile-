"use client";

import { type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Politeness = "polite" | "assertive";

/**
 * Live region — NVDA (and other screen readers) announce updates to this
 * element automatically. Use it for: new notifications arriving, a task being
 * submitted, a language switch, a coin earned, etc.
 *
 * - `polite` (default): announces when the user is idle — good for non-critical
 *   updates ("3 new notifications").
 * - `assertive`: interrupts immediately — reserve for errors or urgent prompts.
 *
 * The region is visually hidden by default. Pass `visible` to show it (e.g. a
 * status banner) while still announcing to AT.
 */
export function LiveRegion({
  children,
  politeness = "polite",
  visible = false,
  className,
}: {
  children?: ReactNode;
  politeness?: Politeness;
  visible?: boolean;
  className?: string;
}) {
  return (
    <div
      aria-live={politeness}
      aria-atomic="true"
      role="status"
      className={cn(!visible && "wm-sr-only", className)}
    >
      {children}
    </div>
  );
}
