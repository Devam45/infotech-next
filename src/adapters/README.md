# Adapters (Vendor Implementations)

This folder contains **concrete vendor implementations** that satisfy the port interfaces.

## What lives here

| Subfolder              | Implements           | Vendor                    |
| ---------------------- | -------------------- | ------------------------- |
| `llm/gemini/`          | `ILlmProvider`       | Google Gemini             |
| `llm/groq/`            | `ILlmProvider`       | Groq                      |
| `llm/mock/`            | `ILlmProvider`       | In-memory (tests)         |
| `embedding/gemini/`    | `IEmbeddingProvider` | Gemini text-embedding-004 |
| `vector/supabase/`     | `IVectorStore`       | Supabase pgvector         |
| `repository/supabase/` | `IRepository`        | Supabase Postgres         |
| `email/resend/`        | `IEmailProvider`     | Resend                    |
| `email/console/`       | `IEmailProvider`     | stdout (dev mode)         |
| `storage/supabase/`    | `IStorageProvider`   | Supabase Storage          |
| `auth/supabase/`       | `IAuthProvider`      | Supabase Auth             |
| `search/tavily/`       | `IWebSearch`         | Tavily (forums, web)      |
| `search/youtube/`      | `IVideoSearch`       | YouTube Data API v3       |

## Rules

- **This is the ONLY layer allowed to import vendor SDKs.**
- Each adapter must fully implement its port interface.
- Adapters MUST NOT import from `src/core/`.
- Adapters MAY import from `src/ports/` and `src/lib/`.
