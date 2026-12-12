import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
mkdirSync("evidence", { recursive: true });
const portal = spawn(
  "python",
  ["bridge/serve.py", process.argv[2] || "../scratch/portal-main/multi-file"],
  { stdio: ["ignore", "pipe", "inherit"] },
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  let key;
  for await (const line of createInterface({ input: portal.stdout })) {
    if (line.startsWith("Session code:")) {
      key = line.split(" ").pop();
      break;
    }
  }
  assert.ok(key);
  const p = await browser.newPage(),
    w = await browser.newPage({ viewport: { width: 1366, height: 840 } });
  for (const page of [w, p]) {
    page.setDefaultTimeout(12500);
    page.on("pageerror", (err) => console.error(err.message));
  }
  const endpoint = "http://127.0.0.1:8765";
  const api = (route, data, k = key) =>
    fetch(endpoint + "/v1/" + route, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + k,
        Origin: "http://localhost:4173",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });
  assert.equal((await api("snapshot", {}, "wrong")).status, 401);
  await p.goto(endpoint + "/#/inbox");
  async function pair() {
    p.once("dialog", (d) => d.accept(key));
    await p.getByText("اتصال میلاد کامند", { exact: true }).click();
    await p.getByText("قطع اتصال میلاد کامند", { exact: true }).waitFor();
  }
  await pair();
  await w.goto("http://localhost:4173/");
  await w.locator("form").waitFor();
  const snap = async (name) => {
    await w.mouse.move(0, 0);
    await w.waitForTimeout(650);
    await w.screenshot({ path: "evidence/" + name + ".png" });
  };
  await snap("animated");
  assert.equal(await w.locator(".person img").count(), 6);
  assert(
    await w
      .locator(".person img")
      .first()
      .evaluate(
        (i) =>
          i.naturalWidth === 256 && getComputedStyle(i).objectFit === "contain",
      ),
  );
  await w
    .getByPlaceholder("Write a title…")
    .fill("TEST • Widget to Milad Portal");
  await w.getByText("Review", { exact: true }).click();
  await w.getByText("Save locally", { exact: true }).click();
  await w.getByPlaceholder("Session code").fill(key);
  await w.getByText("Connect", { exact: true }).click();
  await w.getByText("Send to portal inbox").click();
  await w.getByText("Delivered to inbox", { exact: false }).waitFor();
  await p.getByText("TEST • Widget to Milad Portal").waitFor();
  await snap("receipt");
  console.log(
    "PASS pairing, authenticated snapshot and widget to real portal inbox in disposable profile",
  );
  const data = {
    operationId: crypto.randomUUID(),
    title: "TEST • Repeated",
    body: "",
    kind: "Task",
    destination: "Main Portal",
    priority: "High",
    agentId: "pixel",
    projectId: "",
    dueAt: "",
    attachments: [],
  };
  const a = await (await api("capture", data)).json();
  assert.equal(a.operationId, data.operationId);
  await p.reload();
  await pair();
  assert.deepEqual(await (await api("capture", data)).json(), a);
  assert.equal(
    (await api("capture", { ...data, title: "changed" })).status,
    409,
  );
  const s = await (await api("snapshot", {})).json();
  assert.equal(s.inbox.filter((x) => x.id === a.serverId).length, 1);
  assert.equal(s.agents.length, 10);
  assert(
    s.agents.every(
      (a) =>
        a.role && a.portrait === "assets/orbit/avatars/" + a.id + "-256.webp",
    ),
  );
  assert.equal(s.routes.music, "music");
  assert.equal(s.routes.film, null);
  console.log("PASS portal roles, portrait references and route detection");
  console.log(
    "PASS auth denial, durable replay, changed content 409 and ten roster IDs",
  );
  await w.locator("nav").getByLabel("Agents").click();
  await snap("roster");
  await w.getByText("Sara & specialties · v6").click();
  await snap("stage");
  await w.locator("nav").getByLabel("Settings").click();
  await w.getByLabel("Language").selectOption("fa");
  await w
    .locator("aside [role=status]")
    .filter({ hasText: "ذخیره شد" })
    .waitFor();
  await w.locator("nav").getByLabel("ثبت سریع").click();
  await snap("new-rtl");
  await w.setViewportSize({ width: 390, height: 844 });
  await w.keyboard.press("Escape");
  await snap("new-mobile");
  await w.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await w.context().setOffline(true);
  await w.reload();
  await w.locator("main[dir=rtl]").waitFor();
  console.log("PASS offline PWA restart and RTL");
} finally {
  portal.kill();
  await browser.close();
}
