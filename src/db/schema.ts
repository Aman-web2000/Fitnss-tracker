import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { BaselineLifts, Checklists, Increments, Injuries } from "@/domain/types";

/*
 * Column names are camelCase in TypeScript and snake_case in Postgres
 * (drizzle `casing: "snake_case"` in both the client and drizzle.config.ts).
 * Dates that represent a calendar day are `date` columns read as ISO strings,
 * so there is never a time zone conversion on a day boundary.
 */

export const sexEnum = pgEnum("sex", ["male", "female"]);
export const goalEnum = pgEnum("goal", ["recomp", "fatloss", "gain", "football"]);
export const experienceEnum = pgEnum("experience", ["lt6", "6to24", "gt24"]);
export const dayTypeEnum = pgEnum("day_type", ["push", "pull", "legs", "football", "rest"]);
export const rirEnum = pgEnum("rir", ["0", "1-2", "3+"]);

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

export const users = pgTable(
  "users",
  {
    id: uuid().primaryKey().defaultRandom(),
    email: text().notNull(),
    passwordHash: text().notNull(),
    name: text().notNull(),
    timezone: text().notNull().default("Asia/Kolkata"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_email_lower_idx").on(sql`lower(${t.email})`)],
);

export const profiles = pgTable(
  "profiles",
  {
    userId: uuid()
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    age: smallint().notNull(),
    sex: sexEnum().notNull(),
    heightCm: doublePrecision().notNull(),
    weightKg: doublePrecision().notNull(),
    waistIn: doublePrecision(),
    goal: goalEnum().notNull(),
    experience: experienceEnum().notNull(),
    gymDays: smallint().notNull(),
    sessionLength: text().notNull(),
    footballPerWeek: text().notNull(),
    footballMinutes: smallint().notNull(),
    activityFactor: doublePrecision().notNull(),
    steps: text().notNull().default(""),
    sleepHours: doublePrecision().notNull(),
    eggsPerDay: smallint().notNull(),
    wheyProteinPerScoop: doublePrecision().notNull(),
    scoopsPerDay: doublePrecision().notNull(),
    creatineG: doublePrecision().notNull(),
    injuries: jsonb().$type<Injuries>().notNull(),
    injuryNote: text().notNull().default(""),
    medical: text().notNull().default("none"),
    avoidFoods: text().notNull().default(""),
    baselineLifts: jsonb().$type<BaselineLifts>().notNull().default({}),
    startedOn: date({ mode: "string" }).notNull(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check("profiles_age_range", sql`${t.age} between 14 and 90`),
    check("profiles_height_range", sql`${t.heightCm} between 120 and 230`),
    check("profiles_weight_range", sql`${t.weightKg} between 35 and 250`),
    check("profiles_gym_days_range", sql`${t.gymDays} between 3 and 5`),
  ],
);

export const settings = pgTable("settings", {
  userId: uuid()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  calorieAdjustment: integer().notNull().default(0),
  lastAdjustmentOn: date({ mode: "string" }),
  officeDays: smallint().array().notNull().default(sql`'{2,4,3}'::smallint[]`),
  fridayFlip: boolean().notNull().default(false),
  increments: jsonb()
    .$type<Increments>()
    .notNull()
    .default({ bb: 2.5, sm: 2.5, db: 2.5, mc: 5, cb: 2.5, bw: 0 }),
  exerciseChoice: jsonb().$type<Record<string, number>>().notNull().default({}),
  updatedAt: updatedAt(),
});

/** Audit trail of calorie adjustments applied from the Progress tab. */
export const calorieAdjustments = pgTable(
  "calorie_adjustments",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    appliedOn: date({ mode: "string" }).notNull(),
    deltaKcal: integer().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("calorie_adjustments_user_idx").on(t.userId, t.appliedOn)],
);

export const dayLogs = pgTable(
  "day_logs",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date({ mode: "string" }).notNull(),
    type: dayTypeEnum().notNull(),
    eggs: doublePrecision(),
    wheyScoops: doublePrecision(),
    creatine: boolean().notNull().default(false),
    waterL: doublePrecision(),
    sleepH: doublePrecision(),
    kcal: integer(),
    energy: smallint(),
    proteinOtherG: doublePrecision(),
    footballMinutes: smallint(),
    footballIntensity: smallint(),
    steps: integer(),
    /** Ticked warm-up / cool-down / resilience items, keyed by item index. */
    checklists: jsonb().$type<Checklists>().notNull().default({}),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("day_logs_user_date_idx").on(t.userId, t.date),
    check("day_logs_energy_range", sql`${t.energy} is null or ${t.energy} between 1 and 5`),
    check("day_logs_steps_range", sql`${t.steps} is null or ${t.steps} between 0 and 100000`),
    check(
      "day_logs_intensity_range",
      sql`${t.footballIntensity} is null or ${t.footballIntensity} between 1 and 5`,
    ),
  ],
);

export const exerciseEntries = pgTable(
  "exercise_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    dayLogId: uuid()
      .notNull()
      .references(() => dayLogs.id, { onDelete: "cascade" }),
    slotId: text().notNull(),
    exerciseName: text().notNull(),
    optionIndex: smallint().notNull(),
    rir: rirEnum().notNull().default("1-2"),
  },
  (t) => [
    uniqueIndex("exercise_entries_day_slot_idx").on(t.dayLogId, t.slotId),
    // Progression looks up every past session of one exercise by name.
    index("exercise_entries_name_idx").on(t.exerciseName),
  ],
);

