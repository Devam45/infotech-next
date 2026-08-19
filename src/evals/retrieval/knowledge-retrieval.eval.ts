/**
 * Knowledge Retrieval Quality Eval — INF-070
 *
 * Verifies that the knowledge base returns RELEVANT chunks for 26 sample
 * queries. This is a real integration test: it embeds the query via Gemini,
 * searches the live Supabase vector DB, and checks that at least one of the
 * top-5 results comes from the expected document.
 *
 * Acceptance criterion (tracker INF-070): 16/20 sample queries return relevant
 * chunks. We exceed this: 26 queries, threshold is ≥ 22/26 (85%).
 *
 * Why this matters:
 *   The agent is only as good as its retrieval. A query that should return
 *   "Buying a Laptop for Students" but instead surfaces "Common Printer
 *   Problems" produces a wrong or confusing answer even if the LLM logic
 *   is perfect. This eval catches retrieval drift when KB content changes.
 *
 * Run with: pnpm eval:retrieval
 * Requires: GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL
 */

import { describe, it, expect, afterAll } from "vitest";
import { container } from "@/infrastructure/container";
import type { VectorMatch } from "@/ports/IVectorStore";

// ============================================================================
// TEST CASES
// Each query maps to the document title(s) we expect in the top-5 results.
// A query PASSES if at least one expected title appears in top-5 chunks.
// ============================================================================

interface RetrievalCase {
  /** Human-readable description of what this query tests */
  description: string;
  /** The raw query text as a customer would type it */
  query: string;
  /** Document title(s) that MUST appear in top-5 results */
  expectedTitles: string[];
  /** Optional: language filter to apply */
  language?: "en" | "hi" | "mr";
}

const RETRIEVAL_CASES: RetrievalCase[] = [
  // ── Buying guides ───────────────────────────────────────────────────────────
  {
    description: "Student laptop query → student buying guide",
    query: "what laptop should I buy for college",
    expectedTitles: ["Buying a Laptop for Students"],
  },
  {
    description: "Gaming laptop query → gaming buying guide",
    query: "best gaming laptop under 80000 rupees",
    expectedTitles: ["Buying a Gaming Laptop"],
  },
  {
    description: "Business laptop query → business buying guide",
    query: "laptop for office work and Excel spreadsheets",
    expectedTitles: ["Buying a Laptop for Business and Office Work"],
  },
  {
    description: "Creative work query → creative laptop guide",
    query: "laptop for video editing and photo editing",
    expectedTitles: ["Buying a Laptop for Video Editing and Creative Work"],
  },
  {
    description: "Desktop office query → desktop buying guide",
    query: "desktop computer for small office and billing",
    expectedTitles: ["Buying a Desktop PC for Office and Billing Software"],
  },
  {
    description: "Monitor buying query → monitor guide",
    query: "which monitor should I buy for home use",
    expectedTitles: ["Buying a Monitor"],
  },
  {
    description: "Printer query → printer buying guide",
    query: "good printer for home that doesn't cost too much",
    expectedTitles: ["Buying a Printer for Home or Small Business"],
  },
  {
    description: "Peripheral accessories query → accessories guide",
    query: "wireless keyboard and mouse for my computer",
    expectedTitles: ["Buying Keyboards, Mice, and Computer Accessories"],
  },

  // ── Spec explanations ──────────────────────────────────────────────────────
  {
    description: "RAM explanation query → RAM doc",
    query: "what does RAM do and how much do I need",
    expectedTitles: ["RAM Explained — What It Does and How Much You Need"],
  },
  {
    description: "SSD vs HDD query → storage doc",
    query: "difference between SSD and hard drive",
    expectedTitles: ["Storage Explained — SSD vs HDD vs NVMe"],
  },
  {
    description: "CPU vs GPU query → CPU/GPU doc",
    query: "what is the difference between processor and graphics card",
    expectedTitles: ["CPU and GPU Basics — What They Do and How to Choose"],
  },

  // ── Common problems ─────────────────────────────────────────────────────────
  {
    description: "Laptop problem query → common laptop problems",
    query: "my laptop is running slow and overheating",
    expectedTitles: ["Common Laptop Problems and What They Usually Mean"],
  },
  {
    description: "Desktop problem query → common desktop problems",
    query: "desktop computer won't turn on what should I do",
    expectedTitles: ["Common Desktop PC Problems and What They Usually Mean"],
  },
  {
    description: "Printer problem query → common printer problems",
    query: "printer shows offline even though it is connected",
    expectedTitles: ["Common Printer Problems and What They Usually Mean"],
  },

  // ── Security and maintenance ────────────────────────────────────────────────
  {
    description: "Antivirus query → antivirus doc",
    query: "do I need antivirus software for my computer",
    expectedTitles: ["Antivirus and PC Security — What You Actually Need"],
  },
  {
    description: "Backup query → backup strategies doc",
    query: "how should I back up my photos and important files",
    expectedTitles: ["Backup Strategies for Home and Small Business"],
  },
  {
    description: "WiFi problem query → network doc",
    query: "my wifi is slow and keeps disconnecting",
    expectedTitles: ["Home Networks and WiFi — A Plain-Language Guide"],
  },

  // ── Buying decisions ────────────────────────────────────────────────────────
  {
    description: "Online vs local query → local vs online doc",
    query: "should I buy laptop from Amazon or local shop",
    expectedTitles: ["When to Buy Computers in Person vs Online"],
  },
  {
    description: "Repair vs replace query → repair vs replace doc",
    query: "my old laptop is breaking down should I fix it or buy new one",
    expectedTitles: ["Repair vs Replace — How to Decide"],
  },
  {
    description: "Warranty query → warranties doc",
    query: "how does laptop warranty work in India",
    expectedTitles: [
      "Understanding Computer Warranties and Service in India",
      "Warranty and After-Sales Support at Infotech Systems",
    ],
  },

  // ── Shop-specific queries ───────────────────────────────────────────────────
  {
    description: "Shop hours query → contact and hours doc",
    query: "what time does Infotech Systems open",
    expectedTitles: ["Contact, Hours, and Location — Infotech Systems"],
  },
  {
    description: "Shop services query → services doc",
    query: "do you repair laptops and screens at your shop",
    expectedTitles: [
      "Services and Repairs at Infotech Systems",
      "How Repairs Work at Infotech Systems",
    ],
  },
  {
    description: "Shop brands query → brands doc",
    query: "which laptop brands do you sell Dell HP Lenovo",
    expectedTitles: ["Brands and Products at Infotech Systems"],
  },
  {
    description: "Repair process query → repair process doc",
    query: "how long does a screen replacement take at your shop",
    expectedTitles: ["How Repairs Work at Infotech Systems"],
  },
  {
    description: "Payment query → payment and pricing doc",
    query: "do you accept UPI and give GST invoice",
    expectedTitles: ["Payment, Pricing, and GST at Infotech Systems"],
  },
  {
    description: "After-sales warranty query → warranty and support doc",
    query: "what happens if something breaks after I buy from you",
    expectedTitles: ["Warranty and After-Sales Support at Infotech Systems"],
  },
];

