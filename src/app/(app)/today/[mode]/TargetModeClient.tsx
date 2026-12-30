"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRestTimer } from "@/components/client/RestTimer";
import { useToast } from "@/components/client/Toast";
import { SaveIndicator, usePersist } from "@/components/client/usePersist";
import { Callout, Card, CardTitle, cx } from "@/components/ui";
import { MuscleBodySvg } from "@/components/muscle/MuscleBodySvg";
import { MuscleCalloutChips } from "@/components/muscle/MuscleCalloutChips";
import { FootballDay, GymDay, Row, Stepper, type SlotAdvice } from "@/components/today/TodayParts";
import { fmtShort } from "@/domain/dates";
import { dietTypeOf } from "@/domain/targets";
import { countOn, dayProtein } from "@/domain/training";
import { INJURY_TO_REGIONS, MODE_MUSCLE_MAP, REGION_LABEL, type BodyView, type MuscleRegionId, type WorkoutMode } from "@/lib/muscleMap";
import { patchHabitsAction, setChecklistAction, setDayTypeAction, setFootballAction } from "@/server/actions/app";
import type { Body } from "@/domain/energy";
import type { ChecklistGroup, DayLog, DayType, DietType, Habits, Injuries } from "@/domain/types";
import { num } from "@/domain/num";

export type { SlotAdvice } from "@/components/today/TodayParts";

export interface TargetModeClientProps {
  mode: WorkoutMode;
  date: string;
  today: string;
  headerTitle: string;
  planned: DayType;
  initialLog: DayLog | null;
  choice: Record<string, number>;
  advice: Record<string, SlotAdvice[]>;
  profile: { inj: Injuries; wheyG: number; creatine: number; eggs: number; scoops: number; sleep: number };
  targets: { P: number; water: Record<DietType, number>; k: Record<DietType, number> };
  body: Body;
  checkInDue: string | null;
  streak: number;
}

const emptyLog = (date: string, type: DayType): DayLog => ({ date, type, ex: {}, hab: {}, fb: {}, checks: {} });

