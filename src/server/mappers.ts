import "server-only";
import type { checkIns, profiles, settings } from "@/db/schema";
import { DEFAULT_SETTINGS } from "@/domain/profile";
import type { CheckIn, Profile, Settings } from "@/domain/types";

/** Translate between database rows and domain objects (one place, both directions). */

type ProfileRow = typeof profiles.$inferSelect;
type SettingsRow = typeof settings.$inferSelect;
type CheckInRow = typeof checkIns.$inferSelect;

export function profileFromRow(r: ProfileRow, name: string): Profile {
  return {
    name,
    age: r.age,
    sex: r.sex,
    height: r.heightCm,
    weight: r.weightKg,
    waist: r.waistIn,
    goal: r.goal,
    exp: r.experience,
    gymDays: Math.min(5, Math.max(3, r.gymDays)) as 3 | 4 | 5,
    session: r.sessionLength,
    footballPerWeek: r.footballPerWeek,
    footballLen: r.footballMinutes,
    af: r.activityFactor,
    steps: r.steps,
    sleep: r.sleepHours,
    eggs: r.eggsPerDay,
    wheyG: r.wheyProteinPerScoop,
    scoops: r.scoopsPerDay,
    creatine: r.creatineG,
    inj: r.injuries,
    injNote: r.injuryNote,
    medical: r.medical,
    avoid: r.avoidFoods,
    lifts: r.baselineLifts,
  };
}

export function profileToRow(p: Profile): Omit<ProfileRow, "userId" | "startedOn" | "updatedAt"> {
  return {
    age: p.age,
    sex: p.sex,
    heightCm: p.height,
    weightKg: p.weight,
    waistIn: p.waist,
    goal: p.goal,
    experience: p.exp,
    gymDays: p.gymDays,
    sessionLength: p.session,
    footballPerWeek: p.footballPerWeek,
    footballMinutes: p.footballLen,
    activityFactor: p.af,
    steps: p.steps,
    sleepHours: p.sleep,
    eggsPerDay: p.eggs,
    wheyProteinPerScoop: p.wheyG,
    scoopsPerDay: p.scoops,
    creatineG: p.creatine,
    injuries: p.inj,
    injuryNote: p.injNote,
    medical: p.medical,
    avoidFoods: p.avoid,
    baselineLifts: p.lifts,
  };
}

export function settingsFromRow(r: SettingsRow | undefined): Settings {
  if (!r) return structuredClone(DEFAULT_SETTINGS);
  return {
    choice: r.exerciseChoice,
    calAdj: r.calorieAdjustment,
    lastAdj: r.lastAdjustmentOn,
    office: r.officeDays,
    friFlip: r.fridayFlip,
    inc: { ...DEFAULT_SETTINGS.inc, ...r.increments },
  };
}

export function settingsToRow(s: Settings): Omit<SettingsRow, "userId" | "updatedAt"> {
  return {
    exerciseChoice: s.choice,
    calorieAdjustment: s.calAdj,
    lastAdjustmentOn: s.lastAdj,
    officeDays: s.office,
    fridayFlip: s.friFlip,
    increments: s.inc,
  };
}

export const checkInFromRow = (r: CheckInRow): CheckIn => ({
  wk: r.weekStart,
  date: r.recordedOn,
  weight: r.weightKg,
  waist: r.waistIn,
  sleep: r.sleepH,
  energy: r.energy,
  notes: r.notes,
  deload: r.deload,
});
