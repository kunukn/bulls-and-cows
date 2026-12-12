import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom",
    /*
     * Building jsdom took ~70% of the default `forks` run. vmThreads reuses
     * each worker and gives every file a fresh vm context, so stores,
     * globals and localStorage still never cross files (~4.9s → ~3.0s).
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
