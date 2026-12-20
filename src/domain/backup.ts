import { z } from "zod";
import { ISO_DATE, monday } from "./dates";
import { num } from "./num";
import { ACTIVITIES, NUTRI, UNIT_G, foodItem, type ActItem, type FoodItem, type Unit } from "./nutrition";
import { ALL_SLOTS, DAY_TYPES } from "./plan";
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from "./profile";
import type {
  CheckIn,
  Checklists,
  DayLog,
  DayType,
  Equipment,
  ExerciseEntry,
  InjuryKey,
  Profile,
  Rir,
  Settings,
} from "./types";

/**
 * Backup format shared with the v1 single-file app ("ppl-fit", v1), so data
 * moves both ways: paste a v1 backup here, or take an export from here back
 * to v1. Input is untrusted, so every field is validated and clamped, and
 * unknown keys are dropped.
 */

export const BACKUP_APP = "ppl-fit";
export const BACKUP_VERSION = 1;
const MAX_BYTES = 5_000_000;

export interface BackupData {
  profile: (Profile & { created?: string }) | null;
  settings: Settings;
  adjLog: { date: string; d: number }[];
  logs: DayLog[];
  checkins: CheckIn[];
  /** Diary messages as typed (training data). */
  diary: { date: string; text: string; v: number; at?: string }[];
}

const looseRecord = z.record(z.string(), z.unknown());
const envelope = z
  .object({
    profile: looseRecord.nullable().optional(),
    settings: looseRecord.nullable().optional(),
    logs: looseRecord.nullable().optional(),
    checkins: z.array(z.unknown()).nullable().optional(),
    diary: z.array(z.unknown()).nullable().optional(),
  })
  .refine((j) => "logs" in j || "profile" in j || "checkins" in j, {
    message: "this does not look like a backup from this app.",
  });

const RIRS: Rir[] = ["0", "1-2", "3+"];
const EQUIPMENT: Equipment[] = ["bb", "sm", "db", "mc", "cb", "bw"];
const INJURIES: InjuryKey[] = ["apt", "shoulder", "lowback", "knee", "elbow"];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown, max = 500) => (typeof v === "string" ? v.slice(0, max) : v == null ? "" : String(v).slice(0, max));
const clamp = (v: number | null, lo: number, hi: number) => (v == null ? null : Math.min(hi, Math.max(lo, v)));
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  list.includes(v as T) ? (v as T) : fallback;
const isoOrNull = (v: unknown) => (typeof v === "string" && ISO_DATE.test(v) ? v : null);

function boolMap(v: unknown, maxKeys = 20): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (!isObj(v)) return out;
  for (const [k, x] of Object.entries(v).slice(0, maxKeys)) if (/^\d{1,2}$/.test(k) && x) out[k] = true;
  return out;
}

function parseProfile(x: Record<string, unknown>): BackupData["profile"] {
  const d = DEFAULT_PROFILE;
  const n = (k: string, lo: number, hi: number, fb: number) => clamp(num(x[k]), lo, hi) ?? fb;
  const inj = Object.fromEntries(INJURIES.map((k) => [k, isObj(x.inj) ? !!x.inj[k] : d.inj[k]])) as Profile["inj"];
  const lifts: Profile["lifts"] = {};
  if (isObj(x.lifts)) {
    for (const [name, v] of Object.entries(x.lifts).slice(0, 20)) {
      if (!isObj(v)) continue;
      const w = clamp(num(v.w), 0, 500);
      const r = clamp(num(v.r), 1, 100);
      if (w && r) lifts[str(name, 120)] = { w, r };
    }
  }
  const gd = Math.round(n("gymDays", 3, 5, d.gymDays));
  return {
    name: str(x.name ?? d.name, 80) || d.name,
    age: Math.round(n("age", 14, 90, d.age)),
    sex: oneOf(x.sex, ["male", "female"] as const, d.sex),
    height: n("height", 120, 230, d.height),
    weight: n("weight", 35, 250, d.weight),
    waist: clamp(num(x.waist), 15, 80),
    goal: oneOf(x.goal, ["recomp", "fatloss", "gain", "football"] as const, d.goal),
    exp: oneOf(x.exp, ["lt6", "6to24", "gt24"] as const, d.exp),
    gymDays: gd as 3 | 4 | 5,
    session: str(x.session ?? d.session, 20),
    footballPerWeek: str(x.footballPerWeek ?? d.footballPerWeek, 20),
    footballLen: Math.round(n("footballLen", 0, 240, d.footballLen)),
    af: n("af", 1.1, 2, d.af),
    steps: str(x.steps ?? d.steps, 20),
    sleep: n("sleep", 0, 16, d.sleep),
    eggs: Math.round(n("eggs", 0, 30, d.eggs)),
    wheyG: n("wheyG", 0, 60, d.wheyG),
    scoops: n("scoops", 0, 6, d.scoops),
    creatine: n("creatine", 0, 25, d.creatine),
    inj,
    injNote: str(x.injNote),
    medical: str(x.medical ?? "none") || "none",
    avoid: str(x.avoid),
    lifts,
    created: isoOrNull(x.created) ?? undefined,
  };
}

