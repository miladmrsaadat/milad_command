import { useState } from "react";
import { ArrowUpRight, Heart, FileJson, Music2 } from "lucide-react";
import { launch } from "./storage";
type Song = {
  id: string;
  title: string;
  at: number;
  liked: boolean;
  model: string;
  duration: number;
};
export type Index = {
  format: "milad.suno/1";
  at: number;
  usage: {
    creation: number;
    download: number;
    plan: string;
    renews: string | null;
  };
  songs: Song[];
};
export function parseIndex(raw: string): Index {
  const data: Index = JSON.parse(raw);
  const okNumber = (n: number) => Number.isFinite(n) && n >= 0;
  if (
    data.format !== "milad.suno/1" ||
    !okNumber(data.at) ||
    data.at > Date.now() + 300000 ||
    ![data.usage.creation, data.usage.download].every(okNumber) ||
    typeof data.usage.plan !== "string" ||
    !(data.usage.renews === null || typeof data.usage.renews === "string") ||
    !Array.isArray(data.songs) ||
    data.songs.length > 20000 ||
    !data.songs.every(
      (s) =>
        typeof s.id === "string" &&
        /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(s.id) &&
        typeof s.title === "string" &&
        s.title.length <= 512 &&
        okNumber(s.at) &&
        typeof s.model === "string" &&
        typeof s.liked === "boolean" &&
        okNumber(s.duration),
    ) ||
    new Set(data.songs.map((s) => s.id)).size !== data.songs.length
  )
    throw Error();
  data.songs.sort((a, b) => b.at - a.at);
  return data;
}
export function Balance({ data, fa }: { data: Index; fa: boolean }) {
  return (
    <article>
      <bdi>{data.usage.plan}</bdi>
      <small>
        {fa ? "فایل واردشده · بدون اتصال زنده" : "Imported file · Offline"} ·{" "}
        {new Date(data.at).toLocaleString()}{" "}
        {Date.now() - data.at > 86400000 ? (fa ? "· قدیمی" : "· Stale") : ""}
      </small>
      <div className="row">
        {fa ? "ماندهٔ ساخت" : "Creation remaining"}
        <b>{data.usage.creation}</b>
      </div>
      <div className="row">
        {fa ? "ماندهٔ دانلود" : "Downloads remaining"}
        <b>{data.usage.download}</b>
      </div>
      {data.usage.renews && (
        <small>
          {fa ? "تمدید" : "Renewal"} · {data.usage.renews}
        </small>
      )}
    </article>
  );
}
export function SunoRows({ songs, fa }: { songs: Song[]; fa: boolean }) {
  const [failed, fail] = useState(false);
  return (
    <>
      {failed && (
        <p role="alert">
          {fa ? "باز کردن پیوند ممکن نیست" : "Could not open link"}
        </p>
      )}
      {songs.map((s) => (
        <button
          key={s.id}
          className="item song"
          onClick={() =>
            launch("https://suno.com/song/" + s.id).catch(() => fail(true))
          }
        >
          {s.liked ? <Heart /> : <Music2 />}
          <span>
            <bdi>{s.title || s.id}</bdi>
            <small>
              {[
                new Date(s.at).toLocaleDateString(),
                s.model,
                s.duration
                  ? Math.floor(s.duration / 60) +
                    ":" +
                    String(s.duration % 60).padStart(2, "0")
                  : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </small>
          </span>
          <ArrowUpRight />
        </button>
      ))}
    </>
  );
}
export function ImportSuno({
  data,
  set,
  fa,
}: {
  data?: Index;
  set: (x?: Index) => void;
  fa: boolean;
}) {
  const [invalid, fail] = useState(false),
    [q, search] = useState(""),
    [page, move] = useState(0),
    [liked, filter] = useState(false);
  const rows =
    data?.songs.filter(
      (s) =>
        (!liked || s.liked) && s.title.toLowerCase().includes(q.toLowerCase()),
    ) || [];
  return (
    <>
      <label className="pick item">
        <FileJson />
        {fa ? "باز کردن فهرست شخصی Suno" : "Open private Suno index"}
        <input
          accept="application/json"
          type="file"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              if (file.size > 5000000) throw Error();
              set(parseIndex(await file.text()));
              search("");
              filter(false);
              move(0);
              fail(false);
            } catch {
              fail(true);
            }
          }}
        />
      </label>
      {invalid && (
        <small role="alert">
          {fa ? "فایل نامعتبر است" : "Invalid index file"}
        </small>
      )}
      {data && (
        <>
          <Balance data={data} fa={fa} />
          <small>
            {fa
              ? "فقط در همین پنجره · پخش در سایت Suno"
              : "This window only · Play on Suno"}
          </small>
          <input
            type="search"
            placeholder={fa ? "جست‌وجو در فهرست Suno" : "Search Suno index"}
            value={q}
            onChange={(e) => {
              search(e.target.value);
              move(0);
            }}
          />
          <div className="row">
            <button
              onClick={() => {
                filter(!liked);
                move(0);
              }}
              className={liked ? "active" : ""}
            >
              <Heart />
              {rows.length}
            </button>
            <button disabled={!page} onClick={() => move(page - 1)}>
              ←
            </button>
            {page + 1} / {Math.max(1, Math.ceil(rows.length / 20))}
            <button
              disabled={rows.length <= (page + 1) * 20}
              onClick={() => move(page + 1)}
            >
              →
            </button>
            <button onClick={() => set(undefined)}>
              {fa ? "بستن" : "Unload"}
            </button>
          </div>
          <SunoRows fa={fa} songs={rows.slice(page * 20, page * 20 + 20)} />
        </>
      )}
    </>
  );
}
