import type { LucideIcon } from "lucide-react";
import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon?: LucideIcon;
  hint?: ReactNode;
  error?: string;
  /** keep the label for screen readers only (auth screens) */
  hideLabel?: boolean;
  suffix?: ReactNode;
};

// Input with an icon in front, as in the Canva auth screens. Reused app-wide.
export function Field({ label, icon: Icon, hint, error, hideLabel, suffix, id, className = "", ...rest }: Props) {
  const inputId = id ?? rest.name;
  return (
    <div className={className}>
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "mb-1.5 block text-sm font-medium text-ink-2"}>
        {label}
      </label>
      <div
        className={`flex h-12 items-center gap-3 rounded-[var(--radius-control)] border bg-surface px-3.5 transition-[border-color,box-shadow] duration-150 focus-within:border-navy-700 focus-within:shadow-[0_0_0_3px_var(--color-navy-100)] ${
          error ? "border-loss" : "border-line-strong"
        }`}
      >
        {Icon && <Icon aria-hidden className="size-[18px] shrink-0 text-ink-3" strokeWidth={1.75} />}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-3 focus-visible:outline-none"
          {...rest}
        />
        {suffix}
      </div>
      {error ? (
        <p id={`${inputId}-error`} className="mt-1.5 text-sm text-loss">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="mt-1.5 text-sm text-ink-3">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
