import { toolParameterSchemas } from "./tool-schemas";

/** The questions ask_choices puts on the page, as one line each: "Which use? (College / Gaming)". */
export function choicesText(input: unknown): string {
  const asked = toolParameterSchemas.ask_choices.safeParse(input);
  if (!asked.success) return "";
  return asked.data.questions.map((q) => `${q.question} (${q.options.join(" / ")})`).join("\n");
}

/** Everything a message says: its text, and the questions it asks to tap. */
export function messageText(
  parts: ReadonlyArray<{ type: string; text?: string; input?: unknown }> = [],
): string {
  return parts
    .map((p) =>
      p.type === "text"
        ? (p.text ?? "").trim()
        : p.type === "tool-ask_choices"
          ? choicesText(p.input)
          : "",
    )
    .filter(Boolean)
    .join("\n\n");
}

/** What the customer reads: the text, or the questions shown to tap. */
export function replyText(
  text: string,
  steps: ReadonlyArray<{ toolCalls: ReadonlyArray<{ toolName: string; input: unknown }> }>,
): string {
  const asked = steps
    .flatMap((s) => s.toolCalls)
    .filter((c) => c.toolName === "ask_choices")
    .map((c) => choicesText(c.input));
  return [text, ...asked].filter(Boolean).join("\n\n");
}
