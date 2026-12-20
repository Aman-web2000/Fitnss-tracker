import type { DietType } from "./types";

/**
 * Foods with approximate macros per unit (cooked where stated).
 * `per` = grams/ml the macros refer to; absent means "per item".
 * `step` = rounding step when a portion is auto-scaled.
 */
export interface Food {
  n: string;
  one?: string;
  p: number;
  c: number;
  f: number;
  k: number;
  u: "cnt" | "g" | "ml";
  per?: number;
  step?: number;
}

export type FoodId =
  | "egg" | "whey" | "milk" | "curd" | "paneer" | "chicken" | "oil" | "roti" | "rice" | "dal"
  | "rajma" | "soya" | "sabzi" | "salad" | "bread" | "pb" | "oats" | "banana" | "fruit" | "honey";

export const FOODS: Record<FoodId, Food> = {
  egg: { n: "whole eggs", one: "whole egg", p: 6, c: 0.5, f: 5, k: 70, u: "cnt" },
  whey: { n: "scoop whey", p: 24, c: 3, f: 1.5, k: 120, u: "cnt" },
  milk: { n: "toned milk", per: 100, p: 3.2, c: 4.8, f: 3, k: 59, u: "ml" },
  curd: { n: "curd (toned)", per: 100, p: 3.5, c: 4.5, f: 3, k: 60, u: "g" },
  paneer: { n: "paneer", per: 100, p: 18, c: 3, f: 20, k: 265, u: "g" },
  chicken: { n: "chicken breast, cooked", per: 100, p: 31, c: 0, f: 3.6, k: 165, u: "g" },
  oil: { n: "tsp oil or ghee", p: 0, c: 0, f: 5, k: 45, u: "cnt" },
  roti: { n: "roti (30 g atta each)", one: "roti (30 g atta)", p: 3.5, c: 21, f: 0.5, k: 100, u: "cnt", step: 0.5 },
  rice: { n: "rice, cooked", per: 100, p: 2.7, c: 28, f: 0.3, k: 130, u: "g", step: 25 },
  dal: { n: "katori dal (150 g cooked)", p: 7, c: 18, f: 0.5, k: 105, u: "cnt" },
  rajma: { n: "katori rajma or chole", p: 9, c: 24, f: 1, k: 140, u: "cnt" },
  soya: { n: "soya chunks, dry weight", per: 100, p: 52, c: 33, f: 0.5, k: 345, u: "g" },
  sabzi: { n: "katori sabzi", p: 2.5, c: 10, f: 0.5, k: 55, u: "cnt" },
  salad: { n: "plate salad (cucumber, onion, tomato)", p: 1, c: 6, f: 0, k: 30, u: "cnt" },
  bread: { n: "slices brown bread", one: "slice brown bread", p: 3.5, c: 13, f: 1, k: 75, u: "cnt", step: 1 },
  pb: { n: "tbsp peanut butter", p: 4, c: 3, f: 8, k: 95, u: "cnt" },
  oats: { n: "rolled oats", per: 100, p: 13, c: 67, f: 7, k: 380, u: "g", step: 5 },
  banana: { n: "bananas", one: "banana", p: 1.3, c: 27, f: 0.4, k: 105, u: "cnt", step: 0.5 },
  fruit: { n: "seasonal fruit (apple, guava, orange)", p: 0.5, c: 22, f: 0.3, k: 90, u: "cnt", step: 0.5 },
  honey: { n: "tsp honey", p: 0, c: 6, f: 0, k: 21, u: "cnt" },
};

/** [food, quantity, scalable?] — scalable items are carb portions auto-sized to the calorie target. */
export type Item = [FoodId, number, (1 | undefined)?];

export interface MealTemplate {
  t: string;
  title: string | { gym: string; x: string };
  items: Item[];
  note: string;
}

const M = (t: string, title: MealTemplate["title"], items: Item[], note = ""): MealTemplate => ({ t, title, items, note });

