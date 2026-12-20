import { addD, daysBetween, fmtShort } from "./dates";
import { num } from "./num";
import type { Rich } from "./rich";
import { fmtRate, type Targets } from "./targets";
import type { CheckIn } from "./types";

/** Least-squares slope of y on x; null with fewer than 2 points or no x spread. */
export function regress(pts: { x: number; y: number }[]): number | null {
  const n = pts.length;
  if (n < 2) return null;
  const mx = pts.reduce((a, p) => a + p.x, 0) / n;
  const my = pts.reduce((a, p) => a + p.y, 0) / n;
  let nu = 0;
  let de = 0;
  for (const p of pts) {
    nu += (p.x - mx) * (p.y - my);
    de += (p.x - mx) ** 2;
  }
  return de ? nu / de : null;
}

export interface CalorieSuggestion {
  /** kcal/day change to offer; 0 means "no change". */
  d: number;
  txt: Rich;
}

export interface WeightStats {
  ci: CheckIn[];
  lastChange?: number;
  lastWeeks?: number;
  slope?: number | null;
  sug?: CalorieSuggestion;
}

/**
 * Weight trend and calorie-adjustment rule.
 * Trend = slope (kg/week) of the last 3–4 weekly check-ins spanning 2+ weeks.
 * Above the goal's target range → −150 kcal (never below the safe floor);
 * below it → +150 kcal; and wait 14 days after any change before judging again.
 */
export function weightStats(
  checkins: CheckIn[],
  T: Targets,
  lastAdj: string | null,
  today: string,
): WeightStats {
  const ci = checkins.filter((c) => num(c.weight)).sort((a, b) => (a.wk < b.wk ? -1 : 1));
  const out: WeightStats = { ci };
  if (ci.length >= 2) {
    const a = ci[ci.length - 2];
    const b = ci[ci.length - 1];
    out.lastChange = (num(b.weight) as number) - (num(a.weight) as number);
    out.lastWeeks = Math.max(1, daysBetween(a.wk, b.wk) / 7);
  }
  const rec = ci.slice(-4);
  if (rec.length >= 3 && daysBetween(rec[0].wk, rec[rec.length - 1].wk) >= 14) {
    const pts = rec.map((c) => ({ x: daysBetween(rec[0].wk, c.wk) / 7, y: num(c.weight) as number }));
    out.slope = regress(pts);
  }
  if (out.slope != null) {
    const [lo, hi] = T.rate;
    const cool = lastAdj && daysBetween(lastAdj, today) < 14;
    if (cool) {
      out.sug = {
        d: 0,
        txt: ["You changed calories on " + fmtShort(lastAdj) + ". Give it until " + fmtShort(addD(lastAdj, 14)) + " before judging again."],
      };
    } else if (out.slope > hi) {
      const ok = T.k.gym - 150 >= T.floor;
      out.sug = ok
        ? {
            d: -150,
            txt: ["Trend " + fmtRate(out.slope) + " is above your target range (" + fmtRate(lo) + " to " + fmtRate(hi) + "). Suggest ", { b: "−150 kcal a day" }, " on every day type."],
          }
        : {
            d: 0,
            txt: ["Trend is above target, but you are at the safe calorie floor (" + T.floor + " kcal). Add steps (+2k a day) instead of eating less."],
          };
    } else if (out.slope < lo) {
      out.sug = {
        d: 150,
        txt: ["You are losing faster than the target range (" + fmtRate(lo) + " to " + fmtRate(hi) + "). Suggest ", { b: "+150 kcal a day" }, " to protect muscle and training."],
      };
    } else {
      out.sug = { d: 0, txt: ["Trend " + fmtRate(out.slope) + " is inside your target range. Keep calories as they are."] };
    }
  }
  return out;
}
