import {
  cpSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  existsSync,
  renameSync,
  mkdirSync,
} from "node:fs";
// Keep generated shader string whitespace as JS escape sequences.
for (const file of readdirSync("dist/assets").filter((f) =>
  f.endsWith(".js"),
)) {
  const path = "dist/assets/" + file;
  const src = readFileSync(path, "utf8")
    .replace(/[ \t]+$/gm, (m) =>
      m.replaceAll(" ", "\\x20").replaceAll("\t", "\\t"),
    )
    .replace(/^ +\t/gm, (m) => m.replaceAll("\t", "\\t"));
  writeFileSync(path, src);
}
if (existsSync("docs/assets")) {
  mkdirSync("node_modules/.cache", { recursive: true });
  renameSync("docs/assets", "node_modules/.cache/friday-assets-" + Date.now());
}
cpSync("dist", "docs", { recursive: true });
writeFileSync("docs/.nojekyll", "");
