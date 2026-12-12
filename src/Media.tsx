import { useEffect, useState, useRef } from "react";
const moving = import.meta.glob<string>("./motion/*.webp", {
  query: "?inline",
  import: "default",
  eager: true,
});
const still = import.meta.glob<string>("./portraits/*.webp", {
  query: "?inline",
  import: "default",
  eager: true,
});
const stage = import.meta.glob<string>("./stage/*", {
  query: "?inline",
  import: "default",
  eager: true,
});
const names = [
  "توسعه فناوری",
  "اتوماسیون",
  "تحقیق بازار",
  "هوش مصنوعی پزشکی",
  "امنیت سایبری",
  "طراحی رابط",
  "موسیقی و صدا",
  "گرافیک و ویدئو",
  "استراتژی محتوا",
  "سارا",
];
function usePlay(quiet: boolean) {
  const ref = useRef<HTMLSpanElement>(null);
  const [play, set] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const update = () =>
      set(
        visible &&
          !quiet &&
          !q.matches &&
          !document.hidden &&
          !ref.current?.closest("[inert]"),
      );
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const changes = new MutationObserver(update);
    observer.observe(ref.current!);
    changes.observe(document.querySelector("main")!, {
      subtree: true,
      attributes: true,
      attributeFilter: ["inert"],
    });
    document.addEventListener("visibilitychange", update);
    q.addEventListener("change", update);
    return () => {
      observer.disconnect();
      changes.disconnect();
      document.removeEventListener("visibilitychange", update);
      q.removeEventListener("change", update);
    };
  }, [quiet]);
  return { ref, play };
}
export function Avatar({ id, quiet }: { id: string; quiet: boolean }) {
  const { ref, play } = usePlay(quiet);
  return (
    <span ref={ref} className="frame">
      <img
        className="soft"
        src={
          play
            ? moving["./motion/" + id + ".webp"]
            : still["./portraits/" + id + ".webp"]
        }
        alt=""
      />
    </span>
  );
}
function Portrait({ path, quiet }: { path: string; quiet: boolean }) {
  const { ref, play } = usePlay(quiet);
  const poster = stage[path.replace(".webm", "-poster.webp")];
  return (
    <span className="frame" ref={ref}>
      {play ? (
        <video
          className="soft"
          src={stage[path]}
          muted
          autoPlay
          loop
          playsInline
          poster={poster}
        />
      ) : (
        <img className="soft" src={poster} alt="" />
      )}
    </span>
  );
}
export function Stage({ quiet }: { quiet: boolean }) {
  return (
    <div className="shelf">
      {Object.keys(stage)
        .filter((x) => x.endsWith(".webm"))
        .sort()
        .map((path, i) => (
          <article key={path}>
            <Portrait path={path} quiet={quiet} />
            {names[i]}
          </article>
        ))}
    </div>
  );
}
export function Sara({ quiet }: { quiet: boolean }) {
  return <Portrait quiet={quiet} path="./stage/sara-working.webm" />;
}
