import { invoke } from "@tauri-apps/api/core";
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const record = (name: string, value = 1) =>
  invoke<boolean>("qa_event", { name, value });
export async function verifyWindows() {
  if (!(await record("ready"))) return;
  let step = 0;
  try {
    const hit = (selector: string) => {
      const button = document.querySelector<HTMLButtonElement>(selector);
      if (!button) throw Error();
      button.click();
    };
    const nav = (name: string) => hit('nav [data-anchor="' + name + '"]');
    const detach = async (name: string) => {
      nav(name);
      await wait(1150);
      hit('aside [aria-label="Float panel"]');
      await wait(2400);
    };
    await wait(1900);
    step = 1;
    nav("Installed apps");
    await wait(650);
    const apps = await invoke<string[][]>("installed", { id: null }).catch(
      () => [],
    );
    await record("scan", apps.length);
    step = 2;
    await detach("Music archive");
    step = 3;
    await detach("Dashboard");
    await record("panels");
    step = 4;
    await wait(1300);
    nav("Music archive");
    await wait(1700);
    nav("Music archive");
    await wait(1400);
    step = 5;
    nav("Dashboard");
    await wait(325);
    nav("Dashboard");
    await wait(1600);
    await record("restored");
    await record("done");
  } catch {
    await record("failed", step);
  }
}
