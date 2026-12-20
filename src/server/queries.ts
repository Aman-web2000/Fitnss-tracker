import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { db } from "@/db";
import { activityEntries, checkIns, dayLogs, diaryEntries, exerciseEntries, externalFoods, foodAliases, foodEntries, guideVideos, setEntries } from "@/db/schema";
import type { ActItem, ExtFood, FoodItem, Unit } from "@/domain/nutrition";
import type { CheckIn, DayLog, ExerciseEntry, Session } from "@/domain/types";
import { checkInFromRow } from "./mappers";

/*
 * Read models. Every query takes the userId from the DAL; nothing here
 * reads the session or trusts a client-supplied id.
 */

/** Day logs (with exercises and sets) between two dates, inclusive. */
export async function getLogs(userId: string, from: string, to: string): Promise<DayLog[]> {
  const days = await db
    .select()
    .from(dayLogs)
    .where(and(eq(dayLogs.userId, userId), gte(dayLogs.date, from), lte(dayLogs.date, to)))
    .orderBy(asc(dayLogs.date));
  return hydrate(days);
}

export async function getAllLogs(userId: string): Promise<DayLog[]> {
  const days = await db.select().from(dayLogs).where(eq(dayLogs.userId, userId)).orderBy(asc(dayLogs.date));
  return hydrate(days);
}

export async function getDayLog(userId: string, date: string): Promise<DayLog | null> {
  const [log] = await getLogs(userId, date, date);
  return log ?? null;
}

async function hydrate(days: (typeof dayLogs.$inferSelect)[]): Promise<DayLog[]> {
  if (!days.length) return [];
  const ids = days.map((d) => d.id);
  const [rows, foods, acts] = await Promise.all([
    db
      .select({ e: exerciseEntries, s: setEntries })
      .from(exerciseEntries)
      .leftJoin(setEntries, eq(setEntries.exerciseEntryId, exerciseEntries.id))
      .where(inArray(exerciseEntries.dayLogId, ids))
      .orderBy(asc(exerciseEntries.slotId), asc(setEntries.setIndex)),
    db.select().from(foodEntries).where(inArray(foodEntries.dayLogId, ids)).orderBy(asc(foodEntries.createdAt)),
    db.select().from(activityEntries).where(inArray(activityEntries.dayLogId, ids)).orderBy(asc(activityEntries.createdAt)),
  ]);
  const foodByDay = Map.groupBy(foods, (r) => r.dayLogId);
  const actByDay = Map.groupBy(acts, (r) => r.dayLogId);

  const exByDay = new Map<string, Record<string, ExerciseEntry>>();
  for (const { e, s } of rows) {
    const ex = exByDay.get(e.dayLogId) ?? {};
    exByDay.set(e.dayLogId, ex);
    const entry = (ex[e.slotId] ??= { n: e.exerciseName, opt: e.optionIndex, sets: [], rir: e.rir });
    if (s) entry.sets[s.setIndex] = { w: s.weightKg, r: s.reps, d: s.done };
  }
  return days.map((d) => {
    const ex = exByDay.get(d.id) ?? {};
    // Fill gaps so `sets` is a dense array with nulls, never sparse.
    for (const e of Object.values(ex)) e.sets = Array.from(e.sets, (s) => s ?? null);
    return {
      date: d.date,
      type: d.type,
      ex,
      hab: {
        eggs: d.eggs,
        whey: d.wheyScoops,
        creatine: d.creatine,
        water: d.waterL,
        sleep: d.sleepH,
        kcal: d.kcal,
        energy: d.energy,
        other: d.proteinOtherG,
        steps: d.steps,
      },
      fb: { min: d.footballMinutes, int: d.footballIntensity },
      checks: d.checklists,
      food: (foodByDay.get(d.id) ?? []).map(
        (r): FoodItem => ({ id: r.id, f: r.foodId, ...(r.name ? { n: r.name } : {}), q: r.qty, u: r.unit as Unit | null, ml: r.mealLabel, sv: r.servings, p: r.proteinG, c: r.carbsG, fat: r.fatG, fb: r.fibreG, k: r.kcal }),
      ),
      act: (actByDay.get(d.id) ?? []).map((r): ActItem => ({ id: r.id, a: r.activityId, min: r.minutes, reps: r.reps })),
    };
  });
}

/**
 * Every past session of the given exercises before a date, oldest first,
 * in one round trip. Sets without reps are excluded, matching the domain rule.
 */
export async function getSessions(userId: string, names: string[], before?: string): Promise<Map<string, Session[]>> {
  const out = new Map<string, Session[]>(names.map((n) => [n, []]));
  if (!names.length) return out;
  const rows = await db
    .select({
      date: dayLogs.date,
      entryId: exerciseEntries.id,
      slotId: exerciseEntries.slotId,
      name: exerciseEntries.exerciseName,
      rir: exerciseEntries.rir,
      w: setEntries.weightKg,
      r: setEntries.reps,
    })
    .from(setEntries)
    .innerJoin(exerciseEntries, eq(exerciseEntries.id, setEntries.exerciseEntryId))
    .innerJoin(dayLogs, eq(dayLogs.id, exerciseEntries.dayLogId))
    .where(
      and(
        eq(dayLogs.userId, userId),
        inArray(exerciseEntries.exerciseName, names),
        before ? lt(dayLogs.date, before) : undefined,
        sql`${setEntries.reps} is not null and ${setEntries.reps} <> 0`,
      ),
    )
    .orderBy(asc(dayLogs.date), asc(exerciseEntries.slotId), asc(setEntries.setIndex));

  let current: { id: string; s: Session } | null = null;
  for (const row of rows) {
    if (!current || current.id !== row.entryId) {
      current = { id: row.entryId, s: { d: row.date, sets: [], rir: row.rir, sid: row.slotId } };
      out.get(row.name)!.push(current.s);
    }
    current.s.sets.push({ w: row.w, r: row.r! });
  }
  return out;
}

