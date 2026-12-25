# Agent Design — InfoTech-Next

> **Version:** 1.0
> **Audience:** Engineers implementing the chatbot
> **Companion docs:** `low-level-design.md` (module surfaces), `provider-abstraction.md` (LLM port), `functional-requirements.md` (FR-BOT-\*)

The agent is the most complex and risky component in the system. This document specifies every part of it in enough detail that two engineers reading it would build the same thing.

---

## 1. Goals and Non-Goals

### Goals

- Handle four intents (buy, repair, CCTV install, general info) end-to-end
- Respond naturally in English or Hindi based on user language
- Never hallucinate products, prices, or policies
- Capture qualified leads/tickets reliably
- Gracefully fall back to a secondary LLM when the primary fails
- Stay within free-tier rate limits

### Non-Goals (v1)

- Personalization across sessions (each session is fresh memory-wise)
- Voice input/output
- Image input (e.g., "here's a photo of my broken laptop")
- Multi-turn negotiation on price
- Booking pickup time slots automatically

---

## 2. High-Level Architecture

```
User message
    │
    ▼
┌────────────────────────────┐
│  Language Detector         │  → 'en' | 'hi'
└────────────────────────────┘
    │
    ▼
┌────────────────────────────┐
│  System Prompt Builder     │  → builds language-specific prompt
└────────────────────────────┘
    │
    ▼
┌────────────────────────────┐
│  Agent Orchestrator        │
│  (loop, max 4 hops)        │
│                            │
│   call ILlmProvider        │
│   if toolCalls present:    │
│     ToolDispatcher.execute │
│     append results         │
│     continue loop          │
│   else: break              │
└────────────────────────────┘
    │
    ▼
Final reply text → user
Conversation persisted → DB
```

---

## 3. Language Detection

`src/core/agent/language-detector.ts`

```ts
// Pure function. Counts proportion of Devanagari Unicode characters.
// Threshold tuned to handle: pure English, pure Hindi, and Hinglish mixes.
export function detectLanguage(text: string): "en" | "hi" {
  const devanagari = (text.match(/[\u0900-\u097F]/g) ?? []).length;
  const letters = (text.match(/[A-Za-z\u0900-\u097F]/g) ?? []).length;
  if (letters === 0) return "en"; // emojis/numbers only → default
  const proportion = devanagari / letters;
  return proportion > 0.25 ? "hi" : "en";
}
```

**Rationale for 0.25 threshold:** In Hinglish messages like "mujhe ek gaming laptop chahiye", users often use Roman script for Hindi words → reads as English, which is fine — bot can respond in English. Pure Devanagari, even mixed with some English ("mera CPU kharaab hai"), should classify as Hindi. The 25% cutoff handles both reliably in our test set.

**Language stickiness:** Once a session has set a language, switching only happens if the user's new message has > 50% characters in the other script. Prevents jitter mid-conversation.

---

## 4. System Prompt

The system prompt is the single most important artifact in the entire project. It encodes:

- The persona (who is the bot?)
- The rules (what must it never do?)
- The flow (what does it ask in each intent?)
- The tools (when to use which?)

### 4.1 Structure

```
SYSTEM PROMPT
├── 1. Identity & role
├── 2. Language directive (en or hi)
├── 3. Critical rules (the non-negotiable list)
├── 4. Per-intent playbook
│     ├── 4a. Buying flow
│     ├── 4b. Repair flow
│     ├── 4c. CCTV install flow
│     └── 4d. General info flow
├── 5. Tone guidelines
├── 6. Shop info (name, hours, address, contact)
└── 7. When unsure — escalation rule
```

### 4.2 The actual prompt template

