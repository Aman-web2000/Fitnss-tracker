import { describe, expect, it } from "vitest";
import { leanParse, learnableLinks, parseDiary, phraseKey, suggestFoods } from "@/domain/diary";
import { burnOf, dayEnergy, intakeOf } from "@/domain/energy";
import { ACTIVITIES, NUTRI, extFoodItem, foodItem, itemText, servings, UNIT_WORDS, verifyExternal } from "@/domain/nutrition";
import type { DayLog } from "@/domain/types";

const simple = (text: string, mealStart = 0) => {
  const r = parseDiary(text, mealStart);
  return { ...r, foods: r.foods.map(({ f, q, u, ml }) => [f, q, u, ml]), acts: r.acts.map(({ a, min, reps }) => [a, min, reps]) };
};

describe("catalogs", () => {
  it("every alias points at one food or activity", () => {
    const seen = new Map<string, string>();
    const dupes: string[] = [];
    const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const all = [...Object.entries(NUTRI), ...Object.entries(ACTIVITIES)].flatMap(([id, x]) => x.a.map((a) => [key(a), id] as const));
    for (const [a, id] of all) {
      if (seen.has(a)) dupes.push(a);
      else seen.set(a, id);
    }
    expect(dupes).toEqual([]);
  });

  it("macros roughly add up to calories (4/4/9 rule, ±25 %)", () => {
    const off = Object.entries(NUTRI).filter(([id, f]) => {
      if (f.k < 30 || id === "beer" || id === "spirits") return false; // alcohol is 7 kcal/g
      const est = f.p * 4 + f.c * 4 + f.f * 9;
      return Math.abs(est - f.k) / f.k > 0.25;
    });
    expect(off.map(([id]) => id)).toEqual([]);
  });

  it("converts units to servings", () => {
    expect(servings(NUTRI.rice, 1, "katori")).toBe(1);
    expect(servings(NUTRI.rice, 0.5, "plate")).toBe(1); // 150 g
    expect(servings(NUTRI.roti, 3, null)).toBe(3);
    expect(servings(NUTRI.paneer, 4, null)).toBe(1); // 4 pieces × 25 g
    expect(servings(NUTRI.chai, 1, "glass")).toBeCloseTo(250 / 150);
    expect(foodItem("chicken", 200, "g", "Lunch")).toMatchObject({ sv: 2, p: 62, k: 330 });
    expect(itemText({ f: "rice", q: 1, u: null })).toBe("1 katori rice");
    expect(itemText({ f: "roti", q: 2, u: null })).toBe("2 roti");
    expect(UNIT_WORDS.bowl).toBe("katori");
  });
});

