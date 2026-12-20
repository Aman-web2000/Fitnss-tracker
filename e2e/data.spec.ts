import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, formError, onboard, signUp } from "./helpers";

const V1_BACKUP = {
  app: "ppl-fit",
  v: 1,
  profile: { name: "Alex", age: 26, sex: "male", height: 173, weight: 90, goal: "recomp", gymDays: 4, af: 1.55, wheyG: 24, created: "2026-10-01" },
  settings: { office: [2, 4], choice: { l1: 0 }, inc: { mc: 5 } },
  logs: {
    "2026-11-17": {
      type: "pull",
      ex: { l1: { n: "Lat pulldown", opt: 0, rir: "1-2", sets: [{ w: "50", r: "10", d: true }, { w: "50", r: "10", d: true }, { w: "50", r: "10", d: true }] } },
      hab: { eggs: 6, whey: 1, creatine: true },
    },
  },
  checkins: [{ wk: "2026-11-16", date: "2026-11-17", weight: 89.6, notes: "from v1" }],
};

test("restore a v1 backup on a new account, then download it back", async ({ page }) => {
  await signUp(page, "restore");
  await page.getByText("Used the single-page version before?").click();
  await page.getByLabel(/paste the backup JSON/).fill(JSON.stringify(V1_BACKUP));
  await page.getByRole("button", { name: "Restore backup" }).click();
  await expect(formError(page)).toHaveText(/Tick the box/);
  await page.getByText("I understand this").click();
  await page.getByRole("button", { name: "Restore backup" }).click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByText("Backup restored")).toBeVisible();

  await page.goto("/progress");
  await expect(page.getByRole("combobox", { name: "Exercise" })).toHaveValue("Lat pulldown");
  await page.getByText("Check-in history").click();
  await expect(page.getByRole("table").last()).toContainText("from v1");

  await page.goto("/more");
  await page.getByText("Backup and restore").click();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download backup (.json)" }).click()]);
  const json = JSON.parse(await (await download.createReadStream()).toArray().then((b) => Buffer.concat(b).toString("utf8")));
  expect(json).toMatchObject({ app: "ppl-fit", v: 1 });
  expect(json.logs["2026-11-17"].ex.l1.sets[0]).toMatchObject({ w: 50, r: 10, d: true });
  expect(json.checkins[0]).toMatchObject({ wk: "2026-11-16", weight: 89.6 });
});

test("restores a backup file over Next's default 1 MB Server Action limit", async ({ page }) => {
  await signUp(page, "bigbackup");
  await page.getByText("Used the single-page version before?").click();
  const big = JSON.stringify({ ...V1_BACKUP, ignored: "x".repeat(4_900_000) });
  await page.getByLabel(/Backup file/).setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(big) });
  await page.getByText("I understand this").click();
  await page.getByRole("button", { name: "Restore backup" }).click();
  await expect(page).toHaveURL(/\/today/);
  await expect(page.getByText("Backup restored")).toBeVisible();
});

test("rejects a broken backup", async ({ page }) => {
  await signUp(page, "badbackup");
  await page.getByText("Used the single-page version before?").click();
  await page.getByLabel(/paste the backup JSON/).fill("{ not json");
  await page.getByText("I understand this").click();
  await page.getByRole("button", { name: "Restore backup" }).click();
  await expect(formError(page)).toHaveText(/not valid JSON/);
});

test("settings, workout defaults, profile edit and full reset", async ({ page }) => {
  await onboard(page, "settings");

  await page.goto("/workouts");
  await page.getByRole("tab", { name: "Legs" }).click();
  await page.getByRole("radiogroup", { name: "Default exercise for Squat" }).getByRole("radio", { name: /Smith machine squat/ }).click();
  await page.reload();
  await page.getByRole("tab", { name: "Legs" }).click();
  await expect(page.getByRole("radiogroup", { name: "Default exercise for Squat" }).getByRole("radio", { name: /Smith machine squat/ })).toHaveAttribute("aria-checked", "true");

  await page.goto("/more");
  await page.getByText("Settings", { exact: true }).click();
  await page.getByRole("button", { name: "Mon", exact: true }).click();
  await page.reload();
  await page.getByText("Settings", { exact: true }).click();
  await expect(page.getByRole("button", { name: "Mon", exact: true })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("link", { name: "Edit" }).click();
  await page.getByLabel("Weight (kg)").fill("85");
  await page.getByRole("button", { name: "Save and recalculate" }).click();
  await expect(page).toHaveURL(/\/today/);
  await page.goto("/more");
  await expect(page.getByText(/173 cm, 85 kg/)).toBeVisible();

  await page.getByText("Reset all data").click();
  await page.getByRole("button", { name: "Delete all my data" }).click();
  await expect(formError(page)).toHaveText(/Type DELETE/);
  await page.getByLabel("Type DELETE to confirm").fill("DELETE");
  await page.getByRole("button", { name: "Delete all my data" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
});

test("every screen fits a small phone without sideways scrolling", async ({ page }) => {
  await onboard(page, "layout");
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of ["/today", "/workouts", "/food", "/food/plan", "/progress", "/more", "/onboarding"]) {
    await page.goto(path);
    await expect(page.locator("h1").first()).toBeVisible();
    await expectNoHorizontalOverflow(page);
  }
});
