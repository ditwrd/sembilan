import { expect, test } from "@playwright/test";

import {
  assertNoOverflow,
  cspViolations,
  fillEmptyDates,
  login,
  resultText,
  submitForm,
  watchConsole,
  watchCsp,
} from "./helpers";

const slugs = [
  "ovulation-calculator",
  "conception-calculator",
  "pregnancy-due-date-calculator",
  "ivf-due-date-calculator",
  "crl-calculator",
  "pregnancy-week-calculator",
  "pregnancy-date-lookup",
  "pregnancy-weeks-to-months",
  "baby-size-by-week",
  "pregnancy-milestone-timeline",
  "pregnancy-bmi-calculator",
  "pregnancy-weight-gain-calculator",
] as const;

test("every tool returns a result under the production CSP", async ({ page }) => {
  test.setTimeout(180_000);

  const consoleErrors = watchConsole(page);
  await watchCsp(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);

  for (const slug of slugs) {
    await page.goto(`/tools/${slug}`);
    await fillEmptyDates(page);
    await submitForm(page);

    const text = await resultText(page);

    expect(text, `${slug} returned an error message`).not.toMatch(
      /unexpected response|check the highlighted fields|could not reach/i,
    );
    expect(text.trim().length, `${slug} rendered an empty result`).toBeGreaterThan(0);

    await assertNoOverflow(page);
  }

  expect(await cspViolations(page)).toEqual([]);
  expect(consoleErrors.errors).toEqual([]);
});
