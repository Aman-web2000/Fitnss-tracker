import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { addD, monday, weekday } from "@/domain/dates";
import { isOffice, plannedType } from "@/domain/schedule";
import { dietTypeOf, targets } from "@/domain/targets";
import { requireAppContext } from "@/server/dal";
import { FoodTabs } from "../FoodTabs";
import { DietClient } from "./DietClient";

export const metadata: Metadata = { title: "Meal plan" };

export default function MealPlanPage() {
  return (
    <>
      <FoodTabs on="plan" />
      <Suspense fallback={<PageSkeleton />}>
        <Diet />
      </Suspense>
    </>
  );
}

async function Diet() {
  const { profile, settings, today } = await requireAppContext();
  const T = targets(profile, settings.calAdj);
  const mon = monday(today);
  // Plan for each weekday of this week (index by weekday, 0 = Sunday).
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addD(mon, i);
    return { wd: weekday(d), type: dietTypeOf(plannedType(d, profile.gymDays, settings.friFlip)), office: isOffice(d, settings.office) };
  });
  return (
    <DietClient
      todayWd={weekday(today)}
      week={week}
      T={T}
      wheyG={profile.wheyG}
      creatine={profile.creatine}
    />
  );
}
