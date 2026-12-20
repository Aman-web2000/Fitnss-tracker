import { num, roundTo } from "./num";
import type { ExerciseOption, Slot } from "./plan";
import type { Rich } from "./rich";
import type { BaselineLifts, DayLog, Increments, Session } from "./types";

/** Epley estimated one-rep max. Less accurate above ~10 reps. */
export const e1rm = (w: number | null, r: number | null) => (w && r ? w * (1 + r / 30) : 0);

export const bestE1rm = (s: Session) => Math.max(...s.sets.map((x) => e1rm(x.w, x.r)));

/**
 * Every past session of one exercise, oldest first, from day logs.
 * Sets with no reps are dropped. `before` excludes that day and later.
 * (The server builds the same shape straight from SQL; see server/queries.)
 */
export function sessionsFromLogs(logs: DayLog[], name: string, before?: string): Session[] {
  const out: Session[] = [];
  for (const L of [...logs].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
    if (before && L.date >= before) continue;
    for (const sid of Object.keys(L.ex)) {
      const e = L.ex[sid];
      if (!e || e.n !== name) continue;
      const sets = e.sets
        .filter((s): s is NonNullable<typeof s> => !!s)
        .map((s) => ({ w: num(s.w), r: num(s.r) }))
        .filter((s): s is { w: number | null; r: number } => !!s.r);
      if (sets.length) out.push({ d: L.date, sets, rir: e.rir || "1-2", sid });
    }
  }
  return out;
}

export type SuggestionKind = "baseline" | "first" | "harder" | "add" | "drop" | "beat";

export interface Suggestion {
  kind: SuggestionKind;
  /** Suggested working weight (kg), null when bodyweight or unknown. */
  w: number | null;
  /** Suggested reps per set. */
  reps: number[];
  txt: Rich;
}

interface SuggestContext {
  increments: Increments;
  baselineLifts: BaselineLifts;
}

/**
 * Double progression.
 * 1. No history: start ~10% under the interview baseline if there is one.
 * 2. Every set at the top of the range with reps in reserve → add the smallest jump.
 * 3. Below the range two sessions running → drop ~10%.
 * 4. Otherwise keep the weight and beat last time by one rep per set.
 */
export function suggest(slot: Slot, opt: ExerciseOption, history: Session[], ctx: SuggestContext): Suggestion {
  const inc = ctx.increments[opt.eq] ?? 2.5;
  const unit = slot.unit === "s" ? "s" : "";
  const last = history[history.length - 1];
  const fill = (n: number) => Array<number>(slot.sets).fill(n);

  if (!last) {
    const b = ctx.baselineLifts[opt.n];
    if (b && b.w) {
      const w = roundTo(b.w * 0.9, inc || 2.5);
      const r = Math.min(slot.hi, Math.max(slot.lo, b.r));
      return {
        kind: "baseline",
        w,
        reps: fill(r),
        txt: ["Back from a break: start about 10% under your " + b.w + " kg × " + b.r + ". Today ", { b: w + " kg" }, ", aim " + r + " reps a set."],
      };
    }
    if (opt.eq === "bw") {
      return { kind: "first", w: null, reps: fill(slot.lo), txt: ["First time: aim for ", { b: slot.lo + unit }, " with good form."] };
    }
    return {
      kind: "first",
      w: null,
      reps: fill(slot.hi),
      txt: ["First time: pick a weight you can do for ", { b: slot.hi + " reps with 2–3 left" }, ", then log it."],
    };
  }

  const topW = Math.max(...last.sets.map((s) => s.w || 0));
  const allTop = last.sets.length >= slot.sets && last.sets.every((s) => s.r >= slot.hi) && last.rir !== "0";
  if (allTop) {
    if (!inc) {
      return {
        kind: "harder",
        w: topW || null,
        reps: fill(slot.hi),
        txt: ["Every set hit " + slot.hi + unit + ". ", { b: "Make it harder" }, ": less band assistance, slower lowering, or add 2.5 kg."],
      };
    }
    const w = topW + inc;
    return {
      kind: "add",
      w,
      reps: fill(slot.lo),
      txt: ["Every set hit " + slot.hi + " with reps to spare. ", { b: "Add " + inc + " kg → " + w + " kg" }, ", aim " + slot.lo + "+ reps."],
    };
  }

  const prev = history[history.length - 2];
  const under = (x: Session) => x.sets.some((s) => s.r < slot.lo);
  if (prev && under(last) && under(prev) && inc && topW) {
    const w = roundTo(topW * 0.9, inc);
    return {
      kind: "drop",
      w,
      reps: fill(slot.lo + 2),
      txt: ["Below " + slot.lo + " reps two sessions running. ", { b: "Drop to " + w + " kg" }, " and build back up."],
    };
  }

  const reps: number[] = [];
  for (let i = 0; i < slot.sets; i++) {
    const s = last.sets[i] || last.sets[last.sets.length - 1];
    reps.push(Math.min(slot.hi, s.r + 1));
  }
  const txt: Rich = topW ? ["Same ", { b: topW + " kg" }, ", "] : [];
  txt.push("beat last time: aim ", { b: reps.join(" · ") + unit }, ".");
  return { kind: "beat", w: topW || null, reps, txt };
}
