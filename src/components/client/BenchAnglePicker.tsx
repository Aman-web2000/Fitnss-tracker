"use client";

import { useId } from "react";
import { FORM } from "@/domain/form";
import { cx } from "@/components/ui";

export interface BenchAnglePickerProps {
  /** Exercise name to read the prescribed bench angle from FORM. */
  exerciseName: string;
  /** When the prescribed angle is a single value, render it as a read-only chip. */
  className?: string;
}

/** Parse "30°", "0° (flat)", "30–45°", "75–85°" into numeric options. */
function parseAngleOptions(bench: string | undefined): number[] {
  if (!bench) return [];
  const matches = [...bench.matchAll(/(\d+)/g)].map((m) => Number(m[0]));
  if (!matches.length) return [];
  // Single value → [v]. Range → inclusive options.
  if (matches.length === 1) return [matches[0]];
  const [lo, hi] = matches;
  const opts: number[] = [];
  for (let v = lo; v <= hi; v += 15) opts.push(v);
  // Always include the exact bounds.
  if (!opts.includes(lo)) opts.unshift(lo);
  if (!opts.includes(hi)) opts.push(hi);
  return opts;
}

function angleLabel(v: number): string {
  if (v === 0) return "Flat";
  return `${v}°`;
}

/**
 * Compact segmented pill that shows the prescribed bench angle for an exercise.
 * Read-only highlight synced with `form.ts` (no schema migration needed).
 */
export function BenchAnglePicker({ exerciseName, className }: BenchAnglePickerProps) {
  const id = useId();
  const form = FORM[exerciseName];
  const bench = form?.bench;
  if (!bench) return null;
  const options = parseAngleOptions(bench);
  if (options.length === 0) return null;

  // Highlight the first option as the prescribed "default".
  const prescribed = options[0];

  return (
    <fieldset
      className={cx(
        "glass-pill flex flex-wrap items-center gap-1 rounded-full border-glass-border px-1.5 py-1",
        className,
      )}
      aria-label={`Bench angle for ${exerciseName}`}
    >
      <legend className="sr-only">Bench angle</legend>
      <span className="px-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink-2">Bench</span>
      {options.map((v) => {
        const isPrescribed = v === prescribed;
        return (
          <span
            key={`${id}-${v}`}
            aria-pressed={isPrescribed}
            className={cx(
              "inline-flex h-7 min-w-[44px] items-center justify-center rounded-full px-2.5 text-[12px] font-semibold",
              isPrescribed
                ? "bg-[color:var(--color-accent)] text-[color:var(--color-ink-on-accent)]"
                : "text-ink-2",
            )}
            title={isPrescribed ? `Prescribed angle: ${bench}` : undefined}
          >
            {angleLabel(v)}
          </span>
        );
      })}
    </fieldset>
  );
}
