import { dayEnergy } from "@/domain/energy";
import { ACTIVITIES, NUTRI } from "@/domain/nutrition";
import { dietTypeOf, targets } from "@/domain/targets";
import { gymDone } from "@/domain/training";
import { getAppContext } from "@/server/dal";
import { getAllLogs, getCheckIns, getDiary } from "@/server/queries";

/**
 * Training data for a future calorie model: one row per logged day with the
 * inputs (food, activity, steps, body), the app's current estimates, and every
 * diary message with the parser's reading and the user's corrected version.
 * Weigh-ins are the ground truth to learn burn from.
 */
export async function GET() {
  const ctx = await getAppContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });
  const { profile, settings } = ctx;
  const [logs, checkins, diary] = await Promise.all([getAllLogs(ctx.user.id), getCheckIns(ctx.user.id), getDiary(ctx.user.id)]);
  const T = targets(profile, settings.calAdj);
  const weighIns = [...checkins].reverse(); // oldest first
  const msgsByDate = Map.groupBy(diary, (m) => m.date);

  const days = logs.map((L) => {
    // Latest weigh-in on or before the day, else the onboarding weight.
    const weight = weighIns.findLast((c) => (c.date || c.wk) <= L.date)?.weight ?? profile.weight;
    const e = dayEnergy(L, { sex: profile.sex, age: profile.age, height: profile.height, weight }, T.k[dietTypeOf(L.type)], profile.wheyG);
    return {
      date: L.date,
      dayType: L.type,
      weightKg: weight,
      steps: L.hab.steps ?? null,
      sleepH: L.hab.sleep ?? null,
      waterL: L.hab.water ?? null,
      energy1to5: L.hab.energy ?? null,
      gymSessionLogged: gymDone(L),
      football: L.fb.min ? { minutes: L.fb.min, intensity1to5: L.fb.int ?? null } : null,
      eggs: L.hab.eggs ?? null,
      wheyScoops: L.hab.whey ?? null,
      manualKcal: L.hab.kcal ?? null,
      foods: (L.food ?? []).map((x) => ({ food: x.f, name: x.n ?? NUTRI[x.f]?.n ?? x.f, source: x.n ? "open-food-facts" : "catalog", qty: x.q, unit: x.u, meal: x.ml, servings: x.sv, kcal: x.k, proteinG: x.p, carbsG: x.c, fatG: x.fat, fibreG: x.fb })),
      activities: (L.act ?? []).map((x) => ({ activity: x.a, name: ACTIVITIES[x.a]?.n ?? x.a, minutes: x.min, reps: x.reps })),
      intake: e.intake,
      burnEstimate: e.burn,
      targetKcal: e.target,
      balanceKcal: e.balance,
      targetGapKcal: e.gap,
      messages: (msgsByDate.get(L.date) ?? []).map((m) => ({ text: m.text, parserVersion: m.v, parsed: m.parsed, saved: m.saved, at: m.at.toISOString() })),
    };
  });

  const body = JSON.stringify(
    {
      kind: "ppl-fitness-ml",
      version: 1,
      exported: new Date().toISOString(),
      profile: { sex: profile.sex, age: profile.age, heightCm: profile.height, startWeightKg: profile.weight, goal: profile.goal, activityFactor: profile.af },
      weighIns: weighIns.map((c) => ({ week: c.wk, date: c.date, weightKg: c.weight, waistIn: c.waist })),
      days,
    },
    null,
    1,
  );
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="fitness-ml-data-${ctx.today}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
