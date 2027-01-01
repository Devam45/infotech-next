/**
 * MultiAgentOrchestrator — router + specialists (experiment, ADR-013).
 *
 *   1. A small, fast model routes the turn to one specialist (LLM
 *      classification with structured output — no keyword rules).
 *   2. The specialist answers with a focused prompt addendum and only the
 *      tools its job needs (sales can't open repair tickets, …).
 *   3. If the conversation belongs elsewhere, the specialist calls
 *      transfer_to_specialist; the next specialist continues the SAME
 *      reply (one handoff per turn), streamed as one message.
 *
 * Shares turn preparation (language, shop context, prompt, tools) with the
 * single agent, so the comparison isolates the architecture itself.
 * Selected with AGENT_MODE=multi, or per session with AGENT_MODE=ab.
 */

import {
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateObject,
  hasToolCall,
  streamText,
  tool,
  type LanguageModel,
  type ModelMessage,
  type ToolSet,
  type UIMessageStreamWriter,
} from "ai";
import { z } from "zod";
import { logger } from "@/lib/logger";
import {
  CHAT_CALL,
  OrchestratorUnavailableError,
  TURN_ENDS,
  withAhead,
  writeAhead,
  type AgentOrchestrator,
  type AgentReply,
  type CollectedReply,
  type AgentTurn,
  type PreparedTurn,
  type ProcessRequest,
} from "../AgentOrchestrator";
import { replyText } from "../reply-text";
import { SYSTEM_PROMPT_VERSION } from "../system-prompt";

export const MULTI_AGENT_VERSION = "multi-v1.2.0";
export const TRANSFER_TOOL = "transfer_to_specialist";

type ToolName = keyof PreparedTurn["tools"];

export const SPECIALISTS = {
  sales: {
    title: "Sales advisor",
    focus:
      "helping customers choose and buy laptops, desktops, printers and accessories from our stock, and capturing a lead so the owner can follow up",
    tools: ["search_inventory", "query_knowledge", "ask_choices", "create_lead"] as ToolName[],
  },
  repair: {
    title: "Repair diagnostician",
    focus:
      "diagnosing laptop, desktop and printer problems, explaining likely causes and typical price ranges, booking a repair ticket, and checking the status of a booked repair",
    tools: ["query_knowledge", "create_ticket", "check_repair_status"] as ToolName[],
  },
  cctv: {
    title: "CCTV planner",
    focus:
      "planning CCTV installations (cameras, recording, site survey), typical price ranges, booking an installation ticket, and checking its status",
    tools: ["query_knowledge", "create_ticket", "check_repair_status"] as ToolName[],
  },
  general: {
    title: "Shop concierge",
    focus:
      "shop hours, location, payments, warranty and general questions, and small talk in scope",
    tools: ["query_knowledge", "search_inventory"] as ToolName[],
  },
} as const;
export type SpecialistId = keyof typeof SPECIALISTS;
const SPECIALIST_IDS = Object.keys(SPECIALISTS) as [SpecialistId, ...SpecialistId[]];

const ROUTER_SYSTEM = `You route customer messages for a computer shop's AI assistant team to the one specialist best suited to answer.
Specialists:
${SPECIALIST_IDS.map((id) => `- ${id}: ${SPECIALISTS[id].focus}`).join("\n")}
Use the whole conversation for context, but route by what the customer needs NOW. Messages may be in English, Hindi, Marathi or a mix.`;

const RouteSchema = z.object({
  specialist: z.enum(SPECIALIST_IDS),
  reason: z.string().max(200),
});

export interface MultiAgentDeps {
  base: AgentOrchestrator;
  model: LanguageModel;
  routerModel: LanguageModel;
  maxHandoffs?: number;
  streamText?: typeof streamText;
  generateObject?: typeof generateObject;
}

function specialistSystem(base: string, id: SpecialistId): string {
  const me = SPECIALISTS[id];
  const others = SPECIALIST_IDS.filter((o) => o !== id)
    .map((o) => `${o} (${SPECIALISTS[o].focus})`)
    .join("; ");
  return `${base}

## Your role in the team
You are the ${me.title}. Your focus: ${me.focus}.
Other specialists: ${others}.
If the customer's current need belongs to another specialist, call ${TRANSFER_TOOL} with that specialist instead of answering it yourself. Do not mention the transfer to the customer.`;
}

function transcriptTail(messages: ModelMessage[], max = 6): string {
  return messages
    .slice(-max)
    .map((m) => {
      const text =
        typeof m.content === "string"
          ? m.content
          : m.content
              .map((p) => ("text" in p && typeof p.text === "string" ? p.text : ""))
              .join(" ");
      return `${m.role}: ${text}`.trim();
    })
    .filter((line) => !line.endsWith(":"))
    .join("\n")
    .slice(-3000);
}

export class MultiAgentOrchestrator {
  private readonly stream: typeof streamText;
  private readonly classify: typeof generateObject;