describe("parseDiary: Indian meals", () => {
  it("reads a full day with meal words, quantities, a snack time and activities", () => {
    const r = simple(
      "Breakfast 2 aloo paratha with dahi and chai. Lunch daal, 3 roti, bhindi sabzi, salad. 5pm samosa. Dinner chicken curry, 1 katori rice. Walked 8,400 steps, push day, 20 min cycling, 50 pushups.",
    );
    expect(r.foods).toEqual([
      ["alooparatha", 2, null, "Breakfast"],
      ["curd", 1, null, "Breakfast"],
      ["chai", 1, null, "Breakfast"],
      ["dal", 1, null, "Lunch"],
      ["roti", 3, null, "Lunch"],
      ["bhindi", 1, null, "Lunch"],
      ["salad", 1, null, "Lunch"],
      ["samosa", 1, null, "Meal 3"],
      ["chickencurry", 1, null, "Dinner"],
      ["rice", 1, "katori", "Dinner"],
    ]);
    expect(r.steps).toBe(8400);
    expect(r.acts).toEqual([
      ["gym", 60, null],
      ["cycle", 20, null],
      ["pushups", null, 50],
    ]);
    expect(r.unknown).toEqual([]);
  });

  it("handles 'Meal 1:' labels, typos and run-together dishes", () => {
    const r = simple("Meal 1: Protien Oats, Meal2: Daal roti sabji");
    expect(r.foods).toEqual([
      ["proteinoats", 1, null, "Meal 1"],
      ["dal", 1, null, "Meal 2"],
      ["roti", 1, null, "Meal 2"],
      ["sabzi", 1, null, "Meal 2"],
    ]);
  });

  it("understands Hinglish meal words, plurals and mixed units", () => {
    const r = simple("nashta mein poha aur chai, lunch me rajma chawal, raat ko 2 rotis with paneer butter masala");
    expect(r.foods).toEqual([
      ["poha", 1, null, "Breakfast"],
      ["chai", 1, null, "Breakfast"],
      ["rajma", 1, null, "Lunch"],
      ["rice", 1, null, "Lunch"],
      ["roti", 2, null, "Dinner"],
      ["paneermasala", 1, null, "Dinner"],
    ]);
  });

  it("reads fractions, grams, cups, numbers after the dish and negations", () => {
    const r = simple("had 1/2 plate biryani and 2 gulab jamuns, coffee without sugar, khakhra 2, 200g chicken, 1.5 cup milk, roti x 2");
    expect(r.foods).toEqual([
      ["biryani", 0.5, "plate", "Meal 1"],
      ["gulabjamun", 2, null, "Meal 1"],
      ["coffee", 1, null, "Meal 1"],
      ["chicken", 200, "g", "Meal 1"],
      ["milk", 1.5, "cup", "Meal 1"],
      ["roti", 2, null, "Meal 1"],
    ]);
    expect(r.unknown).toEqual(["khakhra"]);
  });

  it("uses sensible defaults: 2-egg omelette, 100 g paneer, 'a katori'", () => {
    const r = simple("omelette, paneer, a katori dal, 2 egg omelette, aloo ki sabzi, dedh roti");
    expect(r.foods).toEqual([
      ["omelette", 2, "egg", "Meal 1"],
      ["paneer", 100, "g", "Meal 1"],
      ["dal", 1, "katori", "Meal 1"],
      ["omelette", 2, null, "Meal 1"],
      ["aloo", 1, null, "Meal 1"],
      ["roti", 1.5, null, "Meal 1"],
    ]);
  });

  it("continues meal numbering after meals already saved today", () => {
    expect(simple("samosa and chai", 2).foods).toEqual([
      ["samosa", 1, null, "Meal 3"],
      ["chai", 1, null, "Meal 3"],
    ]);
  });
});

describe("parseDiary: spelling, eggs and Hinglish dishes", () => {
  it("fixes Hinglish sound-alike spellings without inventing food from plain English", () => {
    expect(simple("omellettee, panir butter masala, bindi sabzi, chiken tika, andaa bhurji").foods.map(([f]) => f)).toEqual([
      "omelette",
      "paneermasala",
      "bhindi",
      "chickentikka",
      "eggbhurji",
    ]);
    const r = simple("felt better today, slept well, worked late, feeling tired");
    expect(r.foods).toEqual([]);
  });

  it("counts eggs in an omelette or bhurji once, as the dish", () => {
    const eggs = (s: string) => simple(s).foods.map(([f, q, u]) => [f, q, u]);
    expect(eggs("4 eggs omlette")).toEqual([["omelette", 4, "egg"]]);
    expect(eggs("omelette of 4 eggs")).toEqual([["omelette", 4, "egg"]]);
    expect(eggs("omelette with 3 eggs")).toEqual([["omelette", 3, "egg"]]);
    expect(eggs("ande ka omelette")).toEqual([["omelette", 2, "egg"]]);
    expect(eggs("3 ande ki bhurji")).toEqual([["eggbhurji", 3, null]]); // the alias "ande ki bhurji", 3 eggs
    expect(eggs("2 boiled eggs and omelette")).toEqual([["egg", 2, null], ["omelette", 2, "egg"]]); // separate items
    const [f, q, u] = simple("4 eggs omelette").foods[0] as [string, number, null];
    expect(foodItem(f, q, u, "Meal 1").k).toBe(4 * NUTRI.omelette.k);
  });

  it("reads common Hinglish dishes", () => {
    const r = simple("ubla anda, anda paratha, murga, machhi, chaat, chicken 65, bread pakoda, kishmish, sattu, misal pav");
    expect(r.foods.map(([f]) => f)).toEqual(["egg", "eggparatha", "chicken", "fishcurry", "chaat", "chillichicken", "breadpakora", "raisins", "sattu", "misalpav"]);
    expect(r.unknown).toEqual([]);
  });

  it("an unwritten amount of a by-the-piece dish is one serving, not one piece", () => {
    const k = (s: string) => parseDiary(s).foods.map((x) => foodItem(x.f, x.q, x.u, x.ml).k)[0];
    expect(k("chicken tikka")).toBe(NUTRI.chickentikka.k);
    expect(k("badam")).toBe(NUTRI.almonds.k);
    expect(k("8 momos")).toBe(Math.round(NUTRI.momos.k * ((8 * 30) / 180)));
  });
});

