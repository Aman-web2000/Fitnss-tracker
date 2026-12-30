import type { ReactNode } from "react";
import { cx } from "@/components/ui";

export interface GlassBottomBarProps {
  children?: ReactNode;
  className?: string;
  /** Adds safe-area inset padding for iOS PWA install. */
  safeBottom?: boolean;
}

/** Elevated bottom bar (e.g. pinned diary input, floating rest timer). */
export function GlassBottomBar({ children, className, safeBottom = true }: GlassBottomBarProps) {
  return (
    <div
      className={cx(
        "glass-elevated sticky bottom-3 left-0 right-0 z-30 mx-3 rounded-[var(--radius-glass-lg)]",
        safeBottom && "safe-bottom",
        className,
      )}
    >
      {children}
    </div>
  );
}
