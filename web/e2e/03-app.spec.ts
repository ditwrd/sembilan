import { expect, test } from "@playwright/test";

import { assertNoOverflow, login, setDueDate, watchConsole } from "./helpers";

test("today shows the current week, size, and next milestone", async ({ page }) => {
  const consoleErrors = watchConsole(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);

  await expect(page.getByRole("heading", { level: 1 })).toContainText(/12/);
  await expect(page.getByText(/due/i).first()).toBeVisible();
  await assertNoOverflow(page);

  await page.setViewportSize({ width: 320, height: 720 });
  await assertNoOverflow(page);

  expect(consoleErrors.errors).toEqual([]);
});

test("timeline lists the weekly markers", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByRole("link", { name: "Timeline" }).click();
  await expect(page.getByRole("heading", { name: "Timeline" })).toBeVisible();
  await expect(page.getByText(/week 12/i).first()).toBeVisible();
  await assertNoOverflow(page);
});

test("changing the due date in settings persists across reloads", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.getByRole("link", { name: "Settings" }).click();

  const firstDue = await setDueDate(page, 150);

  await expect(page.getByRole("paragraph").filter({ hasText: /current due date/i })).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/18/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/18/);
  await assertNoOverflow(page);

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page.locator('input[name="dueDate"]')).toHaveValue(firstDue);

  const secondDue = await setDueDate(page, 196);

  await page.reload();
  await expect(page.locator('input[name="dueDate"]')).toHaveValue(secondDue);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/12/);
});