describe("parseDiary: activities", () => {
  it("reads durations, distances, sets × reps and steps", () => {
    const r = simple("3x15 squats, 5 km run, half an hour yoga, football 1 hr 30 min, 10k steps, badminton for 45 mins, 12 surya namaskar");
    expect(r.acts).toEqual([
      ["squats", null, 45],
      ["run", 30, null],
      ["yoga", 30, null],
      ["football", 90, null],
      ["badminton", 45, null],
      ["suryanamaskar", null, 12],
    ]);
    expect(r.steps).toBe(10000);
  });

  it("does not count a walk twice when steps are given, and marks assumed minutes", () => {
    const r = parseDiary("walked 9,000 steps, went cycling");
    expect(r.steps).toBe(9000);
    expect(r.acts).toEqual([{ a: "cycle", min: 30, reps: null, assumed: true, text: "cycling" }]);
  });

  it("does not read clock times as quantities", () => {
    expect(simple("at 7:30 4 idli, 5pm chai").foods).toEqual([
      ["idli", 4, null, "Meal 1"],
      ["chai", 1, null, "Meal 2"],
    ]);
  });
});

describe("energy", () => {
  const body = { sex: "male" as const, age: 26, height: 173, weight: 90 }; // BMR 1856.25
  const base: DayLog = { date: "2026-11-24", type: "rest", ex: {}, hab: {}, fb: {}, checks: {} };

  it("intake sums diary lines plus egg and whey counters; manual kcal only without lines", () => {
    expect(intakeOf(base, 24)).toBeNull();
    expect(intakeOf({ ...base, hab: { kcal: 2100 } }, 24)?.k).toBe(2100);
    const food = [foodItem("roti", 2, null, "Lunch"), foodItem("dal", 1, null, "Lunch")];
    const i = intakeOf({ ...base, food, hab: { eggs: 2, whey: 1, kcal: 9999 } }, 24)!;
    expect(i.k).toBe(200 + 105 + 140 + 116);
    expect(i.p).toBeCloseTo(7 + 7 + 12 + 24);
  });

  it("burn: base, steps above 3,000, activities, and 10 % of intake", () => {
    const b = burnOf({ ...base, hab: { steps: 8000 }, act: [{ a: "cycle", min: 30, reps: null }, { a: "pushups", min: null, reps: 70 }] }, body, 2000);
    expect(b.base).toBe(Math.round(1856.25 * 1.2));
    expect(b.steps).toBe(225); // 5000 × 0.0005 × 90
    expect(b.act).toBe(Math.round(6 * 90 * 0.5 + 70 * 0.4 * (90 / 70)));
    expect(b.tef).toBe(200);
  });

  it("counts logged gym sets and football minutes once", () => {
    const ex = { p1: { n: "Press", opt: 0, rir: "1-2" as const, sets: [{ w: 20, r: 10, d: true }] } };
    const gymDay: DayLog = { ...base, type: "push", ex, act: [{ a: "gym", min: 45, reps: null }] };
    expect(burnOf(gymDay, body, null).act).toBe(Math.round(4 * 90 * 0.75)); // diary minutes win, no extra 60
    expect(burnOf({ ...gymDay, act: [] }, body, null).act).toBe(Math.round(4 * 90 * 1)); // sets → 60 min
    const fb: DayLog = { ...base, type: "football", fb: { min: 60, int: 5 }, act: [{ a: "football", min: 90, reps: null }] };
    expect(burnOf(fb, body, null).act).toBe(Math.round(9 * 90 * 1)); // logged minutes and intensity win
  });

  it("balance and target gap", () => {
    const e = dayEnergy({ ...base, hab: { kcal: 2000 } }, body, 2300, 24);
    expect(e.gap).toBe(-300);
    expect(e.balance).toBe(2000 - e.burn.total);
    expect(dayEnergy(base, body, 2300, 24).balance).toBeNull();
  });
});

