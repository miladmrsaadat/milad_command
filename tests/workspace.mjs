import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 1450, height: 870 } });
  p.setDefaultTimeout(8000);
  const nav = (n) => p.locator("nav").getByLabel(n, { exact: true }).click();
  const capture = async (n) => {
    await p.waitForTimeout(600);
    await p.screenshot({ path: "evidence/" + n + ".png" });
  };
  await p.addInitScript(() => {
    window.showDirectoryPicker = async () => ({ name: "Photos" });
  });
  await p.goto("http://localhost:4173/");
  await nav("Folders");
  await p.getByText("Add folder").click();
  await p.getByLabel("Rename").click();
  await p.locator(".shelf input[name=name]").fill("Studio notes");
  await p.getByText("Apply", { exact: true }).click();
  await p
    .locator(".shelf input[type=file]")
    .setInputFiles("public/hall-conductor-720.webp");
  await p.locator(".shelf img").waitFor();
  await p.getByLabel("Layouts", { exact: true }).click();
  await p.locator("aside").getByText("Folders", { exact: true }).click();
  for (let i = 0; i < 2; i++) await p.getByLabel("Up folders").click();
  await p.getByPlaceholder("Workspace name").fill("Music desk");
  await p.getByText("Save workspace").click();
  await p.locator(".board").getByText("Studio notes").waitFor();
  await capture("layout4");
  await p.reload();
  await p.locator(".board").getByText("Studio notes").waitFor();
  assert.deepEqual(
    await p
      .locator("[data-section]")
      .evaluateAll((nodes) => nodes.map((el) => el.dataset.section)),
    ["clock", "providers", "folders", "studios", "crew"],
  );
  await p.getByLabel("Compact", { exact: true }).click();
  assert.equal(await p.locator(".board [data-section=folders]").count(), 0);
  await p.getByLabel("Layouts", { exact: true }).click();
  await p.getByText("Music desk").click();
  await p.locator(".board").getByText("Studio notes").waitFor();
  console.log(
    "PASS rename, cover, section order, workspace restoration and independent modes",
  );
  await nav("Outbox");
  await p.getByText("Draft backup").click();
  const input = p.locator("aside input[type=file]");
  const sample = {
    operationId: crypto.randomUUID(),
    kind: "Idea",
    destination: "Main Portal",
    priority: "Normal",
    title: "TEST restored",
    body: "",
    agentId: "",
    projectId: "",
    dueAt: "",
    attachments: [],
  };
  const load = (x) =>
    input.setInputFiles({
      name: "test.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        JSON.stringify({ format: "milad.drafts/1", drafts: [x] }),
      ),
    });
  await load(sample);
  await p.getByText("Add drafts", { exact: false }).click();
  await p.getByText("Restored locally").waitFor();
  await load(sample);
  await p.getByText("No new drafts").waitFor();
  await load({ ...sample, title: "other" });
  await p.getByText("Invalid backup or conflicting operation ID").waitFor();
  const dl = p.waitForEvent("download");
  await p.getByText("Export", { exact: true }).click();
  assert.deepEqual(
    JSON.parse(readFileSync(await (await dl).path(), "utf8")).drafts,
    [sample],
  );
  await p.getByText("Edit a copy").click();
  assert.equal(
    await p.getByPlaceholder("Write a title…").inputValue(),
    sample.title,
  );
  console.log(
    "PASS local backup, restore, duplicate skip, conflict rejection, copy to edit",
  );
  await nav("Music archive");
  await p
    .locator('input[accept="audio/*"]')
    .setInputFiles("evidence/audit/sample.wav");
  await p.getByLabel("Play", { exact: true }).click();
  await p.locator(".wave").waitFor();
  assert.equal(await p.locator(".wave i").count(), 84);
  await capture("player4");
  await p.reload();
  await nav("Music archive");
  await p.getByText("Resume", { exact: false }).click();
  await p.waitForFunction(
    () => document.querySelector("audio")?.currentTime > 0.5,
  );
  console.log(
    "PASS actual decoded waveform and local playback resume after reload",
  );
} finally {
  await b.close();
}
