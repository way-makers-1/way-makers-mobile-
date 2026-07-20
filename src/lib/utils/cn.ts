import { clsx, type ClassValue } from "clsx";

/**
 * Tiny className combiner. We keep it dependency-light (just clsx) and avoid
 * pulling in tailwind-merge so the component surface stays auditable for
 * accessibility reviews. Order matters in CSS, so prefer to *not* override
 * conflicting utilities — write explicit variants instead.
 */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