describe("food recognition: confidence, learned words, suggestions", () => {
  it("asks to confirm only foods read through a spelling fix", () => {
    const conf = (t: string) => parseDiary(t).foods.map((x) => [x.f, x.conf]);
    expect(conf("2 rotis, paneer")).toEqual([["roti", "ok"], ["paneer", "ok"]]); // plurals are not guesses
    expect(conf("panir, chiken tika")).toEqual([["paneer", "check"], ["chickentikka", "check"]]);
    expect(parseDiary("panir").foods[0].text).toBe("panir"); // the words as written
  });

  it("uses the user's learned words before the catalog, matched as written", () => {
    const aliases = new Map([["khakhra", "thepla"], ["office poha", "upma"]]);
    const r = parseDiary("2 khakhra, office poha", 0, aliases);
    expect(r.foods.map((x) => [x.f, x.q, x.conf])).toEqual([["thepla", 2, "ok"], ["upma", 1, "ok"]]);
    expect(r.unknown).toEqual([]);
    expect(parseDiary("2 khakhra").unknown).toEqual(["khakhra"]);
  });

  it("a learned outside food gets a plain count", () => {
    const ref = "x:00000000-0000-4000-8000-000000000000";
    expect(parseDiary("2 protein bar", 0, new Map([["protein bar", ref]])).foods.map((x) => [x.f, x.q, x.u])).toEqual([[ref, 2, null]]);
  });

  it("keys phrases the way the parser tokenises them", () => {
    expect(phraseKey("Office-Poha!")).toBe("office poha");
    expect(phraseKey("protein2")).toBe("protein 2");
  });

  it("learns only corrections whose words are in the message", () => {
    expect(
      learnableLinks("2 Khakhra, office poha", [
        { phrase: "khakhra", f: "thepla" },
        { phrase: "Office Poha", f: "poha" },
        { phrase: "office poha", f: "upma" }, // last answer wins
        { phrase: "pizza", f: "roti" }, // not in the message: ignored
        { phrase: "kha", f: "roti" }, // part of a word: ignored
      ]),
    ).toEqual([
      { phrase: "khakhra", f: "thepla" },
      { phrase: "office poha", f: "upma" },
    ]);
  });

  it("suggests close catalog foods for unknown words", () => {
    expect(suggestFoods("theplaa")[0]).toBe("thepla");
    expect(suggestFoods("paneer tikka roll")).toContain("paneertikka");
    expect(suggestFoods("the of")).toEqual([]);
  });

  it("keeps only the important parts of a parse for the training log", () => {
    const lean = leanParse(parseDiary("lunch 2 roti, khakhra, 20 min walk"));
    expect(lean).toEqual({
      items: [{ f: "roti", q: 2, u: null, span: "roti", conf: "ok" }],
      acts: [{ a: "walk", min: 20, reps: null, span: "walk" }],
      steps: null,
      unknown: ["khakhra"],
    });
  });
});

describe("outside foods (Open Food Facts)", () => {
  const product = {
    code: "8901262153331",
    product_name: "Amul Protein Blueberry Shake",
    brands: ["xx:Amul"],
    serving_quantity: 200,
    nutriments: { "energy-kcal_100g": 69, proteins_100g: 10, carbohydrates_100g: 9.5, fat_100g: 0.75 },
  };

  it("accepts a product whose macros add up, and cleans the brand", () => {
    expect(verifyExternal(product)).toEqual({ code: "8901262153331", n: "Amul Protein Blueberry Shake", brand: "Amul", servingG: 200, k: 69, p: 10, c: 9.5, f: 0.75, fb: 0 });
  });

  it("drops products that fail the double check", () => {
    const bad = (patch: Record<string, unknown>, nutr: Record<string, unknown> = {}) =>
      verifyExternal({ ...product, ...patch, nutriments: { ...product.nutriments, ...nutr } });
    expect(bad({}, { "energy-kcal_100g": 500 })).toBeNull(); // calories don't match macros
    expect(bad({}, { proteins_100g: 120 })).toBeNull(); // out of range
    expect(bad({}, { fat_100g: undefined })).toBeNull(); // missing value
    expect(bad({ code: "abc" })).toBeNull();
    expect(bad({ product_name: " " })).toBeNull();
    expect(verifyExternal(null)).toBeNull();
  });

  it("sizes a line by servings or grams from the per-100 g values", () => {
    const ext = verifyExternal(product)!;
    const ref = "x:00000000-0000-4000-8000-000000000000";
    expect(extFoodItem(ref, ext, 1, null, "Meal 1")).toMatchObject({ f: ref, n: ext.n, sv: 1, k: 138, p: 20 }); // one 200 g serving
    expect(extFoodItem(ref, ext, 50, "g", "Meal 1")).toMatchObject({ sv: 0.3, k: 35, p: 5 });
    expect(extFoodItem(ref, { ...ext, servingG: null }, 2, null, "Meal 1").k).toBe(138); // no serving size: 100 g each
    expect(itemText(extFoodItem(ref, ext, 1, null, "Meal 1"))).toBe("1 serving Amul Protein Blueberry Shake");
  });
});
