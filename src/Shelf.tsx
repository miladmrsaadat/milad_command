import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { FolderOpen, File, ImagePlus, Trash2 } from "lucide-react";
import { desktop } from "./storage";

const android = (
  window as unknown as {
    MiladFiles?: {
      pick: (file: boolean) => void;
      show: (id: string) => void;
      forget: (id: string) => void;
    };
  }
).MiladFiles;
type Entry = {
  id: string;
  name: string;
  image: string;
  file: boolean;
  handle?: FileSystemHandle;
};
async function db() {
  return new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("command-shelf", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("entries", { keyPath: "id" });
    req.onsuccess = () => ok(req.result);
    req.onerror = fail;
  });
}
async function browser(op: "list" | "save" | "remove", entry?: Entry) {
  const connection = await db();
  return new Promise<Entry[]>((ok, fail) => {
    const tx = connection.transaction("entries", "readwrite"),
      store = tx.objectStore("entries");
    if (entry) op === "remove" ? store.delete(entry.id) : store.put(entry);
    const all = store.getAll();
    tx.oncomplete = () => {
      connection.close();
      ok(all.result);
    };
    tx.onabort = fail;
  });
}
export default function Shelf({ fa }: { fa: boolean }) {
  const [entries, set] = useState<Entry[]>([]),
    [error, setError] = useState("");
  const tr = (en: string, f: string) => (fa ? f : en);
  async function run(fn: () => Promise<void>) {
    setError("");
    try {
      await fn();
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError(
          tr(
            "Check local access, file type and size.",
            "دسترسی محلی، نوع و حجم فایل را بررسی کنید.",
          ),
        );
    }
  }
  async function update(entry?: Entry, remove = false) {
    if (!desktop) {
      if (remove && entry) android?.forget(entry.id);
      set(await browser(remove ? "remove" : entry ? "save" : "list", entry));
      return;
    }
    if (entry)
      await invoke("update_entry", {
        id: Number(entry.id),
        image: entry.image,
        remove,
      });
    const rows = await invoke<[number, string, string, boolean][]>("folders");
    set(
      rows.map(([id, path, image, file]) => ({
        id: String(id),
        name: path,
        image,
        file,
      })),
    );
  }
  useEffect(() => {
    run(() => update());
    const picked = (event: Event) => {
      if (android) run(() => update((event as CustomEvent<Entry>).detail));
    };
    window.addEventListener("milad-document", picked);
    return () => window.removeEventListener("milad-document", picked);
  }, []);
  async function choose(file: boolean) {
    if (android) return android.pick(file);
    if (desktop) {
      await invoke("choose_folder", { file });
      return update();
    }
    const api = window as unknown as {
      showOpenFilePicker?: () => Promise<FileSystemHandle[]>;
      showDirectoryPicker?: () => Promise<FileSystemHandle>;
    };
    const handle = file
      ? (await api.showOpenFilePicker?.())?.[0]
      : await api.showDirectoryPicker?.();
    if (!handle) throw Error();
    await update({
      id: crypto.randomUUID(),
      file,
      name: handle.name,
      image: "",
      handle,
    });
  }
  async function picture(entry: Entry, f: File) {
    if (
      ![
        "image/png",
        "image/webp",
        "image/jpeg",
        "image/gif",
        "image/avif",
      ].includes(f.type) ||
      f.size > 8 * 1024 * 1024
    )
      throw Error();
    const url = await new Promise<string>((ok, fail) => {
      const reader = new FileReader();
      reader.onload = () => ok(String(reader.result));
      reader.onerror = fail;
      reader.readAsDataURL(f);
    });
    const check = new Image();
    check.src = url;
    await check.decode();
    await update({ ...entry, image: url });
  }
  async function reveal(e: Entry) {
    if (android) return android.show(e.id);
    if (desktop) return invoke<void>("reveal", { id: Number(e.id) });
    const h = e.handle as FileSystemHandle & {
      requestPermission: () => Promise<string>;
    };
    if (!h || (await h.requestPermission()) !== "granted") throw Error();
    if (e.file) {
      const f = await (h as unknown as FileSystemFileHandle).getFile();
      if (
        ![
          "image/png",
          "image/webp",
          "image/jpeg",
          "image/gif",
          "image/avif",
          "audio/mpeg",
          "video/mp4",
        ].includes(f.type)
      )
        throw Error();
      const url = URL.createObjectURL(f);
      window.open(url, "_blank", "noopener,noreferrer");
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } else await (window as any).showDirectoryPicker({ startIn: h });
  }
  return (
    <>
      <div className="pair">
        <button className="primary" onClick={() => run(() => choose(false))}>
          <FolderOpen />
          {tr("Add folder", "افزودن پوشه")}
        </button>
        <button className="primary" onClick={() => run(() => choose(true))}>
          <File />
          {tr("Add file", "افزودن فایل")}
        </button>
      </div>
      {!desktop && !android && (
        <small>
          {tr(
            "Requires a browser with local file access. Media preview only.",
            "نیازمند مرورگر با دسترسی محلی است. پیش‌نمایش فقط برای رسانه است.",
          )}
        </small>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="shelf">
        {entries.map((e) => (
          <article key={e.id}>
            <button
              className="thumb"
              title={e.name}
              onClick={() => run(() => reveal(e))}
            >
              {e.image ? (
                <img className="soft" src={e.image} alt="" />
              ) : e.file ? (
                <File />
              ) : (
                <FolderOpen />
              )}
            </button>
            <bdi title={e.name}>{e.name.split("\\").pop()}</bdi>
            <div className="row">
              <label className="pick">
                <ImagePlus />
                {tr("Image", "تصویر")}
                <input
                  type="file"
                  accept="image/png,image/webp,image/jpeg,image/gif,image/avif"
                  onChange={(ev) => {
                    const f = ev.target.files?.[0];
                    ev.target.value = "";
                    if (f) run(() => picture(e, f));
                  }}
                />
              </label>
              <button
                aria-label={tr("Remove shortcut", "حذف میانبر")}
                onClick={() => run(() => update(e, true))}
              >
                <Trash2 />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
