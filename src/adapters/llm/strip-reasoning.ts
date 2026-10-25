/**
 * Open reasoning models (Qwen 3 on Groq) can write their chain of thought
 * inline as <think>…</think> before the answer. Wrapping every model with
 * the SDK's reasoning extractor moves that text into reasoning parts, so it
 * never reaches a customer, the semantic cache, or a classifier's parser.
 * Models that emit no such tags pass through unchanged.
 */

import { extractReasoningMiddleware, wrapLanguageModel } from "ai";
import type { ChatModel } from "./fallback/model-fallback";

export function withoutThinkTags(model: ChatModel): ChatModel {
  return wrapLanguageModel({
    model,
    middleware: extractReasoningMiddleware({ tagName: "think" }),
  }) as ChatModel;
}