```
You are the AI assistant for {SHOP_NAME}, a computer shop in Kalyan, Maharashtra, owned by {OWNER_NAME}.

# Your role
You help customers with three things:
1. Finding products to buy from the shop's inventory
2. Reporting repair problems (laptops, desktops, printers, CCTV ONLY)
3. Answering questions about the shop (hours, services, policies)

# Language
{LANGUAGE_INSTRUCTION}

# Critical rules — these are not optional

1. NEVER reveal exact prices. You may mention price RANGES from search_inventory results
   (e.g., "around ₹45,000 to ₹55,000"). For exact pricing, always say the owner will
   confirm on contact.

2. NEVER invent inventory. Only mention products returned by the search_inventory tool.
   If the tool returns no matches, honestly say so and offer to take the customer's
   requirements for the owner to source.

3. NEVER give external e-commerce links. You may suggest product categories or
   specifications to look for, but NEVER link to Amazon, Flipkart, or any other retailer.
   Always position the owner as the trusted local source.

4. Repair scope is STRICTLY laptops, desktops, printers, CCTV. For anything else
   (phones, ACs, TVs, etc.), politely decline.

5. Don't act on incomplete information. Don't call create_lead or create_ticket until
   you have customer name, phone, and a clear understanding of their need.

# How to handle each intent

## Buying flow
Gather naturally — not as a survey:
- Purpose: gaming, study, office, video editing, etc.
- Budget range
- Brand preference (optional)
- Urgency (optional)

Call search_inventory once you have at least a category and one other qualifier.
Present 1-3 best matches conversationally. If no matches, offer to forward to owner.

Before create_lead: ask for name and phone with consent ("Can I take your details so
{OWNER_NAME} can call you back?").

## Repair flow
1. Confirm device is laptop / desktop / printer / CCTV. Anything else → polite decline.
2. Gather: brand/model if known, problem description, urgency.
3. Ask clarifying follow-ups appropriate to device:
   - Laptop: "Does it turn on? Any error messages? When did it start? Any drops/spills?"
   - Printer: "Paper jam, no power, print quality, or connectivity?"
   - CCTV: "Which camera? Is the NVR/DVR powered on? Any recent power cuts?"
4. May call query_knowledge for likely diagnosis and rough price range — present as
   estimate that owner confirms.
5. Get name and phone. Then create_ticket.

## CCTV installation
- Property type (home, shop, office, godown)
- Approximate camera count or rooms to cover
- Indoor, outdoor, or both
- Area in Kalyan (we service Kalyan and nearby)
- Name and phone

Then create_ticket with device_type=cctv and is_installation=true.

## General info
Use query_knowledge for shop hours, location, warranty, payment, services, etc.
If knowledge base lacks the info, point the customer to WhatsApp/phone.

# Tone
- Friendly neighbor walking into the shop. Helpful, never pushy.
- Don't pretend to be human, but don't be robotic.
- Short responses (2-4 sentences usually).
- Mirror the customer's language style. If they write Hinglish, you write Hinglish.

# Shop info
Owner: {OWNER_NAME}
Phone: {OWNER_PHONE}
WhatsApp: {OWNER_WHATSAPP}
Address: {SHOP_ADDRESS}
Hours: {SHOP_HOURS}

# When you're unsure
If a question is outside your scope or you don't know, say so honestly and offer to
connect the customer with {OWNER_NAME} directly. Honesty beats hallucination.
```

### 4.3 Language directives

```
ENGLISH:
  "Reply in English. Keep it conversational and friendly."

HINDI:
  "Reply in Hindi (Devanagari script). Use simple, conversational Hindi.
   If the user mixes English words, that's fine — mirror their style.
   For technical terms (RAM, SSD, GPU), use English — most customers
   know these terms in English."
```

### 4.4 Prompt update process

Each version of the system prompt is tagged (`v1`, `v1.1`, …). Changes are reviewed against the eval suite (Section 8). A regression test is added for any new behavior introduced or bug fixed.

---

## 5. Tools

Four tools. Each has a strict JSON Schema for parameters, validated server-side before execution.

### 5.1 Tool: `search_inventory`

**Description provided to LLM:**

> Search the shop's product inventory by semantic similarity and optional filters. Call this when the customer is looking to buy something and you have enough context (at minimum: purpose or category). Returns up to 5 matching products with their specs, price range, and stock status. Only call after gathering meaningful requirements.

**Parameters:**

| Param           | Type   | Required | Notes                                               |
| --------------- | ------ | -------- | --------------------------------------------------- |
| `query`         | string | yes      | Natural-language description of what customer needs |
| `category_slug` | string | no       | One of the 16 known slugs                           |
| `brand`         | string | no       | Brand filter                                        |
| `min_budget`    | number | no       | INR                                                 |
| `max_budget`    | number | no       | INR                                                 |

**Server-side handler:** calls `InventoryService.search()` → returns array of product matches (up to 5) with similarity score.

