import { expect, test } from "@playwright/test";
import { onboard, saved } from "./helpers";

test.describe("Today: logging a session", () => {
  test.beforeEach(async ({ page }) => {
    await onboard(page, "today");
  });

  test("logs sets, swaps an exercise, and everything survives a reload", async ({ page }) => {
    await page.getByRole("radio", { name: "Pull" }).click();
    const card = page.getByRole("region", { name: "Vertical pull" });
    await expect(card.getByRole("heading", { name: "Lat pulldown" })).toBeVisible();
    // Interview baseline 50 kg × 8 → start 10% lighter.
    await expect(card).toContainText("Today 45 kg");

    // Set 1: accept the suggestion with one tap; the rest timer starts.
    await card.getByRole("button", { name: "Mark set 1 done" }).click();
    await expect(page.getByRole("timer")).toBeVisible();
    await page.getByRole("button", { name: "Skip" }).click();
    await expect(page.getByRole("timer")).toBeHidden();

    // Set 2: type values.
    await card.getByLabel("Set 2 weight").fill("47.5");
    await card.getByLabel("Set 2 reps").fill("7");
    await card.getByRole("button", { name: "Mark set 2 done" }).click();
    await card.getByRole("button", { name: "0", exact: true }).click(); // reps in reserve
    await saved(page);

    await page.reload();
    const after = page.getByRole("region", { name: "Vertical pull" });
    await expect(after.getByLabel("Set 1 weight")).toHaveValue("45");
    await expect(after.getByLabel("Set 1 reps")).toHaveValue("8");
    await expect(after.getByLabel("Set 2 weight")).toHaveValue("47.5");
    await expect(after.getByRole("button", { name: "Mark set 2 done" })).toHaveAttribute("aria-pressed", "true");
    await expect(after.getByRole("button", { name: "0", exact: true })).toHaveAttribute("aria-pressed", "true");

    // Navigating away and back (Next keeps the page alive in the background) shows the same data.
    await page.getByRole("link", { name: "Progress" }).click();
    await expect(page).toHaveURL(/\/progress/);
    await page.getByRole("link", { name: "Today" }).click();
    await expect(page.getByRole("region", { name: "Vertical pull" }).getByLabel("Set 2 weight")).toHaveValue("47.5");

    // Swapping mid-session keeps the logged sets under the new exercise.
    await after.getByLabel("Swap exercise for Vertical pull").selectOption({ label: "#3 Single-arm cable pulldown (kneeling)" });
    await expect(after.getByRole("heading", { name: "Single-arm cable pulldown (kneeling)" })).toBeVisible();
    await saved(page);
    await page.reload();
    const swapped = page.getByRole("region", { name: "Vertical pull" });
    await expect(swapped.getByRole("heading", { name: "Single-arm cable pulldown (kneeling)" })).toBeVisible();
    await expect(swapped.getByLabel("Set 2 weight")).toHaveValue("47.5");
  });

  test("next session's suggestion uses what was logged", async ({ page }) => {
    await page.getByRole("radio", { name: "Push" }).click();
    const card = page.getByRole("region", { name: "Main press" });
    for (const k of [1, 2, 3]) {
      await card.getByLabel(`Set ${k} weight`).fill("22.5");
      await card.getByLabel(`Set ${k} reps`).fill("10");
    }
    await saved(page);
    // A week later: every set hit the top of 6–10 → add 2.5 kg.
    const url = new URL(page.url());
    const d = new Date(Date.now() + 7 * 864e5).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
    await page.goto(`${url.pathname}?date=${d}`);
    await page.getByRole("radio", { name: "Push" }).click();
    await expect(page.getByRole("region", { name: "Main press" })).toContainText("Add 2.5 kg → 25 kg");
  });

  test("habits, checklists and day type persist; switching days works", async ({ page }) => {
    await page.getByRole("button", { name: "Usual day" }).click();
    await page.getByRole("button", { name: "More water" }).click();
    await page.getByRole("button", { name: "More water" }).click();
    await page.getByRole("button", { name: "Chicken 100 g" }).click();
    await page.getByLabel("Sleep last night in hours").fill("7.5");
    await page.getByRole("radiogroup", { name: "Energy" }).getByRole("radio", { name: "4" }).click();
    await page.getByRole("radio", { name: "Rest" }).click();
    await page.getByRole("checkbox", { name: /Walk 8–10k steps/ }).click();
    await saved(page);

    // 6 eggs (36) + 1 whey (24) + chicken (31) = 91 g.
    await expect(page.getByText("91", { exact: true }).first()).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Rest day", level: 1 })).toBeVisible();
    await expect(page.getByRole("checkbox", { name: /Walk 8–10k steps/ })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByLabel("Sleep last night in hours")).toHaveValue("7.5");
    await expect(page.getByRole("button", { name: "Creatine taken" })).toHaveAttribute("aria-pressed", "true");

    await page.getByRole("link", { name: "Next day" }).click();
    await expect(page).toHaveURL(/date=/);
    await expect(page.getByRole("link", { name: "Back to today" })).toBeVisible();
  });

  test("football day logs minutes and intensity", async ({ page }) => {
    await page.getByRole("radio", { name: "Football" }).click();
    await page.getByRole("button", { name: "More minutes" }).click();
    await page.getByRole("button", { name: "More minutes" }).click();
    await page.getByRole("button", { name: "More minutes" }).click();
    await page.getByRole("radiogroup", { name: "Game intensity" }).getByRole("radio", { name: "4" }).click();
    await saved(page);
    await page.reload();
    await expect(page.getByRole("heading", { name: "Football day" })).toBeVisible();
    await expect(page.getByText("45", { exact: true })).toBeVisible();
    await expect(page.getByRole("radiogroup", { name: "Game intensity" }).getByRole("radio", { name: "4" })).toHaveAttribute("aria-checked", "true");
  });
});
