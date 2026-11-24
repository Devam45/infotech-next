# Knowledge Base

This folder holds the markdown content the chat agent retrieves from when
answering customer questions. The ingestion script (`scripts/ingest-knowledge.ts`,
task INF-069) reads these files, chunks them, embeds each chunk via Gemini,
and writes the embeddings to the `knowledge_chunks` table in Supabase.

## Folder structure

```
knowledge-base/
├── README.md              ← this file
├── en/                    ← English content (live, ingested)
│   ├── buying-guide-*.md
│   ├── specs-*.md
│   ├── common-*-problems.md
│   ├── backup-strategies.md
│   ├── antivirus-and-security-basics.md
│   └── when-to-buy-local-vs-online.md
└── hi/                    ← Hindi content (planned; INF-068)
```

**The ingestion script reads only `en/` and `hi/` folders.** Any folder name
beginning with `_` (e.g. `_drafts/`, `_archive/`) is intentionally excluded —
useful if you want to keep work-in-progress docs without them going live.

## Frontmatter convention

Every markdown file must start with YAML frontmatter:

```yaml
---
title: Buying a Laptop for Students
category: buying-guide
language: en
---
```

**Required fields:**

- `title` — human-readable title of the doc (also surfaced in citations)
- `category` — one of: `buying-guide`, `specs-explainer`, `repair-info`, `policy`, `shop-info`
- `language` — must match the folder (`en` for `en/`, `hi` for `hi/`)

The ingestion script will refuse to ingest files missing any of these fields.

## What belongs here, and what doesn't

**Belongs here (evergreen, ingestible):**

- Buying guides (laptops, desktops, printers, monitors, peripherals)
- Spec explainers (RAM, storage, CPU, GPU)
- Common-problem identification (laptop, desktop, printer)
- General computing knowledge (security, backups, online vs in-person)
- Vendor-neutral advice that doesn't depend on shop-specific policies

**Does NOT belong here:**

- Shop-specific policies (warranty terms, payment methods, repair turnaround
  times, service area boundaries, prices). These should never be authored from
  guesses — only from the owner's direct confirmation. The chat agent's system
  prompt is configured to deflect policy questions to direct contact
  (WhatsApp / phone / shop visit) rather than answer from a doc.

- Time-sensitive content (specific stock levels, current deals, today's prices).
  These belong in the inventory database, not the KB.

- Personally identifiable customer information.

## Adding a new doc

1. Create a new `.md` file in the appropriate `en/` or `hi/` folder.
2. Add the frontmatter block (title, category, language).
3. Write the content in plain markdown — headings, paragraphs, lists.
4. Run the ingestion script: `pnpm tsx scripts/ingest-knowledge.ts`.
5. The script is **idempotent** — running it twice on the same content is safe;
   it detects unchanged docs and skips re-embedding.

## Editing an existing doc

Just edit the markdown file and re-run the ingestion script. The script
detects content changes (via hash comparison) and re-chunks + re-embeds only
the affected document.

## Style conventions

- **Voice:** warm, practical, conversational. Like a knowledgeable family
  friend explaining something — not a corporate manual.
- **Indian English friendly:** ₹ symbol for prices, "lakh" and "crore" where
  natural, references to local context (UPI, Indian power conditions, Indian
  brand availability) where relevant.
- **Vendor-neutral:** when comparing brands or products, give honest tradeoffs
  rather than endorsing one option.
- **No exact prices for our shop's products.** General price brackets
  ("₹40,000-55,000 sweet spot") are fine; specific claims like "our shop
  sells this for ₹X" are not.
- **Wrap every price in `<!-- price -->` … `<!-- /price -->`.** While
  `PRICES_ON_REQUEST` is on, the chat leaves these passages out; otherwise it
  reads them without the markers. Wrap the amount and the words that only make
  sense with it, so the sentence still reads without them, and keep each passage
  short (well under a paragraph).
- **End each doc with a soft invitation** to drop by the shop or message —
  the bot uses these docs to ground its answers, and a natural shop-funnel at
  the end of each topic helps convert genuine interest.

## Content as of writing

16 evergreen English docs covering:

| File                               | Category        | Topic                        |
| ---------------------------------- | --------------- | ---------------------------- |
| `buying-guide-laptop-student.md`   | buying-guide    | Laptops for students         |
| `buying-guide-laptop-gaming.md`    | buying-guide    | Gaming laptops               |
| `buying-guide-laptop-creative.md`  | buying-guide    | Laptops for design/video     |
| `buying-guide-desktop-office.md`   | buying-guide    | Desktops for office/billing  |
| `buying-guide-printer-home.md`     | buying-guide    | Home printers                |
| `buying-guide-monitor.md`          | buying-guide    | Monitors                     |
| `buying-guide-peripherals.md`      | buying-guide    | Keyboards, mice, accessories |
| `specs-ram-explained.md`           | specs-explainer | What RAM does                |
| `specs-storage-ssd-hdd.md`         | specs-explainer | SSD vs HDD vs NVMe           |
| `specs-cpu-gpu.md`                 | specs-explainer | CPU and GPU basics           |
| `common-laptop-problems.md`        | repair-info     | Laptop problem symptoms      |
| `common-desktop-problems.md`       | repair-info     | Desktop problem symptoms     |
| `common-printer-problems.md`       | repair-info     | Printer problem symptoms     |
| `backup-strategies.md`             | specs-explainer | Backup approaches            |
| `antivirus-and-security-basics.md` | specs-explainer | Practical security           |
| `when-to-buy-local-vs-online.md`   | buying-guide    | Local vs e-commerce          |

Hindi versions (INF-068) are planned but not yet authored.
