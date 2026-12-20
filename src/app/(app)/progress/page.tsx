import type { Metadata } from "next";
import { Suspense } from "react";
import { LineChart } from "@/components/LineChart";
import { Callout, Card, CardTitle, Disclosure, Kpi, Muted, PageHeader, PageSkeleton, RichText, Table, Bar, cx } from "@/components/ui";
import { addD, fmtD, fmtShort, monday, parseD } from "@/domain/dates";
import { r1 } from "@/domain/num";
import { GOAL_LABEL } from "@/domain/profile";
import { bestE1rm } from "@/domain/progression";
import { plannedType } from "@/domain/schedule";
import { dietTypeOf, fmtRate, targets } from "@/domain/targets";
import { dayEnergy } from "@/domain/energy";
import { dayProtein, deloadWeeks } from "@/domain/training";
import { weightStats } from "@/domain/weight";
import { requireAppContext } from "@/server/dal";
import { getCheckIns, getDaySummaries, getGymDoneDates, getLoggedExerciseNames, getLogs, getSessions } from "@/server/queries";
import { AdjustButtons, CheckInForm, EnergyChart, LiftProgress, type EnergyPoint } from "./ProgressClient";

export const metadata: Metadata = { title: "Progress" };

export default function ProgressPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Progress />
    </Suspense>
  );
}