export function TargetModeClient(props: TargetModeClientProps) {
  const { mode, date, today, advice, profile } = props;
  const muscleMap = MODE_MUSCLE_MAP[mode];

  // The day log stays on whatever the day type is. We only *preview* the mode's
  // muscles; tapping "Switch today to …" actually changes the day type via the
  // existing server action.
  const initialType: DayType = mode === "sports" ? "football" : mode === "rest" ? "rest" : mode;
  const [log, setLog] = useState<DayLog>(() => props.initialLog ?? emptyLog(date, initialType));

  const toast = useToast();
  const rest = useRestTimer();
  const { save, flush, status } = usePersist((m) => toast(m, "error"));

  const [view, setView] = useState<BodyView>(muscleMap.defaultView);
  const [selectedRegion, setSelectedRegion] = useState<MuscleRegionId | null>(null);

  // Compute injury-flag regions from the profile.
  const injuryHighlights = useMemo<MuscleRegionId[]>(() => {
    const set = new Set<MuscleRegionId>();
    for (const [k, on] of Object.entries(profile.inj) as [keyof Injuries, boolean][]) {
      if (on) (INJURY_TO_REGIONS[k] ?? []).forEach((r) => set.add(r));
    }
    return [...set];
  }, [profile.inj]);

  const update = (fn: (d: DayLog) => void) =>
    setLog((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });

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

  // Switching mode = changing the day type (for push/pull/legs/sports).
  // Rest is a soft "preview" — we don't override the day type for rest.
  const switchMode = () => {
    if (mode === "rest") return;
    setType(initialType);
    toast("Today switched");
  };

  const showSwitchPill = mode !== "rest" && log.type !== initialType;

  const dt = dietTypeOf(log.type);
  const isToday = date === today;
  const protein = dayProtein(log, profile.wheyG);

  // Use the targets the server already computed.

  return (
    <>
      {/* === Header === */}
      <header className="flex items-center justify-between gap-3 pt-1">
        <Link
          href={`/today?date=${date}`}
          aria-label="Back to Today"
          className="grid size-10 place-items-center rounded-full glass-card border-glass-border focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </Link>
        <div className="min-w-0 flex-1 text-center">
          <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">
            {isToday ? "Today" : fmtShort(date)}
          </div>
          <h1 className="display truncate text-[28px] uppercase">{props.headerTitle}</h1>
          <div className="text-[12px] text-ink-2">
            {muscleMap.primary.map((r) => REGION_LABEL[r]).join(" · ")}
          </div>
        </div>
        <ViewToggle view={view} onChange={setView} />
      </header>

      {/* === Muscle map hero === */}
      <div className="glass-elevated mt-3 flex flex-col gap-2 rounded-[28px] border-glass-border p-3">
        <div className="flex aspect-[3/4] max-h-[340px] w-full items-center justify-center overflow-hidden">
          <MuscleBodySvg
            view={view}
            primary={muscleMap.primary}
            secondary={muscleMap.secondary}
            injuryHighlights={injuryHighlights}
            selectedRegion={selectedRegion}
            onSelectRegion={(r) => setSelectedRegion(r === selectedRegion ? null : r)}
            label={view === "front" ? "FRONT" : "BACK"}
          />
        </div>
        <MuscleCalloutChips
          primary={muscleMap.primary}
          secondary={muscleMap.secondary}
          selected={selectedRegion}
          onSelect={(r) => setSelectedRegion(r === selectedRegion ? null : r)}
        />
        {showSwitchPill ? (
          <button
            type="button"
            onClick={switchMode}
            className="mt-1 inline-flex h-10 items-center justify-center gap-2 rounded-full border border-[color:var(--color-accent)] bg-[color:var(--color-accent-soft)] px-4 text-[13px] font-semibold uppercase tracking-wide text-[color:var(--color-accent-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            <span aria-hidden>↻</span>
            Switch today to {props.headerTitle.replace(" Day", "")}
          </button>
        ) : null}
      </div>

      {/* === Floating save indicator (small, top-right of sheet) === */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="text-[12px] font-semibold uppercase tracking-wide text-muted">
          Step 2 · {mode === "sports" ? "Pre-game + Game" : mode === "rest" ? "Mobility + Recovery" : "Exercises, in this order"}
        </div>
        <SaveIndicator status={status} />
      </div>

      {/* === Past-day callout === */}
      {date < today ? (
        <Callout tone="info">
          <b>Filling in {fmtShort(date)}.</b> Sets save to that day; no rest timer.
        </Callout>
      ) : null}
      {props.checkInDue ? (
        <Callout tone="warn">
          <b>{props.checkInDue === "first" ? "Weekly check-in:" : "Check-in due:"}</b>{" "}
          {props.checkInDue === "first" ? "do your first one to set your starting weight. " : `last one was ${fmtShort(props.checkInDue)}. `}
          <Link href="/progress#checkin" className="font-semibold text-accent">Check in →</Link>
        </Callout>
      ) : null}

      {/* === Sheet (rounded-t-[28px] per plan) === */}
      <div className="mt-3 rounded-t-[28px] glass-card border-glass-border p-4">
        {mode === "push" || mode === "pull" || mode === "legs" ? (
          <GymDay
            type={mode}
            log={log}
            update={update}
            save={save as never}
            flush={flush}
            date={date}
            choice={props.choice}
            advice={advice}
            inj={profile.inj}
            onRest={isToday ? rest.start : () => {}}
            toggleCheck={toggleCheck}
            countOn={countOn}
          />
        ) : mode === "sports" ? (
          <FootballDay
            log={log}
            choice={props.choice}
            setFb={setFb}
            toggleCheck={toggleCheck}
            countOn={countOn}
          />
        ) : (
          <RestSheet
            log={log}
            toggleCheck={toggleCheck}
            patchHabits={patchHabits}
            protein={protein}
            targetP={props.targets.P}
            dt={dt}
            profile={profile}
            target={props.targets}
          />
        )}
      </div>
    </>
  );
}

/* ============================================================
 *  Helpers
 * ============================================================ */

function ViewToggle({ view, onChange }: { view: BodyView; onChange: (v: BodyView) => void }) {
  return (
    <div
      role="radiogroup"
      aria-label="Body view"
      className="glass-pill flex h-9 shrink-0 items-center gap-0.5 rounded-full p-0.5"
    >
      {(["front", "back"] as BodyView[]).map((v) => {
        const active = view === v;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(v)}
            className={cx(
              "h-7 rounded-full px-3 text-[11px] font-semibold uppercase tracking-wide",
              active ? "bg-[color:var(--color-accent)] text-[color:var(--color-ink-on-accent)]" : "text-ink-2",
            )}
          >
            {v}
          </button>
        );
      })}
    </div>
  );
}

