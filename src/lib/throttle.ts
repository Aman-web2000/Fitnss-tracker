import "server-only";
import { createHash } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { authThrottle } from "@/db/schema";

/*
 * Brute-force protection for sign-in, stored in Postgres so it holds across
 * serverless instances. Keys are hashed so raw emails/IPs are not stored.
 * Inside a 15-minute window: 5 failures lock an email, 20 lock an IP (higher,
 * because offices and mobile carriers put many people behind one IP).
 */
export const MAX_FAILURES = { email: 5, ip: 20 } as const;
const WINDOW_MS = 15 * 60_000;
const LOCK_MS = 15 * 60_000;

export interface ThrottleKey {
  key: string;
  max: number;
}

export const throttleKey = (kind: keyof typeof MAX_FAILURES, value: string): ThrottleKey => ({
  key: createHash("sha256").update(`${kind}:${value.trim().toLowerCase()}`).digest("hex"),
  max: MAX_FAILURES[kind],
});

/** Minutes left on a lock, or 0 when the key may try again. */
export async function lockedFor(keys: ThrottleKey[]): Promise<number> {
  const now = Date.now();
  let longest = 0;
  for (const { key } of keys) {
    const [row] = await db.select().from(authThrottle).where(eq(authThrottle.key, key));
    if (row?.lockedUntil && row.lockedUntil.getTime() > now) {
      longest = Math.max(longest, Math.ceil((row.lockedUntil.getTime() - now) / 60_000));
    }
  }
  return longest;
}

export async function recordFailure(keys: ThrottleKey[]) {
  for (const { key, max } of keys) {
    // Atomic upsert: start a new window if the old one expired, else count up,
    // and set the lock in the same statement when the limit is reached.
    await db.execute(sql`
      insert into auth_throttle (key, attempts, window_start)
      values (${key}, 1, now())
      on conflict (key) do update set
        attempts = case when auth_throttle.window_start < now() - make_interval(secs => ${WINDOW_MS / 1000})
                        then 1 else auth_throttle.attempts + 1 end,
        window_start = case when auth_throttle.window_start < now() - make_interval(secs => ${WINDOW_MS / 1000})
                            then now() else auth_throttle.window_start end,
        locked_until = case when auth_throttle.window_start >= now() - make_interval(secs => ${WINDOW_MS / 1000})
                                 and auth_throttle.attempts + 1 >= ${max}
                            then now() + make_interval(secs => ${LOCK_MS / 1000})
                            else auth_throttle.locked_until end
    `);
  }
}

/** On success, clear only the account's counter; the IP keeps its count so one valid login can't reset a spraying attacker. */
export async function clearFailures(keys: ThrottleKey[]) {
  for (const { key } of keys) await db.delete(authThrottle).where(eq(authThrottle.key, key));
}
