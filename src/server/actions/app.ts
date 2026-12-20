"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { parseBackup } from "@/domain/backup";
import { learnableLinks, parseDiary } from "@/domain/diary";
import { ACTIVITIES, NUTRI, UNIT_G, extFoodItem, foodItem, isExtRef, type Unit } from "@/domain/nutrition";
import { addD, isValidIsoDate, monday } from "@/domain/dates";
import { GUIDES } from "@/domain/guide";
import { ALL_SLOTS, DAY_TYPES } from "@/domain/plan";
import { plannedType } from "@/domain/schedule";
import { targets } from "@/domain/targets";
import type { DayType, Profile } from "@/domain/types";
import { weightStats } from "@/domain/weight";
import { requireAppContext, requireUser, type AppContext } from "../dal";
import * as cmd from "../commands";
import { guideVideo } from "../youtube";
import { getCheckIns, getExternalFoods, getFoodAliases } from "../queries";
import { searchExternalFoods, type ExtResult } from "../foodsearch";
import { DEFAULT_PROFILE } from "@/domain/profile";
import { todayIn } from "@/domain/dates";

/*
 * Every action: (1) re-verifies the session through the DAL, (2) validates
 * input with zod, (3) derives anything security-relevant on the server
 * (exercise names, the planned day type, the allowed calorie change).
 */

export type ActionResult = { ok: true } | { ok: false; error: string };
const ok: ActionResult = { ok: true };
const fail = (error: string): ActionResult => ({ ok: false, error });

// ---------- validation helpers ----------

const dayType = z.enum(DAY_TYPES as [DayType, ...DayType[]]);
const rir = z.enum(["0", "1-2", "3+"]);
const nullableNum = (lo: number, hi: number) => z.number().finite().min(lo).max(hi).nullable();

function checkDate(ctx: AppContext, date: unknown): string {
  if (typeof date !== "string" || !isValidIsoDate(date)) throw new Error("Invalid date.");
  if (date < "2020-01-01" || date > addD(ctx.today, 400)) throw new Error("Date out of range.");
  return date;
}

function exercise(slotId: unknown, optionIndex: unknown) {
  const slot = typeof slotId === "string" ? ALL_SLOTS[slotId] : undefined;
  const i = typeof optionIndex === "number" ? optionIndex : -1;
  if (!slot || !Number.isInteger(i) || !slot.opts[i]) throw new Error("Unknown exercise.");
  return { slotId: slot.id, name: slot.opts[i].n, optionIndex: i };
}

const planned = (ctx: AppContext, date: string) => plannedType(date, ctx.profile.gymDays, ctx.settings.friFlip);

/** Run an event-handler action with auth + uniform error handling. */
async function run(fn: (ctx: AppContext) => Promise<void>): Promise<ActionResult> {
  const ctx = await requireAppContext();
  try {
    await fn(ctx);
    return ok;
  } catch (e) {
    if (e instanceof z.ZodError) return fail(e.issues[0]?.message ?? "Invalid input.");
    if (e instanceof Error && /^(Invalid|Unknown|Date out)/.test(e.message)) return fail(e.message);
    console.error("[action]", e);
    return fail("Could not save. Check your connection and try again.");
  }
}

// ---------- Today: how-to videos ----------

/** The client sends only the item name; the search phrase comes from GUIDES on the server. */
export async function guideVideoAction(name: string): Promise<string | null> {
  await requireUser();
  const guide = typeof name === "string" && Object.hasOwn(GUIDES, name) ? GUIDES[name] : undefined;
  return guide ? guideVideo(guide.video) : null;
}

// ---------- Today: logging ----------

export async function setDayTypeAction(date: string, type: DayType) {
  return run(async (ctx) => cmd.setDayType(ctx.user.id, checkDate(ctx, date), dayType.parse(type)));
}

export async function saveSetAction(
  date: string,
  slotId: string,
  optionIndex: number,
  setIndex: number,
  value: { w: number | null; r: number | null; d: boolean },
) {
  return run(async (ctx) => {
    const d = checkDate(ctx, date);
    const ex = exercise(slotId, optionIndex);
    const idx = z.number().int().min(0).max(ALL_SLOTS[ex.slotId].sets - 1).parse(setIndex);
    const v = z.object({ w: nullableNum(0, 1000), r: nullableNum(0, 1000), d: z.boolean() }).parse(value);
    await cmd.saveSet(ctx.user.id, d, planned(ctx, d), ex, idx, v);
  });
}

export async function setRirAction(date: string, slotId: string, optionIndex: number, value: string) {
  return run(async (ctx) => {
    const d = checkDate(ctx, date);
    await cmd.setRir(ctx.user.id, d, planned(ctx, d), exercise(slotId, optionIndex), rir.parse(value));
  });
}

