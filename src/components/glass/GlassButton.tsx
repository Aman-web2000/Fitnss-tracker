import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/components/ui";

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  children?: ReactNode;
}

const variantCls: Record<NonNullable<GlassButtonProps["variant"]>, string> = {
  primary: "bg-[color:var(--color-accent)] text-[color:var(--color-ink-on-accent)] border border-[color:var(--color-accent-strong)] hover:bg-[color:var(--color-accent-hover)]",
  secondary: "glass-card text-ink",
  ghost: "glass-pill text-ink-2 hover:bg-glass-elevated",
  danger: "bg-danger-soft border border-[color:var(--color-danger)] text-[color:var(--color-danger)]",
};

const sizeCls: Record<NonNullable<GlassButtonProps["size"]>, string> = {
  sm: "h-9 px-3 text-[13px]",
  md: "h-11 px-4 text-[14px]",
  lg: "h-12 px-5 text-[15px]",
};

/** Glass-themed button with theme tokens and accessible focus ring. */
export function GlassButton({
  variant = "secondary",
  size = "md",
  className,
  children,
  type = "button",
  ...rest
}: GlassButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius-glass-md)] font-semibold",
        "transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-60",
        variantCls[variant],
        sizeCls[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
