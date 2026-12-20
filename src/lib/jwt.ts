import { jwtVerify, SignJWT } from "jose";

/*
 * Stateless session token: a short HS256-signed JWT holding only the user id.
 * Kept free of `server-only` and `next/headers` so the proxy can import it too.
 */

export const SESSION_COOKIE = "fit_session";
export const SESSION_TTL_DAYS = 30;

export interface SessionPayload {
  userId: string;
  expiresAt: number; // epoch ms
}

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: SessionPayload): Promise<string> {
  return new SignJWT({ userId: payload.userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(payload.expiresAt / 1000))
    .sign(key());
}

/** Returns the payload, or null for a missing, tampered or expired token. */
export async function decrypt(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (typeof payload.userId !== "string" || typeof payload.exp !== "number") return null;
    return { userId: payload.userId, expiresAt: payload.exp * 1000 };
  } catch {
    return null;
  }
}
