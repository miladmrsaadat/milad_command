import { spawn, execFileSync } from "node:child_process";
import { createInterface } from "node:readline";
import { chromium } from "@playwright/test";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { join } from "node:path";

// Only the isolated GitHub runner may enable the temporary WebView2 test port.
assert.equal(process.env.RUNNER_ENVIRONMENT, "github-hosted");
assert.equal(process.env.GITHUB_REPOSITORY, "miladmrsaadat/milad_command");
assert.equal(process.platform, "win32");
const children = [];
function launch(file, args, env) {
  const p = spawn(file, args, {
    env: { ...process.env, ...env },
    stdio: ["ignore", "pipe", "inherit"],
  });
  children.push(p);
  return p;
}
let browser, app;
try {
  const svc = launch("cmd.exe", ["/d", "/c", "Start-Desktop.cmd"], {
    MC_NO_BROWSER: "1",
  });
  let key;
  for await (const line of createInterface({ input: svc.stdout })) {
    if (line.startsWith("Session code:")) key = line.split(" ").pop();
    if (line.includes("Keep this terminal open")) break;
  }
  assert.ok(key);
  console.log("PASS desktop launcher and embedded Python");
  browser = await chromium.launch({ channel: "msedge" });
  const portal = await browser.newPage();
  await portal.goto("http://127.0.0.1:8765/#/inbox");
  portal.once("dialog", (d) => d.accept(key));
  await portal.getByText("اتصال میلاد کامند", { exact: true }).click();
  await portal.getByText("قطع اتصال میلاد کامند", { exact: true }).waitFor();
  console.log("PASS portal session opened in Edge");
  const exe = launch("./Windows/milad-command.exe", [], {
    WEBVIEW2_USER_DATA_FOLDER: join(
      process.env.RUNNER_TEMP,
      "mc-test-" + crypto.randomUUID(),
    ),
    WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:
      "--remote-debugging-port=9251 --remote-debugging-address=127.0.0.1",
  });
  for (let i = 0; i < 50; i++) {
    await delay(300);
    assert.equal(exe.exitCode, null, "Widget process stopped");
    if (!app)
      app = await chromium
        .connectOverCDP("http://127.0.0.1:9251", { timeout: 1500 })
        .catch((e) => {
          if (i === 30)
            console.log("WebView2 connection check", e.message.split("\n")[0]);
          return null;
        });
    if (
      app
        ?.contexts()[0]
        ?.pages()
        .some((p) => p.url().includes("tauri.localhost"))
    )
      break;
  }
  const w = app
    ?.contexts()[0]
    ?.pages()
    .find((p) => p.url().includes("tauri.localhost"));
  if (!w)
    console.log(
      "WebView pages",
      app?.contexts().map((c) => c.pages().map((p) => p.url().split("?")[0])),
    );
  assert.ok(w, "Missing widget");
  w.setDefaultTimeout(18000);
  await w.getByPlaceholder("Write a title…").fill("TEST native inbox");
  await w.getByText("Review", { exact: true }).click();
  await w.getByText("Save locally", { exact: true }).click();
  await w.getByPlaceholder("Session code").waitFor();
  await w.getByPlaceholder("Session code").fill(key);
  await w.getByText("Connect", { exact: true }).click();
  await w.getByText("Send to portal inbox").click();
  await w.getByText("Delivered to inbox", { exact: false }).waitFor();
  await portal.getByText("TEST native inbox").waitFor();
  console.log(
    "PASS native SQLite outbox, WebView2 snapshot, acknowledged inbox delivery to pinned portal in Edge",
  );
  await portal.reload();
  await portal.getByText("TEST native inbox").waitFor();
  console.log("PASS persisted after portal reload");
} finally {
  await app?.close().catch(() => {});
  await browser?.close();
  for (const child of children.reverse())
    if (child.exitCode === null) {
      try {
        execFileSync("taskkill", ["/T", "/F", "/PID", String(child.pid)], {
          stdio: "ignore",
        });
      } catch {}
    }
}
