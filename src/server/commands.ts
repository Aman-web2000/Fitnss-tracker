import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { db, type Db } from "@/db";
import {
  activityEntries,
  calorieAdjustments,
  checkIns,
  dayLogs,
  diaryEntries,
  exerciseEntries,
  externalFoods,
  foodAliases,
  foodEntries,
  guideVideos,
  profiles,
  setEntries,
  settings,
  users,
} from "@/db/schema";
import type { BackupData } from "@/domain/backup";
import { PARSER_VERSION, leanParse, type ParsedDiary } from "@/domain/diary";
import type { ActItem, ExtFood, FoodItem } from "@/domain/nutrition";
import type { ChecklistGroup, CheckIn, DayType, Habits, Profile, Rir, Settings } from "@/domain/types";
import { profileToRow, settingsToRow } from "./mappers";

/*
 * Write model. Plain async functions that take an explicit userId, so they
 * are easy to integration-test against a real database. Authorization and
 * input validation happen one layer up, in the Server Actions.
 */

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Executor = Db | Tx;

// ---------- users ----------

export async function createUser(email: string, name: string, passwordHash: string, timezone: string) {
  const [u] = await db
    .insert(users)
    .values({ email: email.trim().toLowerCase(), name: name.trim(), passwordHash, timezone })
    .onConflictDoNothing()
    .returning({ id: users.id });
  return u ?? null; // null → email already registered
}

export async function findUserByEmail(email: string) {
  const [u] = await db
    .select({ id: users.id, passwordHash: users.passwordHash })
    .from(users)
    .where(sql`lower(${users.email}) = ${email.trim().toLowerCase()}`);
  return u ?? null;
}

// ---------- profile & settings ----------

export async function saveProfile(userId: string, p: Profile, startedOn: string, x: Executor = db) {
  const row = profileToRow(p);
  await x
    .insert(profiles)
    .values({ userId, startedOn, ...row })
    .onConflictDoUpdate({ target: profiles.userId, set: row });
  await x.insert(settings).values({ userId }).onConflictDoNothing();
  if (p.name.trim()) await x.update(users).set({ name: p.name.trim() }).where(eq(users.id, userId));
}

export async function updateSettings(userId: string, patch: Partial<Settings>) {
  const full = settingsToRow({
    choice: {},
    calAdj: 0,
    lastAdj: null,
    office: [],
    friFlip: false,
    inc: { bb: 2.5, sm: 2.5, db: 2.5, mc: 5, cb: 2.5, bw: 0 },
    ...patch,
  });
  // Only write the columns that were patched.
  const map: Record<keyof Settings, keyof typeof full> = {
    choice: "exerciseChoice",
    calAdj: "calorieAdjustment",
    lastAdj: "lastAdjustmentOn",
    office: "officeDays",
    friFlip: "fridayFlip",
    inc: "increments",
  };
  const set = Object.fromEntries(Object.keys(patch).map((k) => [map[k as keyof Settings], full[map[k as keyof Settings]]]));
  await db.insert(settings).values({ userId, ...set }).onConflictDoUpdate({ target: settings.userId, set });
}

/** Set one slot's default exercise without overwriting other choices (jsonb merge). */
export async function setExerciseChoice(userId: string, slotId: string, optionIndex: number) {
  await db
    .insert(settings)
    .values({ userId, exerciseChoice: { [slotId]: optionIndex } })
    .onConflictDoUpdate({
      target: settings.userId,
      set: { exerciseChoice: sql`${settings.exerciseChoice} || ${JSON.stringify({ [slotId]: optionIndex })}::jsonb` },
    });
}

/** Apply a calorie change and record it, atomically. */
export async function applyCalorieAdjustment(userId: string, deltaKcal: number, today: string) {
  await db.transaction(async (tx) => {
    await tx
      .insert(settings)
      .values({ userId, calorieAdjustment: deltaKcal, lastAdjustmentOn: today })
      .onConflictDoUpdate({
        target: settings.userId,
        set: { calorieAdjustment: sql`${settings.calorieAdjustment} + ${deltaKcal}`, lastAdjustmentOn: today },
      });
    await tx.insert(calorieAdjustments).values({ userId, appliedOn: today, deltaKcal });
  });
}

// ---------- day logs ----------

