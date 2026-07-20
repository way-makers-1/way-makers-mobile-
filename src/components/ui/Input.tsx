import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils/cn";
import { AccessibleSelect } from "./AccessibleSelect";

type FieldShellProps = {
  label: ReactNode;
  /** Optional hint shown under the field. */
  hint?: ReactNode;
  /** Error message — when present, marks the field invalid for screen readers. */
  error?: ReactNode;
  required?: boolean;
  fieldId: string;
  hintId: string;
  errorId: string;
  className?: string;
  children: (aria: {
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
    "aria-required"?: boolean;
  }) => ReactNode;
};

/**
 * Shared label/hint/error wrapper. Keeping this logic in one place guarantees
 * every field across the platform wires up label association, required
 * indicators, and error announcements the same way — a Phase 0 accessibility
 * contract that later fields inherit for free.
 */
function FieldShell({
  label,
  hint,
  error,
  required,
  fieldId,
  hintId,
  errorId,
  className,
  children,
}: FieldShellProps) {
  const describedBy =
    [error ? errorId : null, hint ? hintId : null]
      .filter(Boolean)
      .join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={fieldId} className="text-sm font-medium text-ink">
        {label}
        {required && (
          <span aria-hidden="true" className="text-danger">
            {" "}
            *
          </span>
        )}
      </label>
      {children({
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {hint && (
        <p id={hintId} className="text-xs text-ink-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const BASE_FIELD_CLASSES =
  "w-full rounded-md border bg-surface px-3.5 py-2.5 text-sm text-ink min-h-[44px] " +
  "placeholder:text-ink-subtle " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-brand " +
  "disabled:cursor-not-allowed disabled:opacity-60 " +
  "transition-colors";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** Optional leading icon (search glyph, etc.). */
  leadingIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, required, leadingIcon, className, id, ...props },
  ref,
) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  return (
    <FieldShell
      label={label}
      hint={hint}
      error={error}
      required={required}
      fieldId={fieldId}
      hintId={hintId}
      errorId={errorId}
    >
      {(aria) => (
        <div className="relative">
          {leadingIcon && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-ink-subtle"
            >
              {leadingIcon}
            </span>
          )}
          <input
            ref={ref}
            id={fieldId}
            required={required}
            className={cn(
              BASE_FIELD_CLASSES,
              "border-surface-border",
              error && "border-danger",
              leadingIcon && "ps-10",
              className,
            )}
            {...aria}
            {...props}
          />
        </div>
      )}
    </FieldShell>
  );
});

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, hint, error, required, className, id, ...props },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const hintId = `${fieldId}-hint`;
    const errorId = `${fieldId}-error`;

    return (
      <FieldShell
        label={label}
        hint={hint}
        error={error}
        required={required}
        fieldId={fieldId}
        hintId={hintId}
        errorId={errorId}
      >
        {(aria) => (
          <textarea
            ref={ref}
            id={fieldId}
            required={required}
            className={cn(
              BASE_FIELD_CLASSES,
              "border-surface-border min-h-[120px] resize-y",
              error && "border-danger",
              className,
            )}
            {...aria}
            {...props}
          />
        )}
      </FieldShell>
    );
  },
);

export interface SelectProps
  extends InputHTMLAttributes<HTMLSelectElement> {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  options: { value: string; label: ReactNode }[];
}

export const Select = forwardRef<any, SelectProps>(
  function Select(
    { label, hint, error, required, options, className, id, ...props },
    ref,
  ) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const hintId = `${fieldId}-hint`;
    const errorId = `${fieldId}-error`;

    return (
      <FieldShell
        label={label}
        hint={hint}
        error={error}
        required={required}
        fieldId={fieldId}
        hintId={hintId}
        errorId={errorId}
      >
        {(aria) => (
          <AccessibleSelect
            ref={ref}
            id={fieldId}
            required={required}
            className={cn(
              "w-full",
              error && "!border-danger",
              className
            )}
            options={options.map(opt => ({
              value: opt.value,
              label: typeof opt.label === 'string' ? opt.label : String(opt.label)
            }))}
            value={props.value as string || ""}
            onChange={(val) => {
              if (props.onChange) {
                // Mock React.ChangeEvent
                props.onChange({
                  target: { value: val },
                  currentTarget: { value: val },
                } as any);
              }
            }}
            aria-label={typeof label === 'string' ? label : "Select"}
            disabled={props.disabled}
            {...(aria as any)}
          />
        )}
      </FieldShell>
    );
  },
);
