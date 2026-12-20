"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { env } from "@/env";
import { DUMMY_HASH, hashPassword, verifyPassword } from "@/lib/password";
import { createSession, deleteSession } from "@/lib/session";
import { clearFailures, lockedFor, recordFailure, throttleKey } from "@/lib/throttle";
import { createUser, findUserByEmail } from "../commands";

export type AuthState = { error?: string; email?: string; name?: string } | undefined;

const email = z.string().trim().toLowerCase().email("Enter a valid email address.").max(200);
const password = z.string().min(8, "Use at least 8 characters.").max(200);

/** Only allow same-site relative redirects after sign-in (no open redirects). */
function safeNext(v: FormDataEntryValue | null) {
  return typeof v === "string" && /^\/(?!\/)[\w\-/?=&%.]*$/.test(v) ? v : "/today";
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function signup(_prev: AuthState, form: FormData): Promise<AuthState> {
  if (!env.ALLOW_SIGNUP) return { error: "Sign-up is turned off on this server." };
  const parsed = z
    .object({ name: z.string().trim().min(1, "Enter your name.").max(80), email, password })
    .safeParse({ name: form.get("name"), email: form.get("email"), password: form.get("password") });
  const echo = { email: String(form.get("email") ?? ""), name: String(form.get("name") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...echo };

  const tz = String(form.get("tz") ?? "");
  const timezone = isTimeZone(tz) ? tz : env.DEFAULT_TIMEZONE;
  const user = await createUser(parsed.data.email, parsed.data.name, await hashPassword(parsed.data.password), timezone);
  if (!user) return { error: "An account with that email already exists. Sign in instead.", ...echo };
  await createSession(user.id);
  redirect("/onboarding");
}

export async function login(_prev: AuthState, form: FormData): Promise<AuthState> {
  const parsed = z
    .object({ email, password: z.string().min(1, "Enter your password.").max(200) })
    .safeParse({ email: form.get("email"), password: form.get("password") });
  const echo = { email: String(form.get("email") ?? "") };
  if (!parsed.success) return { error: parsed.error.issues[0].message, ...echo };

  const keys = [throttleKey("email", parsed.data.email), throttleKey("ip", await clientIp())];
  const wait = await lockedFor(keys);
  if (wait) return { error: `Too many attempts. Try again in ${wait} minute${wait === 1 ? "" : "s"}.`, ...echo };

  const user = await findUserByEmail(parsed.data.email);
  // Always run bcrypt, so response time doesn't reveal whether the email exists.
  const ok = await verifyPassword(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await recordFailure(keys);
    return { error: "Email or password is incorrect.", ...echo };
  }
  await clearFailures(keys.slice(0, 1)); // email key only
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

/**
 * Clears the session. The client then does a full page load to /login, so
 * pages Next keeps alive in the background (Activity) can't leak one user's
 * data to the next person on the same device.
 */
export async function logout() {
  await deleteSession();
}

function isTimeZone(tz: string) {
  if (!tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