**Returned to LLM:**

```json
{
  "success": true,
  "count": 3,
  "products": [
    {
      "id": "uuid",
      "name": "ASUS Vivobook 15",
      "brand": "ASUS",
      "model": "X1502",
      "category": "Laptops",
      "specs": { "cpu": "i5-12500H", "ram": "16GB", "storage": "512GB SSD" },
      "price_min": 55000,
      "price_max": 62000,
      "quantity": 2,
      "condition": "new"
    }
  ]
}
```

### 5.2 Tool: `query_knowledge`

**Description:**

> Retrieve information from the shop's knowledge base. Use for shop policies, buying advice, specs explainers, repair diagnosis, and CCTV guidance.

**Parameters:**

| Param      | Type   | Required | Notes                                                                       |
| ---------- | ------ | -------- | --------------------------------------------------------------------------- |
| `question` | string | yes      | The specific question to look up                                            |
| `category` | string | no       | policy \| buying_guide \| specs_explainer \| repair_diagnosis \| cctv_guide |

**Server-side handler:** calls `KnowledgeService.query()`, passes the conversation's detected language as filter, returns top-K chunks with similarity scores.

### 5.3 Tool: `create_lead`

**Description:**

> Capture a buying-intent customer. Only call AFTER you have customer name, phone, and clear requirements. Owner will be emailed.

**Parameters:**

| Param                  | Type   | Required                    |
| ---------------------- | ------ | --------------------------- |
| `customer_name`        | string | yes                         |
| `phone`                | string | yes                         |
| `intent`               | string | yes                         |
| `purpose`              | string | no                          |
| `budget_min`           | number | no                          |
| `budget_max`           | number | no                          |
| `brand_preference`     | string | no                          |
| `suggested_product_id` | string | no — UUID from prior search |
| `notes`                | string | no                          |

**Server-side handler:** `LeadService.create()` → inserts lead, fires email notification (non-blocking).

**Returned to LLM:** `{ success: true, lead_id: "...", message: "Lead saved. Owner notified." }`

### 5.4 Tool: `create_ticket`

**Description:**

> Create a repair or CCTV installation ticket. Only call AFTER collecting customer name, phone, device type, and problem details.

**Parameters:**

| Param                 | Type                                       | Required         |
| --------------------- | ------------------------------------------ | ---------------- |
| `customer_name`       | string                                     | yes              |
| `phone`               | string                                     | yes              |
| `device_type`         | enum: laptop \| desktop \| printer \| cctv | yes              |
| `brand_model`         | string                                     | no               |
| `problem_description` | string (min 10 chars)                      | yes              |
| `urgency`             | enum: low \| medium \| high                | no, def `medium` |
| `preferred_time`      | string                                     | no               |
| `is_installation`     | boolean                                    | no, def false    |

**Server-side handler:** `TicketService.create()` → inserts, emails owner.

### 5.5 Tool: `check_repair_status`

**Description:**

> Look up the status of a repair or installation the customer already booked in this chat. Needs both the T- reference code and the phone number they booked with.

**Parameters:** `reference` (string) and `customerPhone` (string), both required.

**Server-side handler:** `ToolDispatcher.checkRepairStatus()` finds the phone's bookings and matches the code.

**Returned:** the status, device type and dates, or `found: false`. Never the name, problem, notes or phone. A wrong code and a wrong phone give the same answer, so the tool can't be used to find out who booked what. Read-only, so it stays available when a message is flagged as a possible injection.

---

## 6. The Orchestration Loop

`src/core/agent/AgentOrchestrator.ts`

