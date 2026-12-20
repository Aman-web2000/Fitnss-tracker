import { addD, monday } from "./dates";
import { num } from "./num";
import { isGymType } from "./plan";
import type { CheckIn, DayLog, Habits } from "./types";

/** A day counts as a gym session when it is a gym type with at least one set with reps. */
export const gymDone = (L: Pick<DayLog, "type" | "ex"> | undefined) =>
  !!L && isGymType(L.type) && Object.values(L.ex).some((e) => e.sets.some((s) => s && num(s.r)));

export const fbDone = (L: Pick<DayLog, "type" | "fb"> | undefined) =>
  !!L && L.type === "football" && (num(L.fb?.min) || 0) > 0;

/** Total protein logged for a day: other food + 6 g per egg + whey per scoop. */
export const protTotal = (h: Habits, wheyG: number) =>
  (num(h.other) || 0) + (num(h.eggs) || 0) * 6 + (num(h.whey) || 0) * (wheyG || 24);

/** Protein for a day: the quick counters plus diary food lines. */
export const dayProtein = (L: Pick<DayLog, "hab" | "food">, wheyG: number) =>
  protTotal(L.hab, wheyG) + (L.food ?? []).reduce((a, x) => a + x.p, 0);

/**
 * Consecutive "hard" weeks (3+ gym sessions) ending last week.
 * Resets at a week marked as a deload in its check-in. A deload is
 * suggested at about 6.
 */
export function deloadWeeks(checkins: Pick<CheckIn, "wk" | "deload">[], gymDays: Set<string>, today: string): number {
  let n = 0;
  const cur = monday(today);
  const dl = new Set(checkins.filter((c) => c.deload).map((c) => c.wk));
  if (dl.has(cur)) return 0;
  for (let w = 1; w <= 26; w++) {
    const st = addD(cur, -7 * w);
    if (dl.has(st)) break;
    let g = 0;
    for (let i = 0; i < 7; i++) if (gymDays.has(addD(st, i))) g++;
    if (g >= 3) n++;
    else break;
  }
  return n;
}

export const countOn = (o: Record<string, boolean> | undefined, n: number) =>
  (o ? Object.values(o).filter(Boolean).length : 0) + "/" + n;
