import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const path = process.argv[2];
const data = path
  ? JSON.parse(readFileSync(path, "utf8"))
  : {
      format: "milad.suno/1",
      at: Date.now(),
      usage: { creation: 1, download: 2, plan: "TEST", renews: null },
      songs: Array.from({ length: 24 }, (_, i) => ({
        id: crypto.randomUUID(),
        title: "TEST " + i,
        at: Date.now() - i * 1000,
        model: "TEST",
        duration: 10,
        liked: false,
      })),
    };
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage();
  const origin = "http://localhost:4173";
  let external = 0;
  await p.context().route("**/*", (r) => {
    if (new URL(r.request().url()).origin !== origin) {
      external++;
      return r.abort();
    }
    return r.continue();
  });
  p.setDefaultTimeout(7500);
  await p.goto(origin);
  const nav = (name) => p.locator("nav").getByLabel(name, { exact: true });
  await nav("Music archive").click();
  const load = async (obj) =>
    p
      .locator('input[accept="application/json"]')
      .setInputFiles({
        name: "index.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(obj)),
      });
  await load({ ...data, songs: [{ ...data.songs[0], id: "../test" }] });
  await p.locator("[role=alert]").waitFor();
  await load(data);
  await p.locator(".song").first().waitFor();
  assert.equal(
    await p.locator(".song").count(),
    Math.min(20, data.songs.length),
  );
  if (data.songs.length > 20) await p.getByText("→", { exact: true }).click();
  await nav("Usage").click();
  await p.locator("aside select").first().selectOption("Suno");
  await p.locator("aside article").first().locator("b").first().waitFor();
  assert(
    await p
      .locator("aside article")
      .first()
      .locator("b")
      .evaluateAll(
        (bs, expected) =>
          bs.length === 2 &&
          bs.every((x, i) => x.textContent === String(expected[i])),
        [data.usage.creation, data.usage.download],
      ),
  );
  await nav("Dashboard").click();
  await p.locator("summary").filter({ hasText: "Suno" }).click();
  assert.equal(
    await p.locator(".song").count(),
    Math.min(10, data.songs.length),
  );
  await p.reload();
  await nav("Music archive").click();
  assert.equal(await p.locator(".song").count(), 0);
  assert.equal(external, 0);
  console.log(
    "PASS private index validation, pagination, balances, recent songs, session isolation and zero external requests",
  );
} finally {
  await browser.close();
}
