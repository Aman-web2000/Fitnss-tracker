import { expect, test } from "@playwright/test";
import { onboard, saved } from "./helpers";

const DIARY = "What did you eat?";

test("food log: reads an Indian meal, edits before saving, survives reload, deletes a line", async ({ page }) => {
  await onboard(page, "diary");
  await page.getByRole("link", { name: "Food", exact: true }).click();
  await expect(page).toHaveURL(/\/food/);
  const card = page.getByRole("region", { name: DIARY });
  await card.getByLabel("Describe your meals (and any activity)").fill("Lunch 3 roti, daal, bhindi sabzi. Walked 8,000 steps, 20 min cycling");
  await card.getByRole("button", { name: "Read it" }).click();

  const review = card.getByRole("group", { name: "Check before saving" });
  await expect(review.getByLabel("Amount of Roti", { exact: true })).toHaveValue("3");
  await expect(review.getByLabel("Amount of Dal", { exact: true })).toHaveValue("1");
  await expect(review.getByLabel("Amount of Bhindi")).toHaveValue("1");
  await expect(review.getByLabel("Steps", { exact: true })).toHaveValue("8000");
  await expect(review.getByLabel("Cycling minutes")).toHaveValue("20");
  await review.getByLabel("Amount of Roti", { exact: true }).fill("2");
  await review.getByRole("button", { name: "Save" }).click();

  await expect(card.getByText("2 roti", { exact: true })).toBeVisible();
  await expect(card.getByText("kcal eaten")).toBeVisible();

  await page.reload();
  const after = page.getByRole("region", { name: DIARY });
  await expect(after.getByText("2 roti", { exact: true })).toBeVisible();
  await expect(after.getByText("Cycling, 20 min")).toBeVisible();
  await expect(after.getByText(/kcal under|kcal over/)).toBeVisible();

  await after.getByRole("button", { name: "Remove 2 roti" }).click();
  await saved(page);
  await page.reload();
  await expect(page.getByRole("region", { name: DIARY }).getByText("2 roti", { exact: true })).toBeHidden();

  await page.getByRole("link", { name: "Today", exact: true }).click();
  await expect(page.getByLabel("Steps walked")).toHaveValue("8000");
  await expect(page.getByRole("link", { name: /Log food/ })).toBeVisible();

  await page.getByRole("link", { name: "Progress" }).click();
  await expect(page.getByRole("heading", { name: "Calories, deficit or surplus" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Calories eaten minus target/ })).toBeVisible();
});

test("food log: a spelling guess must be confirmed, and an unknown word can be matched and is learned", async ({ page }) => {
  await onboard(page, "learn");
  await page.goto("/food");
  const card = page.getByRole("region", { name: DIARY });
  await card.getByLabel("Describe your meals (and any activity)").fill("2 roti, panir, khakhra");
  await card.getByRole("button", { name: "Read it" }).click();
  const review = card.getByRole("group", { name: "Check before saving" });

  // "panir" was read through a spelling fix: Save waits for an answer.
  await expect(review.getByText(/You wrote “panir”/)).toBeVisible();
  await expect(review.getByRole("button", { name: "Save" })).toBeDisabled();
  await review.getByRole("button", { name: "Yes" }).click();

  // "khakhra" is not in the catalog: match it to a food.
  await review.getByRole("button", { name: "“khakhra”" }).click();
  await review.getByLabel("What was “khakhra”?").fill("thepla");
  await review.getByRole("button", { name: "Thepla", exact: true }).click();
  await review.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("I'll recognise those words next time.")).toBeVisible();

  // Next time it is read straight away.
  await card.getByLabel("Describe your meals (and any activity)").fill("1 khakhra");
  await card.getByRole("button", { name: "Read it" }).click();
  await expect(card.getByRole("group", { name: "Check before saving" }).getByLabel("Amount of Thepla")).toHaveValue("1");
});
