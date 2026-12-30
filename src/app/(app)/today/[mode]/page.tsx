import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageSkeleton } from "@/components/ui";
import { addD, daysBetween, isValidIsoDate, monday } from "@/domain/dates";
import { DAY_LABEL, PLAN } from "@/domain/plan";
import { suggest, type Suggestion } from "@/domain/progression";
import { plannedType } from "@/domain/schedule";
import { targets } from "@/domain/targets";
import { deloadWeeks } from "@/domain/training";
import type { Session } from "@/domain/types";
import { hash } from "@/lib/hash";
import { LAUNCHER_MODES, type WorkoutMode } from "@/lib/muscleMap";
import { requireAppContext } from "@/server/dal";
import { getCheckIns, getDayLog, getGymDoneDates, getSessions } from "@/server/queries";
import { TargetModeClient, type SlotAdvice } from "./TargetModeClient";

export const metadata: Metadata = { title: "Target Muscle View" };

export function generateStaticParams() {
  return LAUNCHER_MODES.map((m) => ({ mode: m }));
}

export default async function TargetModePage(props: PageProps<"/today/[mode]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TargetMode searchParams={props.searchParams} params={props.params} />
    </Suspense>
  );
}

async function TargetMode({
  params,
  searchParams,
}: {
  params: PageProps<"/today/[mode]">["params"];
  searchParams: PageProps<"/today/[mode]">["searchParams"];
}) {
  const { mode } = await params;
  const allModes: WorkoutMode[] = ["push", "pull", "legs", "sports", "rest"];
  if (!allModes.includes(mode as WorkoutMode)) notFound();
  const workoutMode = mode as WorkoutMode;

  const ctx = await requireAppContext();
  const sp = await searchParams;
  const date = typeof sp.date === "string" && isValidIsoDate(sp.date) ? sp.date : ctx.today;
  const { profile, settings } = ctx;

  // Gather exercise names for the chosen mode (advice is per-slot, per-option).
  const slotSources =
    workoutMode === "sports"
      ? PLAN.football.slots
      : workoutMode === "rest"
        ? []
        : PLAN[workoutMode].slots;
  const names = [...new Set(slotSources.flatMap((s) => s.opts.map((o) => o.n)))];

  const [log, sessions, checkins, gymDays] = await Promise.all([
    getDayLog(ctx.user.id, date),
    getSessions(ctx.user.id, names, date),
    getCheckIns(ctx.user.id),
    getGymDoneDates(ctx.user.id, addD(monday(ctx.today), -7 * 27), ctx.today),
  ]);

  const advice: Record<string, SlotAdvice[]> = {};
  for (const slot of slotSources) {
    advice[slot.id] = slot.opts.map((o) => {
      const h: Session[] = sessions.get(o.n) ?? [];
      const sg: Suggestion = suggest(slot, o, h, { increments: settings.inc, baselineLifts: profile.lifts });
      return { sg, last: h[h.length - 1] ?? null };
    });
  }

  const T = targets(profile, settings.calAdj);
  const lastCheckIn = checkins[0];
  const checkInDue = !lastCheckIn
    ? "first"
    : daysBetween(lastCheckIn.date || lastCheckIn.wk, ctx.today) >= 7
      ? lastCheckIn.date || lastCheckIn.wk
      : null;
  const streak = deloadWeeks(checkins, gymDays, ctx.today);
  const planned = plannedType(date, profile.gymDays, settings.friFlip);

  // Header text: "Push Day" / "Football Day" / "Rest Day".
  const headerDayType = workoutMode === "sports" ? "football" : workoutMode;
  const headerTitle = `${DAY_LABEL[headerDayType as keyof typeof DAY_LABEL]} Day`;

  return (
    <TargetModeClient
      key={`${date}:${workoutMode}:${hash(JSON.stringify(log))}`}
      mode={workoutMode}
      date={date}
      today={ctx.today}
      headerTitle={headerTitle}
      planned={planned}
      initialLog={log}
      choice={settings.choice}
      advice={advice}
      profile={{
        inj: profile.inj,
        wheyG: profile.wheyG,
        creatine: profile.creatine,
        eggs: profile.eggs,
        scoops: profile.scoops,
        sleep: profile.sleep,
      }}
      targets={{ P: T.P, water: T.water, k: T.k }}
      body={{ sex: profile.sex, age: profile.age, height: profile.height, weight: lastCheckIn?.weight ?? profile.weight }}
      checkInDue={checkInDue}
      streak={streak}
    />
  );
}
