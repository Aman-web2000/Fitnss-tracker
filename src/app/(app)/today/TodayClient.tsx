"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useRestTimer } from "@/components/client/RestTimer";
import { useToast } from "@/components/client/Toast";
import { SaveIndicator, usePersist } from "@/components/client/usePersist";
import { Bar, Callout, Card, CardTitle, CheckIcon, cx } from "@/components/ui";
import { ModeLauncherGrid, RestPill } from "@/components/today/ModeLauncherGrid";
import { FootballDay, GymDay, OneToFive, Row, Stepper, type Save, type SlotAdvice } from "@/components/today/TodayParts";
import { addD, fmtShort } from "@/domain/dates";
import { num } from "@/domain/num";
import { DAY_LABEL, DAY_TYPES, REST_MOB, isGymType } from "@/domain/plan";
import { dietTypeOf } from "@/domain/targets";
import { dayEnergy, type Body } from "@/domain/energy";
import { countOn, dayProtein } from "@/domain/training";
import type { ChecklistGroup, DayLog, DayType, DietType, Habits, Injuries } from "@/domain/types";
import { patchHabitsAction, setChecklistAction, setDayTypeAction, setFootballAction } from "@/server/actions/app";

export type { SlotAdvice } from "@/components/today/TodayParts";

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
  const { date, today, planned, advice, profile, targets: T } = props;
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

  const hrefSuffix = `?date=${date}`;

  return (
    <>
      <header className="flex items-end justify-between gap-3 pt-1">
        <div className="min-w-0">
          {props.office ? <div className="text-[13px] font-semibold uppercase text-muted">Office day</div> : null}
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

      {/* === 2×2 Mode Launcher (Phase 2) === */}
      <h2 className="display mt-1 text-[22px] uppercase">Step 1 · Pick a mode</h2>
      <ModeLauncherGrid
        date={date}
        today={today}
        gymDays={4}
        friFlip={false}
        hrefSuffix={hrefSuffix}
      />
      <RestPill date={date} today={today} hrefSuffix={hrefSuffix} />

      {/* Compact day-type override (kept for power users) */}
      <div role="radiogroup" aria-label="Day type override" className="mt-2 grid grid-cols-5 gap-1.5">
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
          save={save as unknown as Save}
          flush={flush}
          date={date}
          choice={props.choice}
          advice={advice}
          inj={profile.inj}
          onRest={isToday ? rest.start : () => {}}
          toggleCheck={toggleCheck}
          countOn={countOn}
        />
      ) : type === "football" ? (
        <FootballDay
          log={log}
          choice={props.choice}
          setFb={setFb}
          toggleCheck={toggleCheck}
          countOn={countOn}
        />
      ) : (
        <Card>
          <CardTitle>Rest day</CardTitle>
          <p className="mb-2 text-[14px] text-muted">Recovery is where muscle is built. Easy movement only.</p>
          <ul className="flex flex-col">
            {REST_MOB.map((t, i) => (
              <li key={t} className="border-t border-line-2 py-2 text-[15px] first:border-0">
                {i + 1}. {t}
              </li>
            ))}
          </ul>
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
        <CardTitle>Food and habits</CardTitle>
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

// ---------------------------------------------------------------- stat tile (kept local; uses theme tokens via @/components/ui)

function StatTile({ label, value, of, pct, color }: { label: string; value: React.ReactNode; of?: React.ReactNode; pct?: number; color?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 rounded-tile bg-card p-3">
      <span className="eyebrow truncate">{label}</span>
      <span className="display text-[30px]">
        {value}
        {of != null ? <span className="text-base text-muted">/{of}</span> : null}
      </span>
      {pct != null ? <Bar pct={pct} color={color} label={label} /> : null}
    </div>
  );
}
