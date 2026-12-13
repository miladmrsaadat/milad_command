import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Eye,
  EyeOff,
  Trash2,
} from "lucide-react";
import { type Preferences, sections } from "./storage";
import { reorder } from "./core";

export function Layouts({
  config,
  save,
  t,
}: {
  config: Preferences;
  save: (p: Partial<Preferences>) => void;
  t: (k: string) => string;
}) {
  const [drag, set] = useState("");
  const mode = config.mode,
    fa = config.fa,
    layout = config.layout[mode],
    order = config.order[mode];
  const names = {
    clock: "Calendar",
    providers: "AI tools",
    studios: "Workspaces",
    crew: "Portal agents",
    folders: "Folders",
    windows: "Windows tools",
  };
  const move = (id: string, target: string) =>
    save({ order: { ...config.order, [mode]: reorder(order, id, target) } });
  return (
    <>
      <div className="pair">
        {(["Compact", "Full"] as const).map((k) => (
          <button
            className={mode === k ? "active" : ""}
            key={k}
            onClick={() => save({ mode: k })}
          >
            {t(k)}
          </button>
        ))}
      </div>
      <small>
        {fa
          ? "ردیف‌ها را بکشید یا با پیکان جابه‌جا کنید."
          : "Drag a row or use the arrows to reorder."}
      </small>
      {order.map((id, i) => (
        <div
          key={id}
          className="service layout-row"
          draggable
          onDragStart={() => set(id)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => {
            move(drag, id);
            set("");
          }}
        >
          <GripVertical />
          <button
            aria-pressed={layout[id]}
            onClick={() =>
              save({
                layout: {
                  ...config.layout,
                  [mode]: { ...layout, [id]: !layout[id] },
                },
              })
            }
          >
            {layout[id] ? <Eye /> : <EyeOff />}
            {t(names[id])}
          </button>
          <button
            aria-label={"Up " + id}
            disabled={!i}
            onClick={() => move(id, order[i - 1])}
          >
            <ArrowUp />
          </button>
          <button
            aria-label={"Down " + id}
            disabled={i === order.length - 1}
            onClick={() => move(id, order[i + 1])}
          >
            <ArrowDown />
          </button>
        </div>
      ))}
      <label>
        {fa ? "اندازهٔ کارت‌ها" : "Card size"} · {config.cardSize[mode]}%
        <input
          type="range"
          min="75"
          max="125"
          step="5"
          value={config.cardSize[mode]}
          onChange={(e) =>
            save({ cardSize: { ...config.cardSize, [mode]: +e.target.value } })
          }
        />
      </label>
      <form
        className="pair"
        onSubmit={(e) => {
          e.preventDefault();
          const title = String(
            new FormData(e.currentTarget).get("title"),
          ).trim();
          if (!title) return;
          save({
            presets: [
              { title, mode, layout, order, cardSize: config.cardSize[mode] },
              ...config.presets.filter((x) => x.title !== title),
            ].slice(0, 12),
          });
          e.currentTarget.reset();
        }}
      >
        <input
          name="title"
          placeholder={fa ? "نام چیدمان" : "Workspace name"}
          maxLength={40}
          required
        />
        <button className="primary">
          {fa ? "ذخیرهٔ چیدمان" : "Save workspace"}
        </button>
      </form>
      {config.presets.map((p) => (
        <div className="service" key={p.title}>
          <button
            onClick={() =>
              save({
                mode: p.mode,
                layout: { ...config.layout, [p.mode]: p.layout },
                order: { ...config.order, [p.mode]: p.order },
                cardSize: { ...config.cardSize, [p.mode]: p.cardSize },
              })
            }
          >
            {p.title}
            <small>{t(p.mode)}</small>
          </button>
          <button
            aria-label={fa ? "حذف چیدمان" : "Remove workspace"}
            onClick={() =>
              save({
                presets: config.presets.filter((x) => x.title !== p.title),
              })
            }
          >
            <Trash2 />
          </button>
        </div>
      ))}
    </>
  );
}
