/**
 * Characterization tests: the TypeScript port must produce exactly what the
 * original v1 app produced, for thousands of seeded random inputs.
 * If a rule is changed on purpose, update the port AND regenerate the fixture.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { parseBackup } from "@/domain/backup";
import { addD, iso, monday, weekday } from "@/domain/dates";
import { dayPlan } from "@/domain/diet";
import { PLAN, isGymType } from "@/domain/plan";
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from "@/domain/profile";
import { sessionsFromLogs, suggest } from "@/domain/progression";
import { richToHtml } from "@/domain/rich";
import { isOffice, plannedType } from "@/domain/schedule";
import { shoppingList } from "@/domain/shopping";
import { dietTypeOf, targets } from "@/domain/targets";
import { deloadWeeks, gymDone } from "@/domain/training";
import type { DayType, DietType, Profile, Settings } from "@/domain/types";
import { weightStats } from "@/domain/weight";
import { loadV1, plain, rng, type V1 } from "../support/v1";

/* eslint-disable @typescript-eslint/no-explicit-any */
const NOW = new Date(2026, 10, 24, 12, 0, 0); // Tue 24 Nov 2026, local noon
const TODAY = iso(NOW);
let v1: V1;

beforeAll(() => {
  v1 = loadV1(NOW);
});

type R = ReturnType<typeof rng>;
const GOALS = ["recomp", "fatloss", "gain", "football"] as const;
const AFS = [1.2, 1.375, 1.55, 1.725];
const TYPES: DayType[] = ["push", "pull", "legs", "football", "rest"];

function randomProfile(r: R): Profile {
  return {
    ...structuredClone(DEFAULT_PROFILE),
    sex: r.chance(0.8) ? "male" : "female",
    age: r.int(16, 70),
    height: r.int(150, 200),
    weight: r.int(45, 150) + r.pick([0, 0.5]),
    goal: r.pick(GOALS),
    af: r.pick(AFS),
    gymDays: r.pick([3, 4, 5] as const),
    wheyG: r.int(18, 30),
    creatine: r.pick([3, 5]),
    lifts: r.chance(0.5) ? structuredClone(DEFAULT_PROFILE.lifts) : {},
  };
}

function randomSettings(r: R): Settings {
  return {
    ...structuredClone(DEFAULT_SETTINGS),
    calAdj: r.pick([0, 0, -150, 150, -300]),
    friFlip: r.chance(0.5),
    office: r.pick([[2, 4, 3], [1, 5], [], [1, 2, 3, 4, 5]]),
    inc: { bb: r.pick([2.5, 5]), sm: 2.5, db: r.pick([1, 2, 2.5]), mc: r.pick([2.5, 5]), cb: 2.5, bw: r.pick([0, 0, 2.5]) },
    choice: {},
  };
}

/** Random v1-shaped logs for the ~12 weeks before today (values often strings, like form input). */
function randomLogs(r: R, days = 84) {
  const logs: Record<string, any> = {};
  for (let i = 1; i <= days; i++) {
    if (r.chance(0.35)) continue;
    const d = addD(TODAY, -i);
    const type = r.pick(TYPES);
    const L: any = { type, ex: {}, wu: {}, cd: {}, hab: {}, fb: {} };
    if (isGymType(type)) {
      for (const slot of PLAN[type].slots) {
        if (r.chance(0.15)) continue;
        const opt = r.chance(0.75) ? 0 : r.int(0, 2);
        const sets: any[] = [];
        const baseW = r.int(4, 40) * 2.5;
        const n = r.int(0, slot.sets);
        for (let k = 0; k < n; k++) {
          if (r.chance(0.08)) continue; // leave a hole, like a skipped set
          const reps = r.int(slot.lo - 2, slot.hi + 1);
          sets[k] = {
            w: r.chance(0.1) ? "" : r.chance(0.5) ? String(baseW) : baseW,
            r: r.chance(0.05) ? "" : r.chance(0.5) ? String(reps) : reps,
            ...(r.chance(0.7) ? { d: true } : {}),
          };
        }
        L.ex[slot.id] = { n: slot.opts[opt].n, opt, sets, rir: r.pick(["0", "1-2", "1-2", "3+"]) };
      }
    }
    if (type === "football") L.fb = { min: r.pick([0, 45, 60, 90]), int: r.int(1, 5) };
    if (r.chance(0.7)) L.hab = { eggs: r.int(0, 8), whey: r.int(0, 2), creatine: r.chance(0.8), other: String(r.int(0, 120)) };
    logs[d] = L;
  }
  return logs;
}

function randomCheckins(r: R) {
  const n = r.int(0, 8);
  const out: any[] = [];
  let w = r.int(70, 100);
  for (let i = n; i >= 1; i--) {
    if (r.chance(0.15)) continue;
    w += (r.next() - 0.6) * 0.8;
    const wk = monday(addD(TODAY, -7 * i));
    out.push({ wk, date: addD(wk, r.int(0, 3)), weight: Math.round(w * 10) / 10, deload: r.chance(0.1), notes: "" });
  }
  return out;
}

/** Same state in both worlds: v1 global S, and the port's parsed data. */
function makeWorld(seed: number) {
  const r = rng(seed);
  const profile = randomProfile(r);
  const settings = randomSettings(r);
  if (r.chance(0.4)) settings.lastAdj = addD(TODAY, -r.int(0, 30));
  const logs = randomLogs(r);
  const checkins = randomCheckins(r);
  v1.setS(structuredClone({ profile, settings: { ...settings, adjLog: [] }, logs, checkins }));
  const parsed = parseBackup(JSON.stringify({ profile, settings, logs, checkins }));
  if (!parsed.ok) throw new Error(parsed.error);
  return { r, profile, settings, port: parsed.data };
}

