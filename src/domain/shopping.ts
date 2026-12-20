import type { FoodId } from "./foods";
import { frac } from "./num";
import type { PlannedDay } from "./diet";

export interface ShoppingRow {
  name: string;
  qty: string;
}

/**
 * Weekly shopping list from a week of planned days.
 * Raw weights are estimated from cooked portions (chicken ×1.35 raw,
 * rice ÷3, 30 g atta per roti, 30 g dry dal per katori).
 */
export function shoppingList(week: PlannedDay[], creatineG: number): ShoppingRow[] {
  const tot: Partial<Record<FoodId, number>> = {};
  for (const P of week) for (const m of P.meals) for (const [id, q] of m.items) tot[id] = (tot[id] || 0) + q;
  const rows: ShoppingRow[] = [];
  const add = (name: string, qty: string) => rows.push({ name, qty });
  const t = (id: FoodId) => tot[id] || 0;

  if (t("chicken")) add("Chicken breast, boneless (raw)", (Math.ceil((t("chicken") * 1.35) / 100) / 10).toFixed(1) + " kg");
  if (t("egg")) add("Eggs", t("egg") + " (" + frac(Math.ceil(t("egg") / 6) / 2) + " dozen)");
  if (t("paneer")) add("Paneer", Math.ceil(t("paneer") / 50) * 50 + " g");
  if (t("curd")) add("Curd (toned)", (Math.ceil(t("curd") / 100) / 10).toFixed(1) + " kg");
  if (t("milk")) add("Toned milk", Math.ceil(t("milk") / 500) / 2 + " L");
  if (t("soya")) add("Soya chunks", Math.ceil(t("soya") / 10) * 10 + " g");
  if (t("roti")) add("Atta (whole wheat)", (Math.ceil((t("roti") * 30) / 100) / 10).toFixed(1) + " kg");
  if (t("rice")) add("Rice (raw)", (Math.ceil(t("rice") / 3 / 100) / 10).toFixed(1) + " kg");
  if (t("dal")) add("Dal (raw)", Math.ceil((t("dal") * 30) / 50) * 50 + " g");
  if (t("rajma")) add("Rajma or chole (raw)", Math.ceil((t("rajma") * 40) / 50) * 50 + " g");
  if (t("bread")) add("Brown bread", Math.ceil(t("bread") / 16) + " loaf (about 16 slices each)");
  if (t("banana")) add("Bananas", String(Math.ceil(t("banana"))));
  if (t("fruit")) add("Seasonal fruit", String(Math.ceil(t("fruit"))));
  if (t("whey")) add("Whey", Math.ceil(t("whey")) + " scoops");
  add("Creatine", (creatineG || 5) * 7 + " g");
  if (t("oil")) add("Oil or ghee", Math.ceil((t("oil") * 5) / 10) * 10 + " ml");
  if (t("pb")) add("Peanut butter", t("pb") * 16 + " g");
  if (t("honey")) add("Honey", t("honey") * 7 + " g");
  const veg = t("sabzi") * 150 + t("salad") * 150;
  if (veg) add("Vegetables + salad (onion, tomato, cucumber, greens, seasonal)", Math.ceil(veg / 500) / 2 + " kg");
  return rows;
}
