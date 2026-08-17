/**
 * Vitest setup file — runs once before any test.
 *
 * Currently just registers jest-dom's matchers (toBeInTheDocument,
 * toBeDisabled, toBeEnabled, etc.) with Vitest's expect. Without this,
 * component tests get "Property 'toBeInTheDocument' does not exist on
 * type 'Assertion'" errors.
 *
 * Referenced from vitest.config.ts under test.setupFiles.
 */

import "@testing-library/jest-dom/vitest";
