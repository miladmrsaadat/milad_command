import { useState } from "react";
import { type Draft, valid } from "./core";
import { load, save } from "./storage";
import { Download, Upload } from "lucide-react";

export function Backup({
  fa,
  queue,
  refresh,
}: {
  fa: boolean;
  queue: Draft[];
  refresh: (queue: Draft[]) => void;
}) {
  const [message, set] = useState("");
  const [list, preview] = useState<Draft[]>([]);
  function write() {
    const text = JSON.stringify({ format: "milad.drafts/1", drafts: queue });
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob),
      link = document.createElement("a");
    link.href = url;
    link.download =
      "Milad-Drafts-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  async function read(f: File) {
    preview([]);
    set("");
    try {
      if (f.size > 16000000) throw Error();
      const data = JSON.parse(await f.text());
      const rows: Draft[] = data.drafts;
      if (
        data.format !== "milad.drafts/1" ||
        !Array.isArray(rows) ||
        !rows.every(
          (x) =>
            valid(x) &&
            x.title.length <= 180 &&
            x.body.length <= 8000 &&
            !x.attachments.length,
        ) ||
        new Set(rows.map((x) => x.operationId)).size !== rows.length
      )
        throw Error();
      const byId = new Map(
        queue.map((x) => [x.operationId, JSON.stringify(x)]),
      );
      if (
        rows.some(
          (x) =>
            byId.has(x.operationId) &&
            byId.get(x.operationId) !== JSON.stringify(x),
        )
      )
        throw Error();
      const add = rows.filter((x) => !byId.has(x.operationId));
      if (!add.length) set(fa ? "مورد جدیدی وجود ندارد" : "No new drafts");
      preview(add);
    } catch {
      set(
        fa
          ? "فایل نامعتبر یا شناسهٔ متعارض"
          : "Invalid backup or conflicting operation ID",
      );
    }
  }
  async function restore() {
    try {
      for (const row of list) await save(row);
      set(fa ? "بازیابی محلی انجام شد" : "Restored locally");
    } catch {
      set(
        fa
          ? "بازیابی متوقف شد، فهرست را بررسی کنید"
          : "Restore stopped. Check the list.",
      );
    } finally {
      preview([]);
      refresh((await load()).queue);
    }
  }
  return (
    <details className="backups">
      <summary>{fa ? "پشتیبان پیش‌نویس‌ها" : "Draft backup"}</summary>
      <small>
        {fa
          ? "فایل شامل متن خصوصی و شناسه‌هاست. رسید و رمز ذخیره نمی‌شود. فقط موارد جدید افزوده می‌شوند."
          : "Private text and IDs only. No credentials or receipts. Restore adds missing drafts and sends nothing."}
      </small>
      <div className="pair">
        <button disabled={!queue.length} onClick={write}>
          <Download />
          {fa ? "دریافت" : "Export"}
        </button>
        <label className="item pick">
          <Upload />
          {fa ? "بازیابی" : "Restore"}
          <input
            type="file"
            accept="application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void read(f);
            }}
          />
        </label>
      </div>
      {!!list.length && (
        <div className="pair">
          <button className="primary" onClick={restore}>
            {fa ? "افزودن" : "Add drafts"} · {list.length}
          </button>
          <button onClick={() => preview([])}>{fa ? "لغو" : "Cancel"}</button>
        </div>
      )}
      <small role="status">{message}</small>
    </details>
  );
}
