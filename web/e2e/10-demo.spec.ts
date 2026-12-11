import { expect, test } from "@playwright/test";

import { fillEmptyDates, login, resultText, submitForm } from "./helpers";

test("demo previews sample data without saving", async ({ page }) => {
  await login(page);
  await page.request.delete("/api/settings");
  await page.goto("/setup");
  await expect(page).toHaveURL(/\/setup$/);

  await page.getByRole("link", { name: "Preview with sample data" }).click();
  await page.waitForURL((url) => url.pathname === "/demo");

  await expect(page.getByText("Demo — sample data, nothing is saved.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Week\s*16/);

  const header = page.getByRole("banner");

  await expect(header.getByRole("link", { name: "Settings" })).toHaveCount(0);
  await expect(header.getByRole("link", { name: "Today" })).toHaveAttribute("href", "/demo");

  await page.locator("main").getByRole("link", { name: "Timeline" }).click();
  await page.waitForURL((url) => url.pathname === "/demo/timeline");
  await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();

  await page.goto("/tools/ovulation-calculator");
  await fillEmptyDates(page);
  await submitForm(page);

  const result = await resultText(page);

  expect(result).not.toMatch(/unexpected response|check the highlighted fields|could not reach/i);
  expect(result.trim().length).toBeGreaterThan(0);

  await page.goto("/demo");
  await page.getByRole("link", { name: "Use my real date" }).click();
  await page.waitForURL((url) => url.pathname === "/setup");
  await expect(page.getByRole("heading", { name: "When is the baby due?" })).toBeVisible();

  const state = await page.request.get("/api/state");

  expect(state.status()).toBe(200);
  expect((await state.json()).settings).toBeNull();
});
