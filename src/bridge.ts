import { reconcile, type Draft, type Receipt } from "./core";
type Row = {
  id: string;
  title: string;
  cat?: string;
  kind?: string;
  status?: string;
  agent?: string;
  stage?: string;
  prio?: string;
  next?: string;
  done?: boolean;
  updatedAt?: number;
  approval?: boolean;
  approved?: boolean;
};
export type Snapshot = {
  version: 1;
  at: number;
  routes?: { music: "music" | null; film: "film" | null };
  projects: Row[];
  tasks: Row[];
  inbox: Row[];
  agents: {
    id: string;
    fa: string;
    en: string;
    role: string;
    portrait: string;
    status?: string;
  }[];
};
export async function exchange(code: string, draft?: Draft) {
  const usb = (
    window as unknown as {
      MiladUsb?: {
        request: (
          id: string,
          capture: boolean,
          key: string,
          body: string,
        ) => void;
      };
    }
  ).MiladUsb;
  const response = usb
    ? await new Promise<Response>((resolve, reject) => {
        const id = crypto.randomUUID();
        const done = (event: Event) => {
          clearTimeout(timer);
          const detail = (
            event as CustomEvent<{ status: number; body: string }>
          ).detail;
          resolve(new Response(detail.body, { status: detail.status }));
        };
        const timer = setTimeout(() => {
          window.removeEventListener("usb-" + id, done);
          reject(Error("timeout"));
        }, 9500);
        window.addEventListener("usb-" + id, done, { once: true });
        usb.request(id, !!draft, code.trim(), JSON.stringify(draft || {}));
      })
    : await fetch(
        "http://127.0.0.1:8765/v1/" + (draft ? "capture" : "snapshot"),
        {
          method: "POST",
          credentials: "omit",
          redirect: "error",
          signal: AbortSignal.timeout(9500),
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + code.trim(),
          },
          body: JSON.stringify(draft || {}),
        },
      );
  if (!response.ok) throw Error(String(response.status));
  const data = await response.json();
  if (draft) {
    if (reconcile(draft, data as Receipt) !== "acknowledged")
      throw Error("409");
  } else if (
    data.version !== 1 ||
    ![data.projects, data.tasks, data.inbox, data.agents].every(
      Array.isArray,
    ) ||
    !Number.isFinite(data.at) ||
    !data.agents.every(
      (a: Snapshot["agents"][number]) =>
        a &&
        typeof a.id === "string" &&
        /^[a-z]{1,48}$/.test(a.id) &&
        [a.fa, a.en, a.role].every(
          (x) => typeof x === "string" && x.length > 0,
        ) &&
        a.portrait === "assets/orbit/avatars/" + a.id + "-256.webp",
    ) ||
    new Set(data.agents.map((a: { id: string }) => a.id)).size !==
      data.agents.length ||
    ![data.projects, data.tasks, data.inbox].every((rows) =>
      rows.every(
        (r: Row) =>
          r && typeof r.id === "string" && typeof r.title === "string",
      ),
    )
  )
    throw Error();
  return data;
}
