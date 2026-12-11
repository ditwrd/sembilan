import { expect, test } from "@playwright/test";

import { assertNoOverflow, login, setTheme } from "./helpers";

test("unknown routes show the 404 page", async ({ page }) => {
  await login(page);
  await page.goto("/this-route-does-not-exist");

  await expect(page.getByText("Nothing is measured here")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to today" })).toBeVisible();
});

test("the install manifest and service worker are served", async ({ page }) => {
  await login(page);

  const manifest = await page.request.get("/manifest.webmanifest");
  expect(manifest.status()).toBe(200);
  expect(await manifest.text()).toContain("Sembilan");

  const worker = await page.request.get("/sw.js");
  expect(worker.status()).toBe(200);
  expect(await worker.text()).toContain("workbox");
});

test("the calendar endpoint returns 41 events", async ({ page }) => {
  await login(page);
  await page.request.put("/api/settings", { data: { mode: "weeks", weeks: 12, days: 0 } });

  const response = await page.request.get("/api/calendar.ics");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("text/calendar");

  const body = await response.text();
  expect(body.match(/BEGIN:VEVENT/g)?.length).toBe(41);
});

test("dark mode is applied and readable", async ({ page }) => {
  await setTheme(page, "dark");
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);

  await expect(page.locator("html")).toHaveClass(/dark/);
  await assertNoOverflow(page);
});

test("a tool is operable with the keyboard alone", async ({ page }) => {
  await login(page);
  await page.goto("/tools/baby-size-by-week");

  let reachedInput = false;

  for (let presses = 0; presses < 40 && !reachedInput; presses += 1) {
    await page.keyboard.press("Tab");
    reachedInput = await page.evaluate(() => {
      const active = document.activeElement;

      return active instanceof HTMLInputElement && active.type === "number";
    });
  }

  expect(reachedInput, "no numeric input reachable by Tab").toBe(true);
  await page.keyboard.press("Control+A");
  await page.keyboard.type("24");
  await page.keyboard.press("Enter");

  await expect(page.locator('main div[aria-live="polite"] section').first()).toBeVisible();
});
