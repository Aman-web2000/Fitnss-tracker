/**
 * Data layer against a real Postgres (fitness_test). Each test starts empty.
 * Covers the write commands, the read models and the rules they enforce.
 */
import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { parseBackup, toBackupJson } from "@/domain/backup";
import { PARSER_VERSION, parseDiary } from "@/domain/diary";
import { extFoodItem, foodItem, verifyExternal } from "@/domain/nutrition";
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from "@/domain/profile";
import * as cmd from "@/server/commands";
import * as q from "@/server/queries";
import { clearFailures, lockedFor, recordFailure, throttleKey } from "@/lib/throttle";

const press = { slotId: "p1", name: "Incline dumbbell press (30°)", optionIndex: 0 };
let userId: string;

async function newUser(email = "alex@example.com") {
  const u = await cmd.createUser(email, "Alex", "hash", "Asia/Kolkata");
  if (!u) throw new Error("user not created");
  return u.id;
}

beforeEach(async () => {
  await db.execute(sql`truncate users, auth_throttle cascade`);
  userId = await newUser();
});

afterAll(async () => {
  await db.$client.end();
});

describe("users", () => {
  it("treats emails case-insensitively and refuses duplicates", async () => {
    expect(await cmd.createUser("ALEX@example.com", "x", "h", "UTC")).toBeNull();
    expect((await cmd.findUserByEmail("  Alex@Example.com "))?.id).toBe(userId);
  });
});

describe("profile and settings", () => {
  it("creates profile + default settings, then updates in place", async () => {
    await cmd.saveProfile(userId, DEFAULT_PROFILE, "2026-11-24");
    await cmd.saveProfile(userId, { ...DEFAULT_PROFILE, weight: 88 }, "2030-01-01");
    const [p] = await db.execute<{ weight_kg: number; started_on: string }>(sql`select weight_kg, started_on::text from profiles`).then((r) => r.rows);
    expect(p).toEqual({ weight_kg: 88, started_on: "2026-11-24" }); // start date kept
    const [s] = await db.execute<{ office_days: number[] }>(sql`select office_days from settings`).then((r) => r.rows);
    expect(s.office_days).toEqual([2, 4, 3]);
  });

  it("merges exercise choices without clobbering others", async () => {
    await cmd.setExerciseChoice(userId, "p1", 2);
    await cmd.setExerciseChoice(userId, "l1", 1);
    const [s] = await db.execute<{ exercise_choice: Record<string, number> }>(sql`select exercise_choice from settings`).then((r) => r.rows);
    expect(s.exercise_choice).toEqual({ p1: 2, l1: 1 });
  });

  it("applies calorie adjustments cumulatively with an audit row each time", async () => {
    await cmd.applyCalorieAdjustment(userId, -150, "2026-11-10");
    await cmd.applyCalorieAdjustment(userId, -150, "2026-11-24");
    const [s] = await db.execute<{ calorie_adjustment: number; last: string }>(
      sql`select calorie_adjustment, last_adjustment_on::text as last from settings`,
    ).then((r) => r.rows);
    expect(s).toEqual({ calorie_adjustment: -300, last: "2026-11-24" });
    const n = await db.execute(sql`select count(*)::int as n from calorie_adjustments`).then((r) => r.rows[0].n);
    expect(n).toBe(2);
  });
});

