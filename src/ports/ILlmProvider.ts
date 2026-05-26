/**
 * Port for talking to Large Language Models (LLMs).
 *
 * An LLM call sends a conversation (system prompt + chat history)
 * along with available tools, and gets back EITHER:
 *  - A text response for the user, OR
 *  - A request to invoke one or more tools first
 *
 * When the LLM returns tool calls, the orchestrator executes them,
 * appends the results to the conversation, and calls complete() again.
 * This loop continues until the LLM returns text.
 *
 * Implementations:
 * - GeminiLlmAdapter (default for production, gemini-2.5-flash)
 * - GroqLlmAdapter (fallback + dev driver, llama-3.3-70b-versatile)
 * - MockLlmAdapter (deterministic responses for unit tests)
 *
 * Used by:
 * - AgentOrchestrator (the heart of the chatbot loop)
 *
 * v1 scope: Atomic responses only (no streaming). Streaming may be
 * added in Phase 7 as a separate completeStream() method.
 */
export interface ILlmProvider {
  /**
   * Send a chat request to the LLM and get a response.
   *
   * The response is either:
   * - Text (when the LLM has all the info it needs to answer), or
   * - Tool calls (when the LLM wants the orchestrator to execute something first)
   *
   * Not both: a response is either text-only or tool-calls-only.
   *
   * @param request - The chat conversation + available tools
   * @returns The LLM's response (text or tool calls + usage stats)
   * @throws LlmRateLimitError if the provider rate-limits us
   * @throws LlmContextLengthError if the conversation exceeds the model's context window
   * @throws LlmSafetyError if the provider's safety filter blocks the response
   * @throws ExternalServiceError for transient provider failures (5xx, network)
   */
  complete(request: CompletionRequest): Promise<CompletionResponse>;

  /**
   * The model identifier this provider is configured to use.
   * Useful for logging and observability.
   *
   * Example: "gemini-2.5-flash", "llama-3.3-70b-versatile"
   */
  getModelName(): string;
}

/**
 * A request to complete a chat turn.
 */
export interface CompletionRequest {
  /**
   * System prompt — instructions that shape the assistant's behavior.
   * For us: persona ("you are InfoTech Prime's helpful assistant"),
   * guardrails ("never invent product details"), language hints.
   */
  systemPrompt: string;

  /**
   * The conversation history, including the latest user message at the end.
   * Older messages should appear earlier in the array.
   */
  messages: ChatMessage[];

  /**
   * Tools the LLM is allowed to call.
   * If empty/omitted, the LLM will only return text.
   */
  tools?: ToolDefinition[];

  /**
   * Controls how creative the LLM's responses are.
   * 0.0 = deterministic (same input → same output)
   * 1.0 = very creative
   * Default: 0.7 (provider's typical default)
   */
  temperature?: number;

  /**
   * Maximum tokens the LLM is allowed to generate in this response.
   * Hard cap to prevent runaway outputs.
   * Default: 1024
   */
  maxOutputTokens?: number;
}

/**
 * A single message in the conversation history.
 *
 * Uses an OpenAI-style format that adapters translate to their
 * vendor-specific shape internally.
 */
export type ChatMessage =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string }
  | { role: "assistant"; content: null; toolCalls: ToolCall[] }
  | { role: "tool"; toolCallId: string; toolName: string; content: string };
// Note: 'system' messages are passed via CompletionRequest.systemPrompt, not in this array.

/**
 * Description of a tool the LLM can call.
 *
 * The LLM uses the description to decide whether and how to invoke a tool.
 * Be specific in descriptions — "search inventory" is too vague;
 * "Search the product catalog by category, brand, or natural-language query"
 * is good.
 */
export interface ToolDefinition {
  /** Tool name (snake_case is convention) */
  name: string;
  /** Human-readable description (the LLM reads this to decide when to invoke) */
  description: string;
  /**
   * Parameter schema in JSON Schema format.
   * Example: { type: "object", properties: { query: { type: "string" } }, required: ["query"] }
   *
   * Generated automatically from Zod schemas via zod-to-json-schema.
   */
  parameters: JsonSchema;
}

/**
 * JSON Schema object for tool parameter validation.
 * Kept generic to avoid coupling to a specific schema library version.
 */
export type JsonSchema = Record<string, unknown>;

/**
 * The LLM's response to a completion request.
 *
 * Either `text` is non-null with `toolCalls` empty (a final reply),
 * or `text` is null with `toolCalls` non-empty (a request to invoke tools).
 */
export interface CompletionResponse {
  /**
   * The assistant's text reply.
   * Null when the LLM is requesting tool calls instead.
   */
  text: string | null;

  /**
   * Tools the LLM wants the orchestrator to execute.
   * Empty array when the LLM is returning a final text reply.
   */
  toolCalls: ToolCall[];

  /**
   * Token usage statistics for this request.
   * Used for cost monitoring and budget enforcement.
   */
  usage: TokenUsage;

  /**
   * Why the LLM stopped generating.
   * Useful for detecting truncated responses (finishReason: "length").
   */
  finishReason: FinishReason;
}

/**
 * A tool the LLM wants the orchestrator to execute.
 */
export interface ToolCall {
  /** Unique identifier for this tool call (used to correlate result back) */
  id: string;
  /** Name of the tool — must match one of the ToolDefinitions in the request */
  name: string;
  /**
   * Arguments to pass to the tool, parsed from the LLM's response.
   * Should match the tool's JSON Schema, but adapters may not validate;
   * the orchestrator is responsible for re-validating with Zod.
   */
  args: Record<string, unknown>;
}

/**
 * Token usage for a completion request.
 */
export interface TokenUsage {
  /** Tokens in the prompt (system + messages + tool defs) */
  inputTokens: number;
  /** Tokens in the response (text and/or tool calls) */
  outputTokens: number;
  /** Total tokens consumed (input + output) */
  totalTokens: number;
}

/**
 * Why the LLM stopped generating its response.
 *
 * - "stop" = LLM finished naturally (most common)
 * - "tool_calls" = LLM is requesting tool execution
 * - "length" = hit maxOutputTokens (response was truncated)
 * - "content_filter" = safety filter blocked the output
 * - "other" = anything else (vendor-specific)
 */
export type FinishReason = "stop" | "tool_calls" | "length" | "content_filter" | "other";
