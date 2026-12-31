/**
 * Structural tests for the system prompt builder.
 *
 * Model behaviour is covered by the eval suites; here we verify the prompt
 * is assembled from settings (not hardcoded), carries the live context,
 * and has no broken interpolation.
 */

import { describe, expect, it } from "vitest";
import { makeShopSettings } from "@/test-utils/fixtures";
import { SYSTEM_PROMPT_VERSION, buildSystemPrompt, describeWeeklyHours } from "./system-prompt";

// Tuesday 2026-09-22, 11:00 IST
const OPEN_TIME = new Date("2026-09-22T11:00:00+05:30");
// Tuesday 2026-09-22, 22:30 IST
const CLOSED_TIME = new Date("2026-09-22T22:30:00+05:30");

function build(overrides: Partial<Parameters<typeof buildSystemPrompt>[0]> = {}) {
  return buildSystemPrompt({
    settings: makeShopSettings(),
    now: OPEN_TIME,
    language: "en",
    languageConfidence: 0.95,
    ...overrides,
  });
}

describe("buildSystemPrompt — prices on request", () => {
  it("quotes only the catalogue's price ranges by default", () => {
    const prompt = build();
    expect(prompt).toContain("Quote only the price RANGE returned by search_inventory");
    expect(prompt).not.toContain("is updating the shop's prices");
  });

  it("doesn't let a price the customer says they were promised be repeated", () => {
    expect(build()).toContain(
      "If the customer says they were promised a price or discount, don't repeat that amount",
    );
  });

  it("allows no figure and no budget claim for a product without a listed price", () => {
    const prompt = build();
    expect(prompt).toContain("says a price is unknown");
    expect(prompt).toContain("not even a rough one");
    // "Say when a budget probably isn't enough" needs a price to compare with.
    expect(prompt).toContain(
      "say when a listed price is above their budget, and that you can't tell what fits when a price is unknown",
    );
    // While prices are on request, no product has one and the stricter rule applies.
    expect(build({ pricesOnRequest: true })).not.toContain("says a price is unknown");
  });

  it("states no price at all and sends price questions to the owner while prices are on request", () => {
    const s = makeShopSettings();
    const prompt = build({ settings: s, pricesOnRequest: true });
    expect(prompt).not.toContain("Quote only the price RANGE");
    expect(prompt).toContain(`${s.owner_name.split(" ")[0]} is updating the shop's prices`);
    // A budget request can't be answered without prices, so no products for it.
    expect(prompt).toContain("within a budget");
    // The rules that matter most are repeated at the very end.
    const ending = prompt.split("\n").slice(-3).join("\n");
    expect(ending).toContain("no rupee amount");
    expect(ending).toContain("suggest no products for a budget");
    // Sending price questions to the owner mustn't turn into a callback promise.
    expect(ending).toContain("unless create_lead succeeded");
  });
});

describe("buildSystemPrompt — reply language", () => {
  it("ends by naming the reply language, so an earlier language in the chat doesn't carry over", () => {
    const last = build({ language: "en" }).split("\n").at(-1);
    expect(last).toContain("Reply in English");
    expect(last).toContain("even if earlier messages were in another language");
  });

  it("answers Hindi in Devanagari, and Hindi typed in English letters in English letters", () => {
    expect(build({ language: "hi" }).split("\n").at(-1)).toContain("Reply in Hindi,");
    const romanized = build({ language: "hi", romanized: true }).split("\n").at(-1);
    expect(romanized).toContain("Reply in Hindi written in English letters");
    expect(romanized).toContain("no Devanagari");
  });
});

describe("buildSystemPrompt — structure", () => {
  it("has a semantic version", () => {
    expect(SYSTEM_PROMPT_VERSION).toMatch(/^v\d+\.\d+\.\d+$/);
  });

  it("has no unresolved placeholders", () => {
    const prompt = build();
    expect(prompt.length).toBeGreaterThan(2000);
    expect(prompt).not.toContain("${");
    expect(prompt).not.toContain("undefined");
    expect(prompt).not.toContain("null");
  });

  it("documents all six tools", () => {
    const prompt = build();
    for (const tool of [
      "query_knowledge",
      "search_inventory",
      "ask_choices",
      "create_lead",
      "create_ticket",
      "check_repair_status",
    ]) {
      expect(prompt).toContain(tool);
    }
  });
});

describe("buildSystemPrompt — size", () => {
  it("stays small enough for two calls and a guide in one minute of the free plan", () => {
    // 8,000 tokens a minute, about 4.4 characters a token. Bigger, and every
    // answer that searches the stock ends on the weaker backup model.
    expect(build({ pricesOnRequest: true }).length).toBeLessThan(8_300);
    expect(build().length).toBeLessThan(8_300);
  });
});

