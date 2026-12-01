import type { ButtonHTMLAttributes } from "react";

const VARIANTS = {
  primary: "bg-navy-800 text-white hover:bg-navy-950 disabled:bg-navy-800/50",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-canvas",
  ghost: "text-navy-800 hover:bg-navy-50",
  danger: "bg-surface text-loss border border-line-strong hover:bg-loss-bg",
} as const;

export function Button({
  variant = "primary",
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      className={`inline-flex h-12 items-center justify-center gap-2 rounded-[var(--radius-control)] px-5 text-[15px] font-medium transition-[background-color,transform,color] duration-150 active:scale-[0.96] disabled:cursor-not-allowed ${VARIANTS[variant]} ${className}`}
      {...rest}
    />
  );
}