/** Get or create the day's log row in one statement; returns its id. */
export async function ensureDayLog(userId: string, date: string, defaultType: DayType, x: Executor = db): Promise<string> {
  const [row] = await x
    .insert(dayLogs)
    .values({ userId, date, type: defaultType })
    .onConflictDoUpdate({ target: [dayLogs.userId, dayLogs.date], set: { updatedAt: sql`now()` } })
    .returning({ id: dayLogs.id });
  return row.id;
}

export async function setDayType(userId: string, date: string, type: DayType) {
  await db
    .insert(dayLogs)
    .values({ userId, date, type })
    .onConflictDoUpdate({ target: [dayLogs.userId, dayLogs.date], set: { type } });
}

const HABIT_COLUMNS = {
  eggs: "eggs",
  whey: "wheyScoops",
  creatine: "creatine",
  water: "waterL",
  sleep: "sleepH",
  kcal: "kcal",
  energy: "energy",
  other: "proteinOtherG",
  steps: "steps",
} as const satisfies Record<keyof Habits, keyof typeof dayLogs.$inferInsert>;

export async function patchHabits(userId: string, date: string, defaultType: DayType, patch: Habits) {
  const set: Partial<typeof dayLogs.$inferInsert> = {};
  for (const [k, v] of Object.entries(patch) as [keyof Habits, Habits[keyof Habits]][]) {
    if (v === undefined) continue;
    (set as Record<string, unknown>)[HABIT_COLUMNS[k]] = k === "creatine" ? !!v : v;
  }
  if (!Object.keys(set).length) return;
  await db
    .insert(dayLogs)
    .values({ userId, date, type: defaultType, ...set })
    .onConflictDoUpdate({ target: [dayLogs.userId, dayLogs.date], set });
}

export async function setFootball(userId: string, date: string, defaultType: DayType, fb: { min?: number | null; int?: number | null }) {
  const set: Partial<typeof dayLogs.$inferInsert> = {};
  if (fb.min !== undefined) set.footballMinutes = fb.min;
  if (fb.int !== undefined) set.footballIntensity = fb.int;
  await db
    .insert(dayLogs)
    .values({ userId, date, type: defaultType, ...set })
    .onConflictDoUpdate({ target: [dayLogs.userId, dayLogs.date], set });
}

/** Tick or untick one checklist item, without a read-modify-write race. */
export async function setChecklistItem(
  userId: string,
  date: string,
  defaultType: DayType,
  group: ChecklistGroup,
  index: number,
  on: boolean,
) {
  const id = await ensureDayLog(userId, date, defaultType);
  const path = `{${group},${index}}`;
  await db
    .update(dayLogs)
    .set({
      checklists: on
        ? sql`jsonb_set(jsonb_set(${dayLogs.checklists}, ${`{${group}}`}::text[], coalesce(${dayLogs.checklists} -> ${group}, '{}'::jsonb)), ${path}::text[], 'true'::jsonb)`
        : sql`${dayLogs.checklists} #- ${path}::text[]`,
    })
    .where(eq(dayLogs.id, id));
}

// ---------- exercises & sets ----------

interface ExerciseRef {
  slotId: string;
  name: string;
  optionIndex: number;
}

/**
 * Make sure the slot's entry is for this exercise. If it was logged under a
 * different exercise, start fresh (same rule as v1: sets belong to one exercise).
 */
async function ensureExercise(x: Executor, dayLogId: string, ref: ExerciseRef): Promise<string> {
  const [row] = await x
    .insert(exerciseEntries)
    .values({ dayLogId, slotId: ref.slotId, exerciseName: ref.name, optionIndex: ref.optionIndex })
    .onConflictDoUpdate({
      target: [exerciseEntries.dayLogId, exerciseEntries.slotId],
      set: { optionIndex: ref.optionIndex },
    })
    .returning({ id: exerciseEntries.id, name: exerciseEntries.exerciseName });
  if (row.name !== ref.name) {
    await x.delete(setEntries).where(eq(setEntries.exerciseEntryId, row.id));
    await x.update(exerciseEntries).set({ exerciseName: ref.name, rir: "1-2" }).where(eq(exerciseEntries.id, row.id));
  }
  return row.id;
}

