import { chromium } from "@playwright/test";
import { renameSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const size = { width: 1280, height: 800 };
  const c = await b.newContext({
    viewport: size,
    recordVideo: { dir: "evidence", size },
  });
  const p = await c.newPage();
  await p.goto("http://127.0.0.1:4173/");
  p.setDefaultTimeout(7500);
  const nav = (label) => p.locator("nav").getByLabel(label).click();
  await nav("Settings");
  await p.getByLabel("Language").selectOption("fa");
  await nav("تنظیمات");
  await p.mouse.move(2, 2);
  await p.waitForTimeout(3300);
  await nav("ایجنت‌ها");
  await p.waitForTimeout(2200);
  await p.getByText("سارا و تخصص‌ها", { exact: false }).click();
  await p.mouse.move(2, 2);
  await p.waitForTimeout(4200);
  await p
    .locator("aside")
    .evaluate((e) => e.scrollBy({ top: 500, behavior: "smooth" }));
  await p.waitForTimeout(3200);
  const path = await p.video().path();
  await c.close();
  renameSync(path, "evidence/preview.webm");
} finally {
  await b.close();
}
