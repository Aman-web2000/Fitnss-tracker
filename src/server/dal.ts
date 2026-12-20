import "server-only";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/db";
import { profiles, settings, users } from "@/db/schema";
import { todayIn } from "@/domain/dates";
import type { Profile, Settings } from "@/domain/types";
import { readSession } from "@/lib/session";
import { profileFromRow, settingsFromRow } from "./mappers";

/*
 * Data Access Layer: the only way server code learns who the user is.
 * Every page and every Server Action goes through these functions, so the
 * session is verified next to the data, never trusted from the client or
 * from the proxy alone. `cache` de-duplicates within one request.
 */

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

/** The signed-in user, or null. Never redirects. */
export const getUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await readSession();
  if (!session) return null;
  const [u] = await db
    .select({ id: users.id, name: users.name, email: users.email, timezone: users.timezone })
    .from(users)
    .where(eq(users.id, session.userId));
  return u ?? null;
});

/** The signed-in user; redirects to /login otherwise. */
export async function requireUser(): Promise<CurrentUser> {
  const u = await getUser();
  if (!u) redirect("/login");
  return u;
}

export interface AppContext {
  user: CurrentUser;
  profile: Profile;
  settings: Settings;
  startedOn: string;
  today: string;
}

/** Profile and settings for the current user, or null before onboarding. */
export const getAppContext = cache(async (): Promise<AppContext | null> => {
  const user = await getUser();
  if (!user) return null;
  const [row] = await db
    .select({ p: profiles, s: settings })
    .from(profiles)
    .leftJoin(settings, eq(settings.userId, profiles.userId))
    .where(eq(profiles.userId, user.id));
  if (!row) return null;
  return {
    user,
    profile: profileFromRow(row.p, user.name),
    settings: settingsFromRow(row.s ?? undefined),
    startedOn: row.p.startedOn,
    today: todayIn(user.timezone),
  };
});

/** Everything an app page needs; sends the user to sign in or onboarding as required. */
export async function requireAppContext(): Promise<AppContext> {
  const ctx = await getAppContext();
  if (ctx) return ctx;
  await requireUser();
  redirect("/onboarding");
}
