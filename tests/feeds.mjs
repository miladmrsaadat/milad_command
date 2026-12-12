import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const live = process.argv.includes("--live");
  let requests = 0;
  await p.route(/^https:\/\/(api\.coinbase\.com|open\.er-api\.com)\//, (r) => {
    requests++;
    if (live) return r.continue();
    return r.fulfill({
      json:
        requests === 1
          ? { data: { base: "BTC", currency: "USD", amount: "7" } }
          : { data: { base: "BAD", currency: "USD", amount: "100" } },
    });
  });
  await p.goto("http://localhost:4173/");
  await p.locator("nav").getByLabel("Markets").click();
  const rows = p.locator("aside article");
  await rows.first().waitFor();
  for (let i = 0; i < 3; i++) {
    const row = rows.nth(i),
      button = row.getByRole("button");
    await button.click();
    await p.waitForFunction(
      () =>
        ![...document.querySelectorAll("aside article button")].some(
          (b) => b.disabled,
        ),
    );
    const shown = (await row.locator("strong").innerText()) !== "—";
    if (!live) assert.equal(shown, i === 0);
    console.log(
      live ? "Public HTTPS" : "Fixture",
      await row.locator("b").innerText(),
      shown ? "displayed" : "unavailable",
    );
  }
  await rows.first().getByRole("button").click();
  assert.equal(requests, 3);
  console.log("PASS request cap");
} finally {
  await browser.close();
}
