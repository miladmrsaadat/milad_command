import { Backup } from "./Backup";
import { Layouts } from "./Layouts";
import { verifying, verifyWindows } from "./verifyWindows";
import { SunoRows } from "./Suno";
import { Float, detached, detachable, useVacuum } from "./Floating";
import { Archive, Mini, useLibrary } from "./Library";
import { Usage, Apps, Markets, Donut } from "./Modules";
import {
  PanelLeftOpen,
  PanelsLeftBottom,
  AppWindow,
  TrendingUp,
  UserRound,
  Maximize2,
  Minimize2,
  FolderCog,
} from "lucide-react";
import { exchange, type Snapshot } from "./bridge";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { invoke } from "@tauri-apps/api/core";
import { createRoot } from "react-dom/client";
import {
  Home,
  Plus,
  Search,
  Settings2,
  Users,
  Music2,
  Inbox,
  PanelsTopLeft,
  LayoutGrid,
  X,
  Pin,
  ArrowUpRight,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Check,
  ChartNoAxesColumn,
  Lightbulb,
  ListChecks,
  StickyNote,
  Clapperboard,
  CloudOff,
  Command,
  CalendarDays,
  GripVertical,
  Eye,
  EyeOff,
  CodeXml,
  Orbit,
  Monitor,
  FolderOpen,
  Layers,
  Minus,
  type LucideIcon,
} from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  initial,
  kinds,
  priorities,
  destinations,
  reorder,
  type Draft,
} from "./core";
import {
  base,
  load,
  save,
  desktop,
  launch,
  defaults,
  tools,
  type Preferences,
} from "./storage";
import offlineAgents from "./agents.json";
import links from "./links.json";
import "./style.css";

const words: Record<string, string> = {
  Saving: "در حال ذخیره",
  Saved: "ذخیره شد",
  Folders: "پوشه‌ها",
  Sara: "سارا",
  Usage: "مرکز مصرف",
  "Installed apps": "برنامه‌های نصب‌شده",
  Markets: "نرخ‌ها",
  Layouts: "چیدمان",
  Compact: "فشرده",
  Full: "کامل",
  v6: "سارا و تخصص‌ها",
  "Add folder": "افزودن پوشه",
  Home: "خانه",
  "Quick capture": "ثبت سریع",
  Search: "جستجو",
  Settings: "تنظیمات",
  Agents: "ایجنت‌ها",
  "Music archive": "آرشیو موسیقی",
  Outbox: "صف ارسال",
  "AI tools": "ابزارهای هوش مصنوعی",
  "Main Portal": "پورتال اصلی",
  "Music Studio": "استودیو موسیقی",
  "Film Studio": "استودیو فیلم",
  Workspaces: "فضاهای کاری",
  "Windows tools": "ابزارهای ویندوز",
  Dashboard: "داشبورد",
  Calendar: "تقویم",
  Idea: "ایده",
  Task: "کار",
  Note: "یادداشت",
  Normal: "عادی",
  High: "بالا",
  Urgent: "فوری",
  Critical: "بحرانی",
  Title: "عنوان",
  Details: "جزئیات",
  Priority: "اولویت",
  Destination: "مقصد",
  Agent: "ایجنت",
  Unassigned: "بدون مسئول",
  Deadline: "مهلت",
  "Project ID": "شناسه پروژه",
  Review: "بازبینی",
  Edit: "ویرایش",
  "Save locally": "ذخیره محلی",
  Pending: "در انتظار",
  Offline: "آفلاین",
  "View all": "نمایش همه",
  "Local only": "فقط محلی",
  "Usage unavailable": "مصرف نامشخص",
  "Bridge unavailable": "اتصال برقرار نیست",
  "No pending drafts": "صف خالی است",
  "Saved on this device. Nothing will be sent.":
    "روی این دستگاه ذخیره می‌شود. چیزی ارسال نخواهد شد.",
  "Hide in tray": "پنهان کردن در سینی ویندوز",
  "Shortcut unavailable": "میانبر در دسترس نیست",
  Close: "بستن",
  Pin: "سنجاق",
  Collapse: "جمع کردن",
  "New capture": "ثبت جدید",
  "Open portal": "باز کردن پورتال",
  "Open Suno": "باز کردن سونو",
  "New idea": "ایده جدید",
  "New task": "کار جدید",
  "Music projects": "پروژه‌های موسیقی",
  "No verified data": "داده تأییدشده موجود نیست",
  Language: "زبان",
  Accent: "رنگ",
  Motion: "حرکت",
  Density: "تراکم",
  Opacity: "شفافیت",
  "Reduced motion": "حرکت کمتر",
  "Time zone": "منطقه زمانی",
  "Write a title…": "عنوان را وارد کنید…",
  "Add more context…": "توضیحات بیشتر…",
  "Find tools, agents or workspaces…": "ابزار، ایجنت یا فضا…",
  "Windows app required": "نیازمند نسخه ویندوز",
  "Could not save locally": "خطا در ذخیره محلی",
  "No results": "نتیجه‌ای نیست",
  Manage: "مدیریت",
  "Last sync": "آخرین همگام‌سازی",
  Never: "هرگز",
  Tasks: "کارها",
  Ideas: "ایده‌ها",
  Approvals: "تأییدها",
  Songs: "آهنگ‌ها",
  "Official website": "وب‌سایت رسمی",
  "Open dashboard": "باز کردن داشبورد",
  "Portal agents": "ایجنت‌های پورتال",
  "Studio route unavailable": "مسیر استودیو در دسترس نیست",
  "Local portal": "پورتال محلی",
  "Confirm draft": "تأیید پیش‌نویس",
  "Launch failed": "اجرا ناموفق بود",
  "Storage unavailable. Existing records preserved.":
    "ذخیره‌سازی در دسترس نیست. اطلاعات موجود حفظ شده‌اند.",
};
const nav: [string, LucideIcon][] = [
  ["Home", Home],
  ["Quick capture", Plus],
  ["AI tools", LayoutGrid],
  ["Agents", Users],
  ["Music archive", Music2],
  ["Dashboard", PanelsTopLeft],
  ["Folders", FolderOpen],
  ["Windows tools", Monitor],
  ["Outbox", Inbox],
  ["Usage", ChartNoAxesColumn],
  ["Markets", TrendingUp],
  ["Installed apps", AppWindow],
  ["Settings", Settings2],
];
const icon = (name: string) =>
  nav.find((n) => n[0] === name)?.[1] ||
  (
    {
      Search,
      Calendar: CalendarDays,
      "Film Studio": Clapperboard,
      "Music Studio": Music2,
      "Main Portal": Orbit,
    } as Record<string, LucideIcon>
  )[name] ||
  ChartNoAxesColumn;
