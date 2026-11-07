/**
 * Vitest config for the workshop assistant quality gate (real models, fixed evidence).
 *
 * Runs in CI via .github/workflows/workshop-quality.yml (workshop PRs, on demand).
 * each test uses real Gemini API tokens.
 *
 * Run before a release to verify end-to-end agent behavior.
 * Requires: GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL
 */

import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/evals/quality/workshop.eval.ts"],
    globals: true,
    fileParallelism: false,
    // A case may wait out several rate limits and be retried twice.
    testTimeout: 480000,
    setupFiles: ["./vitest.integration.setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
});
