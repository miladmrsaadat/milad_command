import { execFileSync } from "node:child_process";
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync, renameSync } from "node:fs";
mkdirSync("evidence/audit", { recursive: true });
execFileSync("ffmpeg", [
  "-y",
  "-loglevel",
  "error",
  "-f",
  "lavfi",
  "-i",
  "sine=frequency=220:duration=5",
  "evidence/audit/sample.wav",
]);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const size = { width: 1580, height: 940 };
  const c = await b.newContext({
    viewport: size,
    recordVideo: { dir: "evidence/audit", size },
  });
  const p = await c.newPage();
  const errors = [];
  p.setDefaultTimeout(10000);
  p.on("pageerror", (err) => {
    errors.push(err.message);
    console.log(err.message);
  });
  const delay = (ms) => p.waitForTimeout(ms);
  const nav = (name) => p.locator("nav").getByLabel(name, { exact: true });
  const shot = async (n) => {
    await p.mouse.move(4, 4);
    await delay(600);
    await p.screenshot({ path: "evidence/audit/" + n + ".png" });
  };
  await p.goto("http://localhost:4173/");
  await p.locator("form").waitFor();
  await shot("after");
  await nav("Music archive").click();
  await shot("archive");
  await p.locator('aside [aria-label="Float panel"]').click();
  await delay(500);
  await nav("Dashboard").click();
  await shot("simultaneous");
  await nav("Dashboard").click();
  await delay(125);
  await p.screenshot({ path: "evidence/audit/vacuum.png" });
  await nav("Dashboard").click();
  await delay(500);
  assert(await p.locator("aside").isVisible());
  await p.locator('aside [aria-label="Float panel"]').click();
  await delay(500);
  assert.equal(await p.locator(".floater").count(), 2);
  const header = p.locator(".floater").last().locator("header");
  const rect = await header.boundingBox();
  await p.mouse.move(rect.x + 60, rect.y + 18);
  await p.mouse.down();
  await p.mouse.move(rect.x - 60, rect.y + 78, { steps: 10 });
  await p.mouse.up();
  await shot("two");
  for (const name of ["Pin panel", "Always on top"]) {
    const ctrl = header.getByLabel(name);
    await ctrl.click();
    assert.equal(await ctrl.getAttribute("aria-pressed"), "true");
    await ctrl.click();
  }
  await nav("Dashboard").click();
  assert.equal(await p.locator(".floater").count(), 1);
  await nav("Music archive").click();
  await p.locator('[aria-label="Compact"]').click();
  await shot("compact");
  await p.reload();
  await p.locator("main.Compact").waitFor();
  await p.locator('[aria-label="Full"]').click();
  await nav("Usage").click();
  await shot("usage");
  await p.locator("aside select").first().selectOption("Suno");
  await p.locator("aside input[type=number]").fill("8");
  await p.getByText("Save manual reading").click();
  await p
    .locator("aside article")
    .first()
    .getByText("8", { exact: true })
    .waitFor();
  await nav("Music archive").click();
  await p
    .locator('input[accept="audio/*"]')
    .setInputFiles("evidence/audit/sample.wav");
  await p.locator("button[aria-label=Play]").click();
  await delay(500);
  assert(
    await p.locator("audio").evaluate((el) => !el.paused && el.currentTime > 0),
  );
  await nav("Dashboard").click();
  assert(await p.locator("audio").isVisible());
  console.log(
    "PASS multiple panels, toggle, compact persistence, manual Suno units, local audio playback and player persistence",
  );
  console.log("Errors", errors);
  assert.deepEqual(errors, []);
  const path = await p.video().path();
  await c.close();
  renameSync(path, "evidence/audit/demo.webm");
} finally {
  await b.close();
}
