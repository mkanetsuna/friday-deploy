import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: {
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
    baseURL: "http://127.0.0.1:4194",
  },
  webServer: {
    command: "npx vite preview --host 127.0.0.1 --strictPort --port 4194",
    port: 4194,
  },
  timeout: 45000,
});
