# Lib (Generic Utilities)

Pure utility code. Functions and types that don't belong to any specific layer.

## What lives here

- `utils.ts` — `cn()` (className merger), other small helpers
- `types/` — Shared TypeScript types that aren't domain types

## Rules

- May be imported by **any** layer (core, ports, adapters, infrastructure, app, components).
- Must NOT import from any other layer — `lib/` is a leaf, not a hub.
