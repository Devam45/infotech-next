# Setup guide — observability, copilot, cache and quality gate

Everything below is free. Do the steps in order; each one says how to check it worked.
Until steps 1–2 are done the site works normally — it just doesn't record metrics, cache answers or keep an audit log.

---

## 1. Run the two database migrations (Supabase) — required

1. Open <https://supabase.com/dashboard> and sign in.
2. Click your project (the one whose URL matches `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`).
3. In the left sidebar click **SQL Editor** (the `>_` icon), then **+ New query** (top left).
4. In VS Code (or any editor) open `infrastructure/db/migrations/0005_observability.sql`, select all (**Ctrl+A**), copy (**Ctrl+C**).
5. Paste into the Supabase query box (**Ctrl+V**) and click **Run** (bottom right, or **Ctrl+Enter**).
   You should see **"Success. No rows returned"**. A notice like "relation already exists, skipping" is fine.
6. Click **+ New query** again and repeat steps 4–5 with `infrastructure/db/migrations/0006_llmops_copilot_cache.sql`.
   (0006 needs 0005 — always run them in this order.)
7. **Check:** in the sidebar open **Table Editor**. You should now see `chat_turns`, `analytics_events`, `turn_feedback`, `lead_status_history`, `ticket_status_history`, `semantic_cache`, `turn_quality_scores`, `copilot_actions` and `audit_log`.

Both files are safe to run again if something interrupted them.

### 1b. Data protection — migration 0007 (requires `pg_cron`)

1. **Database → Extensions** → search `pg_cron` → enable it (once).
2. SQL Editor → **+ New query** → paste `infrastructure/db/migrations/0007_data_protection.sql` → **Run**.
3. **Test it (safe on production):** new query → paste `infrastructure/db/tests/0007_data_protection.test.sql` → **Run**. Expected: `NOTICE: 0007 data protection: all checks passed`. The test runs in a transaction that is rolled back — it leaves nothing behind.
4. **See what tonight's run would delete:** `select apply_retention(p_dry_run => true);` (nothing is deleted).
5. **Check the schedule:** `select jobname, schedule, active from cron.job;` → `infotech-retention`, `45 21 * * *`, `true`. Each run appears in Admin → Audit log → System.

Run 0007 **before** deploying the code that uses it: new leads/tickets store `consent_notice_version`, a column 0007 adds.

### 1c. Alerts on the owner's phone — migration 0012 (optional, free)

1. SQL Editor → **+ New query** → paste `infrastructure/db/migrations/0012_push_devices.sql` → **Run**.
2. Make a key, once: `node -p "require('crypto').randomBytes(32).toString('base64url')"`. Treat it like a password.
3. Vercel → **Settings → Environment Variables** → `PUSH_PRIVATE_KEY` = that key, for **Production** only → **Save**, then redeploy.
4. On the owner's phone, open **Admin → Inbox** and tap **Turn on**. **Check:** the phone shows an alert right away.

No push account is needed: the browser's own push service (Google, Apple, Mozilla or Microsoft) delivers a signal without content, and the phone fetches the text from the site with the owner's sign-in. A new key means turning alerts off and on again on every device. Without the key the switch is hidden and the email still comes.

## 2. Index the FAQs into the knowledge base — required, once

The assistant now finds FAQ answers by search instead of reading all of them every time. Run once in the project folder:

```bash
pnpm sync:faq-kb
```

You should see `FAQ knowledge sync: 19 published FAQs indexed`. After this, FAQ edits in the admin sync automatically, and the nightly job repairs anything missed. _(Already run once on 2026-10-20 during development.)_

## 3. Langfuse (AI tracing) — recommended

1. Go to <https://cloud.langfuse.com> → **Sign up** (Google or GitHub login is fine). This is the **EU** region — keep it, it's what the privacy policy says.
2. Create an **organization** (e.g. "Infotech Systems") and a **project** named `infotech-next`. The free **Hobby** plan needs no card.
3. In the project open **Settings → API Keys → + Create new API keys**. Copy the **Public key** (`pk-lf-…`) and **Secret key** (`sk-lf-…`) — the secret is shown only once.
4. Add to `.env.local` (and later to Vercel, step 5):

   ```
   LANGFUSE_PUBLIC_KEY=pk-lf-...
   LANGFUSE_SECRET_KEY=sk-lf-...
   LANGFUSE_BASE_URL=https://cloud.langfuse.com
   ```