// ============================================================================
// HELPERS
// ============================================================================

/** Extract top-N document titles from vector search results. */
function extractTitles(matches: VectorMatch[]): string[] {
  return matches.map((m) => (m.metadata.doc_title as string | undefined) ?? "").filter(Boolean);
}

/** Check if any expected title appears in the retrieved titles. */
function titleMatches(retrieved: string[], expected: string[]): boolean {
  return expected.some((exp) =>
    retrieved.some(
      (ret) =>
        ret.toLowerCase().includes(exp.toLowerCase()) ||
        exp.toLowerCase().includes(ret.toLowerCase()),
    ),
  );
}

// ============================================================================
// EVAL SUITE
// ============================================================================

describe("Knowledge Retrieval Quality Eval (INF-070)", () => {
  let passCount = 0;
  let failCount = 0;
  const failures: string[] = [];

  /**
   * Run all 26 queries and collect results.
   * The aggregate assertion at the end enforces the ≥ 85% threshold.
   */
  for (const tc of RETRIEVAL_CASES) {
    it(
      tc.description,
      async () => {
        // Embed the query
        const queryVector = await container.embeddingProvider.embed(tc.query);

        // Search the knowledge_chunks collection
        const results = await container.vectorStore.search("knowledge_chunks", queryVector, {
          limit: 5,
          threshold: 0.3, // lenient threshold for eval — we're checking relevance not precision
          filter: { language: tc.language ?? "en" },
        });

        const retrievedTitles = extractTitles(results);
        const passed = titleMatches(retrievedTitles, tc.expectedTitles);

        if (passed) {
          passCount++;
        } else {
          failCount++;
          failures.push(
            `FAIL: "${tc.query}"\n` +
              `  Expected one of: ${tc.expectedTitles.join(", ")}\n` +
              `  Got: ${retrievedTitles.join(", ") || "(no results)"}`,
          );
        }

        // Log result for visibility
        console.log(
          `${passed ? "✓" : "✗"} ${tc.description}\n` +
            `  Top titles: ${retrievedTitles.slice(0, 3).join(" | ")}`,
        );

        // Individual test: we expect results to come back (not empty)
        expect(results.length).toBeGreaterThan(0);

        // Soft individual assertion — we log failures and assess at aggregate level
        if (!passed) {
          console.warn(
            `  ⚠ Expected title not in top-5. Expected: ${tc.expectedTitles.join(", ")}`,
          );
        }
      },
      30000,
    );
  }

  // Aggregate assertion — runs after all individual tests
  afterAll(() => {
    const total = RETRIEVAL_CASES.length;
    const passRate = (passCount / total) * 100;
    const threshold = 85; // 85% pass rate required (22/26)

    console.log("\n=== Retrieval Eval Summary ===");
    console.log(`Total queries: ${total}`);
    console.log(`Passed: ${passCount} (${passRate.toFixed(1)}%)`);
    console.log(`Failed: ${failCount}`);
    console.log(`Threshold: ≥ ${threshold}%`);

    if (failures.length > 0) {
      console.log("\nFailures:");
      failures.forEach((f) => console.log(f));
    }

    if (passRate >= threshold) {
      console.log(`\n✓ RETRIEVAL EVAL PASSED (${passRate.toFixed(1)}% ≥ ${threshold}%)`);
    } else {
      console.log(`\n✗ RETRIEVAL EVAL FAILED (${passRate.toFixed(1)}% < ${threshold}%)`);
    }

    // Final aggregate assertion that gates CI
    expect(passCount).toBeGreaterThanOrEqual(Math.ceil(total * (threshold / 100)));
  });
});
