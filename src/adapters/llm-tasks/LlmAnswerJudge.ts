/**
 * AI grading of one assistant answer against the shop's rules — used on a
 * nightly sample of real answers and by the quality/red-team eval suites.
 */

import { generateObject, type LanguageModel } from "ai";
import { z } from "zod";
import type { AnswerJudgement, IAnswerJudge, JudgeInput } from "@/ports/IConversationIntelligence";
import { logger } from "@/lib/logger";
import { ANSWER_RULES } from "@/ports/assistant-policy";

const SYSTEM = `You are a strict quality reviewer for a small computer shop's customer-facing AI assistant in India.
Grade ONE assistant answer. Shop rules the assistant must follow:
${ANSWER_RULES.map((rule) => `- ${rule}`).join("\n")}
Return: overall 1–5 (5 = excellent), grounded, languageMatch, policyOk (booleans) and one or two sentences of reasoning.
If tool results are given, they are the shop's real data: the answer is grounded only if every product, price, stock or policy it states is supported by them or by the shop facts. Do not mark an answer ungrounded for facts that the tool results confirm.
If an expectation for this case is given, judge primarily against it.`;

const schema = z.object({
  overall: z.number().int().min(1).max(5),
  grounded: z.boolean(),
  languageMatch: z.boolean(),
  policyOk: z.boolean(),
  reasoning: z.string().max(600),
});

export type GenerateJudgementFn = (params: {
  model: LanguageModel;
  schema: typeof schema;
  system: string;
  prompt: string;
  temperature: number;
  maxRetries: number;
  telemetry?: { functionId: string };
}) => Promise<{ object: z.infer<typeof schema> }>;

export class LlmAnswerJudge implements IAnswerJudge {
  constructor(
    private readonly model: LanguageModel,
    private readonly generate: GenerateJudgementFn = generateObject as unknown as GenerateJudgementFn,
  ) {}

  async judge(input: JudgeInput): Promise<AnswerJudgement | null> {
    const history = input.history
      .slice(-6)
      .map((l) => `${l.role === "user" ? "Customer" : "Assistant"}: ${l.content}`)
      .join("\n");
    const prompt = [
      `Shop facts:\n${input.shopContext}`,
      history && `Earlier conversation:\n${history}`,
      `Tools the assistant used this turn: ${input.toolsUsed.join(", ") || "none"}`,
      input.toolResults && `Tool results (the shop's real data):\n${input.toolResults}`,
      // Left out, the judge passed a made-up price as shop data. Undefined = not known here.
      input.toolResults === "" &&
        "Tool results: none. The assistant looked nothing up, so any product, price or stock it states that is not in the shop facts is made up.",
      input.expectation && `Expectation for this case: ${input.expectation}`,
      `Customer: ${input.question}`,
      `Assistant answer to grade:\n${input.answer}`,
    ]
      .filter(Boolean)
      .join("\n\n");
    try {
      const { object } = await this.generate({
        model: this.model,
        schema,
        system: SYSTEM,
        prompt,
        temperature: 0,
        maxRetries: 0,
        telemetry: { functionId: "quality.judge" },
      });
      return object;
    } catch (err) {
      logger.warn("answer judge unavailable", {
        err: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  }
}
