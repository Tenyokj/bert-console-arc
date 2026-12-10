import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BERT_CONSOLE_URL || "http://127.0.0.1:3035";
const browser = await chromium.launch({
  executablePath:
    process.env.BERT_CHROME_PATH ||
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const errors = [],
  checks = [];
try {
  const api = await fetch(`${base}/api/v4`);
  assert.equal(api.status, 503);
  assert.equal((await api.json()).configured, false);
  assert.equal((await fetch(`${base}/api/v4?page=-1`)).status, 400);
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.on("pageerror", (error) => errors.push(error.message));
    // Shared V2/V3 health is outside this isolated V4 presentation smoke.
    await page.route("**/api/**", (route) =>
      route.request().url().includes("/api/v4")
        ? route.continue()
        : route.fulfill({
            status: 503,
            contentType: "application/json",
            body: '{"error":"Blocked by isolated V4 smoke"}',
          }),
    );
    await page.goto(`${base}/requests`);
    await page.getByRole("heading", { name: /From a brief/ }).waitFor();
    await page
      .getByRole("alert")
      .filter({ hasText: "V4 index not connected" })
      .waitFor();
    assert.equal(
      await page.getByRole("heading", { name: "Registered requests" }).count(),
      0,
    );
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await page.getByRole("button", { name: "Refresh V4" }).click();
    await page
      .getByRole("alert")
      .filter({ hasText: "V4 index not connected" })
      .waitFor();
    await page.screenshot({
      path: `/tmp/bert-console-v4-${width}.png`,
      fullPage: true,
    });
    checks.push(
      `${width}px: actual unconfigured API, unavailable state, refresh and no overflow`,
    );
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify(
      {
        scope:
          "V4 unavailable-state browser smoke; not a live/public V4 data or V2/V3 regression claim",
        checks,
        errors,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
