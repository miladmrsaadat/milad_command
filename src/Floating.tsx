import {
  useLayoutEffect,
  useRef,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { invoke } from "@tauri-apps/api/core";
import { Pin, X, Layers } from "lucide-react";
import { desktop } from "./storage";
const params = new URLSearchParams(location.search);
export const detached = desktop ? params.get("module") || "" : "";
export const detachable = [
  "Music archive",
  "Dashboard",
  "Usage",
  "Agents",
  "Folders",
  "Markets",
  "Installed apps",
  "Approvals",
  "Calendar",
  "Windows tools",
  "Sara",
];
function funnel(dx: number, dy: number, width: number) {
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40,
      s = t * t * (3 - 2 * t),
      pull = Math.sin(Math.PI * s);
    const x = dx * s,
      y = dy * s;
    const sx = 1 - s + 0.04 * s,
      sy = (1 - s) * (1 - 0.55 * pull) + 0.04 * s;
    const curve = (-Math.sign(dx) * pull * 0.98) / width;
    // Project the leading edge into a narrower funnel before the trailing edge follows.
    return {
      offset: t,
      visibility: "visible",
      opacity: 1 - s ** 5,
      transformOrigin: "50% 50%",
      transform:
        "translate3d(" +
        x +
        "px," +
        y +
        "px,0) matrix3d(" +
        sx +
        ",0,0," +
        curve +
        ",0," +
        sy +
        ",0,0,0,0,1,0,0,0,0,1)",
    };
  });
}
export function useVacuum(
  ready: boolean,
  open: boolean,
  enabled: boolean,
  module: string,
  selector: string,
) {
  const flight = useRef<Animation | null>(null);
  const prev = useRef(false);
  useLayoutEffect(() => {
    if (!ready || detached) return;
    const panel = document.querySelector<HTMLElement>(selector);
    if (!panel) return;
    if (
      !enabled ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !panel.animate
    ) {
      flight.current?.cancel();
      flight.current = null;
      prev.current = open;
      return;
    }
    const old = flight.current;
    if (
      old &&
      old.playState !== "finished" &&
      (old.effect as KeyframeEffect).target === panel &&
      prev.current !== open
    ) {
      old.reverse();
      prev.current = open;
      return;
    }
    old?.cancel();
    prev.current = open;
    const anchor =
      document.querySelector<HTMLElement>(
        '[data-anchor="' + CSS.escape(module) + '"]',
      ) || document.querySelector<HTMLElement>('[data-anchor="Home"]');
    if (!anchor) return;
    const a = anchor.getBoundingClientRect();
    const rect = panel.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = a.left + a.width / 2 - rect.left - rect.width / 2,
      dy = a.top + a.height / 2 - rect.top - rect.height / 2;
    const frames = funnel(dx, dy, rect.width);
    const anim = panel.animate(frames, { duration: 385, fill: "both" });
    flight.current = anim;
    if (open) {
      anim.currentTime = 385;
      anim.reverse();
    }
    anim.onfinish = () => {
      if (flight.current === anim) {
        anim.cancel();
        flight.current = null;
      }
    };
  }, [ready, module, open, enabled, selector]);
}
type Box = { x: number; y: number; w: number; h: number; pin: boolean };
export function Float({
  name,
  title,
  children,
  close,
  profile,
}: {
  name: string;
  title: string;
  children: ReactNode;
  close: () => void;
  profile: string;
}) {
  const key = "window-v1-" + profile + "-" + name;
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => (detached ? nativeFlight() : undefined), []);
  const [locked, lock] = useState(() => {
    try {
      return localStorage.getItem("lock-" + key) === "1";
    } catch {
      return false;
    }
  });
  const fa = document.documentElement.lang === "fa";
  useEffect(() => {
    try {
      localStorage.setItem("lock-" + key, locked ? "1" : "0");
    } catch {}
  }, [locked, key]);
  const [box, set] = useState<Box>(() => {
    try {
      const b = JSON.parse(localStorage.getItem(key) || "null");
      if (b && [b.x, b.y, b.w, b.h].every(Number.isFinite)) return b;
    } catch {}
    return {
      x: name === "Music archive" ? 12 : innerWidth - 398,
      y: 36,
      w: 382,
      h: Math.min(innerHeight - 48, 660),
      pin: params.get("pin") === "true",
    };
  });
  const clamp = (b: Box) => {
    const w = Math.min(innerWidth, Math.max(300, b.w)),
      h = Math.min(innerHeight, Math.max(260, b.h));
    const snap = (n: number, max: number) =>
      n < 16 ? 0 : n > max - 16 ? max : n;
    return {
      ...b,
      w,
      h,
      x: snap(b.x, innerWidth - w),
      y: snap(b.y, innerHeight - h),
    };
  };
  useEffect(() => {
    if (detached) {
      const w = getCurrentWindow();
      let timer = 0;
      const store = () => {
        clearTimeout(timer);
        timer = window.setTimeout(
          () => invoke("remember_panel", { pin: box.pin }).catch(() => {}),
          220,
        );
      };
      store();
      const listeners = [
        w.onMoved(store),
        w.onResized(store),
        w.onScaleChanged(store),
      ];
      return () => {
        clearTimeout(timer);
        listeners.forEach((l) => l.then((off) => off()));
      };
    }
    const resize = () => set((prev) => clamp(prev));
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [box.pin]);
  useEffect(() => {
    if (!detached)
      try {
        localStorage.setItem(key, JSON.stringify(box));
      } catch {}
  }, [key, box]);
  function drag(e: React.PointerEvent, sizing = false) {
    if (locked || (e.target as HTMLElement).closest("button")) return;
    if (detached) {
      const w = getCurrentWindow();
      if (sizing) w.startResizeDragging("SouthEast");
      else w.startDragging();
      return;
    }
    const { clientX, clientY } = e;
    const move = (m: PointerEvent) => {
      const dx = m.clientX - clientX,
        dy = m.clientY - clientY;
      set(
        clamp(
          sizing
            ? { ...box, w: box.w + dx, h: box.h + dy }
            : { ...box, x: box.x + dx, y: box.y + dy },
        ),
      );
    };
    const stop = () => window.removeEventListener("pointermove", move);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", stop, { once: true });
    window.addEventListener("pointercancel", stop, { once: true });
  }
  return (
    <div
      ref={el}
      data-module={name}
      className="glass floater"
      style={
        detached
          ? {}
          : {
              left: box.x,
              top: box.y,
              width: box.w,
              height: box.h,
              zIndex: box.pin ? 22 : 14,
            }
      }
    >
      <header onPointerDown={(e) => drag(e)}>
        <h2>{title}</h2>
        <button
          aria-label="Pin panel"
          aria-pressed={locked}
          title={fa ? "ثابت کردن جای پنجره" : "Lock panel position"}
          onClick={() => lock(!locked)}
        >
          <Pin />
        </button>
        <button
          aria-pressed={box.pin}
          title={fa ? "همیشه در بالا" : "Always on top"}
          aria-label="Always on top"
          className={box.pin ? "active" : ""}
          onClick={() => set({ ...box, pin: !box.pin })}
        >
          <Layers />
        </button>
        <button aria-label="Close panel" onClick={close}>
          <X />
        </button>
      </header>
      <div className="floatbody">{children}</div>
      <div className="grip" onPointerDown={(e) => drag(e, true)}>
        ◢
      </div>
    </div>
  );
}