  constructor(private readonly deps: MultiAgentDeps) {
    this.stream = deps.streamText ?? streamText;
    this.classify = deps.generateObject ?? generateObject;
  }

  /** Pick the specialist for this turn; "general" when routing is unavailable. */
  async route(prepared: PreparedTurn): Promise<SpecialistId> {
    try {
      const { object } = await this.classify({
        model: this.deps.routerModel,
        schema: RouteSchema,
        system: ROUTER_SYSTEM,
        prompt: transcriptTail(prepared.modelMessages),
        temperature: 0,
        maxRetries: 0,
        telemetry: { functionId: "agent.route" },
      });
      return object.specialist;
    } catch (err) {
      logger.warn("agent router unavailable; using general specialist", {
        err: err instanceof Error ? err.message : String(err),
      });
      return "general";
    }
  }

  async process(request: ProcessRequest): Promise<AgentTurn> {
    const prepared = await this.deps.base.prepare(request);
    const first = await this.route(prepared);
    const path: SpecialistId[] = [first];

    const runSpecialists = async (
      emit: (result: ReturnType<typeof streamText>) => void,
    ): Promise<CollectedReply> => {
      let messages = prepared.modelMessages;
      let current: SpecialistId = first;
      const texts: string[] = [];
      const tools: string[] = [];
      const toolResults: CollectedReply["toolResults"] = [];
      const maxHandoffs = this.deps.maxHandoffs ?? 1;

      for (let hop = 0; hop <= maxHandoffs; hop++) {
        const canTransfer = hop < maxHandoffs;
        const specialistTools: ToolSet = Object.fromEntries(
          SPECIALISTS[current].tools
            .filter((name) => prepared.allowedTools.includes(name))
            .map((name) => [name, prepared.tools[name]]),
        );
        if (canTransfer) {
          specialistTools[TRANSFER_TOOL] = tool({
            description:
              "Hand the conversation to the specialist who handles the customer's current need.",
            inputSchema: z.object({
              specialist: z.enum(SPECIALIST_IDS),
              reason: z.string().max(200),
            }),
            execute: async ({ specialist }) => ({ transferred: true, specialist }),
          });
        }

        const result = this.stream({
          model: this.deps.model,
          system: specialistSystem(prepared.system, current),
          messages,
          tools: specialistTools,
          stopWhen: canTransfer ? [...TURN_ENDS, hasToolCall(TRANSFER_TOOL)] : TURN_ENDS,
          ...CHAT_CALL,
          maxRetries: 0,
          abortSignal: request.abortSignal,
          telemetry: { functionId: `chat.turn.${current}` },
          ...(request.metrics && {
            onChunk: request.metrics.onChunk,
            onStepEnd: request.metrics.onStepEnd,
            onError: request.metrics.onError,
            onAbort: request.metrics.onAbort,
          }),
        });
        emit(result);

        const steps = await result.steps;
        texts.push(replyText(await result.text, steps));
        for (const s of steps) for (const c of s.toolCalls) tools.push(c.toolName);
        for (const s of steps)
          for (const r of s.toolResults)
            if (r.toolName !== TRANSFER_TOOL)
              toolResults.push({ tool: r.toolName, output: r.output });

        const transfer = steps
          .flatMap((s) => s.toolCalls)
          .find((c) => c.toolName === TRANSFER_TOOL);
        const target = (transfer?.input as { specialist?: SpecialistId } | undefined)?.specialist;
        if (!canTransfer || !target || target === current) break;

        messages = [...messages, ...(await result.response).messages];
        current = target;
        path.push(target);
      }
      return withAhead(prepared.ahead, {
        text: texts.filter(Boolean).join("\n\n"),
        tools: tools.filter((t) => t !== TRANSFER_TOOL),
        toolResults,
      });
    };

    const reply: AgentReply = {
      toUIMessageStreamResponse: (options) =>
        createUIMessageStreamResponse({
          stream: createUIMessageStream({
            originalMessages: options.originalMessages,
            generateId: options.generateMessageId,
            onEnd: options.onEnd,
            onError: options.onError,
            execute: async ({ writer }: { writer: UIMessageStreamWriter }) => {
              writer.write({ type: "start" });
              writeAhead(writer, prepared.ahead);
              await runSpecialists((result) =>
                writer.merge(
                  result.toUIMessageStream({
                    sendStart: false,
                    sendFinish: false,
                    sendReasoning: options.sendReasoning ?? false,
                    onError: options.onError,
                  }),
                ),
              );
              writer.write({ type: "finish" });
            },
          }),
        }),
      collect: () => runSpecialists(() => undefined),
    };

    try {
      return {
        result: reply,
        language: prepared.language.language,
        promptVersion: `${SYSTEM_PROMPT_VERSION}+${MULTI_AGENT_VERSION}`,
        agentMode: "multi",
        agentRoute: () => path.join(">"),
      };
    } catch (err) {
      throw new OrchestratorUnavailableError("Agent could not start a reply", err);
    }
  }
}
