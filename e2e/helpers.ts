import { expect, type Page } from "@playwright/test";
import { Pool } from "pg";
import { E2E_DB } from "../playwright.config";

let n = 0;
export const uniqueEmail = (tag: string) => `${tag}-${Date.now()}-${n++}@e2e.test`;

/** Sign up a fresh user; lands on /onboarding. */
export async function signUp(page: Page, tag = "user", password = "correct-horse-1") {
  const email = uniqueEmail(tag);
  await page.goto("/signup");
  await page.getByLabel("Name").fill("Alex");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  return { email, password };
}

/**
 * Sign up and answer the interview the way the tests expect (26 y, 90 kg,
 * baseline lifts); new accounts start from neutral placeholders. Lands on /today.
 */
export async function onboard(page: Page, tag = "user") {
  const creds = await signUp(page, tag);
  await page.getByLabel("Age").fill("26");
  await page.getByLabel("Weight (kg)").fill("90");
  await page.getByLabel("Waist at navel (in)").fill("34");
  const lifts: [string, string, string][] = [
    ["Incline dumbbell press (30°)", "25", "8"],
    ["Lat pulldown", "50", "8"],
    ["Barbell back squat (high bar)", "70", "8"],
  ];
  for (const [name, w, r] of lifts) {
    await page.locator(`input[name="lift.${name}.w"]`).fill(w);
    await page.locator(`input[name="lift.${name}.r"]`).fill(r);
  }
  await page.getByRole("button", { name: "Build my plan" }).click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByRole("heading", { name: "Food and habits" })).toBeVisible();
  return creds;
}

/** Wait until the save indicator settles on "Saved". */
export async function saved(page: Page) {
  await expect(page.getByText("Saved ✓")).toBeVisible();
}

/** No horizontal scrolling at the current viewport. */
export async function expectNoHorizontalOverflow(page: Page) {
  const [sw, cw] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  expect(sw, "page scrolls sideways").toBeLessThanOrEqual(cw);
}

/** The form's own error message (Next's route announcer also has role="alert"). */
export const formError = (page: Page) => page.locator("form p[role=alert], form [role=alert]:not(#__next-route-announcer__)").first();

/** Clear login throttling so auth tests don't lock each other out (all run from 127.0.0.1). */
export async function resetThrottle() {
  const pool = new Pool({ connectionString: E2E_DB, max: 1 });
  await pool.query("delete from auth_throttle");
  await pool.end();
}
