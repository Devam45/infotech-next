/**
 * Vitest config for the AI quality gate (red-team / regression / scenarios, real LLM).
 *
 * Runs in CI via .github/workflows/ai-quality.yml (agent-related PRs, nightly).
 * each test uses real Gemini API tokens.
 *
 * Run before a release to verify end-to-end agent behavior.
 * Requires: GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL
 */

import { configDefaults, defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/evals/quality/**/*.eval.ts"],
    // The workshop gate has its own config and workflow (vitest.eval.workshop.config.ts).
    exclude: [...configDefaults.exclude, "src/evals/quality/workshop.eval.ts"],
    globals: true,
    fileParallelism: false,
    // A case may wait out several rate limits and be retried once.
    testTimeout: 480000,
    setupFiles: ["./vitest.integration.setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(dirname, "./src"),
    },
  },
});
