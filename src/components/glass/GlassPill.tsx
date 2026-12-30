import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/components/ui";

export interface GlassPillProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "accent" | "ready" | "warn" | "danger";
  size?: "sm" | "md";
  children?: ReactNode;
}

const toneCls: Record<NonNullable<GlassPillProps["tone"]>, string> = {
  neutral: "glass-pill text-ink-2",
  accent: "bg-accent-soft border border-[color:var(--color-accent)] text-[color:var(--color-accent-strong)]",
  ready: "bg-ready-soft border border-[color:var(--color-ready)] text-[color:var(--color-ready-strong)]",
  warn: "bg-warn-soft border border-[color:var(--color-sleep)] text-[color:var(--color-sleep)]",
  danger: "bg-danger-soft border border-[color:var(--color-danger)] text-[color:var(--color-danger)]",
};

const sizeCls: Record<NonNullable<GlassPillProps["size"]>, string> = {
  sm: "px-2 py-0.5 text-[11px]",
  md: "px-3 py-1 text-[12px]",
};

/** Compact inline pill that adapts to the active theme. */
export function GlassPill({ tone = "neutral", size = "sm", className, children, ...rest }: GlassPillProps) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full font-semibold uppercase tracking-wide",
        toneCls[tone],
        sizeCls[size],
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
