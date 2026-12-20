/**
 * Behaviour specs for the domain rules, with worked numbers.
 * (Exhaustive equivalence with v1 lives in parity.test.ts.)
 */
import { describe, expect, it } from "vitest";
import { parseBackup, toBackupJson } from "@/domain/backup";
import { addD, isValidIsoDate, monday, todayIn } from "@/domain/dates";
import { dayPlan, qtyText } from "@/domain/diet";
import { frac, num } from "@/domain/num";
import { ALL_SLOTS, PLAN, clashes, optionFor } from "@/domain/plan";
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from "@/domain/profile";
import { e1rm, suggest } from "@/domain/progression";
import { richToText } from "@/domain/rich";
import { friType, plannedType } from "@/domain/schedule";
import { targets } from "@/domain/targets";
import { deloadWeeks, protTotal } from "@/domain/training";
import type { CheckIn, Session } from "@/domain/types";
import { regress, weightStats } from "@/domain/weight";

const ctx = { increments: DEFAULT_SETTINGS.inc, baselineLifts: DEFAULT_PROFILE.lifts };
const pressSlot = ALL_SLOTS.p1; // 3 × 6–10
const incline = pressSlot.opts[0]; // dumbbell, 2.5 kg jumps
const sess = (d: string, sets: [number, number][], rir: Session["rir"] = "1-2"): Session => ({
  d,
  sets: sets.map(([w, r]) => ({ w, r })),
  rir,
  sid: "p1",
});

describe("targets (sample profile: 26 y, 173 cm, 90 kg, recomp, activity 1.55)", () => {
  const T = targets(DEFAULT_PROFILE);

  it("uses Mifflin-St Jeor and the activity factor", () => {
    expect(T.bmr).toBe(1856.25);
    expect(Math.round(T.tdee)).toBe(2877);
  });

  it("applies −15% for recomposition when BMI ≥ 27, with day-type offsets", () => {
    expect(T.bmi).toBeGreaterThan(27);
    expect(T.k).toEqual({ gym: 2450, football: 2650, rest: 2200 });
  });

  it("sets protein 1.8 g/kg (capped), fat 0.8 g/kg, carbs from the remainder", () => {
    expect(T.P).toBe(160);
    expect(T.F).toBe(70);
    expect(T.C).toEqual({ gym: 295, football: 345, rest: 230 });
  });

  it("never drops below the safe floor, even with a big manual cut", () => {
    const cut = targets(DEFAULT_PROFILE, -2000);
    expect(cut.floor).toBe(1900);
    expect(cut.k.rest).toBe(1900);
  });

  it("scales water by body weight and day type", () => {
    expect(T.water).toEqual({ gym: 3.7, football: 4, rest: 3.2 });
  });
});

describe("double progression", () => {
  it("starts 10% under the interview baseline after a break", () => {
    const s = suggest(pressSlot, incline, [], ctx);
    expect(s.kind).toBe("baseline");
    expect(s.w).toBe(22.5); // 25 × 0.9 rounded to 2.5
    expect(s.reps).toEqual([8, 8, 8]);
  });

  it("adds the smallest jump once every set hits the top of the range", () => {
    const s = suggest(pressSlot, incline, [sess("2026-11-17", [[22.5, 10], [22.5, 10], [22.5, 10]])], ctx);
    expect(s.kind).toBe("add");
    expect(s.w).toBe(25);
    expect(s.reps).toEqual([6, 6, 6]);
  });

  it("does not add weight if the last set was taken to failure", () => {
    const s = suggest(pressSlot, incline, [sess("2026-11-17", [[22.5, 10], [22.5, 10], [22.5, 10]], "0")], ctx);
    expect(s.kind).toBe("beat");
  });

  it("drops ~10% after two sessions below the range", () => {
    const h = [sess("2026-11-10", [[30, 5], [30, 5], [30, 4]]), sess("2026-11-17", [[30, 5], [30, 4], [30, 4]])];
    const s = suggest(pressSlot, incline, h, ctx);
    expect(s.kind).toBe("drop");
    expect(s.w).toBe(27.5);
  });

  it("otherwise asks for one more rep per set, capped at the top", () => {
    const s = suggest(pressSlot, incline, [sess("2026-11-17", [[25, 8], [25, 7], [25, 10]])], ctx);
    expect(s.kind).toBe("beat");
    expect(s.reps).toEqual([9, 8, 10]);
    expect(richToText(s.txt)).toBe("Same 25 kg, beat last time: aim 9 · 8 · 10.");
  });

  it("asks bodyweight moves to be made harder instead of adding plates", () => {
    const pullup = ALL_SLOTS.l1.opts[1];
    const s = suggest(ALL_SLOTS.l1, pullup, [sess("2026-11-17", [[0, 10], [0, 10], [0, 10]])], ctx);
    expect(s.kind).toBe("harder");
  });

  it("estimates 1RM with Epley", () => {
    expect(e1rm(100, 5)).toBeCloseTo(116.67, 2);
    expect(e1rm(null, 5)).toBe(0);
  });
});