describe("day logs", () => {
  it("logs sets and reads them back as a day log", async () => {
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 22.5, r: 8, d: true });
    await cmd.saveSet(userId, "2026-11-23", "push", press, 2, { w: 22.5, r: 7, d: false });
    await cmd.setRir(userId, "2026-11-23", "push", press, "0");
    const L = await q.getDayLog(userId, "2026-11-23");
    expect(L?.type).toBe("push");
    expect(L?.ex.p1).toEqual({
      n: press.name,
      opt: 0,
      rir: "0",
      sets: [{ w: 22.5, r: 8, d: true }, null, { w: 22.5, r: 7, d: false }],
    });
  });

  it("upserts the same set instead of duplicating it", async () => {
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 20, r: 8, d: false });
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 22.5, r: 9, d: true });
    const n = await db.execute(sql`select count(*)::int as n from set_entries`).then((r) => r.rows[0].n);
    expect(n).toBe(1);
    expect((await q.getDayLog(userId, "2026-11-23"))?.ex.p1.sets[0]).toEqual({ w: 22.5, r: 9, d: true });
  });

  it("swap keeps logged sets but replaces an empty entry", async () => {
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 22.5, r: 8, d: true });
    const smith = { slotId: "p1", name: "Smith machine incline press", optionIndex: 1 };
    await cmd.swapExercise(userId, "2026-11-23", "push", smith);
    expect((await q.getDayLog(userId, "2026-11-23"))?.ex.p1).toMatchObject({ n: smith.name, opt: 1, sets: [{ w: 22.5, r: 8 }] });

    await cmd.saveSet(userId, "2026-11-24", "push", press, 0, { w: 22.5, r: null, d: false }); // weight only, no reps
    await cmd.swapExercise(userId, "2026-11-24", "push", smith);
    expect((await q.getDayLog(userId, "2026-11-24"))?.ex.p1).toMatchObject({ n: smith.name, sets: [] });
  });

  it("logging under a different exercise for the same slot starts that entry fresh", async () => {
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 22.5, r: 8, d: true });
    await cmd.saveSet(userId, "2026-11-23", "push", { slotId: "p1", name: "Barbell bench press", optionIndex: 2 }, 1, { w: 60, r: 6, d: true });
    const L = await q.getDayLog(userId, "2026-11-23");
    expect(L?.ex.p1).toMatchObject({ n: "Barbell bench press", sets: [null, { w: 60, r: 6, d: true }] });
  });

  it("patches habits field by field and keeps the day type", async () => {
    await cmd.setDayType(userId, "2026-11-24", "legs");
    await cmd.patchHabits(userId, "2026-11-24", "rest", { eggs: 6, creatine: true });
    await cmd.patchHabits(userId, "2026-11-24", "rest", { water: 2.75 });
    const L = await q.getDayLog(userId, "2026-11-24");
    expect(L?.type).toBe("legs");
    expect(L?.hab).toMatchObject({ eggs: 6, creatine: true, water: 2.75, whey: null });
  });

  it("ticks and unticks checklist items atomically", async () => {
    await cmd.setChecklistItem(userId, "2026-11-24", "push", "wu", 0, true);
    await cmd.setChecklistItem(userId, "2026-11-24", "push", "wu", 3, true);
    await cmd.setChecklistItem(userId, "2026-11-24", "push", "cd", 1, true);
    await cmd.setChecklistItem(userId, "2026-11-24", "push", "wu", 0, false);
    expect((await q.getDayLog(userId, "2026-11-24"))?.checks).toEqual({ wu: { 3: true }, cd: { 1: true } });
  });

  it("concurrent writes to the same new day create exactly one row", async () => {
    await Promise.all([
      cmd.patchHabits(userId, "2026-11-25", "rest", { eggs: 3 }),
      cmd.patchHabits(userId, "2026-11-25", "rest", { whey: 1 }),
      cmd.saveSet(userId, "2026-11-25", "rest", press, 0, { w: 20, r: 10, d: true }),
      cmd.setChecklistItem(userId, "2026-11-25", "rest", "wu", 1, true),
    ]);
    const n = await db.execute(sql`select count(*)::int as n from day_logs`).then((r) => r.rows[0].n);
    expect(n).toBe(1);
    expect((await q.getDayLog(userId, "2026-11-25"))?.hab).toMatchObject({ eggs: 3, whey: 1 });
  });
});

describe("progression history", () => {
  it("returns past sessions oldest first, before a date, skipping sets without reps", async () => {
    await cmd.saveSet(userId, "2026-11-16", "push", press, 0, { w: 22.5, r: 8, d: true });
    await cmd.saveSet(userId, "2026-11-16", "push", press, 1, { w: 22.5, r: null, d: false });
    await cmd.saveSet(userId, "2026-11-20", "push", press, 0, { w: 22.5, r: 9, d: true });
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 25, r: 6, d: true });
    const h = (await q.getSessions(userId, [press.name], "2026-11-23")).get(press.name)!;
    expect(h.map((s) => s.d)).toEqual(["2026-11-16", "2026-11-20"]);
    expect(h[0].sets).toEqual([{ w: 22.5, r: 8 }]);
    expect(await q.getLoggedExerciseNames(userId)).toEqual([press.name]);
  });

  it("never returns another user's sessions", async () => {
    const other = await newUser("other@example.com");
    await cmd.saveSet(other, "2026-11-16", "push", press, 0, { w: 100, r: 8, d: true });
    expect((await q.getSessions(userId, [press.name])).get(press.name)).toEqual([]);
    expect(await q.getDayLog(userId, "2026-11-16")).toBeNull();
  });
});

