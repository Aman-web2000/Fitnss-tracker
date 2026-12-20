import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { addD, monday, weekday, WD } from "@/domain/dates";
import { friType, isOffice, plannedType } from "@/domain/schedule";
import { requireAppContext } from "@/server/dal";
import { WorkoutsClient } from "./WorkoutsClient";

export const metadata: Metadata = { title: "Workouts" };

export default function WorkoutsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Workouts />
    </Suspense>
  );
}

async function Workouts() {
  const { profile, settings, today } = await requireAppContext();
  const mon = monday(today);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addD(mon, i);
    return { date: d, wd: WD[weekday(d)], type: plannedType(d, profile.gymDays, settings.friFlip), office: isOffice(d, settings.office), today: d === today };
  });
  return (
    <WorkoutsClient
      week={week}
      choice={settings.choice}
      inj={profile.inj}
      gymDays={profile.gymDays}
      fridayThisWeek={friType(today, settings.friFlip)}
    />
  );
}
