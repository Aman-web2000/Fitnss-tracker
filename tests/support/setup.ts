/**
 * Test environment: always point at the test database, never the dev one.
 * Override with TEST_DATABASE_URL in CI.
 */
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://fitness:fitness@localhost:5432/fitness_test";
process.env.SESSION_SECRET ??= "test-secret-test-secret-test-secret-0123456789";
process.env.ALLOW_SIGNUP ??= "true";
process.env.DEFAULT_TIMEZONE ??= "Asia/Kolkata";
