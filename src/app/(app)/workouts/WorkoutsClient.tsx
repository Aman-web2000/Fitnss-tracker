"use client";

import { useOptimistic, useState, useTransition } from "react";
import { WithHowTo } from "@/components/client/HowTo";
import { useToast } from "@/components/client/Toast";
import { Callout, Card, Disclosure, Muted, PageHeader, cx } from "@/components/ui";
import { DAY_LABEL, INJ_LABEL, PLAN, clashes } from "@/domain/plan";
import type { DayType, Injuries } from "@/domain/types";
import { chooseExerciseAction } from "@/server/actions/app";

type Section = "push" | "pull" | "legs" | "football";

export function WorkoutsClient({
  week,
  choice,
  inj,
  gymDays,
  fridayThisWeek,
}: {
  week: {
    date: string;
    wd: string;
    type: DayType;
    office: boolean;
    today: boolean;
  }[];
  choice: Record<string, number>;
  inj: Injuries;
  gymDays: number;
  fridayThisWeek: "push" | "pull";
}) {
  const todays = week.find((d) => d.today)?.type;
  const [sec, setSec] = useState<Section>(todays && todays !== "rest" ? todays : "push");
  const [optimisticChoice, setChoice] = useOptimistic(choice, (s, [slot, j]: [string, number]) => ({ ...s, [slot]: j }));
  const [, start] = useTransition();
  const toast = useToast();
  const pl = PLAN[sec];

  const choose = (slotId: string, j: number) =>
    start(async () => {
      setChoice([slotId, j]);
      const r = await chooseExerciseAction(slotId, j);
      if (!r.ok) toast(r.error, "error");
    });

  return (
    <>
      <PageHeader over="Push · Pull · Legs + football" title="Workouts" />

      <Card>
        <h3 className="display mb-3 text-[22px] uppercase">Your week</h3>
        <div className="grid grid-cols-7 gap-1">
          {week.map((d) => (
            <div
              key={d.date}
              className={cx("flex min-h-[78px] flex-col items-center gap-1 rounded-field px-0.5 py-2 text-center", d.today ? "bg-accent text-base" : "bg-base")}
            >
              <span className={cx("text-[11px] font-semibold", d.today ? "text-base" : "text-muted")}>{d.wd}</span>
              <span className="display text-[15px] uppercase">{d.type === "football" ? "Foot\u00ADball" : DAY_LABEL[d.type]}</span>
              {d.office ? (
                <span className={cx("rounded px-1 text-[9px] font-bold uppercase", d.today ? "bg-base/20" : "bg-card-2 text-muted")}>office</span>
              ) : null}
            </div>
          ))}
        </div>
        <Muted className="mt-3">
          Legs sit on Wednesday, 72 h before weekend football, so heavy leg work is always at least 48 h before a game.
          {gymDays === 4 ? ` Friday alternates Push and Pull week to week (this week: ${DAY_LABEL[fridayThisWeek]}).` : ""} Playing midweek? Use Mon or Tue
          evening, never the day after Legs. Change the day type in Today whenever plans change.
        </Muted>
      </Card>

      <div role="tablist" aria-label="Workout" className="grid grid-cols-4 gap-1 rounded-tile bg-card p-1">
        {(["push", "pull", "legs", "football"] as Section[]).map((k) => (
          <button
            key={k}
            role="tab"
            aria-selected={sec === k}
            onClick={() => setSec(k)}
            className={cx("h-10 rounded-field text-[14px] font-bold", sec === k ? "bg-accent text-base" : "text-ink-2")}
          >
            {PLAN[k].name}
          </button>
        ))}
      </div>

      <div>
        <h2 className="display text-[36px] uppercase">{pl.name}</h2>
        <p className="text-[14px] text-muted">{pl.focus}</p>
      </div>
      {sec === "football" ? (
        <Callout>
          Do the resilience block inside the warm-up on game days, at low volume (about 8 min). No game this week? On Saturday do 8 × 30 s hard / 90 s easy on a
          bike instead.
        </Callout>
      ) : null}

      <Disclosure summary="Dynamic warm-up" open>
        <ol className="flex flex-col text-[15px]">
          {pl.warm.map((w, i) => (
            <li key={w} className="border-t border-line-2 first:border-0">
              <WithHowTo name={w}>
                <span className="text-muted">{i + 1}.</span> {w}
              </WithHowTo>
            </li>
          ))}
        </ol>
      </Disclosure>

      {pl.slots.map((s) => {
        const ch = optimisticChoice[s.id] ?? 0;
        return (
          <Card key={s.id}>
            <div className="flex items-baseline gap-2">
              <h3 className="display text-[24px] uppercase">{s.name}</h3>
              <span className="display ml-auto text-[22px] text-accent">
                {s.sets} × {s.lo === s.hi ? s.lo : `${s.lo}–${s.hi}`}
                {s.unit === "s" ? " s" : ""}
              </span>
            </div>
            <div className="text-[13px] text-muted">
              Rest {s.rest} · effort: {s.rir}
            </div>
            <p className="mt-2 mb-3 text-[14px]">
              <b>Cue:</b> {s.cue}
            </p>
            <div role="radiogroup" aria-label={`Default exercise for ${s.name}`} className="flex flex-col gap-2">
              {s.opts.map((o, j) => {
                const fl = clashes(o, inj);
                const on = ch === j;
                return (
                  <WithHowTo key={o.n} name={o.n}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => choose(s.id, j)}
                      className={cx(
                        "flex w-full gap-3 rounded-tile border p-3 text-left transition-colors",
                        on ? "border-accent bg-accent-soft" : "border-line bg-base",
                      )}
                    >
                      <span
                        className={cx(
                          "display grid size-8 shrink-0 place-items-center rounded-lg text-[18px]",
                          on ? "bg-accent text-base" : "bg-card-2 text-muted",
                        )}
                      >
                        {j + 1}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[15px] font-semibold">
                          {o.n}
                          {fl.length ? (
                            <span className="ml-2 rounded-full bg-warn-soft px-2 py-0.5 align-middle text-[11px] font-semibold text-warn">
                              Clashes with your {fl.map((f) => INJ_LABEL[f]).join(", ")}
                            </span>
                          ) : null}
                        </span>
                        <span className="mt-0.5 block text-[13px] text-muted">{o.why}</span>
                      </span>
                    </button>
                  </WithHowTo>
                );
              })}
            </div>
          </Card>
        );
      })}

      <Disclosure summary="Stretching and cool-down">
        <ul className="flex flex-col text-[14px]">
          {pl.cool.map(([n, t]) => (
            <li key={n} className="border-t border-line-2 first:border-0">
              <WithHowTo name={n}>
                <span className="flex justify-between gap-3">
                  <span>{n}</span>
                  <span className="shrink-0 tabular-nums text-muted">{t}</span>
                </span>
              </WithHowTo>
            </li>
          ))}
        </ul>
      </Disclosure>
      <Muted>
        Rankings are coaching judgment, not a measured dataset. They weigh muscle stimulus per unit of fatigue and injury risk, how easy it is to add weight
        over time, and how common the equipment is. Tap an option to make it your default; you can still swap for one session in Today.
      </Muted>
    </>
  );
}
