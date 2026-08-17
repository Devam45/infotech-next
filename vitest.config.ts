import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import path from "node:path";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  // Vite plugins process files before Vitest sees them.
  // @vitejs/plugin-react handles JSX/TSX parsing — required for
  // component tests. Without it, rolldown throws
  // "Unexpected JSX expression" on any .tsx test file.
  plugins: [react()],
  test: {
    // jsdom for component tests. Node's globals (Buffer, process, etc.)
    // remain available under jsdom, so pre-existing non-component tests
    // continue to work unchanged.
    environment: "jsdom",
    // Look for test files anywhere under src/ with .test.ts or .spec.ts
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["**/node_modules/**", "**/*.integration.test.ts"],
    // Make describe/it/expect available without importing (optional convenience)
    globals: true,
    // Registers jest-dom matchers (toBeInTheDocument, toBeDisabled, ...)
    // for component tests. See vitest.setup.ts.
    setupFiles: ["./vitest.setup.ts"],
  },
  resolve: {
    alias: {
      // Mirror the @/* -> src/* alias from tsconfig.json
      "@": path.resolve(dirname, "./src"),
    },
  },
});