describe("schedule", () => {
  it("puts legs on Wednesday and football at the weekend", () => {
    expect(plannedType("2026-11-25", 4, false)).toBe("legs"); // Wed
    expect(plannedType("2026-11-28", 4, false)).toBe("football"); // Sat
    expect(plannedType("2026-11-26", 4, false)).toBe("rest"); // Thu
  });

  it("alternates Friday push/pull week to week, and the flip swaps it", () => {
    const a = friType("2026-11-27", false);
    expect(friType("2026-12-04", false)).not.toBe(a);
    expect(friType("2026-11-27", true)).not.toBe(a);
  });
});

describe("plan helpers", () => {
  it("falls back to option #1 for an unknown choice", () => {
    expect(optionFor(pressSlot, 7, undefined).i).toBe(0);
    expect(optionFor(pressSlot, undefined, 2).o.n).toBe("Barbell bench press");
  });

  it("flags only the injuries the user reported", () => {
    const ohp = PLAN.push.slots[1].opts[2];
    expect(clashes(ohp, { apt: true })).toEqual(["apt"]);
    expect(clashes(ohp, {})).toEqual([]);
  });
});

describe("diet", () => {
  it("lands each planned day within ±5% of its calorie target", () => {
    const T = targets(DEFAULT_PROFILE);
    for (let wd = 0; wd < 7; wd++) {
      for (const type of ["gym", "football", "rest"] as const) {
        for (const office of [false, true]) {
          const p = dayPlan(wd, type, office, T.k[type], 24);
          expect(Math.abs(p.tot.k - T.k[type]) / T.k[type], `${wd} ${type} ${office}`).toBeLessThan(0.05);
        }
      }
    }
  });

  it("formats quantities for humans", () => {
    expect(qtyText("roti", 1.5)).toBe("1½ roti (30 g atta each)");
    expect(qtyText("egg", 1)).toBe("1 whole egg");
    expect(qtyText("rice", 175)).toBe("175 g rice, cooked");
    expect(frac(0.5)).toBe("½");
  });

  it("counts protein from eggs, whey and other food", () => {
    expect(protTotal({ eggs: 6, whey: 1, other: 50 }, 24)).toBe(110);
  });
});

describe("weight trend", () => {
  const T = targets(DEFAULT_PROFILE); // target −0.6 to −0.3 kg/wk
  const ci = (wk: string, weight: number): CheckIn => ({ wk, date: wk, weight, waist: null, sleep: null, energy: null, notes: "", deload: false });

  it("computes a least-squares slope", () => {
    expect(regress([{ x: 0, y: 90 }, { x: 1, y: 89.5 }, { x: 2, y: 89 }])).toBeCloseTo(-0.5);
    expect(regress([{ x: 1, y: 1 }])).toBeNull();
  });

  it("waits for 3 check-ins over 2+ weeks before suggesting anything", () => {
    expect(weightStats([ci("2026-11-09", 90), ci("2026-11-16", 89.6)], T, null, "2026-11-24").sug).toBeUndefined();
  });

  it("suggests −150 kcal when weight is stalling", () => {
    const s = weightStats([ci("2026-11-02", 90), ci("2026-11-09", 90), ci("2026-11-16", 90.1)], T, null, "2026-11-24");
    expect(s.sug?.d).toBe(-150);
  });

  it("suggests +150 kcal when losing too fast", () => {
    const s = weightStats([ci("2026-11-02", 92), ci("2026-11-09", 91), ci("2026-11-16", 90)], T, null, "2026-11-24");
    expect(s.sug?.d).toBe(150);
  });

  it("holds off for 14 days after a change", () => {
    const s = weightStats([ci("2026-11-02", 90), ci("2026-11-09", 90), ci("2026-11-16", 90.1)], T, "2026-11-20", "2026-11-24");
    expect(s.sug?.d).toBe(0);
    expect(richToText(s.sug!.txt)).toContain("4 Dec");
  });
});