const url = (name: string) =>
  Object.hasOwn(links, name) ? links[name as keyof typeof links] : "";
import Shelf from "./Shelf";
import { Avatar, Stage, Sara } from "./Media";
function Mark({ name }: { name: string }) {
  if (["ChatGPT", "Gemini", "Claude", "Grok", "Manus"].includes(name))
    return (
      <svg className="mark">
        <use href={"#sym-" + name.toLowerCase()} />
      </svg>
    );
  const I =
    name.startsWith("Code") || name === "Claude Code"
      ? CodeXml
      : name === "Suno"
        ? Music2
        : Orbit;
  return <I className="mark" />;
}
function Time({ config, open }: { config: Preferences; open: () => void }) {
  const [date, set] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => set(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);
  const format = (locale: string, options: Intl.DateTimeFormatOptions) =>
    date.toLocaleString(locale, { timeZone: config.zone, ...options });
  const time = format("en-GB", { hour: "2-digit", minute: "2-digit" });
  const [h, m] = time.split(":").map(Number);
  return (
    <button className="hero" onClick={open}>
      <span className="clock">
        <i style={{ transform: "rotate(" + (h * 30 + m / 2) + "deg)" }} />
        <i style={{ transform: "rotate(" + m * 6 + "deg)" }} />
      </span>
      <span className="dates">
        <strong>{time}</strong>
        {format(config.fa ? "fa-IR" : "en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
        <small>
          {format(config.fa ? "en-US" : "fa-IR", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </small>
      </span>
      <CalendarDays />
    </button>
  );
}
function Month({ p }: { p: Preferences }) {
  const [offset, set] = useState(0);
  const fmt = (d: Date, cal: string, opts: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString(cal, { timeZone: p.zone, ...opts });
  const cal = p.fa ? "fa-IR-u-nu-latn" : "en-US";
  const now = new Date(),
    date = new Date(now);
  const day = () => Number(fmt(date, cal, { day: "numeric" }));
  const step = (n: number) => date.setUTCDate(date.getUTCDate() + n);
  step(1 - day());
  for (let i = 0; i < Math.abs(offset); i++) {
    step(offset > 0 ? 32 : -1);
    step(1 - day());
  }
  const month = fmt(date, cal, { month: "long", year: "numeric" });
  const cells: ReactNode[] = Array(
    ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"].indexOf(
      fmt(date, "en-US", { weekday: "short" }),
    ),
  )
    .fill(null)
    .map((_, i) => <span key={"gap" + i} />);
  do {
    cells.push(
      <span
        key={day()}
        className={date.getTime() === now.getTime() ? "active" : ""}
      >
        {day()}
        <small>{fmt(date, p.fa ? "en-US" : "fa-IR", { day: "numeric" })}</small>
      </span>,
    );
    step(1);
  } while (day() !== 1 && cells.length < 39);
  return (
    <>
      <div className="row">
        <button onClick={() => set(offset - 1)} aria-label="Previous">
          <ChevronLeft />
        </button>
        {month}
        <button onClick={() => set(offset + 1)} aria-label="Next">
          <ChevronRight />
        </button>
      </div>
      <div className="month">
        {(p.fa ? "ش ی د س چ پ ج" : "Sa Su Mo Tu We Th Fr")
          .split(" ")
          .map((x) => (
            <small key={x}>{x}</small>
          ))}
        {cells}
      </div>
    </>
  );
}
function App() {
  const [p, setP] = useState(defaults),
    [queue, setQ] = useState<Draft[]>([]),
    [ready, setReady] = useState(false),
    [fault, setFault] = useState(false);
  const [panel, setPanel] = useState(detached || "Quick capture"),
    [last, remember] = useState("Quick capture"),
    [expanded, expand] = useState(true),
    [d, setD] = useState(initial),
    [review, preview] = useState(false),
    [q, query] = useState(""),
    [msg, notify] = useState(""),
    [selected, select] = useState(""),
    [busy, lock] = useState(false);
  const lib = useLibrary();
  useEffect(() => {
    if (ready && desktop && !detached) void verifyWindows();
  }, [ready]);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    let timer = 0;
    function wake() {
      clearTimeout(timer);
      setIdle(false);
      timer = window.setTimeout(() => setIdle(true), 9500);
    }
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "focus"];
    wake();
    events.forEach((name) =>
      window.addEventListener(name, wake, { passive: true }),
    );
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, []);
  const [floating, floats] = useState<string[]>([]);

  const profile = p.mode;
  const layout = p.layout[profile];
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const portrait = (id: string) => {
    const a = agents.find((x) => x.id === id);
    return a &&
      offlineAgents.some((x) => x.id === a.id) &&
      (!("portrait" in a) ||
        a.portrait === "assets/orbit/avatars/" + a.id + "-256.webp") ? (
      <Avatar id={id} quiet={p.quiet || idle} />
    ) : (
      <UserRound />
    );
  };
  const [status, setStatus] = useState("");
  const writes = useRef(Promise.resolve());
  const searchBox = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (panel === "Search" && expanded) searchBox.current?.focus();
  }, [panel, expanded]);
  const [snapshot, snapshotSet] = useState<Snapshot>(),
    [syncing, syncSet] = useState(false),
    [problem, problemSet] = useState("");
  const agents = snapshot ? snapshot.agents : offlineAgents;
  const session = useRef("");
  const bus = useRef<BroadcastChannel | null>(null);
  const latest = useRef(snapshot);
  latest.current = snapshot;
  useEffect(() => {
    if (!desktop || !ready || !globalThis.BroadcastChannel) return;
    const ch = new BroadcastChannel("milad-command-desktop-1");
    bus.current = ch;
    ch.onmessage = ({ data }) => {
      if (!detached && data.kind === "request")
        ch.postMessage({ kind: "snapshot", snapshot: latest.current });
      if (detached && !session.current && data.kind === "snapshot")
        snapshotSet(data.snapshot);
      if (data.kind === "outbox")
        load()
          .then(({ queue }) => setQ(queue))
          .catch(failure);
    };
    if (detached) ch.postMessage({ kind: "request" });
    return () => {
      ch.close();
      bus.current = null;
    };
  }, [ready]);
  useEffect(() => {
    if (!detached) bus.current?.postMessage({ kind: "snapshot", snapshot });
  }, [snapshot]);
  const pending = queue.filter((x) => !p.receipts[x.operationId]);
  const local = (en: string, fa: string) => (p.fa ? fa : en);
  async function retry(item?: Draft) {
    const code = session.current;
    for (let i = 0; ; i++)
      try {
        return await exchange(code, item);
      } catch (e) {
        if (
          i >= 2 ||
          !(e instanceof Error) ||
          ["401", "403", "409", "413"].includes(e.message) ||
          code !== session.current
        )
          throw e;
        await new Promise((resolve) => setTimeout(resolve, 700 * 2 ** i));
        if (code !== session.current) throw Error();
      }
  }
  async function sync(item?: Draft) {
    if (syncing) return;
    syncSet(true);
    problemSet("");
    try {
      if (item) {
        const receipt = await retry(item);
        settings({ receipts: { ...p.receipts, [item.operationId]: receipt } });
      }
      snapshotSet(await retry());
    } catch (err) {
      snapshotSet(undefined);
      problemSet(
        err instanceof Error && err.message === "409"
          ? local(
              "Conflict or invalid data. Check the portal, project ID and 1,000-character inbox limit.",
              "تعارض یا داده نامعتبر. پورتال، شناسه پروژه و سقف هزار نویسه صندوق را بررسی کنید.",
            )
          : local(
              "Check the session code and open portal.",
              "کد نشست و باز بودن پورتال را بررسی کنید.",
            ),
      );
    } finally {
      syncSet(false);
    }
  }
  const saving = useRef(false),
    drag = useRef("");
  const t = (key: string) => (p.fa ? words[key] || key : key);
  const who = (id: string) =>
    agents.find((a) => a.id === id)?.[p.fa ? "fa" : "en"] || t("Unassigned");
  const failure = () => notify("Could not save locally");
  useEffect(() => {
    load()
      .then(({ config, queue }) => {
        setP(config);
        setQ(queue);
        setReady(true);
      })
      .catch(() => setFault(true));
  }, []);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => notify(""), 3600);
    return () => clearTimeout(id);
  }, [msg]);
  useEffect(() => {
    document.documentElement.lang = p.fa ? "fa" : "en";
    if (ready && desktop && !detached)
      getCurrentWindow()
        .setAlwaysOnTop(p.pin)
        .catch(() => notify("Launch failed"));
  }, [p.fa, p.pin, ready]);
  useEffect(() => {
    if (ready && desktop && !detached)
      invoke("bind_shortcut", { key: p.shortcut }).catch(() =>
        notify("Shortcut unavailable"),
      );
  }, [ready]);
  const hoverTimer = useRef(0);
  useEffect(
    () => () => clearTimeout(hoverTimer.current),
    [p.pin, p.autoHide, p.peek, d.title, d.body],
  );
  function hover(enter: boolean) {
    clearTimeout(hoverTimer.current);
    if (detached || !desktop || p.pin) return;
    if (enter && !expanded && p.peek)
      hoverTimer.current = window.setTimeout(() => expand(true), 450);
    if (
      !enter &&
      expanded &&
      p.autoHide &&
      !d.title &&
      !d.body &&
      !review &&
      !syncing
    )
      hoverTimer.current = window.setTimeout(() => expand(false), 1400);
  }
  const visible = expanded && !!panel;
  useEffect(() => {
    if (!desktop || !ready || detached) return;
    const resize = () =>
      invoke("fit", { expanded, paired: visible }).catch(() =>
        notify("Launch failed"),
      );
    const timer = setTimeout(
      resize,
      !expanded || !visible ? (p.motion === "Vacuum" ? 415 : 230) : 0,
    );
    return () => clearTimeout(timer);
  }, [expanded, visible, ready]);
  const vacuum = p.motion === "Vacuum" && !p.quiet;
  useVacuum(ready, visible, vacuum, last, "aside");
  useVacuum(ready, expanded, vacuum, "Home", ".board");
  function detach(name: string) {
    if (desktop)
      invoke("float_panel", { module: name, profile, create: true })
        .then(() => {
          show("");
          if (screen.availWidth < 1480) expand(false);
        })
        .catch(() => notify("Launch failed"));
    else {
      floats((old) => [...new Set([...old, name])]);
      show("");
    }
  }
  function show(name: string) {
    if (detached && !name) name = detached;
    if (name && floating.includes(name)) {
      floats((old) => old.filter((x) => x !== name));
      return;
    }

    expand(true);
    if (name) remember(name);
    setPanel(name);
    query("");
    select("");
  }
  function toggle(name: string) {
    if (name === "Home") {
      expand(!expanded);
      return;
    }
    if (desktop && !detached && detachable.includes(name)) {
      const button = document
        .querySelector<HTMLElement>(
          'nav [data-anchor="' + CSS.escape(name) + '"]',
        )
        ?.getBoundingClientRect();
      const anchor =
        button &&
        vacuum &&
        (verifying || !matchMedia("(prefers-reduced-motion: reduce)").matches)
          ? [button.x + button.width / 2, button.y + button.height / 2]
          : null;
      invoke("float_panel", { module: name, profile, create: false, anchor })
        .then((exists) => {
          if (!exists) show(expanded && name === panel ? "" : name);
        })
        .catch(() => notify("Launch failed"));
    } else show(expanded && name === panel ? "" : name);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (detached) {
          getCurrentWindow().close();
          return;
        }
        if (visible) {
          if (review && panel === "Quick capture") preview(false);
          else show("");
        } else expand(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggle("Search");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function settings(patch: Partial<Preferences>) {
    const next = { ...p, ...patch };
    setP(next);
    setStatus("Saving");
    const current = writes.current.then(async () => {
      await save(next);
    });
    writes.current = current.catch(() => {});
    const latest = writes.current;
    current.then(
      () => {
        if (writes.current === latest) setStatus("Saved");
      },
      () => {
        if (writes.current === latest) setStatus("Could not save locally");
      },
    );
  }
  function go(site: string) {
    launch(site).catch(() =>
      notify(
        tools.includes(site) && !desktop
          ? "Windows app required"
          : "Launch failed",
      ),
    );
  }
  function change(patch: Partial<Draft>) {
    setD({ ...d, ...patch });
    preview(false);
  }
  async function submit() {
    if (!review || saving.current) return;
    saving.current = true;
    lock(true);
    try {
      await save(d);
      bus.current?.postMessage({ kind: "outbox" });
      setQ((old) => [d, ...old.filter((x) => x.operationId !== d.operationId)]);
      setD(initial());
      preview(false);
      show("Outbox");
    } catch {
      failure();
    } finally {
      saving.current = false;
      lock(false);
    }
  }
  const action = (
    name: string,
    I: LucideIcon,
    fn: () => void,
    active = false,
  ) => (
    <button
      key={name}
      data-anchor={name}
      title={t(name)}
      aria-label={t(name)}
      className={active ? "active" : ""}
      onClick={fn}
    >
      <I />
    </button>
  );
  const group = (name: string, I: LucideIcon, child: ReactNode, all = true) => (
    <section>
      <div className="row">
        <h3>
          <I />
          {t(name)}
        </h3>
        {all && (
          <button
            className="link"
            onClick={() => show(name === "Portal agents" ? "Agents" : name)}
          >
            {t("View all")}
            <ChevronRight />
          </button>
        )}
      </div>
      {child}
    </section>
  );
  const provider = (name: string) => (
    <div className="provider" key={name}>
      <button onClick={() => go(url(name))}>
        <Mark name={name} />
        {name}
      </button>
      <button
        className="usage"
        aria-label={name + " usage"}
        data-anchor={name}
        title={t("Usage")}
        onClick={() => show(name)}
      >
        <ChartNoAxesColumn />
      </button>
    </div>
  );
  const agent = (id: string) => (
    <button
      className="person"
      key={id}
      onClick={() => {
        show("Agents");
        select(id);
      }}
    >
      {portrait(id)}
      {who(id)}
    </button>
  );
  const open = (name: string, link: string) => (
    <button className="item" key={name} onClick={() => go(link)}>
      {t(name)}
      <ArrowUpRight />
    </button>
  );
  const studio = (name: string) => {
    const I = icon(name);
    return (
      <button key={name} className="studio" onClick={() => show(name)}>
        <ArrowUpRight />
        <I />
        {t(name)}
      </button>
    );
  };
  const field = (name: string, child: ReactNode) => (
    <label>
      {t(name)}
      {child}
    </label>
  );
  const pick = (key: "destination" | "priority", values: string[]) => (
    <select value={d[key]} onChange={(e) => change({ [key]: e.target.value })}>
      {values.map((v) => (
        <option key={v} value={v}>
          {t(v)}
        </option>
      ))}
    </select>
  );
  function capture() {
    return review ? (
      <div className="stack">
        <h3>{t("Confirm draft")}</h3>
        <article>
          <small>
            {t(d.kind)} · {t(d.priority)}
          </small>
          <h2>{d.title}</h2>
          <p>{d.body}</p>
          {[d.body, d.destination, d.priority, d.agentId, d.projectId, d.dueAt]
            .filter(Boolean)
            .join(" · ").length > 1000 && (
            <small role="alert">
              {local(
                "Over the portal limit of 1,000 characters. Save locally or shorten it before sending.",
                "بیش از سقف هزار نویسهٔ پورتال است. محلی ذخیره کنید یا پیش از ارسال کوتاه کنید.",
              )}
            </small>
          )}
          <p>
            {t(d.destination)} · {who(d.agentId)}
          </p>
          {d.projectId} {d.dueAt.replace("T", " ")}
        </article>
        <small>{t("Saved on this device. Nothing will be sent.")}</small>
        <div className="pair">
          <button disabled={busy} onClick={() => preview(false)}>
            {t("Edit")}
          </button>
          <button disabled={busy} className="primary" onClick={submit}>
            <Check />
            {t("Save locally")}
          </button>
        </div>
      </div>
    ) : (
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (d.title.trim()) preview(true);
        }}
      >
        <datalist id="projects">
          {snapshot?.projects.map((item) => (
            <option key={item.id} value={item.id}>
              {item.title}
            </option>
          ))}
        </datalist>
        <div className="tabs">
          {kinds.map((k, i) => {
            const I = [Lightbulb, ListChecks, StickyNote][i];
            return (
              <button
                type="button"
                className={k === d.kind ? "active" : ""}
                key={k}
                onClick={() => change({ kind: k })}
              >
                <I />
                {t(k)}
              </button>
            );
          })}
        </div>
        {field(
          "Title",
          <input
            required
            maxLength={180}
            placeholder={t("Write a title…")}
            value={d.title}
            onChange={(e) => change({ title: e.target.value })}
          />,
        )}
        {field(
          "Details",
          <textarea
            rows={3}
            maxLength={8000}
            placeholder={t("Add more context…")}
            value={d.body}
            onChange={(e) => change({ body: e.target.value })}
          />,
        )}
        {field("Destination", pick("destination", destinations))}
        <div className="pair">
          {field("Priority", pick("priority", priorities))}
          {field(
            "Agent",
            agentPicker(d.agentId, (agentId) => change({ agentId })),
          )}
        </div>
        <div className="pair">
          {field(
            "Project ID",
            <input
              list="projects"
              placeholder="—"
              maxLength={128}
              value={d.projectId}
              onChange={(e) => change({ projectId: e.target.value })}
            />,
          )}
          {field(
            "Deadline",
            <input
              type="date"
              value={d.dueAt}
              onChange={(e) => change({ dueAt: e.target.value })}
            />,
          )}
        </div>
        <footer>
          <small>
            <CloudOff />
            {t("Local only")}
          </small>
          <button className="primary" disabled={!d.title.trim()}>
            {t("Review")}
            <ArrowRight />
          </button>
        </footer>
      </form>
    );
  }
  function connect() {
    return (
      <>
        <small>
          {snapshot
            ? local("Last read", "آخرین دریافت") +
              " · " +
              new Date(snapshot.at).toLocaleTimeString() +
              (now - snapshot.at > 300000 ? local(" · Stale", " · قدیمی") : "")
            : t("Bridge unavailable")}
        </small>
        {problem && <p role="alert">{problem}</p>}
        {syncing && (
          <small role="status">{local("Syncing…", "در حال همگام‌سازی…")}</small>
        )}
        {!snapshot ? (
          <form
            className="pair"
            onSubmit={(ev) => {
              ev.preventDefault();
              session.current = String(
                new FormData(ev.currentTarget).get("code") || "",
              );
              ev.currentTarget.reset();
              sync();
            }}
          >
            <input
              autoComplete="off"
              type="password"
              placeholder={local("Session code", "کد نشست")}
              name="code"
              required
            />
            <button className="primary" disabled={syncing}>
              {local("Connect", "اتصال")}
            </button>
          </form>
        ) : detached && !session.current ? (
          <button
            className="item"
            onClick={() => bus.current?.postMessage({ kind: "request" })}
          >
            {local("Read from dock", "دریافت از داک")}
          </button>
        ) : (
          <div className="pair">
            <button disabled={syncing} onClick={() => sync()}>
              {local("Refresh", "به‌روزرسانی")}
            </button>
            <button
              disabled={syncing}
              onClick={() => {
                session.current = "";
                snapshotSet(undefined);
              }}
            >
              {local("Disconnect", "قطع اتصال")}
            </button>
          </div>
        )}
      </>
    );
  }
  function agentPicker(value: string, onChange: (id: string) => void) {
    return (
      <div className="agentSelect">
        {value && portrait(value)}
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{t("Unassigned")}</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {who(a.id)}
            </option>
          ))}
        </select>
      </div>
    );
  }
  function contents(panel: string) {
    switch (panel) {
      case "Quick capture":
        return capture();
      case "Calendar":
        return <Month p={p} />;
      case "Sara":
        return (
          <>
            <div className="saraLarge">
              <Sara quiet={p.quiet || idle} />
            </div>
            <h2>{t("Sara")}</h2>
            <p>
              {local(
                "Portal v6 portrait · No verified assignment ID",
                "تصویر پورتال نسخه ۶ · شناسهٔ مسئول تأیید نشده است",
              )}
            </p>
            <button className="primary" onClick={() => show("v6")}>
              {t("v6")}
            </button>
            {open("Open portal", base)}
          </>
        );
      case "Usage":
        return (
          <Usage
            data={lib.data}
            fa={p.fa}
            providers={[...p.services, ...Object.keys(p.custom)]}
            initial=""
          />
        );
      case "Installed apps":
        return <Apps fa={p.fa} />;
      case "Markets":
        return <Markets fa={p.fa} />;
      case "Approvals":
        return (
          <>
            {connect()}
            {snapshot ? (
              snapshot.tasks.filter(
                (x) => x.approval && !x.approved && x.status !== "done",
              ).length ? (
                snapshot.tasks
                  .filter(
                    (x) => x.approval && !x.approved && x.status !== "done",
                  )
                  .map((task) => (
                    <article key={task.id}>
                      {task.title}
                      <small>{who(task.agent || "")}</small>
                    </article>
                  ))
              ) : (
                <small>
                  {local("No pending approvals", "تأییدی در انتظار نیست")}
                </small>
              )
            ) : (
              <small>{t("No verified data")}</small>
            )}
            {open("Agents", base + "agents")}
          </>
        );
      case "Layouts":
        return <Layouts config={p} save={settings} t={t} />;
      case "Settings":
        return (
          <div className="stack">
            <button className="item" onClick={() => show("Layouts")}>
              {t("Layouts")} · {t(profile)}
              <FolderCog />
            </button>
            {field(
              "Language",
              <select
                value={p.fa ? "fa" : "en"}
                onChange={(e) => settings({ fa: e.target.value === "fa" })}
              >
                <option value="en">English</option>
                <option value="fa">فارسی</option>
              </select>,
            )}
            {field(
              "Time zone",
              <select
                value={p.zone}
                onChange={(e) => settings({ zone: e.target.value })}
              >
                {[
                  ...new Set([
                    p.zone,
                    "UTC",
                    ...Intl.supportedValuesOf("timeZone"),
                  ]),
                ].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>,
            )}
            {field(
              "Accent",
              <div className="row">
                {["#42f5c1", "#6fcaff", "#c0a3ff", "#ffd384"].map((c) => (
                  <button
                    style={{ background: c, color: "#001" }}
                    key={c}
                    aria-label={c}
                    onClick={() => settings({ accent: c })}
                  >
                    {p.accent === c && <Check />}
                  </button>
                ))}
              </div>,
            )}
            {field(
              "Opacity",
              <input
                type="range"
                min="70"
                max="100"
                value={p.opacity}
                onChange={(e) => settings({ opacity: +e.target.value })}
              />,
            )}
            {field(
              local("Blur", "محو پس‌زمینه"),
              <input
                type="range"
                min="0"
                max="40"
                value={p.blur}
                onChange={(e) => settings({ blur: +e.target.value })}
              />,
            )}
            {field(
              "Density",
              <input
                type="range"
                min="80"
                max="110"
                value={p.density}
                onChange={(e) => settings({ density: +e.target.value })}
              />,
            )}
            {field(
              "Motion",
              <select
                value={p.motion}
                onChange={(e) => settings({ motion: e.target.value })}
              >
                {["Vacuum", "Slide", "Fade", "Fold"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>,
            )}
            {desktop && !detached && (
              <>
                {field(
                  local("Global shortcut", "میانبر سراسری"),
                  <select
                    value={p.shortcut}
                    onChange={(e) => {
                      const key = e.target.value;
                      invoke("bind_shortcut", { key })
                        .then(() => settings({ shortcut: key }))
                        .catch(() => notify("Shortcut unavailable"));
                    }}
                  >
                    {["ctrl+alt+m", "ctrl+alt+k", "ctrl+shift+m", "off"].map(
                      (k) => (
                        <option value={k} key={k}>
                          {k.toUpperCase()}
                        </option>
                      ),
                    )}
                  </select>,
                )}
                {field(
                  local(
                    "Collapse when pointer leaves",
                    "جمع شدن با خروج نشانگر",
                  ),
                  <input
                    type="checkbox"
                    checked={p.autoHide}
                    onChange={() => settings({ autoHide: !p.autoHide })}
                  />,
                )}
                {field(
                  local("Open on hover", "باز شدن با مکث نشانگر"),
                  <input
                    type="checkbox"
                    checked={p.peek}
                    onChange={() => settings({ peek: !p.peek })}
                  />,
                )}
              </>
            )}
            {field(
              "Reduced motion",
              <input
                type="checkbox"
                checked={p.quiet}
                onChange={() => settings({ quiet: !p.quiet })}
              />,
            )}
          </div>
        );
      case "Outbox":
        return (
          <div className="stack">
            {connect()}
            {open(local("Portal inbox", "صندوق پورتال"), base + "inbox")}
            <Backup queue={queue} fa={p.fa} refresh={setQ} />
            <small>
              {t("Pending")} {pending.length}
            </small>
            {!queue.length && <p>{t("No pending drafts")}</p>}
            {queue.map((x) => (
              <article key={x.operationId}>
                <small>
                  {t(x.kind)} · {t(x.priority)}
                </small>
                <h3>{x.title}</h3>
                <p>{x.body}</p>
                <small>
                  {t(x.destination)} · {who(x.agentId)}
                </small>
                {x.projectId} {x.dueAt}
                {!p.receipts[x.operationId] && (
                  <button
                    className="item"
                    onClick={() => {
                      setD({ ...x, operationId: crypto.randomUUID() });
                      preview(false);
                      show("Quick capture");
                    }}
                  >
                    {local("Edit a copy", "ویرایش نسخهٔ جدید")}
                  </button>
                )}
                {p.receipts[x.operationId] ? (
                  <small>
                    <Check />
                    {local("Delivered to inbox", "تحویل به صندوق")} ·{" "}
                    {p.receipts[x.operationId].revision.slice(0, 8)}
                  </small>
                ) : (
                  snapshot &&
                  session.current && (
                    <button
                      className="primary"
                      disabled={syncing}
                      onClick={() => sync(x)}
                    >
                      {local("Send to portal inbox", "ارسال به صندوق پورتال")}
                    </button>
                  )
                )}
              </article>
            ))}
            <button className="primary" onClick={() => show("Quick capture")}>
              <Plus />
              {t("New capture")}
            </button>
          </div>
        );
      case "Dashboard":
        return (
          <>
            {connect()}
            <Donut s={snapshot} fa={p.fa} />
            {snapshot && (
              <details>
                <summary>
                  {local("Open tasks by agent", "کارهای باز به تفکیک ایجنت")}
                </summary>
                {agents.map((a) => (
                  <button
                    className="item"
                    key={a.id}
                    onClick={() => go(base + "agent/" + a.id)}
                  >
                    {portrait(a.id)}
                    {who(a.id)}
                    <b>
                      {
                        snapshot.tasks.filter(
                          (r) => r.agent === a.id && r.status !== "done",
                        ).length
                      }
                    </b>
                  </button>
                ))}
              </details>
            )}
            <button className="item" onClick={() => show("Approvals")}>
              {t("Approvals")}
              <ChevronRight />
            </button>
            {lib.data && (
              <details>
                <summary>
                  Suno · {local("Imported", "واردشده")} ·{" "}
                  {lib.data.songs.length}
                </summary>
                <SunoRows fa={p.fa} songs={lib.data.songs.slice(0, 10)} />
              </details>
            )}
            <details>
              <summary>
                {t("Songs")} · {local("Local", "محلی")} · {lib.tracks.length}
              </summary>
              {lib.tracks.slice(0, 10).map((song) => (
                <button
                  key={song.id}
                  className="item"
                  onClick={() => lib.choose(song)}
                >
                  {song.title}
                  <Music2 />
                </button>
              ))}
            </details>
            {snapshot ? (
              <>
                <small>
                  {snapshot.agents.length} {t("Agents")} ·{" "}
                  {snapshot.projects.length} {local("Projects", "پروژه‌ها")}
                </small>
                {(
                  [
                    [t("Tasks"), snapshot.tasks],
                    [
                      t("Ideas"),
                      snapshot.inbox.filter((x) => x.kind === "idea"),
                    ],
                    [
                      t("Music projects"),
                      snapshot.projects.filter((x) => x.cat === "music"),
                    ],
                    [
                      t("Approvals"),
                      snapshot.tasks.filter(
                        (x) => x.approval && !x.approved && x.status !== "done",
                      ),
                    ],
                    [local("Projects", "پروژه‌ها"), snapshot.projects],
                  ] as const
                ).map(([name, items]) => (
                  <details key={name}>
                    <summary>
                      {name} · {items.length}
                    </summary>
                    {items.slice(0, 10).map((row) => (
                      <article key={row.id}>
                        <bdi>{row.title}</bdi>
                        <small>
                          {row.agent && who(row.agent)}{" "}
                          {[row.status, row.prio, row.stage, row.next]
                            .filter(Boolean)
                            .join(" · ") || row.id}
                        </small>
                      </article>
                    ))}
                  </details>
                ))}
              </>
            ) : (
              <p>{t("No verified data")}</p>
            )}
            {open("Open dashboard", base + "dashboard")}
          </>
        );
      case "Music archive":
        return (
          <>
            <Archive fa={p.fa} lib={lib} />
            {open("Open Suno", links.Suno)}
            {open("Music projects", base + "music")}
          </>
        );
      case "Folders":
        return <Shelf fa={p.fa} />;
      case "Windows tools":
        return (
          <>
            {!desktop && <p>{t("Windows app required")}</p>}
            {tools.map((k) => (
              <div className="service" key={k}>
                {!p.hiddenTools.includes(k) && open(k, k)}
                {p.hiddenTools.includes(k) && <small>{k}</small>}
                {action(
                  k + " visibility",
                  p.hiddenTools.includes(k) ? EyeOff : Eye,
                  () =>
                    settings({
                      hiddenTools: p.hiddenTools.includes(k)
                        ? p.hiddenTools.filter((x) => x !== k)
                        : [...p.hiddenTools, k],
                    }),
                )}
              </div>
            ))}
          </>
        );
      case "v6":
        return <Stage quiet={p.quiet || idle} />;
      case "Agents":
        return (
          <>
            <button className="item" onClick={() => show("v6")}>
              {p.fa ? "سارا و تخصص‌ها · نسخه ۶" : "Sara & specialties · v6"}
              <ChevronRight />
            </button>
            <small>
              {snapshot
                ? local("Portal roster", "فهرست پورتال")
                : local(
                    "Offline roster · Status unknown",
                    "فهرست آفلاین · وضعیت نامشخص",
                  )}
            </small>
            {field("Agent", agentPicker(selected, select))}
            {agents
              .filter((a) => !selected || selected === a.id)
              .map((a) => (
                <button
                  className="item"
                  key={a.id}
                  onClick={() => go(base + "agent/" + a.id)}
                >
                  {portrait(a.id)}
                  <span>
                    {who(a.id)}
                    <small dir="rtl">{a.role}</small>
                  </span>
                  <ArrowUpRight />
                </button>
              ))}
            {selected && (
              <button onClick={() => select("")}>{t("View all")}</button>
            )}
          </>
        );
      case "AI tools":
        return (
          <>
            <button className="item" onClick={() => show("Usage")}>
              {t("Usage")}
              <ChartNoAxesColumn />
            </button>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  name = String(f.get("name")).trim(),
                  raw = String(f.get("url")).trim();
                try {
                  const u = new URL(raw);
                  if (
                    !name ||
                    !/^https:$/.test(u.protocol) ||
                    u.username ||
                    u.password ||
                    u.search ||
                    u.hash ||
                    u.port ||
                    !/^([a-z0-9-]+[.])+[a-z]{2,}$/.test(u.hostname) ||
                    u.hostname.endsWith(".local")
                  )
                    throw Error();
                  settings({ custom: { ...p.custom, [name]: u.href } });
                  e.currentTarget.reset();
                } catch {
                  notify("Invalid HTTPS destination");
                }
              }}
            >
              <div className="pair">
                <input
                  required
                  name="name"
                  maxLength={30}
                  placeholder={local("Provider", "نام سرویس")}
                />
                <input required name="url" type="url" placeholder="https://…" />
              </div>
              <button className="primary">
                {local("Save provider", "ذخیرهٔ سرویس")}
              </button>
            </form>
            {Object.entries(p.custom).map(([name, target]) => (
              <div className="service" key={name}>
                <button
                  title={target}
                  onClick={() =>
                    desktop
                      ? invoke("custom_url", { url: target }).catch(() =>
                          notify("Launch failed"),
                        )
                      : window.open(target, "_blank", "noopener,noreferrer")
                  }
                >
                  {name} <small>{new URL(target).hostname}</small>
                </button>
                {action("Remove " + name, X, () => {
                  const custom = { ...p.custom };
                  delete custom[name];
                  settings({ custom });
                })}
              </div>
            ))}
            {p.services.map((name) => (
              <div
                key={name}
                className="service"
                draggable
                onDragStart={() => (drag.current = name)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  settings({
                    services: reorder(p.services, drag.current, name),
                  });
                  drag.current = "";
                }}
              >
                <GripVertical />
                <button onClick={() => go(url(name))}>
                  <Mark name={name} />
                  {name}
                </button>
                {action(name + " usage", ChartNoAxesColumn, () => show(name))}
                {action(
                  name + " visibility",
                  p.hidden.includes(name) ? EyeOff : Eye,
                  () =>
                    settings({
                      hidden: p.hidden.includes(name)
                        ? p.hidden.filter((n) => n !== name)
                        : [...p.hidden, name],
                    }),
                )}
              </div>
            ))}
          </>
        );
      case "Search": {
        const results = [
          ...nav.map((x) => x[0]),
          ...destinations,
          ...p.services,
          ...agents.map((a) => a.id),
          ...tools.filter((k) => !p.hiddenTools.includes(k)),
        ].filter((k) =>
          (
            k +
            " " +
            t(k) +
            " " +
            (agents.some((a) => a.id === k) ? who(k) : "")
          )
            .toLowerCase()
            .includes(q.trim().toLowerCase()),
        );
        return (
          <>
            <input
              ref={searchBox}
              placeholder={t("Find tools, agents or workspaces…")}
              value={q}
              onChange={(e) => query(e.target.value)}
            />
            {!results.length && <p>{t("No results")}</p>}
            {results.map((k) =>
              agents.some((a) => a.id === k) ? (
                open(who(k), base + "agent/" + k)
              ) : url(k) || tools.includes(k) ? (
                open(k, url(k) || k)
              ) : (
                <button
                  className="item"
                  key={k}
                  onClick={() => show(k === "Home" ? "" : k)}
                >
                  {t(k)}
                  <ChevronRight />
                </button>
              ),
            )}
          </>
        );
      }
      default:
        if (destinations.includes(panel))
          return (
            <>
              {panel === "Main Portal" ? (
                <>
                  {open("Open portal", base)}
                  {connect()}
                </>
              ) : (
                <>
                  {panel === "Music Studio" &&
                  snapshot?.routes?.music === "music" ? (
                    <>
                      {open("Music projects", base + "music")}
                      {snapshot.projects
                        .filter((r) => r.cat === "music" && !r.done)
                        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
                        .slice(0, 1)
                        .map((r) => (
                          <article key={r.id}>
                            {r.title}
                            <small>
                              {r.id} · {r.next || t("No verified data")}
                            </small>
                            <button
                              onClick={() => {
                                change({
                                  kind: "Task",
                                  destination: panel,
                                  projectId: r.id,
                                });
                                show("Quick capture");
                              }}
                            >
                              {t("New task")}
                            </button>
                          </article>
                        ))}
                    </>
                  ) : (
                    <>
                      <p>{t("Studio route unavailable")}</p>
                      {panel === "Music Studio" &&
                        open("Music projects", base + "music")}
                    </>
                  )}
                  <small>
                    {local("Final output", "خروجی نهایی")} ·{" "}
                    {t("No verified data")}
                  </small>
                </>
              )}
              {["Idea", "Task"].map((kind) => (
                <button
                  className="item"
                  key={kind}
                  onClick={() => {
                    change({ kind, destination: panel });
                    show("Quick capture");
                  }}
                >
                  {t("New " + kind.toLowerCase())}
                  <Plus />
                </button>
              ))}
            </>
          );
        if (url(panel))
          return (
            <>
              <Mark name={panel} />
              <Usage
                data={lib.data}
                fa={p.fa}
                providers={[...p.services, ...Object.keys(p.custom)]}
                initial={panel}
              />

              {open("Official website", url(panel))}
            </>
          );
    }
  }
  const I = icon(last);
  if (fault)
    return (
      <article>{t("Storage unavailable. Existing records preserved.")}</article>
    );
  if (!ready) return null;
  return (
    <main
      className={[
        desktop ? "native" : "",
        profile,
        detached ? "detached" : "",
        expanded ? "" : "closed",
        visible ? "paired" : "",
        p.motion,
        p.quiet ? "quiet" : "",
      ].join(" ")}
      onPointerEnter={() => hover(true)}
      onPointerLeave={() => hover(false)}
      onPointerDown={() => clearTimeout(hoverTimer.current)}
      dir={p.fa ? "rtl" : "ltr"}
      style={
        {
          "--card": p.cardSize[profile] / 100,
          "--a": p.accent,
          "--blur": p.blur + "px",
          "--alpha": p.opacity / 100,
          "--gap": p.density * 0.18 + "px",
        } as CSSProperties
      }
    >
      {!detached && (
        <>
          <nav className="glass">
            <img
              data-tauri-drag-region
              src="./logo-milad-v2-256.png"
              alt="Milad Saadat"
            />
            {nav.map(([key, I]) =>
              action(
                key,
                I,
                () => toggle(key),
                floating.includes(key) ||
                  (expanded && (key === "Home" || key === panel)),
              ),
            )}
            <button
              className="saraEntry"
              data-anchor="Sara"
              aria-label={t("Sara")}
              title={t("Sara")}
              onClick={() => toggle("Sara")}
            >
              <Sara quiet={p.quiet || idle} />
            </button>
            {desktop &&
              action("Hide in tray", X, () => getCurrentWindow().hide())}
          </nav>
          <div className="board glass" inert={!expanded}>
            <header data-tauri-drag-region>
              <div data-tauri-drag-region>
                <h1 data-tauri-drag-region>Milad Command</h1>
                <small dir="rtl" data-tauri-drag-region>
                  مدیریت کل امور اجرایی میلاد سعادت
                </small>
              </div>
              {action("Layouts", FolderCog, () => toggle("Layouts"))}
              {action(
                profile === "Full" ? "Compact" : "Full",
                profile === "Full" ? Minimize2 : Maximize2,
                () =>
                  settings({ mode: profile === "Full" ? "Compact" : "Full" }),
              )}
              {action(
                "Search",
                Search,
                () => toggle("Search"),
                panel === "Search",
              )}
              {desktop &&
                action("Pin", Pin, () => settings({ pin: !p.pin }), p.pin)}
              {action("Collapse", Minus, () => expand(false))}
            </header>
            {p.order[profile]
              .filter((id) => layout[id])
              .map((id) => (
                <div className="moduleSlot" key={id} data-section={id}>
                  {(() => {
                    switch (id) {
                      case "clock":
                        return (
                          <div className="clockCard">
                            <Time config={p} open={() => toggle("Calendar")} />
                            <button
                              className="saraHero"
                              aria-label={local("Open Sara", "نمایش سارا")}
                              onClick={() => toggle("Sara")}
                            >
                              <Sara quiet={p.quiet || idle} />
                              <span>{t("Sara")} ♡</span>
                            </button>
                          </div>
                        );
                      case "providers":
                        return group(
                          "AI tools",
                          Layers,
                          <div className="providers">
                            {p.services
                              .filter((n) => !p.hidden.includes(n))
                              .slice(0, 6)
                              .map(provider)}
                            {p.hidden.length === p.services.length && (
                              <button onClick={() => show("AI tools")}>
                                {t("Manage")}
                              </button>
                            )}
                          </div>,
                        );
                      case "studios":
                        return group(
                          "Workspaces",
                          Command,
                          <div className="studios">
                            {destinations.map(studio)}
                          </div>,
                          false,
                        );
                      case "crew":
                        return group(
                          "Portal agents",
                          Users,
                          <div className="crew">
                            {agents.slice(0, 6).map((a) => agent(a.id))}
                          </div>,
                          true,
                        );

                      case "folders":
                        return group(
                          "Folders",
                          FolderOpen,
                          <Shelf fa={p.fa} compact />,
                        );
                      case "windows":
                        return group(
                          "Windows tools",
                          Monitor,
                          <div className="quickTools">
                            {tools
                              .filter((n) => !p.hiddenTools.includes(n))
                              .map((k) => open(k, k))}
                          </div>,
                        );
                    }
                  })()}
                </div>
              ))}
            <footer>
              <small>
                <CloudOff />
                {snapshot
                  ? local("Portal snapshot", "آخرین دریافت")
                  : t("Offline")}
              </small>
              <button onClick={() => toggle("Outbox")}>
                <Inbox />
                {pending.length} {t("Pending")}
              </button>
              <button
                className="primary"
                onClick={() => toggle("Quick capture")}
              >
                <Plus />
                {t("Quick capture")}
              </button>
            </footer>
          </div>
          <aside className="glass" key={last} inert={!visible}>
            <header data-tauri-drag-region>
              <I />
              <h2 data-tauri-drag-region>{t(last)}</h2>
              {last === "Settings" && <small role="status">{t(status)}</small>}
              {detachable.includes(last) && (
                <button
                  aria-label="Float panel"
                  title={local("Float panel", "پنجره جدا")}
                  onClick={() => detach(last)}
                >
                  <PanelLeftOpen />
                </button>
              )}
              {action("Close", X, () => show(""))}
            </header>
            {contents(last)}
          </aside>
        </>
      )}
      {(detached ? [detached] : floating).map((name) => (
        <Float
          key={profile + name}
          profile={profile}
          name={name}
          title={t(detached ? panel : name)}
          close={() =>
            detached
              ? getCurrentWindow().close()
              : floats((old) => old.filter((n) => n !== name))
          }
        >
          {detached && panel !== name && (
            <button className="item" onClick={() => show(name)}>
              {t(name)} ↩
            </button>
          )}
          {contents(detached ? panel : name)}
        </Float>
      ))}
      <Mini lib={lib} />
      {msg && <output>{t(msg)}</output>}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if (
  import.meta.env.PROD &&
  !desktop &&
  location.pathname.endsWith("/") &&
  document.querySelector("link[rel=manifest]") &&
  "serviceWorker" in navigator
)
  navigator.serviceWorker.register("./sw.js").catch(() => {});
