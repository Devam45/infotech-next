/**
 * Unit tests for the markdown parser.
 *
 * Pure-function tests — no fs, no mocks. Input is a string, output is
 * { frontmatter, body } or a thrown error.
 *
 * Coverage strategy:
 *  - Happy path with all required fields
 *  - Each required field individually missing
 *  - Each required field individually invalid
 *  - Line-ending normalization
 *  - Whitespace trimming
 *  - Default value behaviour
 *  - Edge cases (body containing ---, empty body, extra fields)
 */

import { describe, it, expect } from "vitest";
import { parseMarkdown } from "./markdown-parser";

// ---------------------------------------------------------------------------
// Happy path
// ---------------------------------------------------------------------------

describe("parseMarkdown — happy path", () => {
  it("parses a well-formed doc with all required fields", () => {
    const raw = `---
title: Buying a Laptop for Students
category: buying-guide
language: en
---

# Buying a Laptop for Students

A laptop lives with a student for years.`;
    const { frontmatter, body } = parseMarkdown(raw, "en/test.md");

    expect(frontmatter.title).toBe("Buying a Laptop for Students");
    expect(frontmatter.category).toBe("buying-guide");
    expect(frontmatter.language).toBe("en");
    expect(body).toContain("A laptop lives with a student");
    expect(body.startsWith("# Buying a Laptop")).toBe(true);
  });

  it("returns only the body, stripped of the frontmatter block", () => {
    const raw = `---
title: T
category: C
language: en
---
Body content here.`;
    const { body } = parseMarkdown(raw, "test.md");
    expect(body).toBe("Body content here.");
    expect(body).not.toContain("---");
    expect(body).not.toContain("title:");
  });
});

// ---------------------------------------------------------------------------
// Missing frontmatter
// ---------------------------------------------------------------------------

describe("parseMarkdown — missing frontmatter", () => {
  it("throws when the document has no frontmatter block at all", () => {
    const raw = `# Just a heading

Some body text without frontmatter.`;
    expect(() => parseMarkdown(raw, "en/bad.md")).toThrow(/Missing YAML frontmatter/);
  });

  it("includes the source path in the error message", () => {
    const raw = `body only`;
    expect(() => parseMarkdown(raw, "en/specific-file.md")).toThrow(/en\/specific-file\.md/);
  });
});

// ---------------------------------------------------------------------------
// Invalid frontmatter — required fields
// ---------------------------------------------------------------------------

describe("parseMarkdown — invalid frontmatter", () => {
  it("throws when title is missing", () => {
    const raw = `---
category: buying-guide
language: en
---
Body.`;
    expect(() => parseMarkdown(raw, "test.md")).toThrow(/title/);
  });

  it("throws when title is empty", () => {
    const raw = `---
title: ""
category: buying-guide
language: en
---
Body.`;
    expect(() => parseMarkdown(raw, "test.md")).toThrow(/title/);
  });

  it("throws when category is missing", () => {
    const raw = `---
title: T
language: en
---
Body.`;
    expect(() => parseMarkdown(raw, "test.md")).toThrow(/category/);
  });

  it("throws when language is not one of en/hi/mr", () => {
    const raw = `---
title: T
category: C
language: english
---
Body.`;
    expect(() => parseMarkdown(raw, "test.md")).toThrow(/language/);
  });

  it("error message formats Zod issues with bullets", () => {
    const raw = `---
title: ""
language: english
---
Body.`;
    try {
      parseMarkdown(raw, "broken.md");
      expect.fail("should have thrown");
    } catch (e) {
      const msg = (e as Error).message;
      // Two errors: empty title, invalid language
      expect(msg).toMatch(/title/);
      expect(msg).toMatch(/language/);
      // Bulleted list format
      expect(msg).toMatch(/- /);
    }
  });
});

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

describe("parseMarkdown — defaults", () => {
  it("defaults language to 'en' when not specified", () => {
    const raw = `---
title: T
category: C
---
Body.`;
    const { frontmatter } = parseMarkdown(raw, "test.md");
    expect(frontmatter.language).toBe("en");
  });
});

// ---------------------------------------------------------------------------
// Line ending normalization
// ---------------------------------------------------------------------------

describe("parseMarkdown — line ending normalization", () => {
  it("converts CRLF line endings in the body to LF", () => {
    const raw =
      "---\r\ntitle: T\r\ncategory: C\r\nlanguage: en\r\n---\r\n\r\nFirst line.\r\nSecond line.\r\nThird line.";
    const { body } = parseMarkdown(raw, "test.md");
    expect(body).not.toContain("\r\n");
    expect(body).not.toContain("\r");
    expect(body).toBe("First line.\nSecond line.\nThird line.");
  });

  it("preserves LF line endings as-is", () => {
    const raw = `---
title: T
category: C
language: en
---

First.
Second.`;
    const { body } = parseMarkdown(raw, "test.md");
    expect(body).toBe("First.\nSecond.");
  });
});

// ---------------------------------------------------------------------------
// Whitespace handling
// ---------------------------------------------------------------------------

describe("parseMarkdown — whitespace handling", () => {
  it("trims leading and trailing whitespace from the body", () => {
    const raw = `---
title: T
category: C
language: en
---



  Body with surrounding whitespace.

`;
    const { body } = parseMarkdown(raw, "test.md");
    expect(body).toBe("Body with surrounding whitespace.");
  });
});

// ---------------------------------------------------------------------------
// Body edge cases
// ---------------------------------------------------------------------------

describe("parseMarkdown — body edge cases", () => {
  it("preserves --- inside the body (not mistaken for a frontmatter boundary)", () => {
    const raw = `---
title: T
category: C
language: en
---

First section.

---

Second section after a horizontal rule.`;
    const { body } = parseMarkdown(raw, "test.md");
    expect(body).toContain("First section");
    expect(body).toContain("Second section after a horizontal rule");
    expect(body).toContain("---");
  });

  it("handles a doc with frontmatter but no body content", () => {
    const raw = `---
title: T
category: C
language: en
---
`;
    const { frontmatter, body } = parseMarkdown(raw, "test.md");
    expect(frontmatter.title).toBe("T");
    expect(body).toBe("");
  });
});

// ---------------------------------------------------------------------------
// Extra frontmatter fields
// ---------------------------------------------------------------------------

describe("parseMarkdown — extra fields", () => {
  it("accepts optional status field (legacy _pending convention)", () => {
    const raw = `---
title: T
category: C
language: en
status: pending
---
Body.`;
    const { frontmatter } = parseMarkdown(raw, "test.md");
    expect(frontmatter.status).toBe("pending");
  });

  it("does not fail on unknown extra frontmatter fields", () => {
    const raw = `---
title: T
category: C
language: en
author: Devam
tags: [laptop, student]
---
Body.`;
    const { frontmatter } = parseMarkdown(raw, "test.md");
    // Known fields parsed correctly
    expect(frontmatter.title).toBe("T");
    expect(frontmatter.language).toBe("en");
    // Unknown fields silently dropped (Zod default behaviour)
  });
});