async function Progress() {
  const { user, profile, settings, today, startedOn } = await requireAppContext();
  const uid = user.id;
  const calStart = monday(addD(today, -27));
  const [checkins, names, summaries, gymDays, recent] = await Promise.all([
    getCheckIns(uid),
    getLoggedExerciseNames(uid),
    getDaySummaries(uid, addD(calStart, -7), addD(monday(today), 6)),
    getGymDoneDates(uid, addD(monday(today), -7 * 27), addD(monday(today), 6)),
    getLogs(uid, addD(today, -29), today),
  ]);
  const sessions = await getSessions(uid, names);
  const T = targets(profile, settings.calAdj);
  const W = weightStats(checkins, T, settings.lastAdj, today);
  const wk = monday(today);
  const current = checkins.find((c) => c.wk === wk);
  const byDate = new Map(summaries.map((s) => [s.date, s]));

  // Sleep average from the last 7 days of logs, to pre-fill the check-in.
  const sleeps = Array.from({ length: 7 }, (_, i) => byDate.get(addD(today, -i))?.sleep).filter((x): x is number => !!x);
  const sleepAvg = sleeps.length ? r1(sleeps.reduce((a, b) => a + b, 0) / sleeps.length) : null;

  // Protein average over logged days in the last 7 (counters + diary food).
  const logByDate = new Map(recent.map((L) => [L.date, L]));
  const prot = Array.from({ length: 7 }, (_, i) => logByDate.get(addD(today, -i)))
    .map((L) => (L ? dayProtein(L, profile.wheyG) : 0))
    .filter((x) => x > 0);

  // Daily energy for the last 30 days.
  const body = { sex: profile.sex, age: profile.age, height: profile.height, weight: checkins[0]?.weight ?? profile.weight };
  const energy: EnergyPoint[] = Array.from({ length: 30 }, (_, i) => addD(today, i - 29)).map((d) => {
    const L = logByDate.get(d);
    const e = L ? dayEnergy(L, body, T.k[dietTypeOf(L.type)], profile.wheyG) : null;
    return { l: fmtShort(d), gap: e?.gap ?? null, bal: e?.balance ?? null };
  });
  const protAvg = prot.length ? Math.round(prot.reduce((a, b) => a + b, 0) / prot.length) : 0;

  // Consistency calendar: 4 full weeks + this week.
  const windowStart = addD(today, -27);
  let gyms = 0;
  let fbs = 0;
  let planned = 0;
  const cells: { d: string; cls: string; future: boolean }[] = [];
  for (let d = calStart; d <= addD(monday(today), 6); d = addD(d, 1)) {
    const s = byDate.get(d);
    const pt = plannedType(d, profile.gymDays, settings.friFlip);
    const inWin = d >= windowStart && d <= today;
    let cls = gymDays.has(d) ? "gym" : s?.type === "football" && (s.fbMin ?? 0) > 0 ? "fb" : s?.type === "rest" ? "rest" : "";
    if (inWin && d >= startedOn) {
      if (pt === "push" || pt === "pull" || pt === "legs") planned++;
      if (cls === "gym") gyms++;
      if (cls === "fb") fbs++;
      if (!cls && (pt === "push" || pt === "pull" || pt === "legs") && d < today) cls = "miss";
    }
    cells.push({ d, cls, future: d > today });
  }
  const dl = deloadWeeks(checkins, gymDays, today);

  const lifts = names.map((n) => ({
    name: n,
    sessions: (sessions.get(n) ?? []).map((s) => ({ d: s.d, l: fmtShort(s.d), sets: s.sets, e1rm: r1(bestE1rm(s)) })),
  }));
  const weightPts = [...W.ci].map((c) => ({ l: fmtShort(c.wk), y: c.weight }));
  const lastC = W.ci[W.ci.length - 1];

  return (
    <>
      <PageHeader over={`Week of ${fmtShort(wk)}`} title="Progress" />

      <Card id="checkin">
        <CardTitle>Weekly check-in</CardTitle>
        <Muted className="mb-3">Same day each week, first thing in the morning, after the toilet, before food.</Muted>
        <CheckInForm key={current ? current.wk + current.weight : "new"} week={wk} current={current ?? null} sleepAvg={sleepAvg} />
      </Card>

      <Card>
        <CardTitle>Body weight</CardTitle>
        {lastC ? (
          <>
            <div className="grid grid-cols-3 gap-1.5">
              <Kpi value={lastC.weight.toFixed(1)} label="latest kg" />
              <Kpi value={W.lastChange != null ? (W.lastChange > 0 ? "+" : "") + (W.lastChange / W.lastWeeks!).toFixed(2) : "–"} label="kg/wk vs last" />
              <Kpi value={W.slope != null ? (W.slope > 0 ? "+" : "") + W.slope.toFixed(2) : "–"} label="kg/wk trend" />
            </div>
            <div className="mt-3">
              <LineChart points={weightPts} label="Body weight by week" unit=" kg" />
            </div>
          </>
        ) : (
          <Muted>No check-ins yet. Your first one sets the baseline.</Muted>
        )}
        <Muted className="mt-2">
          Target for {GOAL_LABEL[profile.goal]}: {fmtRate(T.rate[0])} to {fmtRate(T.rate[1])}, with waist going down.
        </Muted>
        <div className="mt-3">
          {W.sug ? (
            <Callout tone={W.sug.d ? "accent" : "info"}>
              <RichText r={W.sug.txt} />
              {W.sug.d ? <AdjustButtons delta={W.sug.d} /> : null}
            </Callout>
          ) : (
            <Callout>Calorie suggestions start after 3 check-ins spanning at least 2 weeks.</Callout>
          )}
        </div>
        <Muted className="mt-3">
          These rules are starting heuristics, not guarantees. Water, salt and football can move weight by 1–2 kg in a day, so judge the trend, not one weigh-in.
        </Muted>
        {settings.calAdj ? <AdjustButtons delta={0} current={settings.calAdj} /> : null}
      </Card>

      <Card>
        <CardTitle>Lift progression</CardTitle>
        {lifts.length ? <LiftProgress lifts={lifts} /> : <Muted>Log a gym session in Today to see your lifts here.</Muted>}
      </Card>

      <Card>
        <CardTitle>Consistency, last 4 weeks</CardTitle>
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          <Kpi value={`${gyms}/${planned}`} label="gym sessions" />
          <Kpi value={`${planned ? Math.round((gyms / planned) * 100) : 0}%`} label="of plan" />
          <Kpi value={fbs} label="football" />
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[12px]">
          {["M", "T", "W", "T", "F", "S", "S"].map((x, i) => (
            <div key={i} className="pb-1 font-semibold text-dim">
              {x}
            </div>
          ))}
          {cells.map((c) => (
            <div
              key={c.d}
              title={fmtD(c.d)}
              className={cx(
                "grid aspect-square place-items-center rounded-lg font-semibold tabular-nums",
                c.cls === "gym" && "bg-accent text-base",
                c.cls === "fb" && "bg-water text-base",
                c.cls === "rest" && "bg-card-2 text-ink-2",
                c.cls === "miss" && "border-2 border-accent/70 text-ink-2",
                !c.cls && "bg-base text-muted",
                c.future && "opacity-40",
                c.d === today && "ring-2 ring-ink",
              )}
            >
              {parseD(c.d).getDate()}
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
          <Legend cls="bg-accent">Gym</Legend>
          <Legend cls="bg-water">Football</Legend>
          <Legend cls="bg-card-2">Rest logged</Legend>
          <Legend cls="border-2 border-accent/70">Planned gym missed</Legend>
        </div>
      </Card>

      <Card>
        <CardTitle>Calories, deficit or surplus</CardTitle>
        <EnergyChart days={energy} rate={T.rate} />
      </Card>

      <Card>
        <CardTitle>Protein, last 7 days</CardTitle>
        <div className="flex items-baseline gap-2">
          <span className="display text-[34px]">{prot.length ? protAvg : "–"}</span>
          <span className="text-[14px] text-muted">
            / {T.P} g a day average ({prot.length} {prot.length === 1 ? "day" : "days"} logged)
          </span>
        </div>
        <div className="mt-2">
          <Bar pct={(protAvg / T.P) * 100} label="Protein average" />
        </div>
      </Card>

      <Card>
        <CardTitle>Training block</CardTitle>
        <p className="text-[15px]">
          <span className="display mr-1 text-[28px] text-accent">{dl}</span> hard week{dl === 1 ? "" : "s"} in a row (3+ gym sessions each). A deload is suggested at about 6.
        </p>
      </Card>

      {checkins.length ? (
        <Disclosure summary="Check-in history">
          <Table
            head={["Week", "kg", "Waist", "Sleep", "Energy", "Notes"]}
            numeric={false}
            rows={checkins.map((c) => [
              <span key="w" className="whitespace-nowrap">
                {fmtShort(c.wk)}
                {c.deload ? <span className="ml-1 rounded bg-card-2 px-1 text-[10px] font-bold text-muted uppercase">deload</span> : null}
              </span>,
              c.weight,
              c.waist ?? "",
              c.sleep ?? "",
              c.energy ?? "",
              c.notes,
            ])}
          />
        </Disclosure>
      ) : null}
    </>
  );
}

function Legend({ cls, children }: { cls: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <i className={cx("inline-block size-3 rounded", cls)} />
      {children}
    </span>
  );
}