function RestSheet({
  log,
  toggleCheck,
  patchHabits,
  protein,
  targetP,
  dt,
  profile,
  target,
}: {
  log: DayLog;
  toggleCheck: (g: ChecklistGroup, i: number) => void;
  patchHabits: (p: Habits, delay?: number) => void;
  protein: number;
  targetP: number;
  dt: DietType;
  profile: { wheyG: number; creatine: number; eggs: number; scoops: number; sleep: number };
  target: { P: number; water: Record<DietType, number>; k: Record<DietType, number> };
}) {
  return (
    <>
      <Card>
        <CardTitle>Mobility & recovery</CardTitle>
        <p className="text-[14px] text-muted">Recovery is where muscle is built. Easy movement only.</p>
        <ul className="flex flex-col">
          {[
            "Walk 8–10k steps",
            "Half-kneeling hip-flexor stretch 45 s per side",
            "Glute bridge 2 × 15",
            "Dead bug 2 × 8 per side",
            "90/90 breathing, 5 slow breaths",
            "Lights out 30 min earlier than usual",
          ].map((t, i) => {
            const checked = !!log.checks.wu?.[i];
            return (
              <li key={t} className="border-t border-line-2 py-2 text-[15px] first:border-0">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleCheck("wu", i)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <span
                    className={cx(
                      "grid size-7 shrink-0 place-items-center rounded-lg",
                      checked ? "bg-accent text-base" : "border-[1.5px] border-dash",
                    )}
                  >
                    {checked ? "✓" : null}
                  </span>
                  <span className={cx("flex-1", checked && "text-muted line-through decoration-dim")}>
                    {i + 1}. {t}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>
      <Card className="mt-2">
        <CardTitle>Hydration & sleep</CardTitle>
        <Row label="Water (L)" sub={`Target ${target.water[dt]} L today`}>
          <Stepper
            value={num(log.hab.water) ?? 0}
            onDec={() => patchHabits({ water: Math.max(0, (num(log.hab.water) ?? 0) - 0.25) }, 400)}
            onInc={() => patchHabits({ water: (num(log.hab.water) ?? 0) + 0.25 }, 400)}
            label="water"
          />
        </Row>
        <Row label="Sleep last night (h)">
          <input
            aria-label="Sleep last night in hours"
            inputMode="decimal"
            defaultValue={log.hab.sleep ?? ""}
            placeholder={String(profile.sleep || "")}
            onBlur={(e) => patchHabits({ sleep: num(e.target.value) }, 0)}
            className="display h-11 w-24 rounded-field bg-base text-center text-[22px] outline-none focus:ring-2 focus:ring-accent"
          />
        </Row>
        <Row label="Protein (g)" sub={`Target ${targetP} g`}>
          <span className="display text-[20px]">{Math.round(protein)}</span>
        </Row>
      </Card>
      <p className="mt-2 text-[12px] text-dim">Rest day suggestion — keep it gentle.</p>
    </>
  );
}