describe("v1 parity", () => {
  // Plan structure intentionally tracks the workout-research audit (workout-research.md):
  // Push slots reordered (p3 before p2), g5 (Hip Thrust) removed, Legs reordered
  // (Squat → Seated leg curl → RDL → Leg extension → Calves), triceps #1 =
  // Overhead cable triceps extension (Maeo 2023), leg extension #1 in g3
  // (Zabaleta-Korta 2021), 60 s isolation rest bumped to 75 s (Singer 2024),
  // cable lateral raise why updated for Larsen 2025.
  // v1-reference.html fixture was regenerated to mirror these changes so the
  // remaining parity checks (suggest, plannedType, dayPlan, etc.) still match
  // the v1 logic slot-for-slot.
  it("plan data matches the regenerated v1 fixture", () => {
    expect(plain(v1.PLAN)).toEqual(plain(PLAN));
    expect(plain(v1.DEF_SET)).toMatchObject(plain(DEFAULT_SETTINGS));
  });

  it("targets() matches across 2,000 profiles", () => {
    for (let s = 1; s <= 2000; s++) {
      const { profile, settings } = makeWorld(s);
      expect(targets(profile, settings.calAdj), `seed ${s}`).toEqual(plain(v1.targets()));
    }
  });

  it("plannedType() matches for every day of 2 years, all schedules", () => {
    for (const gymDays of [3, 4, 5] as const) {
      for (const friFlip of [false, true]) {
        v1.setS({ profile: { ...DEFAULT_PROFILE, gymDays }, settings: { ...DEFAULT_SETTINGS, friFlip }, logs: {}, checkins: [] });
        for (let i = 0; i < 730; i++) {
          const d = addD("2025-06-01", i);
          expect(plannedType(d, gymDays, friFlip), d).toBe(v1.plannedType(d));
        }
      }
    }
  });

  it("suggest() matches for every slot and option across 300 random histories", () => {
    let compared = 0;
    for (let s = 1; s <= 300; s++) {
      const { r, profile, settings, port } = makeWorld(10_000 + s);
      const ds = addD(TODAY, -r.int(0, 20));
      for (const k of ["push", "pull", "legs", "football"] as const) {
        PLAN[k].slots.forEach((slot, si) => {
          slot.opts.forEach((opt, oi) => {
            const want = plain(v1.suggest(v1.PLAN[k].slots[si], v1.PLAN[k].slots[si].opts[oi], ds));
            const got = suggest(slot, opt, sessionsFromLogs(port.logs, opt.n, ds), {
              increments: settings.inc,
              baselineLifts: profile.lifts,
            });
            expect({ w: got.w, reps: got.reps, txt: richToHtml(got.txt) }, `seed ${s} ${opt.n}`).toEqual(want);
            compared++;
          });
        });
      }
    }
    expect(compared).toBeGreaterThan(15_000);
  });

  it("dayPlan() matches for every weekday, day type and office flag", () => {
    for (let s = 1; s <= 40; s++) {
      const { profile, settings } = makeWorld(20_000 + s);
      const T = targets(profile, settings.calAdj);
      for (let wd = 0; wd < 7; wd++) {
        for (const type of ["gym", "football", "rest"] as DietType[]) {
          for (const office of [false, true]) {
            const { T: _t, ...want } = plain(v1.dayPlan(wd, type, office));
            expect(dayPlan(wd, type, office, T.k[type], profile.wheyG), `seed ${s} ${wd} ${type} ${office}`).toEqual(want);
          }
        }
      }
    }
  });

  it("weightStats() trend and calorie suggestion match across 1,500 worlds", () => {
    let withSuggestion = 0;
    for (let s = 1; s <= 1500; s++) {
      const { profile, settings, port } = makeWorld(30_000 + s);
      const want = plain(v1.weightStats());
      const got = weightStats(port.checkins, targets(profile, settings.calAdj), settings.lastAdj, TODAY);
      expect(got.slope ?? undefined, `seed ${s}`).toEqual(want.slope ?? undefined);
      expect(got.lastChange, `seed ${s}`).toEqual(want.lastChange);
      expect(got.lastWeeks, `seed ${s}`).toEqual(want.lastWeeks);
      expect(got.sug && { d: got.sug.d, txt: richToHtml(got.sug.txt) }, `seed ${s}`).toEqual(want.sug);
      if (got.sug) withSuggestion++;
    }
    expect(withSuggestion).toBeGreaterThan(100);
  });

  it("deloadWeeks() matches across 1,000 worlds", () => {
    for (let s = 1; s <= 1000; s++) {
      const { port } = makeWorld(40_000 + s);
      const gymDays = new Set(port.logs.filter(gymDone).map((l) => l.date));
      expect(deloadWeeks(port.checkins, gymDays, TODAY), `seed ${s}`).toBe(v1.deloadWeeks());
    }
  });

  it("shoppingList() matches for 100 worlds", () => {
    for (let s = 1; s <= 100; s++) {
      const { profile, settings } = makeWorld(50_000 + s);
      const T = targets(profile, settings.calAdj);
      const mon = monday(TODAY);
      const week = Array.from({ length: 7 }, (_, i) => {
        const d = addD(mon, i);
        const type = dietTypeOf(plannedType(d, profile.gymDays, settings.friFlip));
        return dayPlan(weekday(d), type, isOffice(d, settings.office), T.k[type], profile.wheyG);
      });
      const html = v1.shoppingList();
      const want = [...html.matchAll(/<tr><td>(.*?)<\/td><td class="r">(.*?)<\/td><\/tr>/g)].map((m) => ({ name: m[1], qty: m[2] }));
      expect(shoppingList(week, profile.creatine), `seed ${s}`).toEqual(want);
    }
  });
});
