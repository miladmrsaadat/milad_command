import { ImportSuno, type Index } from "./Suno";
import { useEffect, useState } from "react";
import { Music2, Heart, ListMusic, Play, Trash2, X } from "lucide-react";
type Track = {
  id: string;
  title: string;
  file: File;
  at: number;
  favorite: boolean;
  list: boolean;
};
async function library(track?: Track, remove = false) {
  return new Promise<Track[]>((ok, fail) => {
    const req = indexedDB.open("command-permitted-audio", 1);
    req.onupgradeneeded = () =>
      req.result.createObjectStore("audio", { keyPath: "id" });
    req.onerror = fail;
    req.onsuccess = () => {
      const db = req.result,
        tx = db.transaction("audio", "readwrite"),
        store = tx.objectStore("audio");
      if (track) remove ? store.delete(track.id) : store.put(track);
      const r = store.getAll();
      tx.oncomplete = () => {
        db.close();
        ok(r.result.sort((a, b) => b.at - a.at));
      };
      tx.onabort = fail;
    };
  });
}
export function useLibrary() {
  const [data, setIndex] = useState<Index>();
  const [tracks, setTracks] = useState<Track[]>([]),
    [playing, choose] = useState<Track>(),
    [error, fail] = useState(false);
  async function refresh(item?: Track, remove = false) {
    try {
      setTracks(await library(item, remove));
      if (remove && item?.id === playing?.id) choose(undefined);
      fail(false);
    } catch {
      fail(true);
    }
  }
  useEffect(() => {
    const reload = () => refresh();
    reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, []);
  return { data, setIndex, tracks, playing, choose, refresh, error };
}
type AudioState = ReturnType<typeof useLibrary>;
export function Archive({ lib, fa }: { lib: AudioState; fa: boolean }) {
  const [query, search] = useState(""),
    [mode, set] = useState(0);
  const rows = lib.tracks.filter(
    (t) =>
      (!mode || (mode === 1 ? t.favorite : t.list)) &&
      t.title.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="cover music-cover">
        <strong>Suno</strong>
        <small>
          {fa
            ? "حساب متصل نیست · فایل‌های محلی"
            : "Account disconnected · Local files"}
        </small>
      </div>
      <ImportSuno fa={fa} data={lib.data} set={lib.setIndex} />
      <div className="tabs">
        {(fa
          ? ["کتابخانه", "محبوب‌ها", "صف پخش"]
          : ["Library", "Favorites", "Playlist"]
        ).map((s, i) => (
          <button
            key={i}
            className={mode === i ? "active" : ""}
            onClick={() => set(i)}
          >
            {s}
          </button>
        ))}
      </div>
      <input
        type="search"
        placeholder={fa ? "جست‌وجو در آرشیو…" : "Search music…"}
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <label className="pick item">
        <Music2 />
        {fa ? "افزودن فایل صوتی مجاز" : "Add permitted audio"}
        <input
          type="file"
          accept="audio/*"
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            e.target.value = "";
            for (const file of files)
              if (file.type.startsWith("audio/"))
                await lib.refresh({
                  id: crypto.randomUUID(),
                  title: file.name,
                  file,
                  at: Date.now(),
                  favorite: false,
                  list: false,
                });
          }}
          multiple
        />
      </label>
      {lib.error ? (
        <p role="alert">
          {fa ? "خطای ذخیرهٔ محلی" : "Local storage unavailable"}
        </p>
      ) : (
        !rows.length && (
          <p>{fa ? "آهنگی در این فهرست نیست." : "No tracks in this view."}</p>
        )
      )}
      {rows.map((t) => (
        <div key={t.id} className="item track">
          <button aria-label="Play" onClick={() => lib.choose(t)}>
            <Play />
          </button>
          <span>
            {t.title}
            <small>
              {new Date(t.at).toLocaleDateString()} · {t.file.type}
            </small>
          </span>
          <button
            aria-label="Favorite"
            className={t.favorite ? "active" : ""}
            onClick={() => lib.refresh({ ...t, favorite: !t.favorite })}
          >
            <Heart />
          </button>
          <button
            aria-label="Playlist"
            className={t.list ? "active" : ""}
            onClick={() => lib.refresh({ ...t, list: !t.list })}
          >
            <ListMusic />
          </button>
          <button
            aria-label="Remove local copy"
            onClick={() => {
              if (
                confirm(fa ? "نسخهٔ محلی حذف شود؟" : "Remove this local copy?")
              )
                lib.refresh(t, true);
            }}
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </>
  );
}
export function Mini({ lib }: { lib: AudioState }) {
  const [url, set] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    if (!lib.playing) return;
    const u = URL.createObjectURL(lib.playing.file);
    set(u);
    fail(false);
    return () => URL.revokeObjectURL(u);
  }, [lib.playing]);
  if (!lib.playing || !url) return null;
  return (
    <div className="glass player">
      <div className="row">
        <Music2 />
        <span>{lib.playing.title}</span>
        <button aria-label="Close player" onClick={() => lib.choose(undefined)}>
          <X />
        </button>
      </div>
      {error && <small>Unavailable · پخش ممکن نیست</small>}
      <audio
        key={url}
        src={url}
        autoPlay
        controls
        onError={() => fail(true)}
        onEnded={() => {
          const songs = lib.tracks.filter((t) => t.list),
            i = songs.findIndex((t) => t.id === lib.playing?.id);
          if (i >= 0 && songs[i + 1]) lib.choose(songs[i + 1]);
        }}
      />
    </div>
  );
}
