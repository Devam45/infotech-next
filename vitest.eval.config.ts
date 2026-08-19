/**
 * Vitest config for the agent eval suite (INF-080).
 *
 * Covers:
 *   - src/evals/agent/ — routing behavior evals (mocked, fast, CI-safe)
 *
 * These run in the standard test pipeline because they use mocked
 * dependencies. No real API keys required.
 */

import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/evals/agent/**/*.eval.ts"],
    globals: true,
    fileParallelism: false,
    testTimeout: 15000,
  },
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
});
