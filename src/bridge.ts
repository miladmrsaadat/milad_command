import { reconcile, type Draft, type Receipt } from "./core";
type Row = {
  id: string;
  title: string;
  cat?: string;
  kind?: string;
  status?: string;
  agent?: string;
  approval?: boolean;
  approved?: boolean;
};
export type Snapshot = {
  version: 1;
  at: number;
  projects: Row[];
  tasks: Row[];
  inbox: Row[];
  agents: string[];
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
    !Number.isFinite(data.at)
  )
    throw Error();
  return data;
}
