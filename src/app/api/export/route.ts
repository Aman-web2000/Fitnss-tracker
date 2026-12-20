import { toBackupJson } from "@/domain/backup";
import { getAppContext } from "@/server/dal";
import { getAllLogs, getCheckIns, getDiary } from "@/server/queries";
import { db } from "@/db";
import { calorieAdjustments } from "@/db/schema";
import { asc, eq } from "drizzle-orm";

/** Download every bit of the user's data as a v1-compatible JSON backup. */
export async function GET() {
  const ctx = await getAppContext();
  if (!ctx) return new Response("Unauthorized", { status: 401 });
  const [logs, checkins, diary, adj] = await Promise.all([
    getAllLogs(ctx.user.id),
    getCheckIns(ctx.user.id),
    getDiary(ctx.user.id),
    db
      .select({ date: calorieAdjustments.appliedOn, d: calorieAdjustments.deltaKcal })
      .from(calorieAdjustments)
      .where(eq(calorieAdjustments.userId, ctx.user.id))
      .orderBy(asc(calorieAdjustments.createdAt)),
  ]);
  const body = toBackupJson({
    profile: { ...ctx.profile, created: ctx.startedOn },
    settings: ctx.settings,
    adjLog: adj,
    logs,
    checkins: [...checkins].reverse(),
    diary: diary.map((m) => ({ date: m.date, text: m.text, v: m.v, at: m.at.toISOString() })),
  });
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="fitness-backup-${ctx.today}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
