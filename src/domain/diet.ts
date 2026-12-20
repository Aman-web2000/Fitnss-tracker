import { DINNERS, FOODS, MEALS, type FoodId, type Item } from "./foods";
import { frac } from "./num";
import type { DietType } from "./types";

export interface Macros {
  p: number;
  c: number;
  f: number;
  k: number;
}

/** Macros for a quantity of one food. Whey uses the user's own protein per scoop. */
export function mac(id: FoodId, q: number, wheyG = 24): Macros {
  const f = FOODS[id];
  const m = f.per ? q / f.per : q;
  let p = f.p;
  let k = f.k;
  if (id === "whey") {
    p = wheyG || 24;
    k = Math.round(p * 4 + f.c * 4 + f.f * 9);
  }
  return { p: p * m, c: f.c * m, f: f.f * m, k: k * m };
}

export const sumM = (items: Item[], wheyG = 24): Macros =>
  items.reduce(
    (a, [id, q]) => {
      const x = mac(id, q, wheyG);
      a.p += x.p;
      a.c += x.c;
      a.f += x.f;
      a.k += x.k;
      return a;
    },
    { p: 0, c: 0, f: 0, k: 0 },
  );

export function qtyText(id: FoodId, q: number): string {
  const f = FOODS[id];
  if (f.u === "g" || f.u === "ml") return q + " " + f.u + " " + f.n;
  return frac(q) + " " + (q === 1 && f.one ? f.one : f.n);
}

export interface Meal {
  t: string;
  title: string;
  note: string;
  items: Item[];
  m: Macros;
}

export interface PlannedDay {
  meals: Meal[];
  tot: Macros;
  tgt: number;
  type: DietType;
}

/**
 * A day of meals for a weekday and diet day type. Office days swap breakfast
 * and lunch for make-ahead meals. Carb portions (flagged scalable) are scaled
 * together, within 0.4×–1.7×, so the day lands on the calorie target.
 */
export function dayPlan(wd: number, type: DietType, office: boolean, kcalTarget: number, wheyG = 24): PlannedDay {
  const tpl = office ? MEALS.office : MEALS[type];
  const meals = tpl.map((m) => ({
    t: m.t,
    title: typeof m.title === "object" ? (type === "gym" ? m.title.gym : m.title.x) : m.title,
    note: m.note,
    items: m.items.map((i) => i.slice() as Item),
  }));
  const dn = DINNERS[wd];
  meals.push({
    t: type === "gym" ? "20:45" : "20:30",
    title: "Dinner: " + dn[0] + (type === "gym" ? " (after training)" : ""),
    note: "",
    items: dn[1].map((i) => i.slice() as Item),
  });
  const all = meals.flatMap((m) => m.items);
  const tot0 = sumM(all, wheyG);
  const sc = sumM(all.filter((i) => i[2]), wheyG);
  let fct = sc.k ? (sc.k + kcalTarget - tot0.k) / sc.k : 1;
  fct = Math.min(1.7, Math.max(0.4, fct));
  for (const it of all) {
    if (it[2]) {
      const st = FOODS[it[0]].step || 1;
      it[1] = Math.max(st, Math.round((it[1] * fct) / st) * st);
    }
  }
  return {
    meals: meals.map((m) => ({ ...m, m: sumM(m.items, wheyG) })),
    tot: sumM(all, wheyG),
    tgt: kcalTarget,
    type,
  };
}

export const DINNER_ROTATION = DINNERS;
