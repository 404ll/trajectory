import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "browser.spec.ts",
  workers: 1,
  timeout: 60000,
  use: {
    channel: "chrome",
    headless: true,
    colorScheme: "light",
    viewport: { width: 1440, height: 1000 },
  },
  reporter: "list",
  outputDir: "/private/tmp/trajectory-playwright",
});
