import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    // Use a Node environment (no browser DOM needed for these unit tests)
    environment: "node",
    // Look for test files anywhere under src/ with .test.ts or .spec.ts
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/*.integration.test.ts"],
    // Make describe/it/expect available without importing (optional convenience)
    globals: true,
  },
  resolve: {
    alias: {
      // Mirror the @/* -> src/* alias from tsconfig.json
      "@": path.resolve(dirname, "./src"),
    },
  },
});
