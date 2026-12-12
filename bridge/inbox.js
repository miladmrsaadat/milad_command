// Runs inside Portal Extras. Never replace a project or a stale inbox.
let commandBase = STORE.getItem(K);
window.addEventListener("storage", (e) => {
  if (e.key === K || e.key === null) commandBase = undefined;
});
async function acceptCommand(d) {
  if (
    !STORE.persistent ||
    !d ||
    !/^([a-f0-9]{8}-([a-f0-9]{4}-){3}[a-f0-9]{12})$/.test(d.operationId) ||
    !["Idea", "Task", "Note"].includes(d.kind) ||
    !["Main Portal", "Music Studio", "Film Studio"].includes(d.destination) ||
    !["Normal", "High", "Urgent", "Critical"].includes(d.priority) ||
    ![d.title, d.body, d.agentId, d.projectId, d.dueAt].every(
      (s) => typeof s === "string",
    ) ||
    !d.title.trim() ||
    d.title.length > 180 ||
    (d.agentId && !Agents.AG.some((a) => a.id === d.agentId && !a.ext)) ||
    (d.projectId &&
      !S.projects.some((p) => p.id === d.projectId && !p.sample)) ||
    !Array.isArray(d.attachments) ||
    d.attachments.length
  )
    throw Error();
  const digest = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(d)),
      ),
    ),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
  const receipt = {
    serverId: "cmd-" + d.operationId,
    operationId: d.operationId,
    revision: digest,
  };
  const note = [
    d.body,
    d.destination,
    d.priority,
    d.agentId,
    d.projectId,
    d.dueAt,
  ]
    .filter(Boolean)
    .join(" · ");
  if (note.length > 1000) throw Error();
  return navigator.locks.request("command-inbox", () => {
    const raw = STORE.getItem(K);
    if (commandBase === undefined || raw !== commandBase) throw Error();
    const existing = raw ? JSON.parse(raw) : null;
    if (existing && (!Array.isArray(existing.inbox) || existing.version !== 1))
      throw Error();
    const seen = D.prefs.commandsV1 || {};
    if (seen[d.operationId]) {
      if (seen[d.operationId] !== digest) throw Error();
      return receipt;
    }
    if (D.inbox.some((x) => x.id === receipt.serverId)) throw Error();
    const entry = {
      id: receipt.serverId,
      text: d.title,
      kind: d.kind.toLowerCase(),
      note,
      at: Date.now(),
      source: "Milad Command · " + d.kind,
    };
    const next = {
      ...existing,
      ...D,
      inbox: [entry, ...D.inbox],
      prefs: { ...D.prefs, commandsV1: { ...seen, [d.operationId]: digest } },
    };
    const serialized = JSON.stringify(next);
    if (!STORE.setItem(K, serialized)) throw Error();
    D = next;
    commandBase = serialized;
    badge();
    if (currentRoute === "inbox") render();
    return receipt;
  });
}
