import { Pool } from "pg";
import { runMigrations } from "../scripts/migrate";
import { E2E_DB } from "../playwright.config";

/** Fresh, migrated database for every e2e run. */
export default async function globalSetup() {
  await runMigrations(E2E_DB);
  const pool = new Pool({ connectionString: E2E_DB, max: 1 });
  await pool.query("truncate users, auth_throttle cascade");
  await pool.end();
}