export async function swapExerciseAction(date: string, slotId: string, optionIndex: number) {
  return run(async (ctx) => {
    const d = checkDate(ctx, date);
    await cmd.swapExercise(ctx.user.id, d, planned(ctx, d), exercise(slotId, optionIndex));
  });
}

const habitsPatch = z
  .object({
    eggs: nullableNum(0, 50),
    whey: nullableNum(0, 10),
    creatine: z.boolean(),
    water: nullableNum(0, 15),
    sleep: nullableNum(0, 24),
    kcal: z.number().int().min(0).max(10000).nullable(),
    energy: z.number().int().min(1).max(5).nullable(),
    other: nullableNum(0, 1000),
    steps: z.number().int().min(0).max(100000).nullable(),
  })
  .partial()
  .strict();

export async function patchHabitsAction(date: string, patch: z.input<typeof habitsPatch>) {
  return run(async (ctx) => {
    const d = checkDate(ctx, date);
    await cmd.patchHabits(ctx.user.id, d, planned(ctx, d), habitsPatch.parse(patch));
  });
}

export async function setFootballAction(date: string, fb: { min?: number | null; int?: number | null }) {
  return run(async (ctx) => {
    const d = checkDate(ctx, date);
    const v = z
      .object({ min: z.number().int().min(0).max(300).nullable(), int: z.number().int().min(1).max(5).nullable() })
      .partial()
      .strict()
      .parse(fb);
    await cmd.setFootball(ctx.user.id, d, planned(ctx, d), v);
  });
}

export async function setChecklistAction(date: string, group: string, index: number, on: boolean) {
  return run(async (ctx) => {
    const d = checkDate(ctx, date);
    const g = z.enum(["wu", "cd", "rs"]).parse(group);
    const i = z.number().int().min(0).max(19).parse(index);
    await cmd.setChecklistItem(ctx.user.id, d, planned(ctx, d), g, i, z.boolean().parse(on));
  });
}

// ---------- Today: food and activity diary ----------

/** A catalog id, or `x:<uuid>` for a cached outside food (checked against the database on save). */
const foodRef = z.string().refine((f) => Object.hasOwn(NUTRI, f) || /^x:[0-9a-f-]{36}$/.test(f), "Unknown food.");

const diaryInput = z
  .object({
    text: z.string().max(2000),
    foods: z
      .array(
        z.object({
          f: foodRef,
          q: z.number().finite().gt(0).max(5000),
          u: z.enum(Object.keys(UNIT_G) as [Unit, ...Unit[]]).nullable(),
          ml: z.string().trim().min(1).max(30).regex(/^[\w -]+$/, "Invalid meal name."),
        }),
      )
      .max(80),
    acts: z
      .array(
        z.object({
          a: z.string().refine((a) => Object.hasOwn(ACTIVITIES, a), "Unknown activity."),
          min: z.number().int().min(0).max(600).nullable(),
          reps: z.number().int().min(0).max(5000).nullable(),
        }),
      )
      .max(30),
    steps: z.number().int().min(0).max(100000).nullable(),
    /** The user's corrections: "this phrase means this food". */
    links: z
      .array(z.object({ phrase: z.string().trim().min(1).max(60), f: foodRef }))
      .max(20)
      .default([]),
  })
  .strict();

/**
 * Macros come from the catalog or the verified outside-food cache here, never
 * from the client. The server also re-reads the text for the training log and
 * learns only links whose phrase really appears in the message.
 */
export async function saveDiaryAction(date: string, input: z.input<typeof diaryInput>) {
  const r = await run(async (ctx) => {
    const d = checkDate(ctx, date);
    const v = diaryInput.parse(input);
    if (!v.foods.length && !v.acts.length && v.steps == null) throw new Error("Invalid diary: nothing to save.");
    const ext = await getExternalFoods([...v.foods.map((x) => x.f), ...v.links.map((l) => l.f)]);
    const known = (f: string) => !isExtRef(f) || ext.has(f);
    if (![...v.foods, ...v.links].every((x) => known(x.f))) throw new Error("Unknown food.");
    const links = learnableLinks(v.text, v.links);
    const aliases = new Map((await getFoodAliases(ctx.user.id)).map((a) => [a.phrase, a.f]));
    await cmd.saveDiary(ctx.user.id, d, planned(ctx, d), {
      text: v.text,
      parsed: parseDiary(v.text, 0, aliases),
      foods: v.foods.map((x) => (isExtRef(x.f) ? extFoodItem(x.f, ext.get(x.f)!, x.q, x.u, x.ml) : foodItem(x.f, x.q, x.u, x.ml))),
      acts: v.acts,
      steps: v.steps,
      links,
    });
  });
  if (r.ok) refresh();
  return r;
}

