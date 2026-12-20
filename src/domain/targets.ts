import { c50, f5, r1, r5, r50 } from "./num";
import type { DayType, DietType, Profile } from "./types";

export interface Targets {
  bmr: number;
  tdee: number;
  bmi: number;
  adj: number;
  floor: number;
  base: number;
  /** Calories per diet day type. */
  k: Record<DietType, number>;
  /** Protein, g/day. */
  P: number;
  /** Fat, g/day. */
  F: number;
  /** Carbs per diet day type, g. */
  C: Record<DietType, number>;
  /** Water per diet day type, L. */
  water: Record<DietType, number>;
  /** Target weight change, kg/week: [low, high]. */
  rate: [number, number];
}

type TargetInput = Pick<Profile, "sex" | "weight" | "height" | "age" | "af" | "goal">;

/** Mifflin-St Jeor basal metabolic rate, kcal/day. */
export const bmrOf = (p: Pick<Profile, "sex" | "weight" | "height" | "age">) =>
  10 * p.weight + 6.25 * p.height - 5 * p.age + (p.sex !== "female" ? 5 : -161);

/**
 * Daily targets.
 * - BMR: Mifflin-St Jeor.
 * - Maintenance (TDEE) = BMR × activity factor.
 * - Gym-day calories = TDEE × (1 + goal adjustment), rounded to 50, plus any
 *   manual adjustment. Football +200, rest −250. Never below a safe floor.
 * - Protein 1.8 g/kg, capped at 2.2 g/kg of the BMI-25 weight. Fat 0.8 g/kg.
 *   Carbs fill the remaining calories.
 */
export function targets(p: TargetInput, calAdj = 0): Targets {
  const male = p.sex !== "female";
  const bmr = bmrOf(p);
  const tdee = bmr * p.af;
  const bmi = p.weight / (p.height / 100) ** 2;
  const adj = { fatloss: -0.2, recomp: bmi >= 27 ? -0.15 : -0.08, gain: 0.08, football: -0.05 }[p.goal] ?? -0.1;
  const floor = Math.max(male ? 1500 : 1200, c50(bmr));
  const base = r50(tdee * (1 + adj)) + (calAdj || 0);
  const k = {
    gym: Math.max(floor, base),
    football: Math.max(floor, base + 200),
    rest: Math.max(floor, base - 250),
  };
  const P = Math.min(r5(1.8 * p.weight), r5(2.2 * 25 * (p.height / 100) ** 2));
  const F = r5(0.8 * p.weight);
  const C = {
    gym: Math.max(0, f5((k.gym - P * 4 - F * 9) / 4)),
    football: Math.max(0, f5((k.football - P * 4 - F * 9) / 4)),
    rest: Math.max(0, f5((k.rest - P * 4 - F * 9) / 4)),
  };
  const wb = r1(0.035 * p.weight);
  const water = { gym: r1(wb + 0.5), football: r1(wb + 0.8), rest: wb };
  const rate = (
    {
      recomp: bmi >= 27 ? [-0.6, -0.3] : [-0.3, 0],
      fatloss: [r1(-0.01 * p.weight), r1(-0.005 * p.weight)],
      gain: [0.1, 0.3],
      football: [-0.4, 0],
    } as Record<string, [number, number]>
  )[p.goal] ?? [-0.5, -0.2];
  return { bmr, tdee, bmi, adj, floor, base, k, P, F, C, water, rate };
}

export const dietTypeOf = (t: DayType): DietType =>
  t === "push" || t === "pull" || t === "legs" ? "gym" : t === "football" ? "football" : "rest";

export const fmtRate = (x: number) => (x > 0 ? "+" : "") + x.toFixed(2) + " kg/wk";