describe("check-ins", () => {
  it("keeps one check-in per week (upsert) and returns newest first", async () => {
    const base = { waist: null, sleep: 6.5, energy: 4, notes: "", deload: false };
    await cmd.saveCheckIn(userId, { ...base, wk: "2026-11-09", date: "2026-11-10", weight: 90 });
    await cmd.saveCheckIn(userId, { ...base, wk: "2026-11-16", date: "2026-11-17", weight: 89.6 });
    await cmd.saveCheckIn(userId, { ...base, wk: "2026-11-16", date: "2026-11-18", weight: 89.4 });
    const list = await q.getCheckIns(userId);
    expect(list.map((c) => [c.wk, c.weight])).toEqual([["2026-11-16", 89.4], ["2026-11-09", 90]]);
  });

  it("rejects impossible weights at the database level too", async () => {
    await expect(
      cmd.saveCheckIn(userId, { wk: "2026-11-16", date: "2026-11-16", weight: 5, waist: null, sleep: null, energy: null, notes: "", deload: false }),
    ).rejects.toThrow();
  });
});

describe("backup import / export", () => {
  it("imports a v1 backup and exports the same data", async () => {
    const v1 = {
      app: "ppl-fit",
      v: 1,
      profile: { ...DEFAULT_PROFILE, created: "2026-11-01" },
      settings: { ...DEFAULT_SETTINGS, calAdj: -150, lastAdj: "2026-11-10", choice: { p1: 1 }, adjLog: [{ date: "2026-11-10", d: -150 }] },
      logs: {
        "2026-11-17": {
          type: "push",
          ex: { p1: { n: "Smith machine incline press", opt: 1, rir: "1-2", sets: [{ w: "40", r: "10", d: true }, { w: "40", r: "9" }] } },
          wu: { 0: true, 1: true },
          hab: { eggs: 6, whey: 1, creatine: true, other: "40" },
        },
        "2026-11-21": { type: "football", fb: { min: 60, int: 4 }, hab: { water: 3.5 } },
      },
      checkins: [{ wk: "2026-11-16", date: "2026-11-17", weight: 89.5, energy: 4, notes: "ok" }],
    };
    const parsed = parseBackup(JSON.stringify(v1));
    if (!parsed.ok) throw new Error(parsed.error);
    await cmd.importBackup(userId, parsed.data, "2026-11-24");

    const logs = await q.getAllLogs(userId);
    expect(logs).toHaveLength(2);
    expect(logs[0].ex.p1.sets).toEqual([{ w: 40, r: 10, d: true }, { w: 40, r: 9, d: false }]);
    expect(logs[1].fb).toEqual({ min: 60, int: 4 });

    // Re-import replaces rather than duplicates.
    await cmd.importBackup(userId, parsed.data, "2026-11-24");
    expect(await q.getAllLogs(userId)).toHaveLength(2);

    // Export → parse gives back what we imported.
    const again = parseBackup(
      toBackupJson({ ...parsed.data, logs, checkins: await q.getCheckIns(userId) }),
    );
    expect(again.ok && again.data.logs).toEqual(parsed.data.logs);
  });

  it("reset removes all data but keeps the account", async () => {
    await cmd.saveProfile(userId, DEFAULT_PROFILE, "2026-11-24");
    await cmd.saveSet(userId, "2026-11-23", "push", press, 0, { w: 22.5, r: 8, d: true });
    await cmd.resetAllData(userId);
    const counts = await db.execute(sql`
      select (select count(*) from profiles)::int p, (select count(*) from day_logs)::int d,
             (select count(*) from set_entries)::int s, (select count(*) from users)::int u`);
    expect(counts.rows[0]).toEqual({ p: 0, d: 0, s: 0, u: 1 });
  });
});