export const setEntries = pgTable(
  "set_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    exerciseEntryId: uuid()
      .notNull()
      .references(() => exerciseEntries.id, { onDelete: "cascade" }),
    setIndex: smallint().notNull(),
    weightKg: doublePrecision(),
    reps: doublePrecision(),
    done: boolean().notNull().default(false),
  },
  (t) => [
    uniqueIndex("set_entries_entry_set_idx").on(t.exerciseEntryId, t.setIndex),
    check("set_entries_set_index_range", sql`${t.setIndex} between 0 and 9`),
  ],
);

/** Diary food lines. Macros are a snapshot from the catalog at save time. */
export const foodEntries = pgTable(
  "food_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    dayLogId: uuid()
      .notNull()
      .references(() => dayLogs.id, { onDelete: "cascade" }),
    /** Catalog id, or `x:<external_foods.id>`. */
    foodId: text().notNull(),
    /** Name snapshot for outside foods; null for catalog foods. */
    name: text(),
    qty: doublePrecision().notNull(),
    unit: text(),
    mealLabel: text().notNull(),
    servings: doublePrecision().notNull(),
    proteinG: doublePrecision().notNull(),
    carbsG: doublePrecision().notNull(),
    fatG: doublePrecision().notNull(),
    fibreG: doublePrecision().notNull(),
    kcal: integer().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("food_entries_day_idx").on(t.dayLogId)],
);

export const activityEntries = pgTable(
  "activity_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    dayLogId: uuid()
      .notNull()
      .references(() => dayLogs.id, { onDelete: "cascade" }),
    activityId: text().notNull(),
    minutes: integer(),
    reps: integer(),
    createdAt: createdAt(),
  },
  (t) => [index("activity_entries_day_idx").on(t.dayLogId)],
);

/**
 * Every diary message as typed, with the parser's reading and what the user
 * saved after editing: training pairs for a future ML model.
 */
export const diaryEntries = pgTable(
  "diary_entries",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    date: date({ mode: "string" }).notNull(),
    text: text().notNull(),
    parsed: jsonb(),
    saved: jsonb(),
    parserVersion: smallint().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("diary_entries_user_date_idx").on(t.userId, t.date)],
);

/** Phrase → food links learned from a user's own corrections, so the parser reads them next time. */
export const foodAliases = pgTable(
  "food_aliases",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** As the parser tokenises it (`phraseKey`). */
    phrase: text().notNull(),
    /** Catalog id, or `x:<external_foods.id>`. */
    foodRef: text().notNull(),
    uses: integer().notNull().default(1),
    lastUsed: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("food_aliases_user_phrase_idx").on(t.userId, t.phrase)],
);

/**
 * Shared cache of verified products from Open Food Facts (macros per 100 g).
 * Only rows that pass `verifyExternal` are stored; not per-user data.
 */
export const externalFoods = pgTable(
  "external_foods",
  {
    id: uuid().primaryKey().defaultRandom(),
    source: text().notNull(),
    code: text().notNull(),
    name: text().notNull(),
    brand: text(),
    servingG: doublePrecision(),
    kcal100: doublePrecision().notNull(),
    protein100: doublePrecision().notNull(),
    carbs100: doublePrecision().notNull(),
    fat100: doublePrecision().notNull(),
    fibre100: doublePrecision().notNull(),
    fetchedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("external_foods_source_code_idx").on(t.source, t.code)],
);

export const checkIns = pgTable(
  "check_ins",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    weekStart: date({ mode: "string" }).notNull(),
    recordedOn: date({ mode: "string" }).notNull(),
    weightKg: doublePrecision().notNull(),
    waistIn: doublePrecision(),
    sleepH: doublePrecision(),
    energy: smallint(),
    notes: text().notNull().default(""),
    deload: boolean().notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("check_ins_user_week_idx").on(t.userId, t.weekStart),
    check("check_ins_weight_range", sql`${t.weightKg} between 30 and 300`),
  ],
);

/**
 * Login throttling, keyed by a hashed identifier (email or IP).
 * Lives in Postgres so it holds across serverless instances.
 */
/** Chosen YouTube Short per guide search phrase; shared by all users, refreshed after ~6 months. */
export const guideVideos = pgTable("guide_videos", {
  query: text().primaryKey(),
  videoId: text(),
  fetchedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});

export const authThrottle = pgTable("auth_throttle", {
  key: text().primaryKey(),
  attempts: integer().notNull().default(0),
  windowStart: timestamp({ withTimezone: true }).notNull().defaultNow(),
  lockedUntil: timestamp({ withTimezone: true }),
});
