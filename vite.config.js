import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { writeFileSync, readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
export default defineConfig({
  base: "./",
  plugins: [
    tailwindcss(),
    {
      name: "offline",
      apply: "build",
      closeBundle() {
        const html = readFileSync("dist/index.html", "utf8");
        const names = readdirSync("dist/assets");
        const files = [
          "./",
          "./index.html",
          "./classic.html",
          ...names
            .filter((f) => html.includes(f) || f.startsWith("worker-"))
            .map((f) => "./assets/" + f),
        ];
        const version = createHash("sha256")
          .update(html + names.join(",") + readFileSync("dist/classic.html"))
          .digest("hex")
          .slice(0, 16);
        writeFileSync(
          "dist/sw.js",
          `
const version="friday-${version}"
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(${JSON.stringify(files)}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('friday-')&&k!==version).map(k=>caches.delete(k)))).then(()=>clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const c=await caches.open(version)
 const cached=await c.match(e.request,{ignoreSearch:true,ignoreVary:true})
 if(cached)return cached
 const r=await fetch(e.request)
 if(r.ok&&e.request.url.startsWith(self.registration.scope+'assets/'))try{await c.put(e.request,r.clone())}catch{}
 return r
 })())
})
`,
        );
      },
    },
  ],
});
