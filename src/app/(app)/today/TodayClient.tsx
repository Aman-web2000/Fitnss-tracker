"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { HowTo, InfoButton } from "@/components/client/HowTo";
import { useRestTimer } from "@/components/client/RestTimer";
import { useToast } from "@/components/client/Toast";
import { SaveIndicator, usePersist } from "@/components/client/usePersist";
import { Bar, Callout, Card, CheckIcon, Disclosure, RichText, StatTile, cx } from "@/components/ui";
import { addD, fmtShort } from "@/domain/dates";
import { GUIDES } from "@/domain/guide";
import { num } from "@/domain/num";
import { DAY_LABEL, DAY_TYPES, INJ_LABEL, PLAN, REST_MOB, clashes, isGymType, optionFor, type Slot } from "@/domain/plan";
import type { Suggestion } from "@/domain/progression";
import { dietTypeOf } from "@/domain/targets";
import { dayEnergy, type Body } from "@/domain/energy";
import { countOn, dayProtein } from "@/domain/training";
import type { ChecklistGroup, DayLog, DayType, DietType, ExerciseEntry, Habits, Injuries, Rir, Session, SetEntry } from "@/domain/types";
import {
  patchHabitsAction,
  saveSetAction,
  setChecklistAction,
  setDayTypeAction,
  setFootballAction,
  setRirAction,
  swapExerciseAction,
} from "@/server/actions/app";

export interface SlotAdvice {
  sg: Suggestion;
  last: Session | null;
}

interface Props {
  date: string;
  today: string;
  planned: DayType;
  office: boolean;
  initialLog: DayLog | null;
  choice: Record<string, number>;
  advice: Record<string, SlotAdvice[]>;
  profile: { inj: Injuries; wheyG: number; creatine: number; eggs: number; scoops: number; sleep: number };
  targets: { P: number; water: Record<DietType, number>; k: Record<DietType, number> };
  body: Body;
  checkInDue: string | null;
  deload: number;
  streak: number;
  welcome: string | null;
}

const emptyLog = (date: string, type: DayType): DayLog => ({ date, type, ex: {}, hab: {}, fb: {}, checks: {} });
const SLEEP_TARGET = 8;
const fmt = (v: number | null | undefined) => (v == null ? "" : String(v));

