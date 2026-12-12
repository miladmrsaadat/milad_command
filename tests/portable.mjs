import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
function data(file) {
  const type = file.endsWith("ttf")
    ? "font/ttf"
    : "image/" + file.split(".").pop();
  return (
    "data:" +
    type +
    ";base64," +
    readFileSync("dist/" + file).toString("base64")
  );
}
const logo = "./logo-milad-v2-256.png";
const html = read("index.html")
  .replace('<link rel="manifest" href="./manifest.webmanifest">', "")
  .replace(logo, data(logo))
  .replace(
    /<script [^>]+src="([^"]+)"><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read(path)
        .replaceAll(logo, data(logo))
        .replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" [^>]*href="([^"]+)">/,
    (_, path) =>
      "<style>" +
      read(path).replace(
        /url\(\.\.\/([^)]+)\)/g,
        (_, name) => "url(" + data(name) + ")",
      ) +
      "</style>",
  );
mkdirSync("evidence", { recursive: true });
writeFileSync(
  "evidence/Milad-Command.html",
  html.replace(
    "</body>",
    "<!--" + read("OFL-estedad.txt").replaceAll("--", "—") + "--></body>",
  ),
);