function parseSettings(x: Record<string, unknown> | null | undefined): { settings: Settings; adjLog: BackupData["adjLog"] } {
  const d = DEFAULT_SETTINGS;
  if (!x) return { settings: structuredClone(d), adjLog: [] };
  const choice: Record<string, number> = {};
  if (isObj(x.choice)) {
    for (const [sid, v] of Object.entries(x.choice)) {
      const i = num(v);
      if (ALL_SLOTS[sid] && i != null && Number.isInteger(i) && i >= 0 && i < ALL_SLOTS[sid].opts.length) choice[sid] = i;
    }
  }
  const inc = { ...d.inc };
  if (isObj(x.inc)) for (const k of EQUIPMENT) { const v = clamp(num(x.inc[k]), 0, 20); if (v != null) inc[k] = v; }
  const office = Array.isArray(x.office)
    ? [...new Set(x.office.map(num).filter((w): w is number => w != null && Number.isInteger(w) && w >= 0 && w <= 6))]
    : d.office;
  const adjLog = Array.isArray(x.adjLog)
    ? x.adjLog
        .filter(isObj)
        .map((a) => ({ date: isoOrNull(a.date), d: clamp(num(a.d), -2000, 2000) }))
        .filter((a): a is { date: string; d: number } => !!a.date && a.d != null)
        .slice(0, 500)
    : [];
  return {
    settings: {
      choice,
      calAdj: Math.round(clamp(num(x.calAdj), -2000, 2000) ?? 0),
      lastAdj: isoOrNull(x.lastAdj),
      office,
      friFlip: !!x.friFlip,
      inc,
    },
    adjLog,
  };
}

function parseLog(date: string, x: Record<string, unknown>): DayLog {
  const ex: Record<string, ExerciseEntry> = {};
  if (isObj(x.ex)) {
    for (const [sid, e] of Object.entries(x.ex)) {
      const slot = ALL_SLOTS[sid];
      if (!slot || !isObj(e)) continue;
      const optRaw = num(e.opt);
      const opt = optRaw != null && Number.isInteger(optRaw) && slot.opts[optRaw] ? optRaw : 0;
      const sets = (Array.isArray(e.sets) ? e.sets : []).slice(0, 10).map((s) =>
        isObj(s) ? { w: clamp(num(s.w), 0, 1000), r: clamp(num(s.r), 0, 1000), d: !!s.d } : null,
      );
      ex[sid] = { n: str(e.n, 120) || slot.opts[opt].n, opt, sets, rir: oneOf(e.rir, RIRS, "1-2") };
    }
  }
  const h = isObj(x.hab) ? x.hab : {};
  const fb = isObj(x.fb) ? x.fb : {};
  const checks: Checklists = {};
  for (const g of ["wu", "cd", "rs"] as const) {
    const m = boolMap(x[g]);
    if (Object.keys(m).length) checks[g] = m;
  }
  const energy = clamp(num(h.energy), 1, 5);
  const int = clamp(num(fb.int), 1, 5);
  const steps = clamp(num(h.steps), 0, 100000);
  // Catalog macros are recomputed; a backup's numbers are not trusted. Outside
  // foods have no catalog entry, so their saved snapshot is kept, range-checked.
  const food: FoodItem[] = (Array.isArray(x.food) ? x.food : []).slice(0, 100).flatMap((it): FoodItem[] => {
    if (!isObj(it) || typeof it.f !== "string") return [];
    const q = clamp(num(it.q), 0, 5000);
    const u = typeof it.u === "string" && Object.hasOwn(UNIT_G, it.u) ? (it.u as Unit) : null;
    const ml = str(it.ml, 30) || "Meal 1";
    if (!q) return [];
    if (Object.hasOwn(NUTRI, it.f)) return [foodItem(it.f, q, u, ml)];
    if (!/^x:[0-9a-f-]{36}$/.test(it.f)) return [];
    const n = str(it.n, 80).trim();
    const k = clamp(num(it.k), 0, 10000);
    const m = (v: unknown) => clamp(num(v), 0, 1000) ?? 0;
    return n && k != null ? [{ f: it.f, n, q, u, ml, sv: clamp(num(it.sv), 0, 1000) ?? 1, p: m(it.p), c: m(it.c), fat: m(it.fat), fb: m(it.fb), k: Math.round(k) }] : [];
  });
  const act: ActItem[] = (Array.isArray(x.act) ? x.act : []).slice(0, 50).flatMap((it) => {
    if (!isObj(it) || typeof it.a !== "string" || !Object.hasOwn(ACTIVITIES, it.a)) return [];
    const min = clamp(num(it.min), 0, 600);
    const reps = clamp(num(it.reps), 0, 5000);
    return [{ a: it.a, min: min == null ? null : Math.round(min), reps: reps == null ? null : Math.round(reps) }];
  });
  return {
    date,
    type: oneOf(x.type, DAY_TYPES as readonly DayType[], "rest"),
    ex,
    hab: {
      eggs: clamp(num(h.eggs), 0, 50),
      whey: clamp(num(h.whey), 0, 10),
      creatine: !!h.creatine,
      water: clamp(num(h.water), 0, 15),
      sleep: clamp(num(h.sleep), 0, 24),
      kcal: clamp(num(h.kcal), 0, 10000),
      energy: energy == null ? null : Math.round(energy),
      other: clamp(num(h.other), 0, 1000),
      steps: steps == null ? null : Math.round(steps),
    },
    fb: { min: clamp(num(fb.min), 0, 300), int: int == null ? null : Math.round(int) },
    checks,
    food,
    act,
  };
}