export function TodayClient(props: Props) {
  const { date, today, planned, office, advice, profile, targets: T } = props;
  const [log, setLog] = useState<DayLog>(() => props.initialLog ?? emptyLog(date, planned));
  const toast = useToast();
  const rest = useRestTimer();
  const router = useRouter();
  const { save, flush, status } = usePersist((m) => toast(m, "error"));

  useEffect(() => {
    if (props.welcome) toast(props.welcome);
  }, [props.welcome, toast]);

  const update = (fn: (d: DayLog) => void) =>
    setLog((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

  const type = log.type;
  const dt = dietTypeOf(type);
  const isToday = date === today;
  const protein = dayProtein(log, profile.wheyG);
  const water = num(log.hab.water) ?? 0;
  const sleep = num(log.hab.sleep);

  // ---------- handlers ----------
  const setType = (t: DayType) => {
    update((d) => void (d.type = t));
    save("type", () => setDayTypeAction(date, t));
  };

  const toggleCheck = (g: ChecklistGroup, i: number) => {
    const on = !log.checks[g]?.[i];
    update((d) => {
      const m = (d.checks[g] ??= {});
      if (on) m[i] = true;
      else delete m[i];
    });
    save(`chk:${g}:${i}`, () => setChecklistAction(date, g, i, on));
  };

  const patchHabits = (patch: Habits, delay = 0) => {
    update((d) => Object.assign(d.hab, patch));
    const key = "hab:" + Object.keys(patch).sort().join(",");
    save(key, () => patchHabitsAction(date, patch), delay, "hab");
  };

  const setFb = (fb: { min?: number | null; int?: number | null }, delay = 0) => {
    update((d) => Object.assign(d.fb, fb));
    save("fb:" + Object.keys(fb).join(","), () => setFootballAction(date, fb), delay, "fb");
  };

  return (
    <>
      <header className="flex items-end justify-between gap-3 pt-1">
        <div className="min-w-0">
          {office ? <div className="text-[13px] font-semibold uppercase text-muted">Office day</div> : null}
          <h1 className="display truncate text-[44px] uppercase">{DAY_LABEL[type]} day</h1>
        </div>
        <div className="flex flex-col items-end">
          <span className="display text-[30px] text-accent">{props.streak}</span>
          <span className="text-[11px] text-muted">week streak</span>
        </div>
      </header>

      <div className="flex items-center gap-2">
        <Link href={`/today?date=${addD(date, -1)}`} aria-label="Previous day" className="grid size-10 place-items-center rounded-field border border-line bg-card text-[20px]">‹</Link>
        <div className="flex-1 text-center text-[13px] text-muted">
          <input
            type="date"
            aria-label="Go to date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && router.push(`/today?date=${e.target.value}`)}
            className="mb-0.5 h-8 rounded-field border border-line bg-card px-2 text-[14px] font-semibold text-ink"
          />
          <br />
          {isToday ? "Today" : date > today ? "Upcoming" : "Past day"} · planned {DAY_LABEL[planned]}
          {!isToday ? (
            <>
              {" · "}
              <Link href="/today" className="font-semibold text-accent">Back to today</Link>
            </>
          ) : null}
        </div>
        <Link href={`/today?date=${addD(date, 1)}`} aria-label="Next day" className="grid size-10 place-items-center rounded-field border border-line bg-card text-[20px]">›</Link>
      </div>

      {date < today ? (
        <Callout tone="info">
          <b>Filling in {fmtShort(date)}.</b> Everything you enter saves to that day, and next sessions’ targets use it.
        </Callout>
      ) : null}

      {/* One callout at a time: deload is more urgent than a check-in. */}
      {props.deload ? (
        <Callout tone="warn">
          <b>Deload week suggested:</b> {props.deload} hard weeks in a row. Same exercises with about half the sets and 10% less weight for one week, then tick “deload week” in your check-in.
        </Callout>
      ) : props.checkInDue ? (
        <Callout tone="warn">
          <b>{props.checkInDue === "first" ? "Weekly check-in:" : "Check-in due:"}</b>{" "}
          {props.checkInDue === "first" ? "do your first one to set your starting weight. " : `last one was ${fmtShort(props.checkInDue)}. `}
          <Link href="/progress#checkin" className="font-semibold text-accent">Check in →</Link>
        </Callout>
      ) : null}

      <div role="radiogroup" aria-label="Day type" className="grid grid-cols-5 gap-1.5">
        {DAY_TYPES.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={t === type}
            onClick={() => setType(t)}
            className={cx(
              "h-10 rounded-field text-[13px] max-[360px]:text-[12px]",
              t === type ? "bg-accent font-extrabold text-base" : "border border-line bg-card font-semibold text-ink-2",
            )}
          >
            {DAY_LABEL[t]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-2">
        <StatTile label="Protein" value={Math.round(protein)} of={T.P} pct={(protein / T.P) * 100} />
        <StatTile label="Water L" value={water} of={T.water[dt]} pct={(water / T.water[dt]) * 100} color="bg-water" />
        <StatTile label="Sleep h" value={sleep ?? "–"} of={SLEEP_TARGET} pct={((sleep ?? 0) / SLEEP_TARGET) * 100} color="bg-sleep" />
      </div>

      {isGymType(type) ? (
        <GymDay
          key={type}
          type={type}
          log={log}
          update={update}
          save={save}
          flush={flush}
          date={date}
          choice={props.choice}
          advice={advice}
          inj={profile.inj}
          onRest={isToday ? rest.start : () => {}} // no rest timer when back-filling
          toggleCheck={toggleCheck}
        />
      ) : type === "football" ? (
        <FootballDay log={log} choice={props.choice} setFb={setFb} toggleCheck={toggleCheck} />
      ) : (
        <Card>
          <h3 className="display text-[22px] uppercase">Rest day</h3>
          <p className="mb-2 text-[14px] text-muted">Recovery is where muscle is built. Easy movement only.</p>
          <Checklist items={REST_MOB} on={log.checks.wu} onToggle={(i) => toggleCheck("wu", i)} />
        </Card>
      )}

      <FoodLink date={date} kcal={dayEnergy(log, props.body, T.k[dt], profile.wheyG).intake?.k ?? null} target={T.k[dt]} />

      <HabitsCard log={log} profile={profile} T={T} dt={dt} patch={patchHabits} status={status} />

      <p className="text-[12px] text-dim">Stop and see a doctor for sharp pain, dizziness or chest pain. Everything saves as you type.</p>
    </>
  );
}

/** Food logging lives on its own tab; Today only shows where the day stands. */
function FoodLink({ date, kcal, target }: { date: string; kcal: number | null; target: number }) {
  const f = (x: number) => Math.round(x).toLocaleString("en-IN");
  return (
    <Link href={`/food?date=${date}`} className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-card px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="display block text-[20px] uppercase">Food</span>
        <span className="block text-[14px] text-muted">{kcal == null ? "Nothing logged yet" : `${f(kcal)} of ${f(target)} kcal`}</span>
      </span>
      <span className="text-[14px] font-bold text-accent">Log food →</span>
    </Link>
  );
}

// ---------------------------------------------------------------- gym day

type Save = ReturnType<typeof usePersist>["save"];

function GymDay({
  type,
  log,
  update,
  save,
  flush,
  date,
  choice,
  advice,
  inj,
  onRest,
  toggleCheck,
}: {
  type: "push" | "pull" | "legs";
  log: DayLog;
  update: (fn: (d: DayLog) => void) => void;
  save: Save;
  flush: () => void;
  date: string;
  choice: Record<string, number>;
  advice: Record<string, SlotAdvice[]>;
  inj: Injuries;
  onRest: (s: number) => void;
  toggleCheck: (g: ChecklistGroup, i: number) => void;
}) {
  const pl = PLAN[type];
  return (
    <>
      <Disclosure summary="Step 1 · Warm-up" badge={countOn(log.checks.wu, pl.warm.length)}>
        <Checklist items={pl.warm} on={log.checks.wu} onToggle={(i) => toggleCheck("wu", i)} />
      </Disclosure>
      <h2 className="display text-[22px] uppercase">Step 2 · Exercises, in this order</h2>
      {pl.slots.map((slot, idx) => (
        <ExerciseCard
          key={slot.id}
          slot={slot}
          n={idx + 1}
          total={pl.slots.length}
          entry={log.ex[slot.id]}
          defaultChoice={choice[slot.id]}
          advice={advice[slot.id]}
          inj={inj}
          date={date}
          update={update}
          save={save}
          flush={flush}
          onRest={onRest}
        />
      ))}
      <Disclosure summary="Step 3 · Cool-down stretches" badge={countOn(log.checks.cd, pl.cool.length)}>
        <Checklist items={pl.cool} on={log.checks.cd} onToggle={(i) => toggleCheck("cd", i)} />
      </Disclosure>
    </>
  );
}

function ExerciseCard({
  slot,
  n,
  total,
  entry,
  defaultChoice,
  advice,
  inj,
  date,
  update,
  save,
  flush,
  onRest,
}: {
  slot: Slot;
  n: number;
  total: number;
  entry: ExerciseEntry | undefined;
  defaultChoice: number | undefined;
  advice: SlotAdvice[];
  inj: Injuries;
  date: string;
  update: (fn: (d: DayLog) => void) => void;
  save: Save;
  flush: () => void;
  onRest: (s: number) => void;
}) {
  const { i, o } = optionFor(slot, entry?.opt, defaultChoice);
  const E = entry && entry.n === o.n ? entry : undefined;
  const { sg, last } = advice[i];
  const fl = clashes(o, inj);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const chain = `slot:${slot.id}`;
  const howToId = useId();
  const [howToFor, setHowToFor] = useState<string | null>(null);
  const showHowTo = howToFor === o.n;

  /** Get (or start fresh) this slot's entry for the current option, then mutate. */
  const withEntry = (d: DayLog, fn: (e: ExerciseEntry) => void) => {
    let e = d.ex[slot.id];
    if (!e || e.n !== o.n) e = d.ex[slot.id] = { n: o.n, opt: i, sets: [], rir: "1-2" };
    fn(e);
  };

  const persistSet = (k: number, v: SetEntry, delay: number) =>
    save(`set:${slot.id}:${k}`, () => saveSetAction(date, slot.id, i, k, { w: v.w, r: v.r, d: v.d }), delay, chain);

  const current = (k: number): SetEntry => E?.sets[k] ?? { w: null, r: null, d: false };

  const onInput = (k: number, f: "w" | "r", raw: string) => {
    setDrafts((s) => ({ ...s, [`${k}${f}`]: raw }));
    const v = { ...current(k), [f]: num(raw) };
    // Entering a weight pre-fills the target reps; overwrite them if you did a different number.
    if (f === "w" && v.r == null && v.w != null && sg.reps[k] != null && drafts[`${k}r`] == null) v.r = sg.reps[k];
    update((d) => withEntry(d, (e) => void (e.sets[k] = v)));
    persistSet(k, v, 700);
  };

  const onDone = (k: number) => {
    const cur = current(k);
    const v: SetEntry = cur.d
      ? { ...cur, d: false }
      : { w: cur.w ?? sg.w, r: cur.r ?? sg.reps[k] ?? null, d: true };
    if (!cur.d) onRest(slot.restS);
    setDrafts((s) => {
      const c = { ...s };
      delete c[`${k}w`];
      delete c[`${k}r`];
      return c;
    });
    update((d) => withEntry(d, (e) => void (e.sets[k] = v)));
    persistSet(k, v, 0);
  };

  const onRir = (v: Rir) => {
    update((d) => withEntry(d, (e) => void (e.rir = v)));
    save(`rir:${slot.id}`, () => setRirAction(date, slot.id, i, v), 0, chain);
  };

  const onSwap = (j: number) => {
    flush(); // pending set saves for the old exercise go first, in order
    update((d) => {
      const prev = d.ex[slot.id];
      const hasData = prev?.sets.some((s) => s && num(s.r));
      if (prev && hasData) {
        prev.n = slot.opts[j].n;
        prev.opt = j;
      } else d.ex[slot.id] = { n: slot.opts[j].n, opt: j, sets: [], rir: "1-2" };
    });
    setDrafts({});
    save(`swap:${slot.id}`, () => swapExerciseAction(date, slot.id, j), 0, chain);
  };

  const rir = E?.rir ?? "1-2";
  const repsLabel = slot.unit === "s" ? "sec" : "reps";
  return (
    <section className="flex flex-col gap-2.5 rounded-card border border-line bg-card p-4" aria-label={slot.name}>
      <div className="flex items-baseline justify-between gap-2 text-[12px] font-semibold text-muted">
        <span className="uppercase">
          {n} / {total} · {slot.name}
        </span>
        <span className="font-normal">Rest {slot.rest}</span>
      </div>
      <div className="flex items-start gap-2">
        <h3 className="display flex-1 text-[28px] uppercase">{o.n}</h3>
        <InfoButton name={o.n} open={showHowTo} controls={howToId} onClick={() => setHowToFor(showHowTo ? null : o.n)} />
        {/* Compact pill; the real <select> sits invisibly on top so phones show their native picker. */}
        <label className="relative mt-0.5 flex h-9 shrink-0 items-center gap-1.5 rounded-field border border-line bg-base px-3 text-[13px] font-semibold text-ink-2 focus-within:ring-2 focus-within:ring-accent">
          <span aria-hidden>#{i + 1}</span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            <path d="M7 4v16M7 4L3 8M7 4l4 4M17 20V4M17 20l-4-4M17 20l4-4" />
          </svg>
          <span aria-hidden>Swap</span>
          <select
            aria-label={`Swap exercise for ${slot.name}`}
            value={i}
            onChange={(e) => onSwap(Number(e.target.value))}
            className="absolute inset-0 cursor-pointer opacity-0"
          >
            {slot.opts.map((x, j) => (
              <option key={j} value={j}>
                #{j + 1} {x.n}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
        <span>
          {slot.sets} × {slot.lo}–{slot.hi} {slot.unit === "s" ? "s" : ""} · {slot.rir}
        </span>
        {fl.length ? (
          <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[12px] font-semibold text-warn">Check: {fl.map((f) => INJ_LABEL[f]).join(", ")}</span>
        ) : null}
      </div>
      {showHowTo ? <HowTo id={howToId} name={o.n} guide={GUIDES[o.n]} /> : null}
      <div className="text-[13px] text-muted">
        {last ? (
          <>
            Last ({fmtShort(last.d)}): <span className="text-ink-2">{last.sets.map((s) => (s.w ? s.w + "×" : "") + s.r).join(" · ")}</span>
          </>
        ) : (
          "No previous session logged"
        )}
      </div>
      <div className="rounded-field bg-accent-soft px-3 py-2.5 text-[14px] leading-snug">
        <RichText r={sg.txt} />
      </div>

      <div className="grid grid-cols-[30px_minmax(0,1fr)_minmax(0,1fr)_48px] gap-2 px-0.5 text-[11px] font-semibold text-dim uppercase">
        <span>Set</span>
        <span className="text-center">kg</span>
        <span className="text-center">{repsLabel}</span>
        <span className="text-center">Done</span>
      </div>
      {Array.from({ length: slot.sets }, (_, k) => {
        const s = current(k);
        const wv = drafts[`${k}w`] ?? fmt(s.w);
        const rv = drafts[`${k}r`] ?? fmt(s.r);
        return (
          <div key={k} className="grid grid-cols-[30px_minmax(0,1fr)_minmax(0,1fr)_48px] items-center gap-2">
            <span className="display text-[22px] text-dim">{k + 1}</span>
            <input
              aria-label={`Set ${k + 1} weight`}
              inputMode="decimal"
              type="text"
              value={wv}
              placeholder={sg.w != null ? String(sg.w) : "–"}
              onChange={(e) => onInput(k, "w", e.target.value)}
              onBlur={() => setDrafts((d) => ({ ...d, [`${k}w`]: fmt(current(k).w) }))}
              className={cx(
                "display h-[46px] w-full rounded-field text-center text-[24px] font-bold outline-none placeholder:text-muted focus:ring-2 focus:ring-accent",
                s.d || wv ? "bg-base" : "border-[1.5px] border-dashed border-dash bg-transparent",
              )}
            />
            <input
              aria-label={`Set ${k + 1} ${repsLabel}`}
              inputMode="numeric"
              type="text"
              value={rv}
              placeholder={sg.reps[k] != null ? String(sg.reps[k]) : ""}
              onChange={(e) => onInput(k, "r", e.target.value)}
              onBlur={() => setDrafts((d) => ({ ...d, [`${k}r`]: fmt(current(k).r) }))}
              className={cx(
                "display h-[46px] w-full rounded-field text-center text-[24px] font-bold outline-none placeholder:text-muted focus:ring-2 focus:ring-accent",
                s.d || rv ? "bg-base" : "border-[1.5px] border-dashed border-dash bg-transparent",
              )}
            />
            <button
              type="button"
              aria-label={`Mark set ${k + 1} done`}
              aria-pressed={s.d}
              onClick={() => onDone(k)}
              className={cx(
                "grid h-[46px] place-items-center rounded-field transition-colors",
                s.d ? "bg-accent text-base" : "border-[1.5px] border-dash bg-card text-dim",
              )}
            >
              <CheckIcon size={22} />
            </button>
          </div>
        );
      })}
      <div className="mt-1 flex items-center gap-2">
        <span className="flex-1 text-[13px] text-muted">Reps left on last set</span>
        {(["0", "1-2", "3+"] as Rir[]).map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={rir === v}
            onClick={() => onRir(v)}
            className={cx("h-9 min-w-12 rounded-field px-2.5 text-[13px] font-bold", rir === v ? "bg-ink text-base" : "border border-line text-ink-2")}
          >
            {v === "1-2" ? "1–2" : v}
          </button>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- football

function FootballDay({
  log,
  choice,
  setFb,
  toggleCheck,
}: {
  log: DayLog;
  choice: Record<string, number>;
  setFb: (fb: { min?: number | null; int?: number | null }, delay?: number) => void;
  toggleCheck: (g: ChecklistGroup, i: number) => void;
}) {
  const pl = PLAN.football;
  const min = num(log.fb.min) ?? 0;
  const res: [string, string][] = pl.slots.map((s) => {
    const o = s.opts[choice[s.id] ?? 0] ?? s.opts[0];
    return [o.n, `${s.sets} × ${s.lo === s.hi ? s.lo : `${s.lo}–${s.hi}`}${s.unit === "s" ? " s" : ""}`];
  });
  return (
    <>
      <Disclosure summary="Step 1 · Pre-game warm-up" badge={countOn(log.checks.wu, pl.warm.length)} open>
        <Checklist items={pl.warm.slice(0, -1)} on={log.checks.wu} onToggle={(i) => toggleCheck("wu", i)} />
      </Disclosure>
      <Disclosure summary="Step 2 · Resilience block" badge={countOn(log.checks.rs, res.length)}>
        <Checklist items={res} on={log.checks.rs} onToggle={(i) => toggleCheck("rs", i)} />
        <p className="mt-2 text-[13px] text-muted">Keep it easy before a game. Change exercises in Workouts → Football.</p>
      </Disclosure>
      <Card>
        <h3 className="display text-[22px] uppercase">Step 3 · Sprint build-up</h3>
        <p className="text-[13px] text-muted">Finish the warm-up with this, just before kick-off.</p>
        <Checklist items={pl.warm.slice(-1)} start={pl.warm.length - 1} on={log.checks.wu} onToggle={(i) => toggleCheck("wu", i)} />
      </Card>
      <Card>
        <h3 className="display mb-2 text-[22px] uppercase">Step 4 · Game</h3>
        <Row label="Minutes played">
          <Stepper value={min} onDec={() => setFb({ min: Math.max(0, min - 15) }, 400)} onInc={() => setFb({ min: Math.min(300, min + 15) }, 400)} label="minutes" />
        </Row>
        <Row label="How hard (1–5)">
          <OneToFive value={log.fb.int ?? null} onPick={(v) => setFb({ int: v })} label="Game intensity" />
        </Row>
      </Card>
      <Disclosure summary="Step 5 · Cool-down" badge={countOn(log.checks.cd, pl.cool.length)}>
        <Checklist items={pl.cool} on={log.checks.cd} onToggle={(i) => toggleCheck("cd", i)} />
      </Disclosure>
    </>
  );
}

// ---------------------------------------------------------------- habits

function HabitsCard({
  log,
  profile,
  T,
  dt,
  patch,
  status,
}: {
  log: DayLog;
  profile: Props["profile"];
  T: Props["targets"];
  dt: DietType;
  patch: (p: Habits, delay?: number) => void;
  status: ReturnType<typeof usePersist>["status"];
}) {
  const h = log.hab;
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const pt = dayProtein(log, profile.wheyG);
  const step = (k: "eggs" | "whey" | "water", d: number) => {
    const v = Math.max(0, Math.round(((num(h[k]) ?? 0) + d) * 100) / 100);
    patch({ [k]: v }, 400);
  };
  const input = (k: "other" | "sleep" | "kcal" | "steps", raw: string) => {
    setDrafts((s) => ({ ...s, [k]: raw }));
    const v = num(raw);
    patch({ [k]: v == null ? null : k === "kcal" || k === "steps" ? Math.round(v) : v }, 700);
  };
  const val = (k: "other" | "sleep" | "kcal" | "steps") => drafts[k] ?? fmt(h[k] as number | null | undefined);

  return (
    <Card>
      <div className="mb-1 flex items-center gap-2">
        <h3 className="display text-[22px] uppercase">Food and habits</h3>
        <span className="ml-auto">
          <SaveIndicator status={status} />
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="display text-[34px]">{Math.round(pt)}</span>
        <span className="text-[14px] text-muted">/ {T.P} g protein</span>
        <button
          type="button"
          onClick={() => patch({ eggs: profile.eggs || 6, whey: profile.scoops || 1, creatine: true })}
          className="ml-auto h-9 rounded-field border border-line px-3 text-[13px] font-bold"
        >
          Usual day
        </button>
      </div>
      <div className="mt-1.5 mb-1">
        <Bar pct={(pt / T.P) * 100} label="Protein" />
      </div>
      <p className="mb-1 text-[12px] text-dim">“Usual day” logs {profile.eggs} eggs, {profile.scoops} scoop whey and creatine in one tap.</p>

      <Row label="Protein from other food (g)" sub="Chicken 100 g ≈ 31 · dal ≈ 7 · paneer 75 g ≈ 14">
        <input
          aria-label="Protein from other food in grams"
          inputMode="numeric"
          value={val("other")}
          placeholder="0"
          onChange={(e) => input("other", e.target.value)}
          onBlur={() => setDrafts((d) => ({ ...d, other: fmt(h.other) }))}
          className="display h-11 w-24 rounded-field bg-base text-center text-[22px] outline-none focus:ring-2 focus:ring-accent"
        />
      </Row>
      <div className="flex flex-wrap gap-1.5 pb-1">
        {[["Chicken 100 g", 31], ["Paneer 75 g", 14], ["Dal", 7], ["+10 g", 10]].map(([l, v]) => (
          <button
            key={l}
            type="button"
            onClick={() => {
              setDrafts(({ other: _drop, ...rest }) => rest);
              patch({ other: (num(h.other) ?? 0) + Number(v) });
            }}
            className="h-9 rounded-field border border-line px-3 text-[13px] font-semibold text-ink-2"
          >
            {l}
          </button>
        ))}
      </div>
      <Row label="Eggs" sub="6 g protein each">
        <Stepper value={num(h.eggs) ?? 0} onDec={() => step("eggs", -1)} onInc={() => step("eggs", 1)} label="eggs" />
      </Row>
      <Row label="Whey scoops" sub={`${profile.wheyG} g protein each`}>
        <Stepper value={num(h.whey) ?? 0} onDec={() => step("whey", -1)} onInc={() => step("whey", 1)} label="whey scoops" />
      </Row>
      <Row label={`Creatine ${profile.creatine} g`}>
        <button
          type="button"
          aria-pressed={!!h.creatine}
          aria-label="Creatine taken"
          onClick={() => patch({ creatine: !h.creatine })}
          className={cx("grid size-11 place-items-center rounded-field", h.creatine ? "bg-accent text-base" : "border-[1.5px] border-dash text-dim")}
        >
          <CheckIcon />
        </button>
      </Row>
      <Row label="Water (L)" sub={`Target ${T.water[dt]} L today`}>
        <Stepper value={num(h.water) ?? 0} onDec={() => step("water", -0.25)} onInc={() => step("water", 0.25)} label="water" />
      </Row>
      <Row label="Sleep last night (h)">
        <input
          aria-label="Sleep last night in hours"
          inputMode="decimal"
          value={val("sleep")}
          placeholder={String(profile.sleep || "")}
          onChange={(e) => input("sleep", e.target.value)}
          onBlur={() => setDrafts((d) => ({ ...d, sleep: fmt(h.sleep) }))}
          className="display h-11 w-24 rounded-field bg-base text-center text-[22px] outline-none focus:ring-2 focus:ring-accent"
        />
      </Row>
      <Row label="Steps" sub="Above 3,000 count towards calories out">
        <input
          aria-label="Steps walked"
          inputMode="numeric"
          value={val("steps")}
          placeholder="–"
          onChange={(e) => input("steps", e.target.value)}
          onBlur={() => setDrafts((d) => ({ ...d, steps: fmt(h.steps) }))}
          className="display h-11 w-28 rounded-field bg-base text-center text-[22px] outline-none focus:ring-2 focus:ring-accent"
        />
      </Row>
      <Row label="Calories (optional)" sub={log.food?.length ? "Not used: the diary above counts your food" : `Target ${T.k[dt]} kcal`}>
        <input
          aria-label="Calories eaten"
          inputMode="numeric"
          value={val("kcal")}
          placeholder="–"
          onChange={(e) => input("kcal", e.target.value)}
          onBlur={() => setDrafts((d) => ({ ...d, kcal: fmt(h.kcal) }))}
          className="display h-11 w-28 rounded-field bg-base text-center text-[22px] outline-none focus:ring-2 focus:ring-accent"
        />
      </Row>
      <Row label="Energy (1–5)">
        <OneToFive value={h.energy ?? null} onPick={(v) => patch({ energy: v })} label="Energy" />
      </Row>
    </Card>
  );
}

// ---------------------------------------------------------------- bits

function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-3 border-t border-line-2 py-2 first:border-0">
      <div className="min-w-0 flex-1 text-[15px]">
        {label}
        {sub ? <div className="text-[12px] text-dim">{sub}</div> : null}
      </div>
      {children}
    </div>
  );
}

function Stepper({ value, onDec, onInc, label }: { value: number; onDec: () => void; onInc: () => void; label: string }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={onDec} aria-label={`Less ${label}`} className="grid size-11 place-items-center rounded-field border border-line text-[22px] font-bold">
        −
      </button>
      <span className="display w-12 text-center text-[24px] tabular-nums" aria-live="polite">
        {value}
      </span>
      <button type="button" onClick={onInc} aria-label={`More ${label}`} className="grid size-11 place-items-center rounded-field border border-line text-[22px] font-bold">
        +
      </button>
    </div>
  );
}

function OneToFive({ value, onPick, label }: { value: number | null; onPick: (v: number) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          onClick={() => onPick(n)}
          className={cx("size-10 rounded-field text-[15px] font-bold", value === n ? "bg-ink text-base" : "border border-line text-ink-2")}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function Checklist({
  items,
  start = 0,
  on,
  onToggle,
}: {
  items: (string | [string, string])[];
  /** Stored index of the first item, when a list is split across sections. */
  start?: number;
  on?: Record<string, boolean>;
  onToggle: (i: number) => void;
}) {
  const id = useId();
  const [openName, setOpenName] = useState<string | null>(null);
  const names = items.map((it) => (Array.isArray(it) ? it[0] : it));
  return (
    <div className="flex flex-col">
      {names.some((n) => GUIDES[n]?.must) ? (
        <p className="py-1 text-[12px] text-muted">
          <b className="text-accent">*</b> Must do. The rest if you have time.
        </p>
      ) : null}
      {items.map((it, k) => {
        const i = start + k;
        const t = names[k];
        const hold = Array.isArray(it) ? it[1] : "";
        const guide = GUIDES[t];
        const open = openName === t;
        const checked = !!on?.[i];
        return (
          <div key={t} className="border-t border-line-2 first:border-0">
            <div className="flex items-center gap-1">
              <button type="button" role="checkbox" aria-checked={checked} onClick={() => onToggle(i)} className="flex min-h-12 flex-1 items-center gap-3 py-2 text-left">
                <span className={cx("grid size-7 shrink-0 place-items-center rounded-lg", checked ? "bg-accent text-base" : "border-[1.5px] border-dash")}>
                  {checked ? <CheckIcon size={16} /> : null}
                </span>
                <span className={cx("flex-1 text-[15px]", guide?.must && "font-bold", checked && "text-muted line-through decoration-dim")}>
                  {i + 1}. {t}
                  {guide?.must ? (
                    <b className="text-accent" title="Must do">
                      {" "}
                      *<span className="sr-only"> must do</span>
                    </b>
                  ) : null}
                </span>
                {hold ? <span className="shrink-0 text-[13px] text-muted">{hold}</span> : null}
              </button>
              {guide ? <InfoButton name={t} open={open} controls={`${id}-${i}`} onClick={() => setOpenName(open ? null : t)} /> : null}
            </div>
            {open && guide ? (
              <div className="pb-2">
                <HowTo id={`${id}-${i}`} name={t} guide={guide} />
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
