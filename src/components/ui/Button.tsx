import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type Variant =
  | "primary"
  | "secondary"
  | "ghost"
  | "danger"
  | "outline"
  | "success";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary:
    "bg-brand text-brand-fg hover:bg-brand-hover focus-visible:shadow-[var(--focus-ring)]",
  secondary:
    "bg-surface-raised text-ink border border-surface-border hover:bg-surface-subtle",
  ghost: "bg-transparent text-ink hover:bg-surface-subtle",
  danger: "bg-danger text-white hover:opacity-90",
  success: "bg-success text-white hover:opacity-90",
  outline:
    "bg-transparent text-ink border border-ink/30 hover:bg-surface-subtle",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "min-h-[44px] px-3 text-sm gap-1.5",
  md: "min-h-[44px] px-4 text-sm gap-2",
  lg: "min-h-[48px] px-6 text-base gap-2.5",
  icon: "min-h-[44px] min-w-[44px] justify-center",
};

const BASE_CLASSES = [
  "inline-flex items-center justify-center rounded-md font-medium",
  "transition-colors duration-150 select-none",
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
  "disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  /** Show a spinner and disable interaction while a task runs. */
  loading?: boolean;
  /** Optional leading icon. Use aria-label when the button has no text. */
  leadingIcon?: ReactNode;
  /** Optional trailing icon. */
  trailingIcon?: ReactNode;
  /** Fuller-width block button. */
  fullWidth?: boolean;
  /** When provided, renders as a Next.js <Link> instead of <button>. */
  href?: string;
}

/**
 * Accessible button / link button. Requirements honored:
 * - Native <button> or <Link> (so keyboard navigation works for free).
 * - `disabled` + `aria-disabled` (loading) so NVDA announces state.
 * - Loading state hides text from AT while keeping the label accessible.
 * - When `href` is set, renders a styled link that looks like a button.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      size = "md",
      loading = false,
      leadingIcon,
      trailingIcon,
      fullWidth = false,
      className,
      children,
      disabled,
      type = "button",
      href,
      ...props
    },
    ref,
  ) {
    const isDisabled = disabled || loading;
    const classes = cn(
      BASE_CLASSES,
      VARIANT_CLASSES[variant],
      SIZE_CLASSES[size],
      fullWidth && "w-full",
      className,
    );

    const inner = (
      <>
        {loading && (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        )}
        {!loading && leadingIcon && (
          <span aria-hidden="true" className="inline-flex shrink-0">
            {leadingIcon}
          </span>
        )}
        <span className={cn(loading && "wm-sr-only")}>{children}</span>
        {!loading && trailingIcon && (
          <span aria-hidden="true" className="inline-flex shrink-0">
            {trailingIcon}
          </span>
        )}
      </>
    );

    // Link mode: render as Next.js <Link> styled like a button
    if (href && !isDisabled) {
      return (
        <Link
          href={href}
          className={classes}
          aria-disabled={undefined}
          aria-label={props["aria-label"]}
          aria-describedby={props["aria-describedby"]}
          role={props.role}
          id={props.id}
          tabIndex={props.tabIndex}
          onClick={props.onClick as any}
        >
          {inner}
        </Link>
      );
    }

    // Button mode
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-disabled={isDisabled || undefined}
        aria-busy={loading || undefined}
        className={classes}
        {...props}
      >
        {inner}
      </button>
    );
  },
);
