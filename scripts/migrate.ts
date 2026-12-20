/**
 * Apply pending SQL migrations from ./drizzle. Safe to run repeatedly.
 * Used locally (npm run db:migrate), in CI/e2e setup and at container start.
 */
import "dotenv/config";
import path from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

export async function runMigrations(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle({ client: pool }), { migrationsFolder: path.join(process.cwd(), "drizzle") });
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && path.resolve(process.argv[1]).includes("migrate")) {
  runMigrations()
    .then(() => console.log("✓ migrations applied"))
    .catch((e) => {
      console.error("✗ migration failed:", e);
      process.exit(1);
    });
}
