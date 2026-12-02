import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:5174",
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "node tests/serve-api.mjs",
      url: "http://127.0.0.1:3001/api/health",
      timeout: 120000,
    },
    {
      command:
        "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort",
      url: "http://127.0.0.1:5174",
      env: { VITE_DATA_MODE: "api", VITE_API_URL: "http://127.0.0.1:3001/api" },
    },
  ],
});
