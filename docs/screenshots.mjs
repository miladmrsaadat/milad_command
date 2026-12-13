import { chromium } from "@playwright/test";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 820 } });
  p.setDefaultTimeout(5000);
  await p.goto("http://localhost:4173/");
  const nav = (n) => p.locator('nav [data-anchor="' + n + '"]').click();
  const shot = async (n) => {
    await p.mouse.move(1, 1);
    await p.waitForTimeout(680);
    await p.screenshot({ path: "docs/screens/fa-" + n + ".png" });
  };
  await nav("Settings");
  await p.getByLabel("Language").selectOption("fa");
  await shot("preferences");
  await nav("Quick capture");
  await p.getByPlaceholder("عنوان را وارد کنید…").fill("آزمایش ذخیرهٔ محلی");
  await p.getByText("بازبینی", { exact: true }).click();
  await p.getByText("ذخیره محلی", { exact: true }).click();
  await p.getByText("پشتیبان پیش‌نویس‌ها").click();
  await shot("backup");
  for (const [key, name] of [
    ["Dashboard", "dashboard"],
    ["AI tools", "catalog"],
    ["Usage", "usage"],
    ["Markets", "markets"],
    ["Music archive", "music"],
    ["Windows tools", "tools"],
  ]) {
    await nav(key);
    await shot(name);
  }
  await p.locator(".hero").click();
  await shot("calendar");
  await p.locator(".studios").getByText("استودیو فیلم").click();
  await shot("film");
  await p.locator(".studios").getByText("استودیو موسیقی").click();
  await shot("studio");
} finally {
  await b.close();
}
