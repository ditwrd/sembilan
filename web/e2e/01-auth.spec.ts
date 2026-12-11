import { expect, test } from "@playwright/test";

import { PASSWORD } from "./helpers";

test("deep links redirect to login", async ({ page }) => {
  await page.goto("/timeline");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("button", { name: "Open Sembilan" })).toBeVisible();
});

test("a wrong password is rejected and announced", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password").fill("not-the-password");
  await page.getByRole("button", { name: "Open Sembilan" }).click();

  await expect(page.getByRole("alert")).toContainText(/incorrect|wrong|invalid/i);
  await expect(page).toHaveURL(/\/login$/);
});

test("keyboard-only login sets a strict session cookie", async ({ page, context }) => {
  await page.goto("/login");
  await page.waitForLoadState("networkidle");
  await page.keyboard.type(PASSWORD);
  await expect(page.getByRole("button", { name: "Open Sembilan" })).toBeEnabled();
  await page.keyboard.press("Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));

  const cookies = await context.cookies();
  const session = cookies.find((cookie) => cookie.name === "sembilan_session");

  expect(session).toBeTruthy();
  expect(session?.httpOnly).toBe(true);
  expect(session?.sameSite).toBe("Lax");
  expect(session?.path).toBe("/");
});
