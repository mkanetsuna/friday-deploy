import { cpSync, writeFileSync, readFileSync, readdirSync } from "node:fs";
// Escape whitespace in Three.js shader template strings without changing their values.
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
cpSync("dist", "docs", { recursive: true });
writeFileSync("docs/.nojekyll", "");