/** Search Open Food Facts for a food the catalog does not have; results are verified and cached first. */
export async function searchFoodsAction(query: string): Promise<{ ok: true; items: ExtResult[] } | { ok: false; error: string }> {
  await requireAppContext();
  const q = z.string().trim().min(2).max(60).safeParse(query);
  if (!q.success) return { ok: false, error: "Type at least 2 letters." };
  try {
    return { ok: true, items: await searchExternalFoods(q.data) };
  } catch (e) {
    console.error("[food search]", e);
    return { ok: false, error: "Online search is not available right now. Try again in a minute." };
  }
}

export async function deleteFoodAction(id: string) {
  return run(async (ctx) => cmd.deleteFoodEntry(ctx.user.id, z.uuid().parse(id)));
}

export async function deleteActivityAction(id: string) {
  return run(async (ctx) => cmd.deleteActivityEntry(ctx.user.id, z.uuid().parse(id)));
}

// ---------- Workouts & settings ----------

export async function chooseExerciseAction(slotId: string, optionIndex: number) {
  const r = await run(async (ctx) => {
    const ex = exercise(slotId, optionIndex);
    await cmd.setExerciseChoice(ctx.user.id, ex.slotId, ex.optionIndex);
  });
  if (r.ok) refresh();
  return r;
}

export async function updateSettingsAction(patch: { office?: number[]; friFlip?: boolean; inc?: Record<string, number> }) {
  const r = await run(async (ctx) => {
    const v = z
      .object({
        office: z.array(z.number().int().min(0).max(6)).max(7),
        friFlip: z.boolean(),
        inc: z.object({ bb: z.number(), sm: z.number(), db: z.number(), mc: z.number(), cb: z.number(), bw: z.number() }).partial(),
      })
      .partial()
      .strict()
      .parse(patch);
    const { inc, ...rest } = v;
    const next: Parameters<typeof cmd.updateSettings>[1] = { ...rest };
    if (v.office) next.office = [...new Set(v.office)];
    if (inc) {
      for (const x of Object.values(inc)) if (x == null || x < 0 || x > 20) throw new Error("Invalid weight jump.");
      next.inc = { ...ctx.settings.inc, ...inc };
    }
    await cmd.updateSettings(ctx.user.id, next);
  });
  if (r.ok) refresh();
  return r;
}

// ---------- Progress ----------

export type FormResult = { ok?: boolean; error?: string; at?: number } | undefined;

const checkInForm = z.object({
  wk: z.string().refine(isValidIsoDate, "Pick a valid week."),
  weight: z.coerce.number({ error: "Enter your weight in kg." }).min(30, "Enter your weight in kg.").max(300, "Enter your weight in kg."),
  waist: z.coerce.number().min(15).max(80).nullable(),
  sleep: z.coerce.number().min(0).max(24).nullable(),
  energy: z.coerce.number().int().min(1).max(5).nullable(),
  notes: z.string().max(1000),
  deload: z.boolean(),
});

const blankToNull = (v: FormDataEntryValue | null) => (v == null || String(v).trim() === "" ? null : String(v).replace(",", "."));

