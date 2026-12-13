import { spawn, execFileSync } from "node:child_process";
import { createInterface } from "node:readline";
import { chromium } from "@playwright/test";

import assert from "node:assert/strict";
import { join } from "node:path";

// Only the isolated GitHub runner may enable the native UI automation test.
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
let browser;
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
  });
  execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-File",
      "tests/portal-ui.ps1",
      "-WidgetId",
      String(exe.pid),
    ],
    {
      stdio: "inherit",
      env: { ...process.env, MC_TEST_SESSION: key },
      timeout: 95000,
    },
  );
  await portal.getByText("TEST native inbox").waitFor();
  console.log(
    "PASS native SQLite outbox, WebView2 snapshot, acknowledged inbox delivery to pinned portal in Edge",
  );
  await portal.reload();
  await portal.getByText("TEST native inbox").waitFor();
  console.log("PASS persisted after portal reload");
} finally {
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
