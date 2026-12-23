import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:3422",
    channel: process.env.PW_CHANNEL || undefined,
  },
  globalSetup: "./tests/server.ts",
});
