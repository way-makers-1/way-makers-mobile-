import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  /** Optional accent color, e.g. a hub color, shown as a top border. */
  accent?: string;
  /** Render as a section element for better landmark semantics. */
  as?: "div" | "section" | "article";
  /** Optional aria-label for the section landmark. */
  "aria-label"?: string;
};

export function Card({
  accent,
  as: Tag = "div",
  className,
  children,
  style,
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn(
        "wm-card overflow-hidden",
        accent && "border-t-4",
        className,
      )}
      style={
        accent
          ? { borderTopColor: accent, ...style }
          : style
      }
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  description,
  action,
  icon,
  id,
  className,
  titleAs: TitleTag = "h2",
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  id?: string;
  className?: string;
  titleAs?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span";
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b border-surface-border p-5",
        className,
      )}
    >
      <div className="flex items-start gap-3 min-w-0">
        {icon && (
          <span aria-hidden="true" className="mt-0.5 shrink-0 text-ink-muted">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          {typeof title === "string" ? (
            <TitleTag id={id} className="text-lg font-semibold leading-tight">
              {title}
            </TitleTag>
          ) : (
            <div id={id}>{title}</div>
          )}
          {description && (
            <p className="mt-1 text-sm text-ink-muted">{description}</p>
          )}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardBody({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("p-5", className)}>{children}</div>;
}

export function CardFooter({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "border-t border-surface-border bg-surface-subtle/50 px-5 py-3",
        className,
      )}
    >
      {children}
    </div>
  );
}
