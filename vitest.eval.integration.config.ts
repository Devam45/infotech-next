/**
 * Vitest config for integration-level evals (INF-070, INF-080 smoke).
 *
 * Covers:
 *   - src/evals/retrieval/ — knowledge retrieval quality (real Supabase + Gemini)
 *   - src/evals/smoke/     — full E2E agent smoke (real LLM, manual only)
 *
 * Requires: GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL in .env.local
 * Run sequentially — these hit real external APIs.
 */

import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/evals/retrieval/**/*.eval.ts"],
    globals: true,
    fileParallelism: false,
    // Retrieval tests embed queries via Gemini API — give each 30s
    testTimeout: 30000,
    setupFiles: ["./vitest.integration.setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
});
