import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 840 },
  });
  page.setDefaultTimeout(7500);
  await page.addInitScript(() => {
    window.showOpenFilePicker = async () => [{ name: "Music.wav" }];
    window.showDirectoryPicker = async () => ({ name: "Portraits" });
  });
  await page.goto("http://localhost:4173/");
  await page.locator("nav").getByLabel("Folders").click();
  await page.getByText("Add folder").click();
  await page.getByText("Portraits").waitFor();
  await page.getByText("Add file").click();
  await page.getByText("Music.wav").waitFor();
  for (const [name, path] of [
    ["Portraits", "src/stage/02-automation-specialist-poster.webp"],
    ["Music.wav", "public/hall-piano-720.webp"],
  ]) {
    const card = page.locator(".shelf article").filter({ hasText: name });
    await card.locator("input").setInputFiles(path);
    await card.locator("img").waitFor();
  }
  await page.reload();
  await page.locator("nav").getByLabel("Folders").click();
  await page.locator(".shelf img").first().waitFor();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "evidence/file-cards.png" });
  const pics = await page
    .locator(".shelf img")
    .evaluateAll((imgs) =>
      imgs.map((i) => [
        i.naturalWidth / i.naturalHeight,
        i.width / i.height,
        getComputedStyle(i).maskImage,
        getComputedStyle(i).objectFit,
      ]),
    );
  assert.equal(pics.length, 2);
  for (const [natural, drawn, mask, fit] of pics) {
    assert(Math.abs(natural - drawn) < 0.05);
    assert(mask.includes("linear-gradient"));
    assert.equal(fit, "contain");
  }
  await page
    .locator(".shelf input")
    .first()
    .setInputFiles({
      name: "unsafe.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from("<svg></svg>"),
    });
  await page.getByRole("alert").waitFor();
  await page.getByLabel("Remove shortcut").first().click();
  await page.waitForTimeout(300);
  assert.equal(await page.locator(".shelf article").count(), 1);
  console.log(
    "PASS mock file and folder handles, actual image inputs, aspect ratio, masks, persistence, SVG rejection, shortcut removal",
  );
} finally {
  await browser.close();
}