/**
 * Swap the exercise for a slot on one day. Logged sets are kept and
 * relabelled (you changed your mind mid-session); an empty entry is replaced.
 */
export async function swapExercise(userId: string, date: string, defaultType: DayType, ref: ExerciseRef) {
  await db.transaction(async (tx) => {
    const dayLogId = await ensureDayLog(userId, date, defaultType, tx);
    const [existing] = await tx
      .select({ id: exerciseEntries.id })
      .from(exerciseEntries)
      .where(and(eq(exerciseEntries.dayLogId, dayLogId), eq(exerciseEntries.slotId, ref.slotId)));
    if (existing) {
      await tx
        .update(exerciseEntries)
        .set({ exerciseName: ref.name, optionIndex: ref.optionIndex })
        .where(eq(exerciseEntries.id, existing.id));
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(setEntries)
        .where(and(eq(setEntries.exerciseEntryId, existing.id), sql`${setEntries.reps} is not null and ${setEntries.reps} <> 0`));
      if (!n) await tx.delete(setEntries).where(eq(setEntries.exerciseEntryId, existing.id));
    } else {
      await ensureExercise(tx, dayLogId, ref);
    }
  });
}

export async function saveSet(
  userId: string,
  date: string,
  defaultType: DayType,
  ref: ExerciseRef,
  setIndex: number,
  value: { w: number | null; r: number | null; d: boolean },
) {
  await db.transaction(async (tx) => {
    const dayLogId = await ensureDayLog(userId, date, defaultType, tx);
    const entryId = await ensureExercise(tx, dayLogId, ref);
    await tx
      .insert(setEntries)
      .values({ exerciseEntryId: entryId, setIndex, weightKg: value.w, reps: value.r, done: value.d })
      .onConflictDoUpdate({
        target: [setEntries.exerciseEntryId, setEntries.setIndex],
        set: { weightKg: value.w, reps: value.r, done: value.d },
      });
  });
}

export async function setRir(userId: string, date: string, defaultType: DayType, ref: ExerciseRef, rir: Rir) {
  await db.transaction(async (tx) => {
    const dayLogId = await ensureDayLog(userId, date, defaultType, tx);
    const entryId = await ensureExercise(tx, dayLogId, ref);
    await tx.update(exerciseEntries).set({ rir }).where(eq(exerciseEntries.id, entryId));
  });
}

// ---------- diary ----------

// Rows saved together share now(); spread createdAt by 1 ms so they read back in order.
const foodRows = (dayLogId: string, foods: FoodItem[], t0 = Date.now()) =>
  foods.map((x, i) => ({
    dayLogId,
    foodId: x.f,
    name: x.n ?? null,
    qty: x.q,
    unit: x.u,
    mealLabel: x.ml,
    servings: x.sv,
    proteinG: x.p,
    carbsG: x.c,
    fatG: x.fat,
    fibreG: x.fb,
    kcal: x.k,
    createdAt: new Date(t0 + i),
  }));
const actRows = (dayLogId: string, acts: ActItem[], t0 = Date.now()) =>
  acts.map((x, i) => ({ dayLogId, activityId: x.a, minutes: x.min, reps: x.reps, createdAt: new Date(t0 + i) }));

/**
 * Add a diary message's food and activities to the day, learn the user's
 * corrections (`links`: phrase → food), and keep a lean copy of the message
 * for training data: what was read and what was saved, nothing derivable.
 */
