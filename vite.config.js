import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { writeFileSync, readdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
export default defineConfig({
  base: "./",
  plugins: [
    tailwindcss(),
    {
      name: "offline",
      apply: "build",
      closeBundle() {
        const files = [
          "./",
          "./index.html",
          ...readdirSync("dist/assets").map((f) => "./assets/" + f),
        ];
        writeFileSync(
          "dist/sw.js",
          `
const version="friday-${randomUUID()}"
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('friday-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{if(e.request.method==='GET')e.respondWith(caches.open(version).then(c=>c.match(e.request,{ignoreSearch:true,ignoreVary:true})).then(r=>r||fetch(e.request)))})
`,
        );
      },
    },
  ],
});
