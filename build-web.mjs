import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile() && x.name !== "sw.js")
  .map(
    (x) =>
      x.parentPath.slice(4).replace(/^\//, "") +
      (x.parentPath === "dist" ? "" : "/") +
      x.name,
  );
const hash = createHash("sha256");
files.forEach((f) => hash.update(readFileSync("dist/" + f)));
writeFileSync(
  "dist/sw.js",
  `
const name='milad-command-${hash.digest("hex").slice(0, 18)}'
self.oninstall=e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(["./", ...files])})))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('milad-command-')&&k!==name).map(k=>caches.delete(k)))))
self.onfetch=e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===location.origin)e.respondWith(caches.open(name).then(c=>c.match(e.request)).then(hit=>hit||fetch(e.request)))}
`,
);