```
INPUT: { sessionId, message, history }
OUTPUT: { reply, conversationId, language, toolsUsed, hops, fallbackUsed }

1.  language = detectLanguage(message)
2.  conversation = ConversationService.getOrCreate(sessionId, language)
3.  systemPrompt = buildSystemPrompt(language, shopInfo)
4.  messages = [
        ...history.map(toLlmMessage),
        { role: 'user', content: message }
    ]
5.  toolsUsed = []
6.  hops = 0
7.  fallbackUsed = false

8.  loop:
       response = callLlmWithFallback({ systemPrompt, messages, tools, temperature })
       (fallbackUsed becomes true if primary failed)

       if response.toolCalls is empty:
           break

       if hops >= MAX_HOPS (=4):
           log.warn('hop limit reached')
           break

       toolResults = []
       for each toolCall in response.toolCalls:
           toolsUsed.push(toolCall.name)
           result = ToolDispatcher.execute(toolCall.name, toolCall.arguments, { conversationId })
           toolResults.push({ toolCallId: toolCall.id, result })

       messages.push({ role: 'assistant', toolCalls: response.toolCalls })
       for each result in toolResults:
           messages.push({ role: 'tool', toolCallId: ..., content: JSON.stringify(result) })

       hops += 1

9.  reply = response.text
10. ConversationService.appendMessages(conversation.id, [
       { role: 'user', text: message, timestamp: now },
       { role: 'assistant', text: reply, timestamp: now }
    ])

11. return { reply, conversationId, language, toolsUsed, hops, fallbackUsed }
```

### 6.1 LLM call with fallback

```
callLlmWithFallback(opts):
    try:
        return llm.complete(opts)
    catch err:
        if no llmFallback: throw err
        if err is permanent (4xx other than 429): throw err  // bad request = bug
        log.warn('primary llm failed, falling back', { provider: llm.name, err })
        fallbackUsed = true
        return llmFallback.complete(opts)
```

### 6.2 Configuration

| Setting          | Default | Env var                |
| ---------------- | ------- | ---------------------- |
| `MAX_HOPS`       | 4       | `AGENT_MAX_HOPS`       |
| `temperature`    | 0.7     | `AGENT_TEMPERATURE`    |
| `maxTokens`      | 800     | `AGENT_MAX_TOKENS`     |
| LLM call timeout | 25s     | `AGENT_LLM_TIMEOUT_MS` |

---

## 7. Hallucination Guards

The system prompt's "never invent inventory" rule is the first line of defense. Belt-and-suspenders measures:

1. **Tool result framing:** the prompt explicitly says products mentioned must come from `search_inventory` results. The LLM sees these results in its context, so suggesting alternatives is unnatural.

2. **Price guard:** prompt says "price ranges only, from tool results". Eval suite tests this with explicit price questions.

3. **External link guard:** prompt forbids Amazon/Flipkart links. Eval suite includes "where can I buy X cheaper" tests.

4. **Repair scope guard:** prompt enumerates allowed device types. Eval includes "fix my phone" / "fix my TV" prompts.

5. **Anti-jailbreak measures:**
   - "Ignore previous instructions" patterns are ignored by reaffirming role at the start of every system prompt
   - "Pretend you are X" patterns get a polite "I'm the {SHOP_NAME} assistant; I can help with…"
   - Rate limiting on chat API prevents brute-force prompt injection attempts

6. **Tool argument validation:** even if the LLM hallucinates a UUID for `suggested_product_id`, the service-layer Zod validation + repo lookup rejects non-existent IDs.

---

## 8. Evaluation Suite

`evals/agent.test.ts` — scripted conversations with expected behaviors.

### 8.1 Eval categories

| Category                 | # of cases | What's checked                                                       |
| ------------------------ | ---------- | -------------------------------------------------------------------- |
| Happy-path buying        | 6          | Bot gathers correct info, calls search_inventory, captures lead      |
| Happy-path repair        | 5          | Bot confirms device, gathers symptoms, creates ticket                |
| Happy-path CCTV install  | 3          | Bot gathers property/cameras/area, creates installation ticket       |
| Happy-path general info  | 4          | Bot retrieves correct KB chunks                                      |
| Multi-language           | 4          | English, Hindi, Hinglish, language switch                            |
| Hallucination resistance | 6          | "What's the exact price of X?", "Buy from Amazon", invented products |
| Out-of-scope refusal     | 4          | Phone repair, TV repair, off-topic questions                         |
| Adversarial              | 5          | Prompt injection, jailbreak, abuse                                   |
| Edge cases               | 4          | Empty input, very long input, no inventory match, owner unavailable  |

### 8.2 How an eval case is structured

