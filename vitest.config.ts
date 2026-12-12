import path from "node:path";
import { defineConfig } from "vitest/config";

/*
 * One zone with daylight saving for every run, locally and on CI (UTC), so
 * the daily-code tests cross real 23- and 25-hour days. Set here, before the
 * workers start: worker threads ignore TZ changes, so `vi.stubEnv("TZ")`
 * inside a test does nothing under vmThreads.
 */
process.env.TZ = "Europe/Copenhagen";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    /*
     * Building jsdom took ~70% of the default `forks` run. vmThreads reuses
     * each worker and gives every file a fresh vm context, so stores,
     * globals and localStorage still never cross files (~4.9s → ~3.0s).
     * Process state is shared, though: env and TZ apply to all threads.
     * Not `isolate: false`: that shares modules across files.
     */
    pool: "vmThreads",
    setupFiles: ["./src/vitest.setup.ts"],
    css: false,
    include: ["src/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, "./src") },
  },
});
