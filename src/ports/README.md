# Ports (Interfaces)

This folder contains the **TypeScript interfaces** that define the contracts between the core and the outside world.

## Critical rule

These files contain **interface definitions only**. No implementation. No vendor SDKs. If you find yourself adding an `import` from a third-party package here, you've made a mistake.

## What lives here

- `ILlmProvider.ts` — Contract for any LLM (Gemini, Groq, Claude, etc.)
- `IEmbeddingProvider.ts` — Contract for embedding generation
- `IVectorStore.ts` — Contract for vector similarity search
- `IRepository.ts` — Contract for the database layer
- `IEmailProvider.ts` — Contract for email sending
- `IStorageProvider.ts` — Contract for file storage
- `IAuthProvider.ts` — Contract for authentication

## Naming

All port interfaces start with `I` (e.g., `ILlmProvider`). Plain `LlmProvider` is reserved for concrete classes in `src/adapters/`.
