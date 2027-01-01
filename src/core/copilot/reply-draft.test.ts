import { describe, expect, it, vi } from "vitest";
import type { IAnswerJudge, IReplyWriter } from "@/ports/IConversationIntelligence";
import { makeConversation, makeLead, makeTicket } from "@/test-utils/fixtures";
import { draftReply } from "./reply-draft";

const grounded = (is: boolean, reasoning = "") => ({
  overall: 5,
  grounded: is,
  languageMatch: true,
  policyOk: true,
  reasoning,
});

function setup(texts: (string | null)[], verdicts: ReturnType<typeof grounded>[] | null) {
  const writer = { write: vi.fn(async () => texts.shift() ?? null) } satisfies IReplyWriter;
  const judge = { judge: vi.fn(async () => verdicts?.shift() ?? null) } satisfies IAnswerJudge;
  return { writer, judge, shopContext: "Open 10 to 8." };
}

describe("draftReply", () => {
  it("writes from the request and the customer's own words, without phone numbers or emails", async () => {
    const deps = setup(["Hi Ravi, please bring the printer in."], [grounded(true)]);
    const ticket = makeTicket({ problem_description: "Jams. Call 9876543210 or a@b.com" });
    const draft = await draftReply(deps, ticket, makeConversation());
    expect(draft).toEqual({
      ready: true,
      customer_name: ticket.customer_name,
      phone: ticket.customer_phone,
      message: "Hi Ravi, please bring the printer in.",
      checked: true,
    });
    const asked = JSON.stringify(deps.writer.write.mock.calls[0]);
    expect(asked).toContain("Jams");
    expect(asked).toContain("Need a laptop for college");
    expect(asked).not.toMatch(/9876543210|a@b\.com/);
  });

  it("has one invented promise written again, with the reason", async () => {
    const deps = setup(
      ["Free pickup today!", "Please bring it in."],
      [grounded(false, "Nobody confirmed a free pickup."), grounded(true)],
    );
    const draft = await draftReply(deps, makeLead(), null);
    expect(draft).toMatchObject({ message: "Please bring it in.", checked: true });
    expect(deps.writer.write).toHaveBeenLastCalledWith(
      expect.objectContaining({ unsupported: "Nobody confirmed a free pickup." }),
    );
  });

  it("warns the owner when a message could not be confirmed", async () => {
    const stubborn = setup(["A", "B"], [grounded(false, "x"), grounded(false, "y")]);
    expect(await draftReply(stubborn, makeLead(), null)).toMatchObject({
      message: "B",
      checked: false,
    });
    expect(await draftReply(setup(["A"], null), makeLead(), null)).toMatchObject({
      message: "A",
      checked: false,
    });
  });

  it("says so when no message could be written", async () => {
    expect(await draftReply(setup([null], null), makeLead(), null)).toEqual({ ready: false });
  });
});
