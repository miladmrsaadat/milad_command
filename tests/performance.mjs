import { chromium } from "@playwright/test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const cdp = await b.newBrowserCDPSession();
  const p = await b.newPage({ viewport: { width: 1366, height: 840 } });
  await p.goto("http://localhost:4173/");
  await p.locator("form").waitFor();
  await p.waitForTimeout(11500);
  async function sample() {
    const { processInfo } = await cdp.send("SystemInfo.getProcessInfo");
    const procs = processInfo.map(({ id, cpuTime }) => {
      let pss = 0;
      try {
        pss = Number(
          readFileSync("/proc/" + id + "/smaps_rollup", "utf8").match(
            /^Pss:\s+(\d+)/m,
          )[1],
        );
      } catch {}
      return { id, cpuTime, pss };
    });
    return { at: performance.now(), procs };
  }
  function report(phase, before, after) {
    let cpu = 0,
      mem = 0;
    for (const x of after.procs) {
      mem += x.pss;
      const old = before.procs.find((y) => y.id === x.id);
      if (old) cpu += x.cpuTime - old.cpuTime;
    }
    console.log(
      phase,
      ((after.at - before.at) / 1000).toFixed(2) + "s",
      ((100000 * cpu) / (after.at - before.at)).toFixed(1) + "% of one core",
      (mem / 1024).toFixed(1) + " MiB PSS",
      after.procs.filter((x) => x.pss).length +
        "/" +
        after.procs.length +
        " processes measured",
    );
  }
  console.log(
    "Linux headless Chromium",
    b.version(),
    "1366x840 full mode, default motion, browser process group",
  );
  const a = await sample();
  await p.waitForTimeout(5000);
  const d = await sample();
  report("Idle", a, d);
  await p.mouse.move(70, 50);
  const frames = await p.evaluate(async () => {
    const el = document.querySelector('nav [data-anchor="Quick capture"]');
    const aside = document.querySelector("aside");
    const times = [];
    let last = 0,
      start = 0,
      toggles = 0;
    return new Promise((done) => {
      const step = (t) => {
        if (!start) start = t;
        if (last) times.push(t - last);
        last = t;
        if (t - start >= toggles * 450 && toggles < 10) {
          el.click();
          toggles++;
        }
        if (t - start < 4500) requestAnimationFrame(step);
        else done(times.sort((a, b) => a - b));
      };
      requestAnimationFrame(step);
    });
  });
  report("Ten Vacuum toggles", d, await sample());
  console.log(
    "rAF",
    frames.length,
    "intervals, median",
    frames[Math.floor(frames.length / 2)].toFixed(1),
    "ms, p95",
    frames[Math.floor(frames.length * 0.95)].toFixed(1),
    "ms",
  );
  const reverse = await p.evaluate(async () => {
    const trigger = document.querySelector('nav [data-anchor="Quick capture"]');
    const panel = document.querySelector("aside");
    trigger.click();
    await new Promise((r) => setTimeout(r, 105));
    const animation = panel.getAnimations()[0];
    if (!animation) return false;
    const rect = trigger.getBoundingClientRect();
    const funnel = getComputedStyle(panel).transform.startsWith("matrix3d");
    animation.pause();
    animation.currentTime = 384.99;
    const end = panel.getBoundingClientRect();
    const delta = Math.hypot(
      end.left + end.width / 2 - rect.left - rect.width / 2,
      end.top + end.height / 2 - rect.top - rect.height / 2,
    );
    animation.currentTime = 210;
    animation.play();
    await animation.ready;
    trigger.click();
    await new Promise((r) => setTimeout(r, 110));
    return {
      funnel,
      delta,
      rate: animation.playbackRate,
      playState: animation.playState,
    };
  });
  console.log(reverse);
  assert(reverse.funnel && reverse.delta < 1 && reverse.rate < 0);
  console.log(
    "PASS 3D funnel, endpoint within 1 CSS pixel and in-flight reversal",
  );
} finally {
  await b.close();
}