describe("food and activity diary", () => {
  const text = "lunch 3 roti, dal. 20 min cycling, 9000 steps";
  const diary = () => ({
    text,
    parsed: parseDiary(text),
    foods: [foodItem("roti", 3, null, "Lunch"), foodItem("dal", 1, null, "Lunch"), foodItem("samosa", 1, null, "Snack")],
    acts: [{ a: "cycle", min: 20, reps: null }],
    steps: 9000,
  });

  it("saves lines in order with steps, keeps the message for training, and appends a second message", async () => {
    await cmd.saveDiary(userId, "2026-11-24", "rest", diary());
    await cmd.saveDiary(userId, "2026-11-24", "rest", { ...diary(), foods: [foodItem("chai", 1, null, "Meal 3")], acts: [], steps: null });
    const log = (await q.getDayLog(userId, "2026-11-24"))!;
    expect(log.food!.map((x) => [x.f, x.ml, x.k])).toEqual([
      ["roti", "Lunch", 300],
      ["dal", "Lunch", 105],
      ["samosa", "Snack", 270],
      ["chai", "Meal 3", 75],
    ]);
    expect(log.act).toEqual([{ id: expect.any(String), a: "cycle", min: 20, reps: null }]);
    expect(log.hab.steps).toBe(9000); // a message without steps leaves them alone
    const msgs = await q.getDiary(userId);
    expect(msgs).toHaveLength(2);
    expect(msgs[0]).toMatchObject({ date: "2026-11-24", text, v: PARSER_VERSION, parsed: { steps: 9000 }, saved: { steps: 9000 } });
  });

  it("keeps a lean training copy and learns the user's corrections", async () => {
    const t = "lunch 2 roti, khakhra";
    const parsed = parseDiary(t);
    await cmd.saveDiary(userId, "2026-11-24", "rest", {
      text: t,
      parsed,
      foods: [foodItem("roti", 2, null, "Lunch"), foodItem("thepla", 1, null, "Lunch")],
      acts: [],
      steps: null,
      links: [{ phrase: "khakhra", f: "thepla" }],
    });
    const [m] = await q.getDiary(userId);
    expect(m.parsed).toEqual({ items: [{ f: "roti", q: 2, u: null, span: "roti", conf: "ok" }], acts: [], steps: null, unknown: ["khakhra"] });
    expect(m.saved).toEqual({
      items: [
        { f: "roti", q: 2, u: null, ml: "Lunch" },
        { f: "thepla", q: 1, u: null, ml: "Lunch" },
      ],
      acts: [],
      steps: null,
      links: [{ phrase: "khakhra", f: "thepla" }],
    });
    expect(await q.getFoodAliases(userId)).toEqual([{ phrase: "khakhra", f: "thepla" }]);

    // The same correction again counts up; a new answer replaces the old one.
    await cmd.saveDiary(userId, "2026-11-25", "rest", { text: "khakhra", parsed: parseDiary("khakhra"), foods: [], acts: [], steps: null, links: [{ phrase: "khakhra", f: "upma" }] });
    expect(await q.getFoodAliases(userId)).toEqual([{ phrase: "khakhra", f: "upma" }]);
    expect(await q.getFrequentFoods(userId, "2026-11-01")).toEqual(expect.arrayContaining(["roti", "thepla"]));

    // Another user's links are their own.
    expect(await q.getFoodAliases(await newUser("other@example.com"))).toEqual([]);
  });

  it("stores verified outside foods once and logs them with a name snapshot", async () => {
    const ext = verifyExternal({
      code: "8901262153331",
      product_name: "Amul Protein Blueberry Shake",
      brands: ["xx:Amul"],
      serving_quantity: 200,
      nutriments: { "energy-kcal_100g": 69, proteins_100g: 10, carbohydrates_100g: 9.5, fat_100g: 0.75 },
    })!;
    const [ref] = await cmd.saveExternalFoods("off", [ext]);
    expect(await cmd.saveExternalFoods("off", [ext])).toEqual([ref]); // upsert, same row
    const cached = (await q.getExternalFoods([ref, "x:not-a-uuid", "roti"])).get(ref)!;
    expect(cached).toMatchObject({ n: ext.n, brand: "Amul", servingG: 200, k: 69 });

    await cmd.saveDiary(userId, "2026-11-24", "rest", { text: "1 amul shake", parsed: parseDiary("1 amul shake"), foods: [extFoodItem(ref, cached, 1, null, "Meal 1")], acts: [], steps: null });
    const log = (await q.getDayLog(userId, "2026-11-24"))!;
    expect(log.food).toEqual([expect.objectContaining({ f: ref, n: ext.n, k: 138, p: 20 })]);
  });

  it("only deletes entries that belong to the user", async () => {
    await cmd.saveDiary(userId, "2026-11-24", "rest", diary());
    const other = await newUser("other@example.com");
    const { food, act } = (await q.getDayLog(userId, "2026-11-24"))!;
    await cmd.deleteFoodEntry(other, food![0].id!);
    await cmd.deleteActivityEntry(other, act![0].id!);
    expect((await q.getDayLog(userId, "2026-11-24"))!.food).toHaveLength(3);
    await cmd.deleteFoodEntry(userId, food![0].id!);
    await cmd.deleteActivityEntry(userId, act![0].id!);
    const after = (await q.getDayLog(userId, "2026-11-24"))!;
    expect(after.food!.map((x) => x.f)).toEqual(["dal", "samosa"]);
    expect(after.act).toEqual([]);
  });

  it("round-trips through a backup, and reset removes it", async () => {
    await cmd.saveProfile(userId, DEFAULT_PROFILE, "2026-11-01");
    await cmd.saveDiary(userId, "2026-11-24", "rest", diary());
    const logs = await q.getAllLogs(userId);
    const msgs = await q.getDiary(userId);
    const json = toBackupJson({
      profile: DEFAULT_PROFILE,
      settings: DEFAULT_SETTINGS,
      adjLog: [],
      logs,
      checkins: [],
      diary: msgs.map((m) => ({ date: m.date, text: m.text, v: m.v, at: m.at.toISOString() })),
    });
    const parsed = parseBackup(json);
    if (!parsed.ok) throw new Error(parsed.error);
    await cmd.importBackup(userId, parsed.data, "2026-11-24");
    const back = (await q.getDayLog(userId, "2026-11-24"))!;
    expect(back.food!.map((x) => [x.f, x.q, x.ml, x.k])).toEqual(logs[0].food!.map((x) => [x.f, x.q, x.ml, x.k]));
    expect(back.act!.map((x) => x.a)).toEqual(["cycle"]);
    expect(back.hab.steps).toBe(9000);
    expect((await q.getDiary(userId)).map((m) => m.text)).toEqual([text]);

    await cmd.resetAllData(userId);
    const counts = await db.execute(sql`
      select (select count(*) from food_entries)::int f, (select count(*) from activity_entries)::int a,
             (select count(*) from diary_entries)::int m`);
    expect(counts.rows[0]).toEqual({ f: 0, a: 0, m: 0 });
  });
});

describe("login throttling", () => {
  it("locks an email after 5 failures in the window, and clears on success", async () => {
    const keys = [throttleKey("email", "alex@example.com")];
    for (let i = 0; i < 4; i++) await recordFailure(keys);
    expect(await lockedFor(keys)).toBe(0);
    await recordFailure(keys);
    expect(await lockedFor(keys)).toBe(15);
    await clearFailures(keys);
    expect(await lockedFor(keys)).toBe(0);
  });

  it("gives a shared IP more room (20) than one account (5)", async () => {
    const ip = [throttleKey("ip", "203.0.113.7")];
    for (let i = 0; i < 19; i++) await recordFailure(ip);
    expect(await lockedFor(ip)).toBe(0);
    await recordFailure(ip);
    expect(await lockedFor(ip)).toBe(15);
  });

  it("hashes keys, so raw emails and IPs are never stored", async () => {
    await recordFailure([throttleKey("email", "Alex@Example.com")]);
    const rows = await db.execute<{ key: string }>(sql`select key from auth_throttle`).then((r) => r.rows);
    expect(rows[0].key).toMatch(/^[0-9a-f]{64}$/);
    expect(throttleKey("email", "alex@example.com").key).toBe(rows[0].key); // case-insensitive
  });
});
