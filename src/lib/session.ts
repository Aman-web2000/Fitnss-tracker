import "server-only";
import { cookies } from "next/headers";
import { env } from "@/env";
import { decrypt, encrypt, SESSION_COOKIE, SESSION_TTL_DAYS } from "./jwt";

export async function createSession(userId: string) {
  const expiresAt = Date.now() + SESSION_TTL_DAYS * 864e5;
  const token = await encrypt({ userId, expiresAt });
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true, // not readable from JavaScript
    secure: env.NODE_ENV === "production", // HTTPS only in production
    sameSite: "lax", // sent on top-level navigations, blocks most CSRF
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function readSession() {
  const store = await cookies();
  return decrypt(store.get(SESSION_COOKIE)?.value);
}

export async function deleteSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