export const MEALS: Record<DietType | "office", MealTemplate[]> = {
  office: [
    M("08:00", "Protein cold coffee + banana", [["whey", 1], ["milk", 250], ["banana", 1, 1]], "Blend whey, cold toned milk, 1 tsp instant coffee and ice. Make it the night before in a bottle if the morning is rushed."),
    M("11:00", "Boiled eggs + fruit", [["egg", 3], ["fruit", 1, 1]], "Boil 6 eggs the night before; 3 go here."),
    M("13:30", "Lunch box: tandoori chicken + rice", [["chicken", 120], ["oil", 1], ["rice", 200, 1], ["salad", 1], ["curd", 100]], "Batch-cook chicken every 2–3 days (curd and masala marinade, pan or air fryer). Fine cold; reheat 1 min if there is a microwave."),
    M("17:30", { gym: "Pre-workout: egg sandwich", x: "Evening snack: egg sandwich" }, [["bread", 2, 1], ["egg", 3]], "Assemble the night before: 3 sliced boiled eggs, mint chutney, onion, tomato. Keep chilled."),
  ],
  gym: [
    M("10:00", "Masala omelette + toast + fruit", [["egg", 4], ["oil", 1], ["bread", 2, 1], ["fruit", 1, 1]]),
    M("13:30", "Chicken curry + roti", [["chicken", 100], ["oil", 1], ["roti", 2, 1], ["sabzi", 1], ["salad", 1], ["curd", 100]]),
    M("17:30", "Pre-workout: protein cold coffee + banana + 2 eggs", [["whey", 1], ["milk", 250], ["banana", 1, 1], ["egg", 2]]),
  ],
  football: [
    M("10:00", "Masala omelette + toast + banana", [["egg", 4], ["oil", 1], ["bread", 2, 1], ["banana", 1, 1]]),
    M("13:30", "Chicken curry + rice + dal", [["chicken", 100], ["oil", 1], ["rice", 200, 1], ["dal", 1], ["salad", 1]]),
    M("16:00", "Pre-game, 60–90 min before", [["bread", 2, 1], ["honey", 2], ["banana", 1, 1]], "Easy carbs, little fat or fibre."),
    M("After game", "Recovery shake + 2 eggs", [["whey", 1], ["milk", 250], ["egg", 2]]),
  ],
  rest: [
    M("10:00", "Masala omelette + toast + fruit", [["egg", 4], ["oil", 1], ["bread", 2, 1], ["fruit", 1, 1]]),
    M("13:30", "Chicken curry + roti", [["chicken", 100], ["oil", 1], ["roti", 2, 1], ["sabzi", 1], ["salad", 1], ["curd", 100]]),
    M("17:30", "Protein shake + 2 eggs", [["whey", 1], ["milk", 250], ["egg", 2]]),
  ],
};

/** Dinner rotation by weekday (0 = Sunday). */
export const DINNERS: [string, Item[]][] = [
  ["Chicken keema matar + roti", [["chicken", 100], ["oil", 1.5], ["roti", 2, 1], ["salad", 1]]],
  ["Paneer bhurji + roti + dal", [["paneer", 75], ["oil", 1], ["roti", 2, 1], ["dal", 1], ["salad", 1]]],
  ["Chicken curry + roti + sabzi", [["chicken", 100], ["oil", 1.5], ["roti", 2, 1], ["sabzi", 1]]],
  ["Chicken pulao + raita", [["chicken", 100], ["oil", 1.5], ["rice", 200, 1], ["curd", 150], ["salad", 1]]],
  ["Soya chunk curry + dal + roti", [["soya", 40], ["oil", 1.5], ["dal", 1], ["roti", 2, 1], ["salad", 1]]],
  ["Tandoori chicken + roti + dal", [["chicken", 100], ["oil", 1], ["roti", 2, 1], ["dal", 1], ["salad", 1]]],
  ["Rajma chawal + chicken tikka", [["rajma", 1], ["rice", 150, 1], ["chicken", 100], ["oil", 1.5], ["salad", 1]]],
];
