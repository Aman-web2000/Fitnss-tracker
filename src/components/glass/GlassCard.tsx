import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "@/components/ui";

type Radius = "lg" | "md" | "sm";
type Elevation = "flat" | "card" | "elevated";

export interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  radius?: Radius;
  elevation?: Elevation;
  as?: "div" | "section" | "article";
  children?: ReactNode;
}

const radiusCls: Record<Radius, string> = {
  lg: "rounded-[var(--radius-glass-lg)]",
  md: "rounded-[var(--radius-glass-md)]",
  sm: "rounded-[var(--radius-glass-sm)]",
};

const elevationCls: Record<Elevation, string> = {
  flat: "bg-glass-subtle border border-glass-border",
  card: "glass-card",
  elevated: "glass-elevated",
};

/**
 * Frosted glass card surface. Uses theme tokens so it inherits the active
 * Option B / Obsidian / Aurora palette automatically.
 */
export function GlassCard({
  radius = "lg",
  elevation = "card",
  as = "div",
  className,
  children,
  ...rest
}: GlassCardProps) {
  const Tag = as;
  return (
    <Tag className={cx(radiusCls[radius], elevationCls[elevation], className)} {...rest}>
      {children}
    </Tag>
  );
}