function parseCheckin(x: unknown): CheckIn | null {
  if (!isObj(x) || typeof x.wk !== "string" || !ISO_DATE.test(x.wk)) return null;
  const weight = clamp(num(x.weight), 30, 300);
  if (!weight) return null;
  const energy = clamp(num(x.energy), 1, 5);
  return {
    wk: monday(x.wk),
    date: isoOrNull(x.date) ?? x.wk,
    weight,
    waist: clamp(num(x.waist), 15, 80),
    sleep: clamp(num(x.sleep), 0, 24),
    energy: energy == null ? null : Math.round(energy),
    notes: str(x.notes, 1000),
    deload: !!x.deload,
  };
}

export type ParseResult = { ok: true; data: BackupData } | { ok: false; error: string };

export function parseBackup(txt: string): ParseResult {
  if (txt.length > MAX_BYTES) return { ok: false, error: "the backup is too large (over 5 MB)." };
  let j: unknown;
  try {
    j = JSON.parse(txt);
  } catch {
    return { ok: false, error: "that is not valid JSON." };
  }
  const env = envelope.safeParse(j);
  if (!env.success) return { ok: false, error: env.error.issues[0]?.message ?? "this does not look like a backup from this app." };
  const b = env.data;
  const { settings, adjLog } = parseSettings(b.settings);
  const logs: DayLog[] = [];
  if (b.logs) {
    for (const [k, v] of Object.entries(b.logs)) if (ISO_DATE.test(k) && isObj(v)) logs.push(parseLog(k, v));
  }
  const seen = new Set<string>();
  const checkins: CheckIn[] = [];
  for (const c of (b.checkins ?? []).map(parseCheckin)) {
    if (c && !seen.has(c.wk)) {
      seen.add(c.wk);
      checkins.push(c);
    }
  }
  const diary = (b.diary ?? []).slice(0, 10000).flatMap((m) => {
    const date = isObj(m) ? isoOrNull(m.date) : null;
    if (!isObj(m) || !date || typeof m.text !== "string" || !m.text.trim()) return [];
    const at = typeof m.at === "string" && !Number.isNaN(Date.parse(m.at)) ? new Date(m.at).toISOString() : undefined;
    return [{ date, text: m.text.slice(0, 2000), v: Math.round(clamp(num(m.v), 0, 1000) ?? 0), at }];
  });
  return {
    ok: true,
    data: { profile: b.profile ? parseProfile(b.profile) : null, settings, adjLog, logs, checkins, diary },
  };
}

/** Serialize to the v1 backup shape (readable by the v1 app's Restore). */
export function toBackupJson(d: BackupData, exportedAt = new Date()): string {
  const logs: Record<string, unknown> = {};
  for (const L of d.logs) {
    const ex: Record<string, unknown> = {};
    for (const [sid, e] of Object.entries(L.ex)) {
      ex[sid] = {
        n: e.n,
        opt: e.opt,
        rir: e.rir,
        sets: e.sets.map((s) => (s ? { w: s.w ?? "", r: s.r ?? "", ...(s.d ? { d: true } : {}) } : null)),
      };
    }
    const hab = Object.fromEntries(Object.entries(L.hab).filter(([, v]) => v != null && v !== false));
    const fb = Object.fromEntries(Object.entries(L.fb).filter(([, v]) => v != null));
    logs[L.date] = {
      type: L.type,
      ex,
      wu: L.checks.wu ?? {},
      cd: L.checks.cd ?? {},
      rs: L.checks.rs ?? {},
      hab,
      fb,
      ...(L.food?.length ? { food: L.food.map(({ id: _id, ...x }) => (x.n ? x : { f: x.f, q: x.q, u: x.u, ml: x.ml })) } : {}),
      ...(L.act?.length ? { act: L.act.map(({ a, min, reps }) => ({ a, min, reps })) } : {}),
    };
  }
  return JSON.stringify({
    app: BACKUP_APP,
    v: BACKUP_VERSION,
    exported: exportedAt.toISOString(),
    profile: d.profile,
    settings: { ...d.settings, adjLog: d.adjLog },
    logs,
    checkins: d.checkins,
    ...(d.diary.length ? { diary: d.diary } : {}),
  });
}