export async function saveDiary(
  userId: string,
  date: string,
  defaultType: DayType,
  d: { text: string; parsed: ParsedDiary; foods: FoodItem[]; acts: ActItem[]; steps: number | null; links?: { phrase: string; f: string }[] },
) {
  const links = d.links ?? [];
  await db.transaction(async (tx) => {
    const dayLogId = await ensureDayLog(userId, date, defaultType, tx);
    // Start after the day's latest line, so a quick second message can't interleave with the first.
    const [last] = await tx
      .select({ at: sql<string | null>`greatest((select max(${foodEntries.createdAt}) from ${foodEntries} where ${foodEntries.dayLogId} = ${dayLogId}), (select max(${activityEntries.createdAt}) from ${activityEntries} where ${activityEntries.dayLogId} = ${dayLogId}))` })
      .from(dayLogs)
      .where(eq(dayLogs.id, dayLogId));
    const t0 = Math.max(Date.now(), last?.at ? new Date(last.at).getTime() + 1 : 0);
    if (d.foods.length) await tx.insert(foodEntries).values(foodRows(dayLogId, d.foods, t0));
    if (d.acts.length) await tx.insert(activityEntries).values(actRows(dayLogId, d.acts, t0));
    if (d.steps != null) await tx.update(dayLogs).set({ steps: d.steps }).where(eq(dayLogs.id, dayLogId));
    await tx.insert(diaryEntries).values({
      userId,
      date,
      text: d.text,
      parsed: leanParse(d.parsed),
      saved: {
        items: d.foods.map(({ f, q, u, ml }) => ({ f, q, u, ml })),
        acts: d.acts.map(({ a, min, reps }) => ({ a, min, reps })),
        steps: d.steps,
        ...(links.length ? { links } : {}),
      },
      parserVersion: PARSER_VERSION,
    });
    for (const l of links) {
      await tx
        .insert(foodAliases)
        .values({ userId, phrase: l.phrase, foodRef: l.f })
        .onConflictDoUpdate({
          target: [foodAliases.userId, foodAliases.phrase],
          set: { foodRef: l.f, uses: sql`${foodAliases.uses} + 1`, lastUsed: sql`now()` },
        });
    }
  });
}

/** Cache verified outside foods (shared, not per user); returns `x:<id>` refs in the same order. */
export async function saveExternalFoods(source: string, items: (ExtFood & { code: string })[]): Promise<string[]> {
  if (!items.length) return [];
  const rows = items.map((x) => ({
    source,
    code: x.code,
    name: x.n,
    brand: x.brand,
    servingG: x.servingG,
    kcal100: x.k,
    protein100: x.p,
    carbs100: x.c,
    fat100: x.f,
    fibre100: x.fb,
    fetchedAt: new Date(),
  }));
  const saved = await db
    .insert(externalFoods)
    .values(rows)
    .onConflictDoUpdate({
      target: [externalFoods.source, externalFoods.code],
      set: {
        name: sql`excluded.name`,
        brand: sql`excluded.brand`,
        servingG: sql`excluded.serving_g`,
        kcal100: sql`excluded.kcal100`,
        protein100: sql`excluded.protein100`,
        carbs100: sql`excluded.carbs100`,
        fat100: sql`excluded.fat100`,
        fibre100: sql`excluded.fibre100`,
        fetchedAt: sql`excluded.fetched_at`,
      },
    })
    .returning({ id: externalFoods.id, code: externalFoods.code });
  const byCode = new Map(saved.map((r) => [r.code, `x:${r.id}`]));
  return items.map((x) => byCode.get(x.code)!);
}

const ownDays = (userId: string) => db.select({ id: dayLogs.id }).from(dayLogs).where(eq(dayLogs.userId, userId));

export async function deleteFoodEntry(userId: string, id: string) {
  await db.delete(foodEntries).where(and(eq(foodEntries.id, id), inArray(foodEntries.dayLogId, ownDays(userId))));
}

export async function deleteActivityEntry(userId: string, id: string) {
  await db.delete(activityEntries).where(and(eq(activityEntries.id, id), inArray(activityEntries.dayLogId, ownDays(userId))));
}

// ---------- check-ins ----------

export async function saveCheckIn(userId: string, c: CheckIn) {
  const values = {
    recordedOn: c.date,
    weightKg: c.weight,
    waistIn: c.waist,
    sleepH: c.sleep,
    energy: c.energy,
    notes: c.notes,
    deload: c.deload,
  };
  await db
    .insert(checkIns)
    .values({ userId, weekStart: c.wk, ...values })
    .onConflictDoUpdate({ target: [checkIns.userId, checkIns.weekStart], set: values });
}

// ---------- import / reset ----------

/** Delete every log, check-in, adjustment, profile and setting (keeps the account). */
export async function resetAllData(userId: string, x: Executor = db) {
  await x.delete(dayLogs).where(eq(dayLogs.userId, userId)); // cascades to exercises, sets, food and activities
  await x.delete(diaryEntries).where(eq(diaryEntries.userId, userId));
  await x.delete(foodAliases).where(eq(foodAliases.userId, userId));
  await x.delete(checkIns).where(eq(checkIns.userId, userId));
  await x.delete(calorieAdjustments).where(eq(calorieAdjustments.userId, userId));
  await x.delete(settings).where(eq(settings.userId, userId));
  await x.delete(profiles).where(eq(profiles.userId, userId));
}

