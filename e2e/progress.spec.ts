import { expect, test, type Page } from "@playwright/test";
import { formError, onboard } from "./helpers";

const mondayWeeksAgo = (w: number) => {
  const d = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) + "T12:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7 * w);
  return d.toLocaleDateString("en-CA");
};

async function checkIn(page: Page, weeksAgo: number, kg: string) {
  await page.getByLabel("Week starting (Mon)").fill(mondayWeeksAgo(weeksAgo));
  await page.getByLabel("Weight (kg)").fill(kg);
  await page.getByRole("button", { name: /Save check-in|Update check-in/ }).click();
  await expect(page.getByText("Check-in saved")).toBeVisible();
}

test("weekly check-ins drive the weight trend and the calorie rule", async ({ page }) => {
  await onboard(page, "progress");
  await expect(page.getByText(/Weekly check-in:/)).toBeVisible(); // banner on Today
  await page.goto("/progress");

  await page.getByLabel("Weight (kg)").fill("12");
  await page.getByRole("button", { name: "Save check-in" }).click();
  await expect(formError(page)).toHaveText(/weight in kg/);

  // Weight flat for 3 weeks: above the recomp target range → suggest −150 kcal.
  await checkIn(page, 3, "90");
  await checkIn(page, 2, "90.1");
  await checkIn(page, 1, "90");
  await expect(page.getByText("Suggest −150 kcal a day")).toBeVisible();
  await expect(page.getByRole("img", { name: /Body weight by week/ })).toBeVisible();

  await page.getByRole("button", { name: "Apply -150 kcal" }).click();
  await expect(page.getByText("Calories -150 kcal applied")).toBeVisible();
  await expect(page.getByText(/You changed calories on/)).toBeVisible(); // 14-day cool-off

  await page.goto("/more");
  await expect(page.getByRole("row", { name: /Gym \/ football \/ rest day/ })).toContainText("2300 / 2500 / 2050 kcal");

  await page.goto("/progress");
  await page.getByText("Check-in history").click();
  await expect(page.getByRole("table")).toContainText("90.1");
});