5. Restart the dev server (`pnpm dev`) — the log shows `Langfuse tracing enabled`.
6. **Check:** send one chat message on the site, then open Langfuse → **Tracing → Traces**. A `chat-turn` trace appears within a few seconds, with the model calls and tools inside it. Phone numbers and emails appear as `[PHONE]` / `[EMAIL]`.

Without these keys everything still works; tracing is simply off.

## 4. Optional: Mistral (extra free model capacity)

1. <https://console.mistral.ai> → sign up → choose the free **Experiment** plan (phone verification; it requires opting in to data training — that's why it's optional).
2. **API Keys → Create new key**, copy it, add `MISTRAL_API_KEY=...` to `.env.local` and Vercel.
   The model chain already includes `mistral:mistral-small-latest`; it is skipped automatically while no key is set.

## 5. Vercel environment variables

Vercel dashboard → your project → **Settings → Environment Variables**. Add (Production + Preview):

| Name                                         | Value                                                                 |
| -------------------------------------------- | --------------------------------------------------------------------- |
| `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY` | from step 3                                                           |
| `LANGFUSE_BASE_URL`                          | `https://cloud.langfuse.com`                                          |
| `CRON_SECRET`                                | any random string of 16+ characters (e.g. run `openssl rand -hex 24`) |
| `MISTRAL_API_KEY`                            | optional, step 4                                                      |

Vercel sends `CRON_SECRET` automatically to the nightly job (`/api/cron/nightly`, 03:00 IST, in `vercel.json`). Without it the nightly job stays disabled — it can never be triggered publicly.
Redeploy after adding variables (**Deployments → … → Redeploy**).

**Check (after deploy):** Vercel → **Settings → Cron Jobs** lists `/api/cron/nightly`; next morning its log shows `nightly job finished`.

## 6. GitHub — AI quality gate

1. GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret**. Add the same values as `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `RESEND_API_KEY`, `OWNER_EMAIL` (and `MISTRAL_API_KEY` if you have it).
2. **Actions → AI quality gate → Run workflow** once to check it passes. The JSON report is attached as an artifact.
3. To block merges that lower quality: **Settings → Branches → Add rule** for `main` → **Require status checks to pass** → select **AI quality gate** (and **Lint, typecheck, build, unit tests**).

The gate runs only on PRs that touch agent code (all critical cases + a few more), weekly (Mondays 03:30 IST, all cases), and on demand. On Groq's free tier it measures the **main model**: short per-minute rate limits are waited out (`MODEL_RATE_LIMIT_WAIT_MS`), and a case a fallback model had to answer counts as inconclusive (`EVAL_REQUIRE_PRIMARY`) — when the daily quota is used up the gate says "re-run later" instead of grading the fallback. A full run takes ~25 min and about 2/3 of Groq's free daily tokens, which the live chat also uses; the gate also checks its own AI judge first (`judge-calibration.eval.ts`). The live chat keeps failing over at once (no waiting) — on busy minutes customers may get a fallback model's answer; Groq's paid Dev tier removes that.

## 7. Turning features on/off

| Setting                                         | Default     | Meaning                                                                          |
| ----------------------------------------------- | ----------- | -------------------------------------------------------------------------------- |
| `AGENT_MODE`                                    | `single`    | `multi` = router + specialists; `ab` = each chat gets one at random (experiment) |
| `SEMANTIC_CACHE_ENABLED`                        | `true`      | reuse answers to repeat first questions                                          |
| `PRICES_ON_REQUEST`                             | `false`     | `true` while prices are being updated: no prices on the site or in the chat      |
| `PRODUCT_PHOTO_MODEL`                           | Groq Qwen   | reads product photos in the admin; empty = off                                   |
| `MCP_RATE_LIMIT_PER_MIN`                        | `60`        | public MCP server (`/api/mcp`): requests a minute per IP                         |
| `MODEL_ATTEMPT_TIMEOUT_MS`                      | `8000`      | skip a model that hasn't started answering in time                               |
| `LANGFUSE_BACKGROUND_SAMPLE_RATE`               | `0.25`      | share of background AI calls traced (chat turns: always)                         |
| `NIGHTLY_INTENT_BATCH` / `NIGHTLY_JUDGE_SAMPLE` | `40` / `15` | nightly budgets                                                                  |
| `GOOGLE_REVIEW_URL`                             | not set     | the shop's Google review link; adds a review button to finished repairs          |

## 8. Running the experiment

```bash
pnpm experiment:agents
```

Writes `docs/05-planning/experiments/single-vs-multi-<date>.md`. Use `EVAL_SAMPLE=10` for a smaller run when free quotas are tight.