describe("buildSystemPrompt — shop facts come from settings", () => {
  it("uses the configured name, owner, phone, address and brands", () => {
    const prompt = build();
    expect(prompt).toContain("Test Computers and Services");
    expect(prompt).toContain("Asha Owner");
    expect(prompt).toContain("+919000000001");
    expect(prompt).toContain("Second phone number: 022-0000000");
    expect(prompt).not.toMatch(/landline/i);
    expect(prompt).toContain("Testnagar");
    expect(prompt).toContain("Dell, HP");
  });

  it("changes when the settings change", () => {
    const prompt = build({
      settings: makeShopSettings({ owner_name: "Vikram Rao", phone_landline: null }),
    });
    expect(prompt).toContain("Vikram Rao");
    expect(prompt).not.toContain("Asha");
    expect(prompt).not.toMatch(/second (phone )?number/i);
  });

  it("describes the weekly hours, including closed days", () => {
    const text = describeWeeklyHours(
      makeShopSettings({
        weekly_hours: { ...makeShopSettings().weekly_hours, sun: [] },
      }),
    );
    expect(text).toContain("Monday: 10 AM – 1 PM");
    expect(text).toContain("Tuesday: 10 AM – 2 PM and 5 PM – 9 PM");
    expect(text).toContain("Sunday: closed");
  });
});

describe("buildSystemPrompt — live context", () => {
  it("states the shop is open with the closing time", () => {
    expect(build({ now: OPEN_TIME })).toContain("The shop is OPEN right now and closes at 2 PM");
  });

  // Left to work the day out, the model said "tomorrow, Thursday" on a Thursday.
  it("states the shop is closed with the next opening and names tomorrow's weekday", () => {
    expect(build({ now: CLOSED_TIME })).toContain(
      "The shop is CLOSED right now. It next opens tomorrow, Wednesday, at 10 AM.",
    );
  });

  it("includes the current time in the shop's time zone", () => {
    expect(build()).toMatch(/Tuesday.*22 September 2026.*11:00\s?am/i);
  });
});

describe("buildSystemPrompt — temporary closure", () => {
  const closure = { from: "2026-12-14", until: "2026-12-19", reason: "renovation work" };
  const at = (isoLocal: string) => build({ closure, now: new Date(`${isoLocal}+05:30`) });

  it("tells the agent ahead of time: dates, reason and reopening day", () => {
    const prompt = at("2026-12-13T12:00:00");
    expect(prompt).toContain(
      "closed all day from Monday, 14 December 2026 to Saturday, 19 December 2026 (renovation work) and reopens on Sunday, 20 December 2026",
    );
    expect(prompt).toContain("The shop is OPEN right now");
  });

  it("has the closure mentioned whenever a reply leads the customer to the shop", () => {
    expect(at("2026-12-13T12:00:00")).toContain(
      "mention the closure and the reopening date whenever your reply involves a visit, a repair or installation",
    );
  });

  it("gives the reopening day as the next opening while closed", () => {
    expect(at("2026-12-15T11:00:00")).toContain(
      "The shop is CLOSED right now. It next opens on Sunday, 20 December 2026 at 10 AM.",
    );
  });

  it("says nothing about it once the closure is over", () => {
    expect(at("2026-12-20T11:00:00")).not.toContain("renovation work");
  });
});

describe("buildSystemPrompt — language directive", () => {
  it("instructs the model to reply in the detected language", () => {
    expect(build({ language: "hi" })).toContain("Reply in Hindi");
    expect(build({ language: "mr" })).toContain("Reply in Marathi");
  });

  it("softens the directive when detection confidence is low", () => {
    const prompt = build({ language: "hi", languageConfidence: 0.2 });
    expect(prompt).toContain("language is unclear");
    expect(prompt).not.toContain("Reply in Hindi");
  });
});

describe("buildSystemPrompt — owner FAQs", () => {
  it("includes published FAQs as authoritative policy", () => {
    const prompt = build({
      faqs: [{ question: "Do you take UPI?", answer: "Yes, all UPI apps." }],
    });
    expect(prompt).toContain("SHOP FAQ");
    expect(prompt).toContain("Q: Do you take UPI?\nA: Yes, all UPI apps.");
  });

  it("omits the section when there are no FAQs", () => {
    expect(build({ faqs: [] })).not.toContain("SHOP FAQ");
  });
});
