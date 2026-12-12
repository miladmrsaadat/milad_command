import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
await mkdir("evidence", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const origin = "http://localhost:4173";
  const context = await b.newContext({
    viewport: { width: 1366, height: 840 },
    recordVideo: { dir: "evidence", size: { width: 1366, height: 840 } },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [],
    requests = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await context.route("**/*", (r) => {
    if (new URL(r.request().url()).origin !== origin) {
      requests.push(r.request().url());
      return r.abort();
    }
    return r.continue();
  });
  const wait = (n = 300) => page.waitForTimeout(n);
  const nav = (name) => page.locator("nav").getByLabel(name, { exact: true });
  const title = () => page.locator("aside h2").innerText();
  const snap = async (name) => {
    await wait();
    await page.screenshot({ path: "evidence/" + name + ".png" });
  };
  await page.goto(origin);
  await page.locator("form").waitFor();
  await snap("desktop");
  assert(
    await page.evaluate(() =>
      [...document.images].every((i) => i.naturalWidth > 0),
    ),
  );
  for (let i = 0; i < 6; i++) await nav("Quick capture").click();
  assert.equal(await title(), "Quick capture");
  await page.keyboard.press("Escape");
  await wait();
  assert(!(await page.locator("aside").isVisible()));
  await nav("Home").click();
  await snap("dock");
  await nav("Home").click();
  await wait();
  await page.getByText("Film Studio", { exact: true }).first().click();
  await page.getByText("New task").click();
  assert.equal(
    await page.getByLabel("Destination").inputValue(),
    "Film Studio",
  );
  console.log("PASS rapid toggles, Escape, dock, studio task routing");
  await page
    .getByPlaceholder("Write a title…")
    .fill("TEST · Review storyboard");
  await page.getByLabel("Priority").selectOption("High");
  await page.locator(".agentSelect select").selectOption("pixel");
  await page.getByText("Review", { exact: true }).click();
  await snap("review");
  await context.setOffline(true);
  await page.getByText("Save locally").evaluate((el) => {
    el.click();
    el.click();
  });
  await page
    .locator("aside h2")
    .filter({ hasText: "Outbox" })
    .waitFor({ timeout: 3000 });
  await page.locator("article").waitFor();
  assert.equal(await title(), "Outbox");
  await context.setOffline(false);
  await page.reload();
  await nav("Outbox").click();
  assert.equal(await page.locator("article").count(), 1);
  assert.match(await page.locator("article").innerText(), /Pixel/);
  console.log("PASS offline double-submit and persistence after reload");
  await page.keyboard.press("Control+k");
  await page.keyboard.type("Suno");
  assert.equal(await page.locator("aside .item").count(), 1);
  await nav("Settings").click();
  await page.getByLabel("Reduced motion").check();
  await page.getByLabel("Language").selectOption("fa");
  await page
    .locator("aside [role=status]")
    .filter({ hasText: "ذخیره شد" })
    .waitFor();
  await page.reload();
  await page.locator("main[dir=rtl].quiet").waitFor();
  await snap("rtl");
  await page.locator(".hero").click();
  assert((await page.locator(".month span").count()) >= 29);
  console.log(
    "PASS search, reduced motion, RTL settings persistence, calendar",
  );
  await nav("تنظیمات").click();
  await page.getByLabel("زبان").selectOption("en");
  await nav("Settings").click();
  await page.setViewportSize({ width: 390, height: 844 });
  await snap("mobile");
  await nav("Quick capture").click();
  await snap("mobile-capture");
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  await page.evaluate(() => {
    const db = indexedDB.open("milad-command-v1");
    db.onsuccess = () =>
      db.result
        .transaction("outbox", "readwrite")
        .objectStore("outbox")
        .put("bad json", "test");
  });
  await wait();
  await page.reload();
  await page.getByText("Storage unavailable.", { exact: false }).waitFor();
  console.log("PASS mobile viewport and corrupted storage fails closed");
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log("PASS no page exceptions or external requests");
  await context.close();
  const denied = await b.newPage();
  await denied.addInitScript(() =>
    Object.defineProperty(window, "indexedDB", {
      get() {
        throw new DOMException("Denied", "SecurityError");
      },
    }),
  );
  await denied.goto(origin);
  await denied
    .getByText("Storage unavailable.", { exact: false })
    .waitFor({ timeout: 3000 });
  console.log("PASS denied IndexedDB access fails closed");
  await denied.close();
} finally {
  await b.close();
}
