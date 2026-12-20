import { expect, test } from "@playwright/test";
import { formError, resetThrottle, signUp } from "./helpers";

test.describe("authentication", () => {
  test.beforeEach(resetThrottle);

  test("signed-out visitors are sent to sign in, then back where they were going", async ({ page }) => {
    await page.goto("/progress");
    await expect(page).toHaveURL(/\/login\?next=%2Fprogress/);
    const { email, password } = await signUp(page, "next");
    await page.getByRole("button", { name: "Build my plan" }).click();
    await expect(page).toHaveURL(/\/today/);

    await page.goto("/more");
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/progress");
    await page.getByLabel("Email").fill(email.toUpperCase()); // emails are case-insensitive
    await page.getByLabel("Password").fill(password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/progress$/);
  });

  test("rejects bad input and wrong passwords without revealing which part was wrong", async ({ page }) => {
    await page.goto("/signup");
    await page.getByLabel("Name").fill("Alex");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("short");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(formError(page)).toHaveText(/valid email/);

    const { email } = await signUp(page, "wrongpw");
    await page.goto("/onboarding");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(formError(page)).toHaveText("Email or password is incorrect.");
    await page.getByLabel("Email").fill("nobody@e2e.test");
    await page.getByLabel("Password").fill("whatever-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(formError(page)).toHaveText("Email or password is incorrect.");
  });

  test("locks sign-in after repeated failures", async ({ page }) => {
    const { email } = await signUp(page, "lock");
    await page.getByRole("button", { name: "Sign out" }).click();
    // Each attempt must finish (server response + React's form reset) before the next,
    // or the reset can wipe the next password mid-typing.
    const attempt = async (pw: string) => {
      await page.getByLabel("Email").fill(email);
      await page.getByLabel("Password").fill(pw);
      await Promise.all([
        page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/login")),
        page.getByRole("button", { name: "Sign in" }).click(),
      ]);
      await expect(page.getByLabel("Password")).toHaveValue("");
    };
    for (let i = 0; i < 5; i++) {
      await attempt("bad-password-" + i);
      await expect(formError(page)).toHaveText("Email or password is incorrect.");
    }
    await attempt("bad-password-x");
    await expect(formError(page)).toHaveText(/Too many attempts/);
  });

  test("refuses duplicate accounts and blocks a tampered session cookie", async ({ page, context }) => {
    const { email } = await signUp(page, "dup");
    await context.clearCookies();
    await page.goto("/signup");
    await page.getByLabel("Name").fill("Someone");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("another-pass-1");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(formError(page)).toHaveText(/already exists/);

    await context.addCookies([{ name: "fit_session", value: "eyJhbGciOiJIUzI1NiJ9.eyJ1c2VySWQiOiJ4In0.forged", url: "http://localhost:3200" }]);
    await page.goto("/today");
    await expect(page).toHaveURL(/\/login/);
    const res = await page.request.get("/api/export", { maxRedirects: 0 });
    expect([307, 401]).toContain(res.status());
  });
});
