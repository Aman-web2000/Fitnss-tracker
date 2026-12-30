"use client";

import { cx } from "@/components/ui";
import { REGION_LABEL, type MuscleRegionId } from "@/lib/muscleMap";

export interface MuscleCalloutChipsProps {
  primary: MuscleRegionId[];
  secondary?: MuscleRegionId[];
  selected?: MuscleRegionId | null;
  onSelect?: (region: MuscleRegionId) => void;
  /** Cap visible chips on small viewports (default 3). */
  maxVisible?: number;
}

/** Floating glass chips that point to highlighted regions on the body. */
export function MuscleCalloutChips({
  primary,
  secondary = [],
  selected,
  onSelect,
  maxVisible = 3,
}: MuscleCalloutChipsProps) {
  // Show up to maxVisible primary chips; surface selected first.
  const ordered = [
    ...(selected && primary.includes(selected) ? [selected] : []),
    ...primary.filter((r) => r !== selected),
  ];
  const visible = ordered.slice(0, maxVisible);
  const overflow = primary.length - visible.length;

  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="Highlighted muscles">
      {visible.map((region) => {
        const isSelected = selected === region;
        const tone = primary.includes(region) ? "accent" : "neutral";
        return (
          <li key={region}>
            <button
              type="button"
              onClick={onSelect ? () => onSelect(region) : undefined}
              aria-pressed={isSelected}
              className={cx(
                "inline-flex h-8 items-center gap-1 rounded-full px-3 text-[12px] font-semibold uppercase tracking-wide transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                tone === "accent"
                  ? isSelected
                    ? "bg-[color:var(--color-accent)] text-[color:var(--color-ink-on-accent)]"
                    : "bg-[color:var(--color-accent-soft)] text-[color:var(--color-accent-strong)]"
                  : "glass-pill text-ink-2",
                onSelect && "cursor-pointer hover:opacity-90",
              )}
            >
              <span aria-hidden>{primary.includes(region) ? "●" : "○"}</span>
              <span>{REGION_LABEL[region]}</span>
            </button>
          </li>
        );
      })}
      {overflow > 0 ? (
        <li className="glass-pill inline-flex h-8 items-center rounded-full px-3 text-[12px] font-semibold text-ink-2">
          +{overflow}
        </li>
      ) : null}
      {secondary.length > 0 && primary.length === 0 ? (
        <li className="glass-pill inline-flex h-8 items-center rounded-full px-3 text-[12px] font-semibold text-ink-2">
          Mobility · {secondary.map((r) => REGION_LABEL[r]).join(" · ")}
        </li>
      ) : null}
    </ul>
  );
}
