import { num } from "./num";
import { ACTIVITIES, type ActItem } from "./nutrition";
import { bmrOf } from "./targets";
import { dayProtein, gymDone } from "./training";
import type { DayLog, Profile } from "./types";

/**
 * Calories in and out for one day. Estimates, not measurements:
 * - In: diary food lines + eggs and whey from the quick counters. With no
 *   diary lines, the manual "Calories" field (if any) is the whole day.
 * - Out: BMR × 1.2 (rest + daily life, covers ~3,000 steps)
 *   + 0.0005 kcal per step per kg above 3,000 steps
 *   + Σ (MET − 1) × kg × hours for activities (rest is already in the 1.2)
 *   + kcal per rep for rep exercises, scaled by weight
 *   + 10 % of intake (digesting food).
 * Gym sets and football minutes logged in Today count once, even if the diary
 * mentions them too.
 */

export type Body = Pick<Profile, "sex" | "age" | "height" | "weight">;

export const STEP_BASE = 3000;
export const KCAL_PER_KG = 7700;
const FB_MET = [5, 6, 7, 8, 10];
const EGG = { k: 70, p: 6, c: 0.5, f: 5 };

export interface Intake {
  k: number;
  p: number;
  c: number;
  f: number;
  fb: number;
}

export interface Burn {
  bmr: number;
  base: number;
  steps: number;
  act: number;
  tef: number;
  total: number;
}

export interface DayEnergy {
  intake: Intake | null;
  burn: Burn;
  target: number;
  /** intake − burn; negative is a deficit. Null when no food is logged. */
  balance: number | null;
  /** intake − target; negative is under target. */
  gap: number | null;
}

export function intakeOf(log: Pick<DayLog, "food" | "hab">, wheyG: number): Intake | null {
  const eggs = num(log.hab.eggs) || 0;
  const whey = num(log.hab.whey) || 0;
  const food = log.food ?? [];
  const p = dayProtein(log, wheyG);
  if (!food.length) {
    const k = num(log.hab.kcal);
    return k == null ? null : { k, p, c: 0, f: 0, fb: 0 };
  }
  const sum = (key: "k" | "c" | "fat" | "fb") => food.reduce((a, x) => a + x[key], 0);
  return {
    k: sum("k") + eggs * EGG.k + whey * ((wheyG || 24) * 4 + 20),
    p,
    c: sum("c") + eggs * EGG.c + whey * 3,
    f: sum("fat") + eggs * EGG.f + whey * 1.5,
    fb: sum("fb"),
  };
}

/** kcal above resting for one diary activity. */
export function actKcal(x: ActItem, kg: number): number {
  const a = ACTIVITIES[x.a];
  if (!a) return 0;
  if (a.rep) return (x.reps ?? 0) * a.rep * (kg / 70);
  return ((a.met ?? 1) - 1) * kg * ((x.min ?? 0) / 60);
}

export function burnOf(log: Pick<DayLog, "type" | "ex" | "fb" | "hab" | "act">, body: Body, intakeK: number | null): Burn {
  const kg = body.weight;
  const bmr = bmrOf(body);
  const base = bmr * 1.2;
  const steps = Math.max(0, (num(log.hab.steps) || 0) - STEP_BASE) * 0.0005 * kg;
  let acts = log.act ?? [];
  let extra = 0;
  const fbMin = num(log.fb.min) || 0;
  if (fbMin > 0) {
    acts = acts.filter((x) => !ACTIVITIES[x.a]?.football);
    extra += ((FB_MET[(num(log.fb.int) || 3) - 1] ?? 7) - 1) * kg * (fbMin / 60);
  }
  if (gymDone({ type: log.type, ex: log.ex }) && !acts.some((x) => ACTIVITIES[x.a]?.gym)) acts = [...acts, { a: "gym", min: 60, reps: null }];
  const act = acts.reduce((a, x) => a + actKcal(x, kg), extra);
  const tef = 0.1 * (intakeK ?? 0);
  const r = Math.round;
  return { bmr: r(bmr), base: r(base), steps: r(steps), act: r(act), tef: r(tef), total: r(base + steps + act + tef) };
}

export function dayEnergy(log: DayLog, body: Body, target: number, wheyG: number): DayEnergy {
  const intake = intakeOf(log, wheyG);
  const burn = burnOf(log, body, intake?.k ?? null);
  return {
    intake,
    burn,
    target,
    balance: intake ? Math.round(intake.k - burn.total) : null,
    gap: intake ? Math.round(intake.k - target) : null,
  };
}

/** "−430 kcal deficit" style wording. */
export const signed = (x: number) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(Math.round(x)).toLocaleString("en-IN");
