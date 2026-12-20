import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui";
import { addD, isValidIsoDate } from "@/domain/dates";
import { plannedType } from "@/domain/schedule";
import { dietTypeOf, targets } from "@/domain/targets";
import { hash } from "@/lib/hash";
import { requireAppContext } from "@/server/dal";
import { getCheckIns, getDayLog, getExternalFoods, getFoodAliases, getFrequentFoods } from "@/server/queries";
import { FoodClient } from "./FoodClient";
import { FoodTabs } from "./FoodTabs";

export const metadata: Metadata = { title: "Food" };

export default function FoodPage(props: PageProps<"/food">) {
  return (
    <>
      <FoodTabs on="log" />
      <Suspense fallback={<PageSkeleton />}>
        <Food searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function Food({ searchParams }: { searchParams: PageProps<"/food">["searchParams"] }) {
  const ctx = await requireAppContext();
  const sp = await searchParams;
  const date = typeof sp.date === "string" && isValidIsoDate(sp.date) ? sp.date : ctx.today;
  const uid = ctx.user.id;
  const { profile, settings } = ctx;
  const [log, checkins, aliases, frequent] = await Promise.all([
    getDayLog(uid, date),
    getCheckIns(uid),
    getFoodAliases(uid),
    getFrequentFoods(uid, addD(ctx.today, -90)),
  ]);
  const ext = await getExternalFoods([...aliases.map((a) => a.f), ...frequent]);
  const type = log?.type ?? plannedType(date, profile.gymDays, settings.friFlip);
  const T = targets(profile, settings.calAdj);

  return (
    <FoodClient
      // Next keeps visited pages alive; remount if the server data changed.
      key={`${date}:${hash(JSON.stringify(log))}`}
      date={date}
      today={ctx.today}
      type={type}
      initialLog={log}
      target={T.k[dietTypeOf(type)]}
      proteinTarget={T.P}
      wheyG={profile.wheyG}
      body={{ sex: profile.sex, age: profile.age, height: profile.height, weight: checkins[0]?.weight ?? profile.weight }}
      aliases={aliases.map((a) => [a.phrase, a.f])}
      frequent={frequent}
      ext={Object.fromEntries(ext)}
    />
  );
}
