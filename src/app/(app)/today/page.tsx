import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { addD, daysBetween, isValidIsoDate, monday } from "@/domain/dates";
import { PLAN } from "@/domain/plan";
import { suggest, type Suggestion } from "@/domain/progression";
import { isOffice, plannedType } from "@/domain/schedule";
import { targets } from "@/domain/targets";
import { deloadWeeks } from "@/domain/training";
import type { Session } from "@/domain/types";
import { hash } from "@/lib/hash";
import { requireAppContext } from "@/server/dal";
import { getCheckIns, getDayLog, getGymDoneDates, getSessions } from "@/server/queries";
import { TodayClient, type SlotAdvice } from "./TodayClient";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage(props: PageProps<"/today">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Today searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Today({ searchParams }: { searchParams: PageProps<"/today">["searchParams"] }) {
  const ctx = await requireAppContext();
  const sp = await searchParams;
  const date = typeof sp.date === "string" && isValidIsoDate(sp.date) ? sp.date : ctx.today;
  const uid = ctx.user.id;
  const { profile, settings } = ctx;

  // Advice for every option of every gym slot, so switching day type or
  // swapping an exercise is instant on the client. One query for all history.
  const gymSlots = (["push", "pull", "legs"] as const).flatMap((k) => PLAN[k].slots);
  const names = [...new Set(gymSlots.flatMap((s) => s.opts.map((o) => o.n)))];
  const [log, sessions, checkins, gymDays] = await Promise.all([
    getDayLog(uid, date),
    getSessions(uid, names, date),
    getCheckIns(uid),
    getGymDoneDates(uid, addD(monday(ctx.today), -7 * 27), ctx.today),
  ]);

  const advice: Record<string, SlotAdvice[]> = {};
  for (const slot of gymSlots) {
    advice[slot.id] = slot.opts.map((o) => {
      const h: Session[] = sessions.get(o.n) ?? [];
      const sg: Suggestion = suggest(slot, o, h, { increments: settings.inc, baselineLifts: profile.lifts });
      return { sg, last: h[h.length - 1] ?? null };
    });
  }

  const T = targets(profile, settings.calAdj);
  const lastCheckIn = checkins[0];
  const checkInDue = !lastCheckIn ? "first" : daysBetween(lastCheckIn.date || lastCheckIn.wk, ctx.today) >= 7 ? lastCheckIn.date || lastCheckIn.wk : null;
  const streak = deloadWeeks(checkins, gymDays, ctx.today);
  const planned = plannedType(date, profile.gymDays, settings.friFlip);
  const welcome = sp.welcome === "1" ? "Plan built from your answers" : sp.restored === "1" ? "Backup restored" : null;
  const medical = (profile.medical || "").trim().toLowerCase();

  return (
    <TodayClient
      // Next keeps visited pages alive; remount if the server data changed (e.g. after a restore).
      key={`${date}:${hash(JSON.stringify(log))}`}
      date={date}
      today={ctx.today}
      planned={planned}
      office={isOffice(date, settings.office)}
      initialLog={log}
      choice={settings.choice}
      advice={advice}
      profile={{ inj: profile.inj, wheyG: profile.wheyG, creatine: profile.creatine, eggs: profile.eggs, scoops: profile.scoops, sleep: profile.sleep }}
      targets={{ P: T.P, water: T.water, k: T.k }}
      body={{ sex: profile.sex, age: profile.age, height: profile.height, weight: lastCheckIn?.weight ?? profile.weight }}
      checkInDue={checkInDue}
      deload={streak >= 6 ? streak : 0}
      streak={streak + (gymWeekCount(gymDays, ctx.today) >= 3 ? 1 : 0)}
      welcome={welcome && medical && medical !== "none" && medical !== "no" ? "Please check this plan with a doctor or registered dietitian." : welcome}
    />
  );
}

/** Gym sessions so far in the current week. */
function gymWeekCount(days: Set<string>, today: string) {
  const mon = monday(today);
  let n = 0;
  for (let i = 0; i < 7; i++) if (days.has(addD(mon, i))) n++;
  return n;
}