describe("deload counter", () => {
  it("counts consecutive weeks with 3+ gym sessions, reset by a deload week", () => {
    const today = "2026-11-24";
    const cur = monday(today);
    const days = new Set<string>();
    for (let w = 1; w <= 4; w++) for (const i of [0, 1, 2]) days.add(addD(cur, -7 * w + i));
    expect(deloadWeeks([], days, today)).toBe(4);
    expect(deloadWeeks([{ wk: addD(cur, -14), deload: true }], days, today)).toBe(1);
  });
});

describe("dates and numbers", () => {
  it("parses comma decimals from form input", () => {
    expect(num("72,5")).toBe(72.5);
    expect(num("")).toBeNull();
    expect(num("abc")).toBeNull();
  });

  it("validates real calendar dates", () => {
    expect(isValidIsoDate("2026-02-28")).toBe(true);
    expect(isValidIsoDate("2026-02-31")).toBe(false);
    expect(isValidIsoDate("26-2-1")).toBe(false);
  });

  it("knows 'today' in the user's time zone", () => {
    const utcLate = new Date("2026-11-24T20:00:00Z"); // 01:30 next day in India
    expect(todayIn("Asia/Kolkata", utcLate)).toBe("2026-11-25");
    expect(todayIn("America/New_York", utcLate)).toBe("2026-11-24");
  });
});

describe("backup import (untrusted input)", () => {
  it("rejects non-JSON and foreign JSON", () => {
    expect(parseBackup("not json")).toEqual({ ok: false, error: "that is not valid JSON." });
    expect(parseBackup('{"hello":1}').ok).toBe(false);
  });

  it("clamps out-of-range numbers, drops unknown slots and bad dates", () => {
    const r = parseBackup(
      JSON.stringify({
        profile: { age: 999, weight: "88,5", sex: "robot", goal: "gain" },
        logs: {
          "2026-11-20": { type: "push", ex: { p1: { n: "Incline dumbbell press (30°)", opt: 0, sets: [{ w: "25", r: "8", d: true }] }, zz9: {} } },
          "not-a-date": { type: "push" },
        },
        checkins: [{ wk: "2026-11-18", weight: 88 }, { wk: "2026-11-18", weight: 87 }, { wk: "bad", weight: 80 }],
      }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.profile).toMatchObject({ age: 90, weight: 88.5, sex: "male", goal: "gain" });
    expect(r.data.logs).toHaveLength(1);
    expect(Object.keys(r.data.logs[0].ex)).toEqual(["p1"]);
    expect(r.data.logs[0].ex.p1.sets[0]).toEqual({ w: 25, r: 8, d: true });
    expect(r.data.checkins).toEqual([expect.objectContaining({ wk: "2026-11-16", weight: 88 })]); // snapped to Monday, de-duplicated
  });

  it("round-trips through the v1 export format", () => {
    const first = parseBackup(
      JSON.stringify({
        profile: DEFAULT_PROFILE,
        settings: { ...DEFAULT_SETTINGS, calAdj: -150, adjLog: [{ date: "2026-11-01", d: -150 }] },
        logs: { "2026-11-20": { type: "legs", ex: { g1: { n: "Smith machine squat", opt: 1, sets: [{ w: 60, r: 8, d: true }, { w: 60, r: 7 }], rir: "0" } }, wu: { 0: true }, hab: { eggs: 6, creatine: true } } },
        checkins: [{ wk: "2026-11-16", date: "2026-11-17", weight: 89.4, energy: 4, notes: "good week" }],
      }),
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const again = parseBackup(toBackupJson(first.data));
    expect(again).toEqual(first);
    expect(JSON.parse(toBackupJson(first.data))).toMatchObject({ app: "ppl-fit", v: 1 });
  });
});
