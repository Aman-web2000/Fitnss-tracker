import "server-only";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/env";
import * as schema from "./schema";

/*
 * One pool per server process. In development, Next.js hot-reloads modules,
 * so the pool is cached on globalThis to avoid opening a new pool per reload.
 * On serverless (Vercel), keep the pool small and point DATABASE_URL at a
 * pooled endpoint (Neon's "-pooler" host).
 */
const globalForDb = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: env.DATABASE_URL,
    max: env.NODE_ENV === "production" ? 5 : 10,
    idleTimeoutMillis: 30_000,
  });

if (env.NODE_ENV !== "production") globalForDb.pgPool = pool;

export const db = drizzle({ client: pool, schema, casing: "snake_case" });
export type Db = typeof db;
export { schema };
