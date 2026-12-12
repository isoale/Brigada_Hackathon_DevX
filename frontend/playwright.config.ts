import { defineConfig } from "@playwright/test";

// Browser tests of the web app, in the simulated demo (`?demo`): a local copy
// of the contract with no wallet and no network, so they run the same on a
// laptop and in CI. Structure adapted from Marcos Zinga's caudal-app e2e suite.
// Run: `npm run build && npm run e2e`.
//
// Puerto propio para no chocar con un dev/preview server que ya use 4321/4173.
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 4322);

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    locale: "es-AR",
    trace: "off",
  },
  webServer: {
    // Astro se auto-fondea a background cuando detecta un agente; con
    // --ignore-lock corre en primer plano y Playwright puede esperarlo.
    command: `npx astro preview --port ${PORT} --host 127.0.0.1 --ignore-lock`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
