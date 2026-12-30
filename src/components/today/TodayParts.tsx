"use client";

import { useId, useState } from "react";
import { BenchAnglePicker } from "@/components/client/BenchAnglePicker";
import { HowTo, InfoButton } from "@/components/client/HowTo";
import { Card, CardTitle, Disclosure, cx } from "@/components/ui";
import { GUIDES } from "@/domain/guide";
import { num } from "@/domain/num";
import { INJ_LABEL, PLAN, clashes, optionFor, type Slot } from "@/domain/plan";
import type { Suggestion } from "@/domain/progression";
import type { ChecklistGroup, DayLog, ExerciseEntry, Injuries, Rir, Session, SetEntry } from "@/domain/types";
import {
  saveSetAction,
  setRirAction,
  swapExerciseAction,
} from "@/server/actions/app";

export interface SlotAdvice {
  sg: Suggestion;
  last: Session | null;
}

export type Save = (key: string, fn: () => Promise<unknown>, delay?: number, chain?: string) => void;

/* ============================================================
 *  Shared helpers used by both /today and /today/[mode]
 * ============================================================ */

const fmt = (v: number | null | undefined) => (v == null ? "" : String(v));

export function Row({ label, sub, children }: { label: string; sub?: string; children: React.ReactNode }) {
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

export function Stepper({ value, onDec, onInc, label }: { value: number; onDec: () => void; onInc: () => void; label: string }) {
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

export function OneToFive({ value, onPick, label }: { value: number | null; onPick: (v: number) => void; label: string }) {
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

export function Checklist({
  items,
  start = 0,
  on,
  onToggle,
}: {
  items: (string | [string, string])[];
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
                  {span(() => null, /* check icon replaced below */ null)}
                </span>
                <span className={cx("flex-1 text-[15px]", guide?.must && "font-bold", checked && "text-muted line-through decoration-dim")}>
                  {i + 1}. {t}
                  {guide?.must ? (
                    <b className="text-accent" title="Must do">
                      {" "}
                      *
                      <span className="sr-only"> must do</span>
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

/** Single check icon used inside the Checklist checkbox square. */
function span(_: unknown, __: unknown) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12l5 5 9-10" />
    </svg>
  );
}

/* ============================================================
 *  Exercise card with double-progression suggestion
 * ============================================================ */

export function ExerciseCard({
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
    flush();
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
      {/* Inline bench angle picker (PRD open item #10) */}
      <BenchAnglePicker exerciseName={o.n} />
      <div className="text-[13px] text-muted">
        {last ? (
          <>
            Last ({last.d}): <span className="text-ink-2">{last.sets.map((s) => (s.w ? s.w + "×" : "") + s.r).join(" · ")}</span>
          </>
        ) : (
          "No previous session logged"
        )}
      </div>
      <div className="rounded-field bg-accent-soft px-3 py-2.5 text-[14px] leading-snug">
        {sg.txt.map((s, k) => (typeof s === "string" ? <span key={k}>{s}</span> : <b key={k} className="font-bold text-accent">{s.b}</b>))}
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
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12l5 5 9-10" />
              </svg>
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

/* ============================================================
 *  Container rendering for both /today and /today/[mode]
 * ============================================================ */

export function GymDay({
  type: planTypeName,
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
  countOn,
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
  countOn: (checks: Record<string, boolean> | undefined, total: number) => string;
}) {
  const pl = PLAN[planTypeName];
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

export function FootballDay({
  log,
  choice,
  setFb,
  toggleCheck,
  countOn,
}: {
  log: DayLog;
  choice: Record<string, number>;
  setFb: (fb: { min?: number | null; int?: number | null }, delay?: number) => void;
  toggleCheck: (g: ChecklistGroup, i: number) => void;
  countOn: (checks: Record<string, boolean> | undefined, total: number) => string;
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
        <CardTitle>Step 3 · Sprint build-up</CardTitle>
        <p className="text-[13px] text-muted">Finish the warm-up with this, just before kick-off.</p>
        <Checklist items={pl.warm.slice(-1)} start={pl.warm.length - 1} on={log.checks.wu} onToggle={(i) => toggleCheck("wu", i)} />
      </Card>
      <Card>
        <CardTitle>Step 4 · Game</CardTitle>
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
