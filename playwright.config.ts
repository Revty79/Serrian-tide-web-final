import { defineConfig } from "@playwright/test";

const previewPort = process.env.SERRIAN_PREVIEW_PORT;
if (previewPort && !/^\d{1,5}$/.test(previewPort)) throw new Error("Expected a local development port");
const baseURL = "http://127.0.0.1:" + (previewPort || "3102");

export default defineConfig({
  testDir: "tests",
  testMatch: previewPort ? "**/*.preview.ts" : "**/*.spec.ts",
  outputDir: previewPort ? "test-results/preview" : "test-results/build",
  workers: 2,
  reporter: "list",
  use: {
    baseURL,
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium", launchOptions: { args: ["--disable-gpu"] } } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer: previewPort ? undefined : {
    command: "node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port 3102",
    url: baseURL,
    reuseExistingServer: false,
  },
});
