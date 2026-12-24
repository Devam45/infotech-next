/**
 * Vitest setup file — runs once before any test.
 *
 * Registers jest-dom's matchers (toBeInTheDocument,
 * toBeDisabled, toBeEnabled, etc.) with Vitest's expect. Without this,
 * component tests get "Property 'toBeInTheDocument' does not exist on
 * type 'Assertion'" errors.
 *
 * Referenced from vitest.config.ts under test.setupFiles.
 */

import "@testing-library/jest-dom/vitest";

// jsdom has no media queries; "no match" is the plain desktop answer.
if (typeof window !== "undefined") {
  window.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}
