import { invoke, isTauri } from "@tauri-apps/api/core";
import { valid, type Draft } from "./core";
import links from "./links.json";

import { allowed } from "./core";
export const desktop = isTauri();
export const base = "http://127.0.0.1:8765/#/";
export const tools = [
  "Explorer",
  "Task Manager",
  "Control Panel",
  "Calculator",
];
const approved = [
  ...Object.values(links),
  ...["", "music", "agents", "dashboard", "inbox"].map((s) => base + s),
];
export async function launch(url: string) {
  if (
    !allowed(url, approved) &&
    !/^https:\/\/suno\.com\/song\/[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(
      url,
    ) &&
    !(
      url.startsWith(base) &&
      /^agent\/[a-z]{1,48}$/.test(url.slice(base.length))
    ) &&
    !(desktop && tools.includes(url))
  )
    throw Error();
  if (desktop) await invoke("launch", { url });
  else window.open(url, "_blank", "noopener,noreferrer");
}
export const sections = [
  "clock",
  "providers",
  "studios",
  "crew",
  "folders",
  "windows",
] as const;
export type Section = (typeof sections)[number];
type Preset = {
  title: string;
  mode: "Full" | "Compact";
  layout: Record<Section, boolean>;
  order: Section[];
  cardSize: number;
};
export const defaults = {
  order: { Full: [...sections], Compact: [...sections] },
  cardSize: { Full: 100, Compact: 100 },
  presets: [] as Preset[],
  mode: "Full" as "Full" | "Compact",
  layout: {
    Full: {
      clock: true,
      providers: true,
      studios: true,
      crew: true,
      folders: false,
      windows: false,
    },
    Compact: {
      clock: false,
      providers: true,
      studios: true,
      crew: true,
      folders: false,
      windows: false,
    },
  },
  custom: {} as Record<string, string>,
  hiddenTools: [] as string[],
  receipts: {} as Record<string, import("./core").Receipt>,
  fa: false,
  quiet: false,
  pin: false,
  shortcut: "ctrl+alt+m",
  autoHide: false,
  peek: false,
  accent: "#42f5c1",
  motion: "Vacuum",
  blur: 30,
  density: 100,
  opacity: 92,
  services: Object.keys(links),
  hidden: [] as string[],
  zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
};
export type Preferences = typeof defaults;
function browserDB() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open("milad-command-v1", 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore("outbox");
      req.result.createObjectStore("settings");
    };
    req.onerror = () => reject();
    req.onsuccess = () => resolve(req.result);
  });
}
export async function save(item: Draft | Preferences) {
  const preferences = !("operationId" in item);
  if (!preferences && !valid(item)) throw Error();
  const payload = JSON.stringify(item);
  if (desktop) return invoke("save", { payload, preferences });
  const db = await browserDB();
  await new Promise<void>((resolve, reject) => {
    const name = preferences ? "settings" : "outbox";
    const tx = db.transaction(name, "readwrite");
    const table = tx.objectStore(name);
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject();
    if (preferences) table.put(payload, 1);
    else {
      const req = table.get(item.operationId);
      req.onsuccess = () => {
        if (req.result === undefined) table.add(payload, item.operationId);
        else if (req.result !== payload) tx.abort();
      };
    }
  });
  db.close();
}
export async function load() {
  let items: string[], prefs: string | null;
  if (desktop) [items, prefs] = await invoke<[string[], string | null]>("load");
  else {
    const db = await browserDB();
    const read = (name: string) =>
      new Promise<string[]>((resolve, reject) => {
        const r = db.transaction(name).objectStore(name).getAll();
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject();
      });
    items = await read("outbox");
    prefs = (await read("settings"))[0];
    db.close();
  }
  const queue: Draft[] = items.map((x) => JSON.parse(x));
  if (!queue.every(valid)) throw Error();
  const config: Preferences = { ...defaults, ...JSON.parse(prefs || "{}") };
  for (const mode of ["Compact", "Full"] as const) {
    config.layout[mode] = { ...defaults.layout[mode], ...config.layout[mode] };
    const order = config.order[mode];
    if (
      !Array.isArray(order) ||
      order.length !== sections.length ||
      !sections.every((k) => order.includes(k))
    )
      throw Error();
  }
  if (
    !Array.isArray(config.presets) ||
    !config.presets.every(
      (p) =>
        p &&
        ["Full", "Compact"].includes(p.mode) &&
        typeof p.title === "string" &&
        p.layout &&
        Array.isArray(p.order) &&
        p.order.length === sections.length &&
        sections.every((k) => p.order.includes(k)),
    )
  )
    throw Error();
  if (
    ![config.services, config.hidden].every(
      (a) => Array.isArray(a) && a.every((s) => Object.hasOwn(links, s)),
    ) ||
    !Object.values(config.custom).every((value) => {
      const u = new URL(value);
      return (
        u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !u.hash &&
        !u.search &&
        !u.port
      );
    }) ||
    !["Compact", "Full"].includes(config.mode) ||
    !config.layout.Full ||
    !config.layout.Compact ||
    !Array.isArray(config.hiddenTools) ||
    typeof config.accent !== "string" ||
    !/^#[a-f\d]{6}$/i.test(config.accent)
  )
    throw Error();
  Intl.DateTimeFormat("en", { timeZone: config.zone });
  return { queue, config };
}