/** Distinct exercise names with at least one logged set, oldest first. */
export async function getLoggedExerciseNames(userId: string): Promise<string[]> {
  const rows = await db
    .select({ name: exerciseEntries.exerciseName, first: sql<string>`min(${dayLogs.date})` })
    .from(exerciseEntries)
    .innerJoin(dayLogs, eq(dayLogs.id, exerciseEntries.dayLogId))
    .innerJoin(setEntries, eq(setEntries.exerciseEntryId, exerciseEntries.id))
    .where(and(eq(dayLogs.userId, userId), sql`${setEntries.reps} is not null and ${setEntries.reps} <> 0`))
    .groupBy(exerciseEntries.exerciseName)
    .orderBy(sql`min(${dayLogs.date})`, exerciseEntries.exerciseName);
  return rows.map((r) => r.name);
}

/** Dates (inclusive range) that count as a gym session: gym day type with at least one set with reps. */
export async function getGymDoneDates(userId: string, from: string, to: string): Promise<Set<string>> {
  const rows = await db
    .selectDistinct({ date: dayLogs.date })
    .from(dayLogs)
    .innerJoin(exerciseEntries, eq(exerciseEntries.dayLogId, dayLogs.id))
    .innerJoin(setEntries, eq(setEntries.exerciseEntryId, exerciseEntries.id))
    .where(
      and(
        eq(dayLogs.userId, userId),
        gte(dayLogs.date, from),
        lte(dayLogs.date, to),
        inArray(dayLogs.type, ["push", "pull", "legs"]),
        sql`${setEntries.reps} is not null and ${setEntries.reps} <> 0`,
      ),
    );
  return new Set(rows.map((r) => r.date));
}

/** Light per-day summary (type, football minutes, protein inputs) for calendars and averages. */
export async function getDaySummaries(userId: string, from: string, to: string) {
  return db
    .select({
      date: dayLogs.date,
      type: dayLogs.type,
      fbMin: dayLogs.footballMinutes,
      eggs: dayLogs.eggs,
      whey: dayLogs.wheyScoops,
      other: dayLogs.proteinOtherG,
      sleep: dayLogs.sleepH,
    })
    .from(dayLogs)
    .where(and(eq(dayLogs.userId, userId), gte(dayLogs.date, from), lte(dayLogs.date, to)))
    .orderBy(asc(dayLogs.date));
}

export async function getCheckIns(userId: string): Promise<CheckIn[]> {
  const rows = await db.select().from(checkIns).where(eq(checkIns.userId, userId)).orderBy(desc(checkIns.weekStart));
  return rows.map(checkInFromRow);
}

/** Every diary message, oldest first (training data and backups). */
export async function getDiary(userId: string) {
  return db
    .select({ date: diaryEntries.date, text: diaryEntries.text, parsed: diaryEntries.parsed, saved: diaryEntries.saved, v: diaryEntries.parserVersion, at: diaryEntries.createdAt })
    .from(diaryEntries)
    .where(eq(diaryEntries.userId, userId))
    .orderBy(asc(diaryEntries.createdAt));
}

// ---------- food recognition ----------

export const extFromRow = (r: typeof externalFoods.$inferSelect): ExtFood => ({
  n: r.name,
  brand: r.brand,
  servingG: r.servingG,
  k: r.kcal100,
  p: r.protein100,
  c: r.carbs100,
  f: r.fat100,
  fb: r.fibre100,
});

/** Verified outside foods by ref (`x:<id>`); refs that are not well-formed or not found are left out. */
export async function getExternalFoods(refs: string[]): Promise<Map<string, ExtFood>> {
  const ids = [...new Set(refs.filter((r) => /^x:[0-9a-f-]{36}$/.test(r)).map((r) => r.slice(2)))];
  if (!ids.length) return new Map();
  const rows = await db.select().from(externalFoods).where(inArray(externalFoods.id, ids));
  return new Map(rows.map((r) => [`x:${r.id}`, extFromRow(r)]));
}

/** The user's learned phrase → food links, most used first. */
export async function getFoodAliases(userId: string) {
  return db
    .select({ phrase: foodAliases.phrase, f: foodAliases.foodRef })
    .from(foodAliases)
    .where(eq(foodAliases.userId, userId))
    .orderBy(desc(foodAliases.uses), desc(foodAliases.lastUsed))
    .limit(500);
}

/** Foods the user logs most since a date, for the food picker. */
export async function getFrequentFoods(userId: string, since: string): Promise<string[]> {
  const rows = await db
    .select({ f: foodEntries.foodId, n: sql<number>`count(*)` })
    .from(foodEntries)
    .innerJoin(dayLogs, eq(foodEntries.dayLogId, dayLogs.id))
    .where(and(eq(dayLogs.userId, userId), gte(dayLogs.date, since)))
    .groupBy(foodEntries.foodId)
    .orderBy(desc(sql`count(*)`))
    .limit(20);
  return rows.map((r) => r.f);
}

/** Cached video pick for a guide (not per-user data). */
export async function getGuideVideo(query: string) {
  const [row] = await db.select().from(guideVideos).where(eq(guideVideos.query, query));
  return row ?? null;
}
