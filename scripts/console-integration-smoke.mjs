import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const base = process.env.BERT_CONSOLE_URL ?? "http://127.0.0.1:3217";
const browser = await chromium.launch({
  executablePath:
    process.env.BERT_CHROME_PATH ??
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const errors = [];
async function noOverflow(page, label) {
  const size = await page.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
  ]);
  assert.ok(size[1] <= size[0], `${label} horizontal overflow: ${size}`);
}
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  page.on("pageerror", (error) => errors.push(error.message));
  const read = page.waitForResponse(
    (response) =>
      response.url().includes("/api/v4?") &&
      response.request().method() === "GET",
  );
  await page.goto(`${base}/requests`);
  const api = await read;
  const { data } = await api.json();
  assert.equal(api.status(), 200);
  assert.equal(data.chainId, 5042002);
  assert.equal(
    data.registry.toLowerCase(),
    "0xb8fe319064978bf88c008aeaeee28d00d7271102",
  );
  await page.locator(".v4r-metrics article").first().waitFor();
  assert.equal(await page.locator(".v4r-metrics article").count(), 6);
  if (!data.requests.length) await page.locator(".v4r-empty").first().waitFor();
  if (data.events.length) {
    await page.locator(".v4r-event summary").first().click();
    await page.getByText("Decoded event parameters").first().waitFor();
  }
  await noOverflow(page, "Desktop requests");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: "/tmp/bert-console-020-requests-desktop.png",
    fullPage: true,
  });

  await page.goto(base);
  await page
    .locator(".v4-overview .metric-card")
    .first()
    .waitFor({ timeout: 45000 });
  assert.equal(await page.locator(".v4-overview .metric-card").count(), 3);
  await page.getByRole("link", { name: "V2.4 Funding", exact: true }).waitFor();
  await page.getByText("V4 Indexer", { exact: true }).waitFor();
  await page.getByText("V0.2.0 BETA.0", { exact: true }).waitFor();
  await noOverflow(page, "Desktop overview");
  await page.screenshot({
    path: "/tmp/bert-console-020-overview.png",
    fullPage: true,
  });

  const catalogRead = page.waitForResponse((response) =>
    response.url().includes("/api/records?dataset=v4-events"),
  );
  await page.goto(`${base}/explore?dataset=v4-events`);
  const records = await catalogRead;
  assert.equal(records.status(), 200, await records.text());
  const entries = await records.json();
  assert.ok(entries.query.includes(data.registry.toLowerCase()));
  assert.equal(entries.hasIndexingErrors, false);
  await page.getByRole("link", { name: /Query in Studio/ }).click();
  await page.waitForFunction(() =>
    document
      .querySelector('textarea[aria-label="GraphQL query editor"]')
      ?.value.includes("v4Events"),
  );
  const queryRead = page.waitForResponse((response) =>
    response.url().endsWith("/api/graphql"),
  );
  await page.getByRole("button", { name: /Run query/ }).click();
  const queryResponse = await queryRead;
  const queryBody = await queryResponse.json();
  assert.equal(queryResponse.status(), 200);
  assert.ok(!queryBody.errors, JSON.stringify(queryBody.errors));
  assert.ok(Array.isArray(queryBody.data.records));
  await noOverflow(page, "Desktop Query Studio");

  for (const id of [
    "v4-indexes",
    "v4-contract-states",
    "v4-applications",
    "v2-revenue-state",
    "v2-revenue-rounds",
    "v2-revenue-receivers",
    "v2-revenue-beneficiaries",
    "v2-revenue-events",
  ]) {
    const result = await page.request.get(`${base}/api/records?dataset=${id}`);
    const body = await result.json();
    assert.equal(result.status(), 200, `${id}: ${JSON.stringify(body)}`);
    assert.ok(Array.isArray(body.records));
    assert.equal(body.hasIndexingErrors, false);
  }
  await page.goto(`${base}/deployments`);
  const search = page.getByRole("textbox", { name: "Search contracts..." });
  await search.fill("ProtocolRevenueTreasury");
  await page
    .getByText("ProtocolRevenueTreasury (V2.4 / V4 fee destination)", {
      exact: true,
    })
    .waitFor();
  await search.fill("SponsoredRevenueRequestRegistry");
  await page
    .getByText("SponsoredRevenueRequestRegistry", { exact: true })
    .waitFor();
  await noOverflow(page, "Desktop deployments");

  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  mobile.on("pageerror", (error) => errors.push(error.message));
  await mobile.goto(`${base}/requests`);
  await mobile
    .locator(".v4r-metrics article")
    .first()
    .waitFor({ timeout: 45000 });
  await noOverflow(mobile, "Mobile requests");
  await mobile.locator(".v4r-verification summary").click();
  if (data.events.length)
    await mobile.locator(".v4r-event summary").first().click();
  await noOverflow(mobile, "Expanded mobile details");
  await mobile.evaluate(() => window.scrollTo(0, 0));
  await mobile.screenshot({
    path: "/tmp/bert-console-020-requests-mobile.png",
    fullPage: true,
  });
  await mobile.goto(base);
  await mobile
    .locator(".v4-overview .metric-card")
    .first()
    .waitFor({ timeout: 45000 });
  await noOverflow(mobile, "Mobile overview");
  await mobile.goto(`${base}/explore?dataset=v4-events`);
  await mobile.locator(".ledger-table").waitFor({ timeout: 30000 });
  await noOverflow(mobile, "Mobile catalog");
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      result: "passed",
      chainId: data.chainId,
      registry: data.registry,
      indexedBlock: data.block,
      eventsLoaded: data.events.length,
      requestsLoaded: data.requests.length,
      screenshots: "/tmp/bert-console-020-*.png",
      walletTransactions: 0,
    }),
  );
} finally {
  await browser.close();
}
