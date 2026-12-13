import { Balance, type Index } from "./Suno";
import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { desktop } from "./storage";
import type { Snapshot } from "./bridge";
export const capabilities = [
  "ChatGPT",
  "Codex",
  "Work",
  "OpenAI API",
  "Antigravity",
  "Gemini API",
  "Claude",
  "Claude Code",
  "Anthropic API",
  "Muse",
  "Suno",
  "Manus",
  "Grok",
  "Lovable",
];
export function Usage({
  data,
  initial,
  providers,
  fa,
}: {
  data?: Index;
  initial: string;
  providers: string[];
  fa: boolean;
}) {
  const [name, select] = useState(initial || "ChatGPT");
  const [error, setError] = useState(false);
  const key = "usage-v1:" + name;
  type Metric = { unit: string; value: number; at: number; reset: string };
  function read(): Metric[] {
    try {
      const rows = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(rows) ? rows : [];
    } catch {
      return [];
    }
  }
  const [history, set] = useState<Metric[]>([]);
  useEffect(() => set(read()), [name]);
  const units =
    name === "Suno"
      ? ["Creation credits", "Download credits"]
      : name.endsWith(" API")
        ? ["Tokens", "Requests", "Cost (USD)"]
        : ["Requests", "Credits", "Messages"];
  return (
    <>
      <small>
        {fa
          ? "دریافت خودکار غیرفعال · ثبت دستی"
          : "Automatic reading unavailable · Manual records"}
      </small>
      <select
        aria-label="Provider"
        value={name}
        onChange={(e) => select(e.target.value)}
      >
        {Array.from(new Set([...providers, ...capabilities])).map((n) => (
          <option key={n}>{n}</option>
        ))}
      </select>
      {data && name === "Suno" && <Balance data={data} fa={fa} />}
      {units.map((unit) => {
        const row = history.find((r) => r.unit === unit);
        return (
          <article key={unit}>
            <div className="row">
              {unit}
              <b>{row?.value ?? "—"}</b>
            </div>
            <small>
              {row
                ? (fa ? "دستی" : "Manual") +
                  " · " +
                  new Date(row.at).toLocaleString() +
                  (Date.now() - row.at > 86400000 ? " · Stale" : "")
                : fa
                  ? "نامشخص"
                  : "Unknown"}
            </small>
            {row?.reset && <small>Reset · {row.reset}</small>}
          </article>
        );
      })}
      <form
        className="stack"
        key={name}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const next = [
            {
              unit: String(f.get("unit")),
              value: Number(f.get("value")),
              at: Date.now(),
              reset: String(f.get("reset")),
            },
            ...history,
          ].slice(0, 100);
          try {
            localStorage.setItem(key, JSON.stringify(next));
            set(next);
            setError(false);
          } catch {
            setError(true);
          }
        }}
      >
        <select name="unit">
          {units.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <input
          required
          name="value"
          min="0"
          step="any"
          type="number"
          placeholder={fa ? "مقدار مصرف" : "Used amount"}
        />
        <label>
          {fa ? "زمان بازنشانی، اختیاری" : "Reset time, optional"}
          <input name="reset" type="datetime-local" />
        </label>
        <button className="primary">
          {fa ? "ثبت دستی" : "Save manual reading"}
        </button>
        {error && <p>Storage unavailable</p>}
        {history.length > 0 && (
          <details>
            <summary>
              {fa ? "سابقهٔ ثبت دستی" : "Manual history"} · {history.length}
            </summary>
            {history.map((v, i) => (
              <p key={i}>
                {v.unit} · {v.value} · {new Date(v.at).toLocaleString()}
              </p>
            ))}
          </details>
        )}
      </form>
    </>
  );
}
export function Apps({ fa }: { fa: boolean }) {
  const [catalog, registered] = useState<string[]>();
  const [scanning, working] = useState(false);
  const [apps, set] = useState<string[][]>(),
    [error, fail] = useState(false),
    [q, filter] = useState("");
  function run(id?: string) {
    fail(false);
    if (scanning) return;
    working(true);
    invoke<string[][]>("installed", { id })
      .then(set)
      .catch(() => fail(true))
      .finally(() => working(false));
  }
  return (
    <>
      <input
        type="search"
        value={q}
        placeholder={fa ? "نام برنامه" : "Application name"}
        onChange={(e) => filter(e.target.value)}
      />
      <button
        className="primary"
        disabled={!desktop || scanning}
        onClick={() => run()}
      >
        {fa ? "بررسی منوی شروع" : "Scan Start menu"}
      </button>
      {scanning && <small>{fa ? "در حال بررسی…" : "Checking…"}</small>}
      {desktop && (
        <details>
          <summary>
            {fa ? "نرم‌افزارهای ثبت‌شده" : "Registered applications"}
          </summary>
          <small>
            {fa
              ? "فقط نام برنامه‌ها · بدون دسترسی به حذف"
              : "Read-only names · Launch from Start entries"}
          </small>
          <button
            className="item"
            onClick={() =>
              invoke<string[]>("registered_apps")
                .then(registered)
                .catch(() => fail(true))
            }
          >
            {fa ? "خواندن فهرست" : "Read registry names"}
          </button>
          {catalog && <small>{catalog.length}</small>}
          {catalog
            ?.filter((name) => name.toLowerCase().includes(q.toLowerCase()))
            .map((name) => (
              <p key={name}>{name}</p>
            ))}
        </details>
      )}
      {!desktop ? (
        <p>{fa ? "نیازمند نسخهٔ ویندوز" : "Windows app required"}</p>
      ) : error ? (
        <p role="alert">Access unavailable</p>
      ) : (
        apps && <small>{apps.length}</small>
      )}
      {apps && (
        <div className="app-list">
          {apps
            ?.filter(([name]) => name.toLowerCase().includes(q.toLowerCase()))
            .map(([name, id]) => (
              <button className="item" key={id} onClick={() => run(id)}>
                {name}
              </button>
            ))}
        </div>
      )}
    </>
  );
}
const feeds = {
  "BTC/USD": "https://api.coinbase.com/v2/prices/BTC-USD/spot",
  "USDT/USD": "https://api.coinbase.com/v2/prices/USDT-USD/spot",
  "USD/IRR": "https://open.er-api.com/v6/latest/USD",
};
type Pair = keyof typeof feeds;
type Quote = { value: number; at: number; sourceTime?: number };
export function Markets({ fa }: { fa: boolean }) {
  const [quotes, set] = useState<Partial<Record<Pair, Quote>>>(() => {
    try {
      return JSON.parse(localStorage.getItem("market-v1") || "{}") || {};
    } catch {
      return {};
    }
  });
  const [toman, unit] = useState(() => {
      try {
        return localStorage.getItem("toman") === "1";
      } catch {
        return false;
      }
    }),
    [failed, fail] = useState(""),
    [busy, wait] = useState(false);
  const [interval, minutes] = useState(() => {
    try {
      const n = Number(localStorage.getItem("stale-min"));
      return [5, 15, 60, 1440].includes(n) ? n : 15;
    } catch {
      return 15;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem("toman", toman ? "1" : "0");
      localStorage.setItem("stale-min", String(interval));
    } catch {}
  }, [interval, toman]);
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  async function refresh(k: Pair) {
    if (busy) return;
    const url = feeds[k],
      rial = k === "USD/IRR";
    wait(true);
    fail("");
    try {
      const last = Number(localStorage.getItem("attempt:" + k) || 0);
      if (Date.now() - last < 60000) throw Error();
      localStorage.setItem("attempt:" + k, String(Date.now()));
      const r = await fetch(url, {
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(6500),
        cache: "no-store",
        referrerPolicy: "no-referrer",
      });
      if (!r.ok || !r.headers.get("content-type")?.includes("application/json"))
        throw Error();
      const raw = await r.text();
      if (raw.length > 100000) throw Error();
      const v = JSON.parse(raw),
        value = Number(rial ? v.rates?.IRR : v.data?.amount);
      if (
        !Number.isFinite(value) ||
        value <= 0 ||
        (rial
          ? v.base_code !== "USD" || v.result !== "success"
          : v.data?.base !== k.split("/")[0] || v.data?.currency !== "USD")
      )
        throw Error();
      const next = {
        ...quotes,
        [k]: {
          value,
          at: Date.now(),
          sourceTime: rial ? Number(v.time_last_update_unix) * 1000 : undefined,
        },
      };
      set(next);
      tick(Date.now());
      localStorage.setItem("market-v1", JSON.stringify(next));
    } catch {
      fail(k);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <small>
        {fa
          ? "به‌روزرسانی دستی · هر منبع یک بار در دقیقه"
          : "Manual refresh · one request per minute per pair"}
      </small>
      <label>
        {fa ? "حد کهنگی" : "Stale after"}
        <select value={interval} onChange={(e) => minutes(+e.target.value)}>
          {[5, 15, 60, 1440].map((v) => (
            <option value={v} key={v}>
              {v} min
            </option>
          ))}
        </select>
      </label>
      {(Object.keys(feeds) as Pair[]).map((k) => {
        const r = quotes[k],
          rial = k === "USD/IRR";
        return (
          <article key={k}>
            <div className="row">
              <b>{rial && toman ? "USD / تومان" : k}</b>
              <strong>
                {r
                  ? (r.value / (rial && toman ? 10 : 1)).toLocaleString(
                      undefined,
                      { maximumFractionDigits: 6 },
                    )
                  : "—"}
              </strong>
            </div>
            <small>
              {rial ? "ExchangeRate-API · indicative" : "Coinbase · spot"}
            </small>
            <small>
              {r
                ? (now - (r.sourceTime || r.at) > interval * 60000
                    ? "Stale · "
                    : "") +
                  (r.sourceTime ? "Source " : "Retrieved ") +
                  new Date(r.sourceTime || r.at).toLocaleString()
                : "Unavailable"}
            </small>
            {failed === k && <small>Request unavailable · retry later</small>}
            <button disabled={busy} onClick={() => refresh(k)}>
              {fa ? "دریافت نرخ" : "Check quote"}
            </button>
          </article>
        );
      })}
      <label>
        IRR → تومان
        <input type="checkbox" checked={toman} onChange={() => unit(!toman)} />
      </label>
    </>
  );
}
export function Donut({ s, fa }: { s?: Snapshot; fa: boolean }) {
  const groups = ["queue", "doing", "wait", "done"],
    labels = fa
      ? ["صف", "در جریان", "انتظار", "انجام‌شده"]
      : ["Queued", "Active", "Waiting", "Done"],
    colors = ["#88abfe", "#50ebc6", "#ffc776", "#c0aaff"];
  let angle = 0;
  const sectors = groups.map((x, i) => {
    const prev = angle;
    angle +=
      (360 * (s?.tasks.filter((v) => v.status === x).length || 0)) /
      (s?.tasks.length || 1);
    return colors[i] + " " + prev + "deg " + angle + "deg";
  });
  return (
    <article className="row">
      <div
        className="ring"
        style={{
          background: s?.tasks.length
            ? "conic-gradient(" + sectors.join(",") + ")"
            : "#294841",
        }}
      >
        <b>{s?.tasks.length ?? "—"}</b>
      </div>
      <div>
        {groups.map((x, i) => (
          <small key={x} style={{ color: colors[i] }}>
            {labels[i]} ·{" "}
            {s ? s.tasks.filter((v) => v.status === x).length : "—"}
          </small>
        ))}
      </div>
    </article>
  );
}
