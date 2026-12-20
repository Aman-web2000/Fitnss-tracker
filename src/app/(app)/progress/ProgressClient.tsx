"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { useFormAction } from "@/components/client/useFormAction";
import { BarChart } from "@/components/BarChart";
import { LineChart } from "@/components/LineChart";
import { useToast } from "@/components/client/Toast";
import { Muted, Table, cx } from "@/components/ui";
import { KCAL_PER_KG, signed } from "@/domain/energy";
import type { CheckIn } from "@/domain/types";
import { applyAdjustmentAction, resetAdjustmentAction, saveCheckInAction, type FormResult } from "@/server/actions/app";

export function CheckInForm({ week, current, sleepAvg }: { week: string; current: CheckIn | null; sleepAvg: number | null }) {
  const [state, onSubmit, pending] = useFormAction<FormResult>(saveCheckInAction, undefined);
  const [energy, setEnergy] = useState<number | null>(current?.energy ?? null);
  const toast = useToast();
  const id = useId();
  useEffect(() => {
    if (state?.ok) toast("Check-in saved");
  }, [state, toast]);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor={id + "ci-wk"}>Week starting (Mon)</label>
          <input id={id + "ci-wk"} name="wk" type="date" defaultValue={current?.wk ?? week} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={id + "ci-w"}>Weight (kg)</label>
          <input id={id + "ci-w"} name="weight" inputMode="decimal" defaultValue={current?.weight ?? ""} className="field display text-[22px]" />
        </div>
        <div>
          <label className="label" htmlFor={id + "ci-waist"}>Waist at navel (in)</label>
          <input id={id + "ci-waist"} name="waist" inputMode="decimal" defaultValue={current?.waist ?? ""} className="field" />
        </div>
        <div>
          <label className="label" htmlFor={id + "ci-sleep"}>Avg sleep (h)</label>
          <input id={id + "ci-sleep"} name="sleep" inputMode="decimal" defaultValue={current?.sleep ?? sleepAvg ?? ""} className="field" />
        </div>
      </div>
      <fieldset>
        <legend className="label">Energy this week (1–5)</legend>
        <input type="hidden" name="energy" value={energy ?? ""} />
        <div className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={energy === n}
              onClick={() => setEnergy(energy === n ? null : n)}
              className={cx("size-11 rounded-field text-[16px] font-bold", energy === n ? "bg-ink text-base" : "border border-line text-ink-2")}
            >
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor={id + "ci-notes"}>Notes</label>
        <textarea id={id + "ci-notes"} name="notes" defaultValue={current?.notes ?? ""} placeholder="Pain, stress, missed sessions, wins" className="field" maxLength={1000} />
      </div>
      <label className="flex items-center gap-2.5 text-[15px]">
        <input type="checkbox" name="deload" defaultChecked={current?.deload} className="size-5 accent-[var(--color-accent)]" />
        This was a deload week
      </label>
      {state?.error ? (
        <p role="alert" className="rounded-field border border-[#4a2020] bg-[#2a1414] px-3 py-2.5 text-[14px] text-[#ffb4b4]">{state.error}</p>
      ) : null}
      <button type="submit" disabled={pending} className="h-12 rounded-field bg-accent font-extrabold text-base hover:bg-accent-hover disabled:opacity-60">
        {pending ? "Saving…" : current ? "Update check-in" : "Save check-in"}
      </button>
    </form>
  );
}

/** Apply the suggested calorie change, or (delta 0) show and reset the current adjustment. */
export function AdjustButtons({ delta, current }: { delta: number; current?: number }) {
  const [pending, start] = useTransition();
  const toast = useToast();
  if (!delta && current) {
    return (
      <p className="mt-2 text-[13px] text-muted">
        Current adjustment: {current > 0 ? "+" : ""}
        {current} kcal.{" "}
        <button
          disabled={pending}
          onClick={() => start(async () => {
            const r = await resetAdjustmentAction();
            toast(r.ok ? "Adjustment reset" : r.error, r.ok ? "ok" : "error");
          })}
          className="font-semibold text-accent"
        >
          Reset
        </button>
      </p>
    );
  }
  return (
    <div className="mt-2">
      <button
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await applyAdjustmentAction(delta);
            toast(r.ok ? `Calories ${delta > 0 ? "+" : ""}${delta} kcal applied` : r.error, r.ok ? "ok" : "error");
          })
        }
        className="h-10 rounded-field bg-accent px-4 text-[14px] font-extrabold text-base disabled:opacity-60"
      >
        {pending ? "Applying…" : `Apply ${delta > 0 ? "+" : ""}${delta} kcal`}
      </button>
    </div>
  );
}