// The transparent child spans only its saved rectangle and the dock target.
// The WebView bitmap is transient. Desk pixels are never requested.
function nativeFlight() {
  let surface: HTMLImageElement | undefined, animation: Animation | undefined;
  let busy = false,
    goal = true,
    seq = 0,
    closing = false,
    pending: CustomEvent | undefined;
  const reset = () => {
    animation?.cancel();
    animation = undefined;
    surface?.remove();
    document.body.classList.remove("flying");
    busy = false;
  };
  const recover = () => {
    seq++;
    reset();
    surface = undefined;
    goal = true;
    closing = false;
  };
  async function settle(id: number) {
    if (id !== seq || closing) return;
    closing = true;
    try {
      await invoke("flight_finish", { id, show: goal });
    } finally {
      reset();
      if (goal) surface = undefined;
      closing = false;
      if (pending) {
        const req = pending;
        pending = undefined;
        void begin(
          new CustomEvent("milad-flight", {
            detail: [req.detail[0], req.detail[1], goal],
          }),
        );
      }
    }
  }
  async function begin(event: Event) {
    const e = event as CustomEvent<[number, number, boolean]>;
    if (closing) {
      pending = pending ? undefined : e;
      return;
    }
    const [x, y, shown] = e.detail;
    void invoke("qa_event", { name: "received", value: Number(shown) }).catch(
      () => {},
    );
    if (busy) {
      goal = !goal;
      if (animation) {
        animation.reverse();
        void invoke("qa_event", { name: "reverse", value: 1 }).catch(() => {});
      }
      return;
    }
    busy = true;
    goal = !shown;
    const id = ++seq;
    try {
      if (shown) {
        const data = await invoke<string>("flight_capture");
        surface = new Image();
        surface.className = "flight-surface";
        surface.src = "data:image/png;base64," + data;
        await surface.decode();
        void invoke("qa_event", {
          name: "capture",
          value: surface.naturalWidth,
        }).catch(() => {});
      }
      if (!surface || goal === shown || !surface.animate)
        return await settle(id);
      document.body.classList.add("flying");
      const [left, top, width, height, ax, ay] = await invoke<number[]>(
        "flight_begin",
        { anchor: [x, y], id },
      );
      if (id !== seq) return;
      if (goal === shown) return await settle(id);
      const ratio = window.devicePixelRatio || 1;
      const px = (n: number) => n / ratio + "px";
      Object.assign(surface.style, {
        left: px(left),
        top: px(top),
        width: px(width),
        height: px(height),
      });
      document.body.append(surface);
      void invoke("qa_event", { name: "canvas", value: width }).catch(() => {});
      animation = surface.animate(
        funnel(
          (ax - left - width / 2) / ratio,
          (ay - top - height / 2) / ratio,
          width / ratio,
        ),
        { duration: 480, fill: "both" },
      );
      if (goal) {
        animation.currentTime = 480;
        animation.reverse();
      }
      const start = performance.now();
      let count = 0;
      const frame = () => {
        if (animation && id === seq) {
          count++;
          requestAnimationFrame(frame);
        }
      };
      requestAnimationFrame(frame);
      animation.onfinish = () => {
        void invoke("qa_event", {
          name: goal ? "open" : "close",
          value: Math.round(
            (1000 * count) / Math.max(performance.now() - start, 1),
          ),
        }).catch(() => {});
        void settle(id);
      };
    } catch {
      void invoke("qa_event", {
        name: "fallback",
        value: Number(!!surface),
      }).catch(() => {});
      void settle(id);
    }
  }
  window.addEventListener("milad-flight", begin);
  window.addEventListener("milad-recover", recover);
  return () => {
    window.removeEventListener("milad-flight", begin);
    window.removeEventListener("milad-recover", recover);
    recover();
  };
}
