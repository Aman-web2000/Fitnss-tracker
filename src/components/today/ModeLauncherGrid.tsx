"use client";

import Link from "next/link";
import { cx } from "@/components/ui";
import { plannedType } from "@/domain/schedule";
import { LAUNCHER_MODES, MODE_MUSCLE_MAP, REGION_LABEL, isLauncherMode, type WorkoutMode } from "@/lib/muscleMap";

export interface ModeLauncherGridProps {
  date: string;
  today: string;
  /** Schedule params so we can mark the "Target Today" tile. */
  gymDays: 3 | 4 | 5;
  friFlip: boolean;
  /** Optional suffix (e.g. ?date=2026-12-01) so the launcher preserves the picked day. */
  hrefSuffix?: string;
}

interface TileData {
  mode: WorkoutMode;
  label: string;
  subtitle: string;
  isScheduledToday: boolean;
  primaryRegionCount: number;
}

type LauncherMode = Exclude<WorkoutMode, "rest">;

const TILE_LABEL: Record<LauncherMode, string> = {
  push: "Push",
  pull: "Pull",
  legs: "Legs",
  sports: "Sports",
};

const TILE_SUBTITLE: Record<LauncherMode, string> = {
  push: "Chest · Delts · Tri",
  pull: "Back · Rear Delts · Bi",
  legs: "Quads · Hams · Calves",
  sports: "Hamstrings · Groin · Core",
};

function modeToDayType(mode: LauncherMode): "push" | "pull" | "legs" | "football" | "rest" {
  if (mode === "sports") return "football";
  return mode;
}

/**
 * 2×2 glass card grid for the four training modes. The tile whose day type
 * matches the current schedule is highlighted as "Target Today".
 */
export function ModeLauncherGrid({ date, today: _today, gymDays, friFlip, hrefSuffix = "" }: ModeLauncherGridProps) {
  const planned = plannedType(date, gymDays, friFlip);
  const tiles: TileData[] = LAUNCHER_MODES.filter(isLauncherMode).map((mode) => ({
    mode,
    label: TILE_LABEL[mode],
    subtitle: TILE_SUBTITLE[mode],
    isScheduledToday: modeToDayType(mode) === planned,
    primaryRegionCount: MODE_MUSCLE_MAP[mode].primary.length,
  }));

  return (
    <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Choose today's training mode">
      {tiles.map((t) => {
        const href = `/today/${t.mode}${hrefSuffix}`;
        const regionPreview = MODE_MUSCLE_MAP[t.mode].primary
          .slice(0, 2)
          .map((r) => REGION_LABEL[r])
          .join(" · ");
        return (
          <Link
            key={t.mode}
            href={href}
            aria-label={`${t.label} day${t.isScheduledToday ? ", scheduled today" : ""}`}
            className={cx(
              "group relative flex min-h-[112px] flex-col justify-between gap-2 rounded-[var(--radius-glass-lg)] border p-3.5 transition-all",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
              t.isScheduledToday
                ? "glass-elevated border-[color:var(--color-accent)]"
                : "glass-card border-glass-border",
            )}
          >
            {t.isScheduledToday ? (
              <span
                aria-hidden
                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[color:var(--color-accent)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[color:var(--color-ink-on-accent)]"
              >
                <span className="size-1.5 rounded-full bg-[color:var(--color-ink-on-accent)]" />
                Today
              </span>
            ) : null}
            <div className="flex flex-col gap-1">
              <span className="display text-[26px] uppercase leading-none">{t.label}</span>
              <span className="text-[12px] font-semibold uppercase tracking-wide text-ink-2">
                {t.subtitle}
              </span>
            </div>
            <div className="flex items-end justify-between gap-2 text-[11px] text-ink-2">
              <span className="line-clamp-1" title={regionPreview}>
                {regionPreview}
              </span>
              <span className="rounded-full bg-glass-subtle px-2 py-0.5 font-semibold uppercase tracking-wide">
                {t.primaryRegionCount} targets
              </span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

/** Slim pill below the grid for switching to / inspecting a rest day. */
export function RestPill({ hrefSuffix = "" }: { date?: string; today?: string; hrefSuffix?: string }) {
  return (
    <Link
      href={`/today/rest${hrefSuffix}`}
      aria-label="Rest / Mobility day"
      className="glass-card mt-2 flex min-h-[44px] items-center justify-between gap-3 rounded-[var(--radius-glass-md)] border-glass-border px-4 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    >
      <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
        <span aria-hidden>🛌</span>
        Rest · Mobility
      </span>
      <span className="text-[12px] font-semibold uppercase tracking-wide text-ink-2">
        Open
      </span>
    </Link>
  );
}