interface LiftData {
  name: string;
  sessions: { d: string; l: string; sets: { w: number | null; r: number }[]; e1rm: number }[];
}

export function LiftProgress({ lifts }: { lifts: LiftData[] }) {
  const [name, setName] = useState(lifts[lifts.length - 1].name);
  const id = useId();
  const lift = lifts.find((l) => l.name === name) ?? lifts[0];
  const pts = lift.sessions.filter((s) => s.e1rm > 0).map((s) => ({ l: s.l, y: s.e1rm }));
  return (
    <>
      <label className="sr-only" htmlFor={id}>Exercise</label>
      <select id={id} value={name} onChange={(e) => setName(e.target.value)} className="field">
        {lifts.map((l) => (
          <option key={l.name}>{l.name}</option>
        ))}
      </select>
      {pts.length ? (
        <>
          <Muted className="mt-2">Estimated one-rep max (Epley: weight × (1 + reps ÷ 30)), best set per session.</Muted>
          <LineChart points={pts} label={`Estimated 1RM for ${lift.name}`} unit=" kg" />
        </>
      ) : (
        <Muted className="mt-2">Bodyweight exercise: track reps in the table.</Muted>
      )}
      <div className="mt-2">
        <Table
          head={["Date", "Sets (kg × reps)", "e1RM"]}
          rows={lift.sessions
            .slice(-8)
            .reverse()
            .map((s) => [s.l, s.sets.map((x) => (x.w ? x.w + "×" : "") + x.r).join(", "), s.e1rm ? s.e1rm.toFixed(1) : "–"])}
        />
      </div>
    </>
  );
}

export interface EnergyPoint {
  l: string;
  gap: number | null;
  bal: number | null;
}

/** Daily calories against target (or against estimated burn), last 14 or 30 days. */
export function EnergyChart({ days, rate }: { days: EnergyPoint[]; rate: [number, number] }) {
  const [span, setSpan] = useState<14 | 30>(14);
  const [mode, setMode] = useState<"gap" | "bal">("gap");
  const shown = days.slice(-span);
  const vals = shown.map((d) => d[mode]).filter((y): y is number => y != null);
  const bals = shown.map((d) => d.bal).filter((y): y is number => y != null);
  const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
  const under = shown.filter((d) => d.gap != null && d.gap <= 0).length;
  const logged = shown.filter((d) => d.gap != null).length;
  const kgWk = bals.length ? ((bals.reduce((a, b) => a + b, 0) / bals.length) * 7) / KCAL_PER_KG : null;
  const inRange = kgWk != null && kgWk >= rate[0] && kgWk <= rate[1];
  const toggle = (on: boolean) => cx("h-9 rounded-field px-3 text-[13px] font-semibold", on ? "bg-ink text-base" : "border border-line text-ink-2");

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={mode === "gap"} onClick={() => setMode("gap")} className={toggle(mode === "gap")}>
          vs target
        </button>
        <button type="button" aria-pressed={mode === "bal"} onClick={() => setMode("bal")} className={toggle(mode === "bal")}>
          vs burn
        </button>
        <span className="flex-1" />
        {([14, 30] as const).map((n) => (
          <button key={n} type="button" aria-pressed={span === n} onClick={() => setSpan(n)} className={toggle(span === n)}>
            {n}d
          </button>
        ))}
      </div>
      {logged ? (
        <>
          <BarChart
            points={shown.map((d) => ({ l: d.l, y: d[mode] }))}
            label={mode === "gap" ? "Calories eaten minus target, by day" : "Calories eaten minus estimated burn, by day"}
            unit=" kcal"
          />
          <p className="mt-2 text-[14px]">
            Average <b>{avg == null ? "–" : signed(avg)} kcal/day</b> {mode === "gap" ? "vs target" : "vs burn"} · {under} of {logged} logged days under target
          </p>
          {kgWk != null ? (
            <Muted className="mt-1">
              At this balance: about {kgWk > 0 ? "+" : ""}
              {kgWk.toFixed(2)} kg/week ({inRange ? "inside" : "outside"} your goal of {rate[0]} to {rate[1]} kg/week). Burn is an estimate; trust your weekly
              weigh-ins more.
            </Muted>
          ) : null}
        </>
      ) : (
        <Muted>Log food in the Today diary to see your daily deficit or surplus here.</Muted>
      )}
      <div className="mt-2 flex gap-4 text-[12px] text-muted">
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-3 rounded bg-accent" />
          Under (deficit)
        </span>
        <span className="flex items-center gap-1.5">
          <i className="inline-block size-3 rounded bg-warn" />
          Over (surplus)
        </span>
      </div>
    </div>
  );
}
