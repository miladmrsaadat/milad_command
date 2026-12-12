(() => {
  const button = document.createElement("button");
  button.textContent = "اتصال میلاد کامند";
  button.style.cssText =
    "position:fixed;bottom:55px;left:8px;z-index:10000;padding:8px;background:#075245;color:white;border:1px solid #58dfb3;border-radius:12px;cursor:pointer";
  document.body.append(button);
  let session = 0;
  function snapshot() {
    const tasks = Agents.data()
      .items.filter((t) => !t.sample)
      .map(({ id, title, agent, status, approval, approved, stage, prio }) => ({
        id,
        title,
        agent,
        status,
        approval,
        approved,
        stage,
        prio,
      }));
    const projects = S.projects
      .filter((p) => !p.sample)
      .slice()
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map(({ id, title, cat, done, next, updatedAt }) => ({
        id,
        title,
        cat,
        done,
        next,
        updatedAt,
      }));
    const inbox = Extras.data()
      .inbox.slice()
      .sort((a, b) => (b.at || 0) - (a.at || 0))
      .map(({ id, text, kind, at }) => ({
        id,
        title: text,
        kind,
        at,
      }));
    return {
      version: 1,
      routes: {
        music: typeof ROUTES.music === "function" ? "music" : null,
        film: typeof ROUTES.film === "function" ? "film" : null,
      },
      at: Date.now(),
      projects,
      tasks,
      inbox,
      agents: Agents.AG.filter((a) => !a.ext).map(({ id, fa, en, role }) => ({
        id,
        fa,
        en,
        role,
        portrait: "assets/orbit/avatars/" + id + "-256.webp",
      })),
    };
  }
  button.onclick = async () => {
    if (session) {
      session = 0;
      button.textContent = "اتصال میلاد کامند";
      return;
    }
    const code = prompt(
      "برای اشتراک فهرست پروژه‌ها، کارها و صندوق و دریافت پیش‌نویس از ویجت روی این رایانه، کد موقت ترمینال را وارد کنید.",
    );
    if (!code) return;
    const id = (session = Date.now());
    let reply = {};
    try {
      while (session === id) {
        const r = await fetch("/v1/poll", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + code.trim(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(reply),
        });
        if (!r.ok) throw Error();
        const req = await r.json();
        if (session !== id) return;
        button.textContent = "قطع اتصال میلاد کامند";
        reply = {};
        if (req.ticket) {
          try {
            reply = {
              ticket: req.ticket,
              ok: true,
              data:
                req.route === "/v1/capture"
                  ? await Extras.acceptCommand(req.body)
                  : snapshot(),
            };
          } catch {
            reply = { ticket: req.ticket, ok: false };
          }
        } else await new Promise((resolve) => setTimeout(resolve, 900));
      }
    } catch {
      if (session === id) {
        session = 0;
        button.textContent = "اتصال ناموفق • تلاش دوباره";
      }
    }
  };
})();