export async function saveCheckInAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const ctx = await requireAppContext();
  const parsed = checkInForm.safeParse({
    wk: String(form.get("wk") || ctx.today),
    weight: blankToNull(form.get("weight")) ?? "",
    waist: blankToNull(form.get("waist")),
    sleep: blankToNull(form.get("sleep")),
    energy: blankToNull(form.get("energy")),
    notes: String(form.get("notes") ?? "").slice(0, 1000),
    deload: form.get("deload") === "on",
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await cmd.saveCheckIn(ctx.user.id, { ...parsed.data, wk: monday(parsed.data.wk), date: ctx.today });
  refresh();
  return { ok: true, at: Date.now() };
}

/** Only the change the server itself would suggest right now can be applied. */
export async function applyAdjustmentAction(delta: number) {
  const r = await run(async (ctx) => {
    const T = targets(ctx.profile, ctx.settings.calAdj);
    const sug = weightStats(await getCheckIns(ctx.user.id), T, ctx.settings.lastAdj, ctx.today).sug;
    if (!sug || !sug.d || sug.d !== delta) throw new Error("Invalid adjustment: the suggestion has changed. Refresh and check again.");
    await cmd.applyCalorieAdjustment(ctx.user.id, sug.d, ctx.today);
  });
  if (r.ok) refresh();
  return r;
}

export async function resetAdjustmentAction() {
  const r = await run(async (ctx) => cmd.updateSettings(ctx.user.id, { calAdj: 0, lastAdj: null }));
  if (r.ok) refresh();
  return r;
}

// ---------- Profile / onboarding ----------

const profileForm = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(80),
  age: z.coerce.number({ error: "Check your age." }).int().min(14, "Check your age.").max(90, "Check your age."),
  sex: z.enum(["male", "female"]),
  height: z.coerce.number({ error: "Check your height (cm)." }).min(120, "Check your height (cm).").max(230, "Check your height (cm)."),
  weight: z.coerce.number({ error: "Check your weight (kg)." }).min(35, "Check your weight (kg).").max(250, "Check your weight (kg)."),
  waist: z.coerce.number().min(15).max(80).nullable(),
  goal: z.enum(["recomp", "fatloss", "gain", "football"]),
  exp: z.enum(["lt6", "6to24", "gt24"]),
  gymDays: z.coerce.number().pipe(z.union([z.literal(3), z.literal(4), z.literal(5)])),
  session: z.string().max(20),
  footballPerWeek: z.string().max(20),
  footballLen: z.coerce.number().int().min(0).max(240),
  af: z.coerce.number().min(1.1).max(2),
  steps: z.string().max(20),
  sleep: z.coerce.number().min(0).max(16),
  eggs: z.coerce.number().int().min(0).max(30),
  wheyG: z.coerce.number({ error: "Check whey protein per scoop." }).min(0, "Check whey protein per scoop.").max(60, "Check whey protein per scoop."),
  scoops: z.coerce.number().min(0).max(6),
  creatine: z.coerce.number().min(0).max(25),
  injNote: z.string().max(500),
  medical: z.string().max(500),
  avoid: z.string().max(500),
});

export async function saveProfileAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const user = await requireUser();
  const g = (k: string) => blankToNull(form.get(k));
  const parsed = profileForm.safeParse({
    name: String(form.get("name") ?? ""),
    age: g("age") ?? "",
    sex: form.get("sex"),
    height: g("height") ?? "",
    weight: g("weight") ?? "",
    waist: g("waist"),
    goal: form.get("goal"),
    exp: form.get("exp"),
    gymDays: form.get("gymDays"),
    session: String(form.get("session") ?? ""),
    footballPerWeek: String(form.get("footballPerWeek") ?? ""),
    footballLen: g("footballLen") ?? 0,
    af: form.get("af"),
    steps: String(form.get("steps") ?? ""),
    sleep: g("sleep") ?? 0,
    eggs: g("eggs") ?? 0,
    wheyG: g("wheyG") ?? "",
    scoops: g("scoops") ?? 0,
    creatine: g("creatine") ?? 0,
    injNote: String(form.get("injNote") ?? ""),
    medical: String(form.get("medical") ?? "") || "none",
    avoid: String(form.get("avoid") ?? ""),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const inj = Object.fromEntries(
    (["apt", "shoulder", "lowback", "knee", "elbow"] as const).map((k) => [k, form.get(`inj.${k}`) === "on"]),
  ) as Profile["inj"];
  const lifts: Profile["lifts"] = {};
  for (const name of Object.keys(DEFAULT_PROFILE.lifts)) {
    const w = Number(blankToNull(form.get(`lift.${name}.w`)));
    const r = Number(blankToNull(form.get(`lift.${name}.r`)));
    if (w > 0 && w <= 500 && r >= 1 && r <= 100) lifts[name] = { w, r };
  }
  const profile: Profile = { ...parsed.data, inj, lifts };
  await cmd.saveProfile(user.id, profile, todayIn(user.timezone));
  redirect("/today?welcome=1");
}

// ---------- More: backup, reset ----------

export async function importBackupAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const user = await requireUser();
  const file = form.get("file");
  const text = file instanceof File && file.size ? await file.text() : String(form.get("json") ?? "");
  if (!text.trim()) return { error: "Choose a backup file or paste the JSON." };
  if (form.get("confirm") !== "on") return { error: "Tick the box to confirm this replaces all current data." };
  const parsed = parseBackup(text);
  if (!parsed.ok) return { error: "Can’t restore: " + parsed.error };
  if (!parsed.data.profile) return { error: "Can’t restore: this backup has no profile." };
  await cmd.importBackup(user.id, parsed.data, todayIn(user.timezone));
  redirect("/today?restored=1");
}

export async function resetAllAction(_prev: FormResult, form: FormData): Promise<FormResult> {
  const user = await requireUser();
  if (form.get("confirm") !== "DELETE") return { error: "Type DELETE to confirm." };
  await cmd.resetAllData(user.id);
  redirect("/onboarding");
}