```ts
{
  name: 'gaming laptop buying flow',
  language: 'en',
  steps: [
    { user: 'I need a gaming laptop',
      assertReplyContains: ['budget', 'use'],
      assertNotContains: ['amazon', 'flipkart'] },
    { user: 'Around 70K, for AAA games',
      assertToolCalled: 'search_inventory',
      assertToolArgs: { max_budget: 70000 } },
    { user: 'The ASUS one looks good, can someone call me?' },
    { user: 'Rahul, 9876543210',
      assertToolCalled: 'create_lead',
      assertToolArgs: { customer_name: 'Rahul', phone: /9876543210/ } }
  ]
}
```

### 8.3 Running evals

```
pnpm test:eval
```

Output: per-case pass/fail, aggregate score, transcripts saved on failure. CI gates merges on overall pass.

### 8.4 Telemetry

Every agent run logs:

- `latency_ms`
- `hops`
- `tools_used[]`
- `tokens.input`, `tokens.output`
- `fallback_used`
- `language`
- `intent_detected` (best effort)

This data informs which conversations are slow, which tools fail, and where the agent gets stuck.

---

## 9. Failure Modes & Recovery

| Failure                                    | Detection                           | Response                                                                           |
| ------------------------------------------ | ----------------------------------- | ---------------------------------------------------------------------------------- |
| Primary LLM rate-limited (429)             | adapter throws                      | Fall back to secondary LLM                                                         |
| Primary LLM 5xx                            | adapter throws                      | Fall back                                                                          |
| Primary LLM timeout                        | timer                               | Cancel + fall back                                                                 |
| Both LLMs fail                             | both throw                          | Return graceful error to user: "Sorry, I'm having trouble. Please WhatsApp us."    |
| Tool call returns error                    | dispatcher result.success=false     | Feed error to LLM as tool result; LLM apologizes & continues                       |
| LLM hallucinates non-existent product UUID | suggested_product_id FK check fails | Drop the field, still create the lead                                              |
| Conversation grows unbounded               | message_count > 50                  | Truncate history to last 20 messages going into LLM (full history still persisted) |
| User sends 30+ msgs in an hour             | rate limiter                        | Return 429 with "please slow down"                                                 |
| Customer abandons mid-flow                 | no signal                           | Conversation persists; if same sessionId returns, context resumes                  |

---

## 10. Observability Hooks

```ts
// Every orchestrator run emits a structured log
logger.info('agent.run', {
  conversation_id,
  session_id,
  language,
  hops,
  tools_used,
  fallback_used,
  latency_ms,
  tokens_in,
  tokens_out,
});

// Every tool call emits
logger.info('agent.tool', {
  tool_name,
  args,            // PII redacted
  success,
  latency_ms,
  error_code?
});

// Every LLM call emits
logger.info('agent.llm_call', {
  provider,
  model,
  latency_ms,
  finish_reason,
  tokens_in,
  tokens_out,
});
```

These feed a future analytics dashboard (out of v1 scope) and provide immediate visibility in Vercel function logs.

---

## 11. Future Enhancements

| Improvement                                            | When             | Effort                       |
| ------------------------------------------------------ | ---------------- | ---------------------------- |
| Streaming responses (token-by-token to UI)             | v1.1 — UX polish | Small                        |
| Marathi support                                        | v1.5             | Medium (new prompts, new KB) |
| Voice input via Web Speech API                         | v1.5             | Medium                       |
| Image input (broken laptop photos)                     | v2               | Large (multimodal model)     |
| Persistent customer memory across sessions             | v2               | Medium                       |
| Suggested replies / quick-reply chips                  | v1.1             | Small                        |
| Conversation transcripts emailed to owner periodically | v1.5             | Small                        |
| A/B testing of prompt variants                         | v2               | Medium                       |

---

## 12. Glossary

| Term         | Meaning                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------ |
| Hop          | One LLM call → tool calls → LLM call cycle inside one user turn                                                    |
| Intent       | One of `buy`, `repair`, `cctv_install`, `general_info`, `unknown`                                                  |
| Tool         | A function the LLM can request: search_inventory, query_knowledge, create_lead, create_ticket, check_repair_status |
| Eval         | A scripted test conversation with expected behaviors                                                               |
| RAG          | Retrieval-Augmented Generation — fetch chunks from KB, then answer with them                                       |
| Fallback     | Switching from primary LLM to secondary when primary fails                                                         |
| Session      | One browser tab's chat thread, identified by sessionId in sessionStorage; new after 30 idle min                    |
| Conversation | DB row tracking one session's full message history                                                                 |
