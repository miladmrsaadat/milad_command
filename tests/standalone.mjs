import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const server = createServer((req, res) => {
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(readFileSync("evidence/Milad-Command.html"));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const local = "http://127.0.0.1:" + server.address().port + "/";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (r) => {
    if (r.url() !== local) errors.push(r.url());
  });
  await page.goto(local);
  await page.waitForTimeout(500);
  assert.deepEqual(errors, []);
  assert(
    await page.evaluate(
      () =>
        document.images.length >= 7 &&
        [...document.images].every((i) => i.naturalWidth),
    ),
  );
  await page.getByPlaceholder("Write a title…").fill("TEST standalone");
  await page.getByText("Review", { exact: true }).click();
  await page.getByText("Save locally", { exact: true }).click();
  await page
    .locator("aside h2")
    .filter({ hasText: "Outbox" })
    .waitFor({ timeout: 3000 });
  await page.locator("article").waitFor({ timeout: 3000 });
  await page.reload();
  await page.locator("nav").getByLabel("Outbox").click();
  assert.equal(await page.locator("article").count(), 1);
  assert.deepEqual(errors, []);
  console.log(
    "PASS single-file HTML images, local draft reload and no network",
  );
} finally {
  server.close();
  await browser.close();
}