/** Replace all of a user's data with a parsed backup, in one transaction. */
export async function importBackup(userId: string, data: BackupData, today: string) {
  await db.transaction(async (tx) => {
    await resetAllData(userId, tx);
    if (data.profile) await saveProfile(userId, data.profile, data.profile.created ?? today, tx);
    await tx
      .insert(settings)
      .values({ userId, ...settingsToRow(data.settings) })
      .onConflictDoUpdate({ target: settings.userId, set: settingsToRow(data.settings) });
    if (data.adjLog.length) {
      await tx.insert(calorieAdjustments).values(data.adjLog.map((a) => ({ userId, appliedOn: a.date, deltaKcal: a.d })));
    }
    if (data.checkins.length) {
      await tx.insert(checkIns).values(
        data.checkins.map((c) => ({
          userId,
          weekStart: c.wk,
          recordedOn: c.date,
          weightKg: c.weight,
          waistIn: c.waist,
          sleepH: c.sleep,
          energy: c.energy,
          notes: c.notes,
          deload: c.deload,
        })),
      );
    }
    // Insert logs in chunks to keep statements a sensible size.
    for (let i = 0; i < data.logs.length; i += 200) {
      const chunk = data.logs.slice(i, i + 200);
      const ids = await tx
        .insert(dayLogs)
        .values(
          chunk.map((L) => ({
            userId,
            date: L.date,
            type: L.type,
            eggs: L.hab.eggs ?? null,
            wheyScoops: L.hab.whey ?? null,
            creatine: !!L.hab.creatine,
            waterL: L.hab.water ?? null,
            sleepH: L.hab.sleep ?? null,
            kcal: L.hab.kcal == null ? null : Math.round(L.hab.kcal),
            energy: L.hab.energy ?? null,
            proteinOtherG: L.hab.other ?? null,
            footballMinutes: L.fb.min == null ? null : Math.round(L.fb.min),
            footballIntensity: L.fb.int ?? null,
            steps: L.hab.steps == null ? null : Math.round(L.hab.steps),
            checklists: L.checks,
          })),
        )
        .returning({ id: dayLogs.id, date: dayLogs.date });
      const idByDate = new Map(ids.map((r) => [r.date, r.id]));
      const foods = chunk.flatMap((L) => foodRows(idByDate.get(L.date)!, L.food ?? []));
      const acts = chunk.flatMap((L) => actRows(idByDate.get(L.date)!, L.act ?? []));
      if (foods.length) await tx.insert(foodEntries).values(foods);
      if (acts.length) await tx.insert(activityEntries).values(acts);
      for (const L of chunk) {
        const entries = Object.entries(L.ex);
        if (!entries.length) continue;
        const inserted = await tx
          .insert(exerciseEntries)
          .values(entries.map(([slotId, e]) => ({ dayLogId: idByDate.get(L.date)!, slotId, exerciseName: e.n, optionIndex: e.opt, rir: e.rir })))
          .returning({ id: exerciseEntries.id, slotId: exerciseEntries.slotId });
        const sets = inserted.flatMap(({ id, slotId }) =>
          L.ex[slotId].sets.flatMap((s, setIndex) =>
            s && (s.w != null || s.r != null || s.d) ? [{ exerciseEntryId: id, setIndex, weightKg: s.w, reps: s.r, done: s.d }] : [],
          ),
        );
        if (sets.length) await tx.insert(setEntries).values(sets);
      }
    }
    for (let i = 0; i < data.diary.length; i += 500) {
      const rows = data.diary.slice(i, i + 500).map((m) => ({ userId, date: m.date, text: m.text, parserVersion: m.v, createdAt: m.at ? new Date(m.at) : undefined }));
      await tx.insert(diaryEntries).values(rows);
    }
  });
}

export async function saveGuideVideo(query: string, videoId: string | null) {
  const fetchedAt = new Date();
  await db.insert(guideVideos).values({ query, videoId, fetchedAt }).onConflictDoUpdate({ target: guideVideos.query, set: { videoId, fetchedAt } });
}
