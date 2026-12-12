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
import agents from "./agents.json";
import links from "./links.json";
import "./style.css";

const words: Record<string, string> = {
  Saving: "در حال ذخیره",
  Saved: "ذخیره شد",
  Folders: "پوشه‌ها",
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
const url = (name: string) => links[name as keyof typeof links];
const portraits = import.meta.glob<string>("./portraits/*.webp", {
  query: "?inline",
  import: "default",
  eager: true,
});
const portrait = (id: string) => (
  <img src={portraits["./portraits/" + id + ".webp"]} alt="" />
);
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
  const [panel, setPanel] = useState("Quick capture"),
    [last, remember] = useState("Quick capture"),
    [expanded, expand] = useState(true),
    [d, setD] = useState(initial),
    [review, preview] = useState(false),
    [q, query] = useState(""),
    [msg, notify] = useState(""),
    [selected, select] = useState(""),
    [busy, lock] = useState(false);
  const [folders, setFolders] = useState<[number, string][]>([]);
  const refreshFolders = () =>
    invoke<[number, string][]>("folders")
      .then(setFolders)
      .catch(() => notify("Launch failed"));
  useEffect(() => {
    if (desktop && panel === "Folders") refreshFolders();
  }, [panel]);
  const [status, setStatus] = useState("");
  const writes = useRef(Promise.resolve());
  const searchBox = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (panel === "Search" && expanded) searchBox.current?.focus();
  }, [panel, expanded]);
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
    if (ready && desktop)
      getCurrentWindow()
        .setAlwaysOnTop(p.pin)
        .catch(() => notify("Launch failed"));
  }, [p.fa, p.pin, ready]);
  const visible = expanded && !!panel;
  useEffect(() => {
    if (!desktop || !ready) return;
    const resize = () =>
      invoke("fit", { expanded, paired: visible }).catch(() =>
        notify("Launch failed"),
      );
    const timer = setTimeout(resize, !expanded || !visible ? 230 : 0);
    return () => clearTimeout(timer);
  }, [expanded, visible, ready]);
  function show(name: string) {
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
    show(expanded && name === panel ? "" : name);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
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
        title={t("Usage unavailable")}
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
            <div className="agentSelect">
              {d.agentId && portrait(d.agentId)}
              <select
                value={d.agentId}
                onChange={(e) => change({ agentId: e.target.value })}
              >
                <option value="">{t("Unassigned")}</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {who(a.id)}
                  </option>
                ))}
              </select>
            </div>,
          )}
        </div>
        <div className="pair">
          {field(
            "Project ID",
            <input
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
  function contents(panel: string) {
    switch (panel) {
      case "Quick capture":
        return capture();
      case "Calendar":
        return <Month p={p} />;
      case "Settings":
        return (
          <div className="stack">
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
                {["Slide", "Fade", "Fold"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>,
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
            <small>
              <CloudOff />
              {t("Bridge unavailable")} · {t("Pending")} {queue.length}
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
            <p>
              {t("Last sync")} · {t("Never")}
            </p>
            {["Tasks", "Ideas", "Songs", "Approvals"].map((k) => (
              <article key={k}>
                {t(k)}
                <small>{t("No verified data")}</small>
              </article>
            ))}
            {open("Open dashboard", base + "dashboard")}
          </>
        );
      case "Music archive":
        return (
          <>
            <div className="cover" />
            <p>
              {t("Bridge unavailable")} · {t("No verified data")}
            </p>
            {open("Open Suno", links.Suno)}
            {open("Music projects", base + "music")}
          </>
        );
      case "Folders":
        return desktop ? (
          <>
            <button
              className="primary"
              onClick={() =>
                invoke("choose_folder")
                  .then(refreshFolders)
                  .catch(() => notify("Launch failed"))
              }
            >
              <Plus />
              {t("Add folder")}
            </button>
            {folders.map(([id, path]) => (
              <button
                className="item"
                key={id}
                onClick={() =>
                  invoke("reveal", { id }).catch(() => notify("Launch failed"))
                }
              >
                <FolderOpen />
                <bdi>{path}</bdi>
              </button>
            ))}
          </>
        ) : (
          <p>{t("Windows app required")}</p>
        );
      case "Windows tools":
        return (
          <>
            {!desktop && <p>{t("Windows app required")}</p>}
            {tools.map((k) => open(k, k))}
          </>
        );
      case "Agents":
        return (
          <>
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
          ...tools,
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
                open("Open portal", base)
              ) : (
                <>
                  <p>{t("Studio route unavailable")}</p>
                  {panel === "Music Studio" &&
                    open("Music projects", base + "music")}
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
              <p>{t("Usage unavailable")}</p>
              {panel === "Suno" && <p>Creation — · Download —</p>}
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
        expanded ? "" : "closed",
        visible ? "paired" : "",
        p.motion,
        p.quiet ? "quiet" : "",
      ].join(" ")}
      dir={p.fa ? "rtl" : "ltr"}
      style={
        {
          "--a": p.accent,
          "--alpha": p.opacity / 100,
          "--gap": p.density * 0.18 + "px",
        } as CSSProperties
      }
    >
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
            expanded && (key === "Home" || key === panel),
          ),
        )}
        {desktop && action("Close", X, () => getCurrentWindow().close())}
      </nav>
      <div className="board glass" inert={!expanded}>
        <header data-tauri-drag-region>
          <div data-tauri-drag-region>
            <h1 data-tauri-drag-region>Milad Command</h1>
            <small dir="rtl" data-tauri-drag-region>
              مدیریت کل امور اجرایی میلاد سعادت
            </small>
          </div>
          {action("Search", Search, () => toggle("Search"), panel === "Search")}
          {desktop &&
            action("Pin", Pin, () => settings({ pin: !p.pin }), p.pin)}
          {action("Collapse", Minus, () => expand(false))}
        </header>
        <Time config={p} open={() => toggle("Calendar")} />
        {group(
          "AI tools",
          Layers,
          <div className="providers">
            {p.services
              .filter((n) => !p.hidden.includes(n))
              .slice(0, 6)
              .map(provider)}
            {p.hidden.length === p.services.length && (
              <button onClick={() => show("AI tools")}>{t("Manage")}</button>
            )}
          </div>,
        )}
        {group(
          "Workspaces",
          Command,
          <div className="studios">{destinations.map(studio)}</div>,
          false,
        )}
        {group(
          "Portal agents",
          Users,
          <div className="crew">
            {agents.slice(0, 6).map((a) => agent(a.id))}
          </div>,
          true,
        )}
        <footer>
          <small>
            <CloudOff />
            {t("Offline")}
          </small>
          <button onClick={() => toggle("Outbox")}>
            <Inbox />
            {queue.length} {t("Pending")}
          </button>
          <button className="primary" onClick={() => toggle("Quick capture")}>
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
          {action("Close", X, () => show(""))}
        </header>
        {contents(last)}
      </aside>
      {msg && <output>{t(msg)}</output>}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
