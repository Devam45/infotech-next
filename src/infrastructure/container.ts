/**
 * Dependency Injection Container — the composition root.
 *
 * This is the ONE place in the application where concrete implementations
 * are chosen and assembled. Everywhere else depends only on port interfaces.
 *
 * To swap a provider (e.g., Gemini -> Groq, Supabase -> Neon), you change
 * the factory here — never the business logic that consumes the ports.
 * Model identifiers, limits and recipients all come from env (see env.ts),
 * so most operational changes need no code change at all.
 *
 * Usage:
 *   import { container } from "@/infrastructure/container";
 *   const products = container.productRepository;
 *   await products.findFeatured();
 */

import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { withoutThinkTags } from "@/adapters/llm/strip-reasoning";
import { PromptGuard } from "@/adapters/llm-tasks/PromptGuard";
import { LlmSafeguard } from "@/adapters/llm-tasks/LlmSafeguard";
import type { IAnswerSafeguard } from "@/ports/IAnswerSafeguard";
import { createMistral } from "@ai-sdk/mistral";
import {
  parseModelList,
  parseModelSpec,
  usableSpecs,
  type ModelProvider,
  type ModelSpec,
} from "@/infrastructure/model-specs";

import type { IRateLimiter } from "@/ports/IRateLimiter";
import { InMemoryRateLimiter } from "@/adapters/rate-limit/memory/InMemoryRateLimiter";
import { RedisRateLimiter } from "@/adapters/rate-limit/redis/RedisRateLimiter";

import { LlmLanguageDetector } from "@/adapters/language/llm/LlmLanguageDetector";
import { LlmTranslator } from "@/adapters/language/llm/LlmTranslator";
import { LlmRelevanceJudge } from "@/adapters/relevance/llm/LlmRelevanceJudge";
import { SupabaseAnalyticsRepository } from "@/adapters/repository/supabase/SupabaseAnalyticsRepository";
import { AnalyticsService } from "@/core/services/AnalyticsService";
import { SupabaseOpsRepository } from "@/adapters/repository/supabase/SupabaseOpsRepository";
import { SupabasePrivacyRepository } from "@/adapters/repository/supabase/SupabasePrivacyRepository";
import { SupabaseErrorLogRepository } from "@/adapters/repository/supabase/SupabaseErrorLogRepository";
import type { IErrorLog } from "@/ports/IErrorLog";
import { SupabaseInsightsRepository } from "@/adapters/repository/supabase/SupabaseInsightsRepository";
import type { IInsightsRepository } from "@/ports/IInsightsRepository";
import { SupabaseSemanticCacheRepository } from "@/adapters/repository/supabase/SupabaseSemanticCacheRepository";
import {
  SupabaseAuditLog,
  SupabaseCopilotActionRepository,
} from "@/adapters/repository/supabase/SupabaseCopilotRepositories";
import { LlmCacheJudge } from "@/adapters/llm-tasks/LlmCacheJudge";
import { LlmIntentClassifier } from "@/adapters/llm-tasks/LlmIntentClassifier";
import { LlmAnswerJudge } from "@/adapters/llm-tasks/LlmAnswerJudge";
import { LlmKnowledgeGapFinder } from "@/adapters/llm-tasks/LlmKnowledgeGapFinder";
import { LangfuseScoreSink } from "@/adapters/observability/LangfuseScoreSink";
import { noopScoreSink, type IScoreSink } from "@/ports/IScoreSink";
import type { IAuditLog, ICopilotActionRepository } from "@/ports/ICopilot";
import type { IOpsRepository } from "@/ports/IOpsRepository";
import type { IAnswerJudge, IKnowledgeGapFinder } from "@/ports/IConversationIntelligence";
import { SemanticCacheService } from "@/core/services/SemanticCacheService";
import { FaqKnowledgeSync } from "@/core/services/FaqKnowledgeSync";
import { NightlyJobService } from "@/core/services/NightlyJobService";
import { PrivacyRequestService } from "@/core/services/PrivacyRequestService";
import { CopilotService } from "@/core/copilot/CopilotService";
import { MultiAgentOrchestrator } from "@/core/agent/multi/MultiAgentOrchestrator";
import { SHOP_CLOSURE } from "@/lib/shop-closure";
import { describeShopFacts } from "@/infrastructure/shop-facts";
import type { LanguageModel } from "ai";
import type { ITranslator } from "@/ports/ITranslator";
import { withModelFallback, type ChatModel } from "@/adapters/llm/fallback/model-fallback";
import { ToolDispatcher } from "@/core/agent/ToolDispatcher";
import { WorkshopService } from "@/core/workshop/WorkshopService";
import { SupabaseWorkshopJobRepository } from "@/adapters/repository/supabase/SupabaseWorkshopJobRepository";
import { SupabaseRepairRecordRepository } from "@/adapters/repository/supabase/SupabaseRepairRecordRepository";
import { TavilyWebSearch } from "@/adapters/search/tavily/TavilyWebSearch";
import { YouTubeVideoSearch } from "@/adapters/search/youtube/YouTubeVideoSearch";
import type { IInjectionGuard } from "@/ports/IInjectionGuard";
import type { IProductPhotoReader } from "@/ports/IProductPhotoReader";
import { LlmProductPhotoReader } from "@/adapters/product-photo/LlmProductPhotoReader";
import type { IFaultPhotoReader } from "@/ports/IFaultPhotoReader";
import { LlmFaultPhotoReader } from "@/adapters/fault-photo/LlmFaultPhotoReader";
import type { IRepairRecordRepository, IWorkshopJobRepository } from "@/ports/IWorkshop";
import { AgentOrchestrator } from "@/core/agent/AgentOrchestrator";
import type { ILanguageDetector } from "@/ports/ILanguageDetector";

import type { IEmailProvider } from "@/ports/IEmailProvider";
import type { IStorageProvider } from "@/ports/IStorageProvider";
import type { IAuthProvider } from "@/ports/IAuthProvider";
import type { IEmbeddingProvider } from "@/ports/IEmbeddingProvider";
import type { IVectorStore } from "@/ports/IVectorStore";
import type { ILlmProvider } from "@/ports/ILlmProvider";
import type {
  IProductRepository,
  IProductImageRepository,
  ICategoryRepository,
  IConversationRepository,
  ILeadRepository,
  ITicketRepository,
  IReviewRepository,
  IGalleryRepository,
  IKnowledgeDocRepository,
  IKnowledgeChunkRepository,
  IFaqRepository,
} from "@/ports/IRepository";

import { SupabaseProductRepository } from "@/adapters/repository/supabase/SupabaseProductRepository";
import { SupabaseProductImageRepository } from "@/adapters/repository/supabase/SupabaseProductImageRepository";
import { SupabaseLeadRepository } from "@/adapters/repository/supabase/SupabaseLeadRepository";
import { SupabaseTicketRepository } from "@/adapters/repository/supabase/SupabaseTicketRepository";
import { SupabaseConversationRepository } from "@/adapters/repository/supabase/SupabaseConversationRepository";
import { SupabaseFaqRepository } from "@/adapters/repository/supabase/SupabaseFaqRepository";
import { SupabaseShopSettingsRepository } from "@/adapters/repository/supabase/SupabaseShopSettingsRepository";
import {
  SupabaseKnowledgeDocRepository,
  SupabaseKnowledgeChunkRepository,
} from "@/adapters/repository/supabase/SupabaseKnowledgeRepository";
import {
  SupabaseCategoryRepository,
  SupabaseReviewRepository,
  SupabaseGalleryRepository,
} from "@/adapters/repository/supabase/SupabaseMiscRepositories";
import { SupabaseVectorAdapter } from "@/adapters/vector/supabase/SupabaseVectorAdapter";
import { SupabaseAuthAdapter } from "@/adapters/auth/supabase/SupabaseAuthAdapter";
import { SupabaseStorageAdapter } from "@/adapters/storage/supabase/SupabaseStorageAdapter";
import { GeminiLlmAdapter } from "@/adapters/llm/gemini/GeminiLlmAdapter";
import { GroqLlmAdapter } from "@/adapters/llm/groq/GroqLlmAdapter";
import { MockLlmAdapter } from "@/adapters/llm/mock/MockLlmAdapter";
import { GeminiEmbeddingAdapter } from "@/adapters/embedding/gemini/GeminiEmbeddingAdapter";
import { ResendEmailAdapter } from "@/adapters/email/resend/ResendEmailAdapter";
import { ConsoleEmailAdapter } from "@/adapters/email/console/ConsoleEmailAdapter";

import { ProductService } from "@/core/services/ProductService";
import { ProductImageService } from "@/core/services/ProductImageService";
import { GalleryService } from "@/core/services/GalleryService";
import { ShopSettingsService } from "@/core/services/ShopSettingsService";
import { OwnerNotificationService } from "@/core/services/OwnerNotificationService";
import type { IOwnerAlert, IPushDevices } from "@/ports/IOwnerAlert";
import type { IReplyWriter } from "@/ports/IConversationIntelligence";
import { WebPushAlert } from "@/adapters/push/WebPushAlert";
import { SupabasePushDevices } from "@/adapters/repository/supabase/SupabasePushDevices";
import { LlmReplyWriter } from "@/adapters/llm-tasks/LlmReplyWriter";
import { runAfterResponse } from "@/infrastructure/after-response";
import { ConversationService } from "@/core/services/ConversationService";

import { env } from "@/infrastructure/env";
import { parseAdminEmails } from "@/lib/admin-emails";
import { logger, type ILogger } from "@/lib/logger";
import { ttlCache } from "@/lib/ttl-cache";
import { cachedRepository } from "@/infrastructure/cached-repository";

/**
 * The shape of the fully-wired application container.
 * Every dependency the app needs, typed as its port interface.
 */
export interface Container {
  logger: ILogger;

  // AI
  llmProvider: ILlmProvider;
  embeddingProvider: IEmbeddingProvider;
  vectorStore: IVectorStore;
  /** Human-readable model chain, for /api/health. */
  agentModels: { primary: string; fallbacks: string[]; language: string };

  // Infrastructure
  emailProvider: IEmailProvider;
  storageProvider: IStorageProvider;
  authProvider: IAuthProvider;

  // Repositories
  productImageRepository: IProductImageRepository;
  productRepository: IProductRepository;
  categoryRepository: ICategoryRepository;
  conversationRepository: IConversationRepository;
  leadRepository: ILeadRepository;
  ticketRepository: ITicketRepository;
  reviewRepository: IReviewRepository;
  galleryRepository: IGalleryRepository;
  knowledgeDocRepository: IKnowledgeDocRepository;
  knowledgeChunkRepository: IKnowledgeChunkRepository;
  faqRepository: IFaqRepository;

  // Services
  productService: ProductService;
  productImageService: ProductImageService;
  galleryService: GalleryService;
  shopSettingsService: ShopSettingsService;
  ownerNotifications: OwnerNotificationService;
  /** Rings the owner's devices; null until PUSH_PRIVATE_KEY is set. */
  ownerAlert: IOwnerAlert | null;
  pushDevices: IPushDevices;
  replyWriter: IReplyWriter;
  conversationService: ConversationService;
  analytics: AnalyticsService;
  semanticCache: SemanticCacheService;
  faqKnowledgeSync: FaqKnowledgeSync;
  opsRepository: IOpsRepository;
  insightsRepository: IInsightsRepository;
  errorLog: IErrorLog;
  scoreSink: IScoreSink;
  /** Screens finished answers; null when SAFEGUARD_MODEL is off or has no key. */
  answerSafeguard: IAnswerSafeguard | null;
  answerJudge: IAnswerJudge;
  /** Built per run (budgets from env). */
  createNightlyJob: () => NightlyJobService;

  // Owner copilot (human in the loop) + audit trail
  copilotService: CopilotService;
  copilotActions: ICopilotActionRepository;
  auditLog: IAuditLog;
  /** Customer data export/deletion requests (DPDP). */
  privacyRequests: PrivacyRequestService;
  /** Model the copilot agent streams with. */
  copilotModel: LanguageModel;
  /** Finds customer questions the chat couldn't answer (copilot tool). */
  knowledgeGapFinder: IKnowledgeGapFinder;

  // Agent
  languageDetector: ILanguageDetector;
  translator: ITranslator;
  toolDispatcher: ToolDispatcher;
  agentOrchestrator: AgentOrchestrator;
  multiAgentOrchestrator: MultiAgentOrchestrator;
  /** Plain-text shop facts for AI graders. */
  shopContext: (at?: Date) => Promise<string>;
  /** Prompt-injection guard shared by the chat and the workshop; null when off. */
  injectionGuard: IInjectionGuard | null;
  /** AI grading chain (nightly judge, quality evals). */
  judgeModel: LanguageModel;
  /** AI grading for the workshop quality gate (WORKSHOP_JUDGE_MODELS). */
  workshopJudgeModel: LanguageModel;

  // Workshop assistant (owner-only; ADR-016)
  workshopJobs: IWorkshopJobRepository;
  repairRecords: IRepairRecordRepository;
  /** Reads notes and drafts records. Null when WORKSHOP_MODELS has no usable model. */
  workshopModel: LanguageModel | null;
  /** Writes answers. Null when WORKSHOP_WRITER_MODELS has no usable model. */
  workshopWriterModel: LanguageModel | null;
  workshopVideoModel: LanguageModel | null;
  /** Null when either workshop model is missing. */
  workshopService: WorkshopService | null;
  workshopAskLimiter: IRateLimiter;

  // Rate limiting
  chatBurstLimiter: IRateLimiter;
  chatSessionLimiter: IRateLimiter;
  chatIpHourlyLimiter: IRateLimiter;
  loginRateLimiter: IRateLimiter;
  /** Per account across all IPs (botnet guessing). */
  accountLoginRateLimiter: IRateLimiter;
  eventsRateLimiter: IRateLimiter;
  mcpRateLimiter: IRateLimiter;
  /** Drafts a listing from product photos; null when PRODUCT_PHOTO_MODEL is empty. */
  productPhotoReader: IProductPhotoReader | null;
  /** Reads a customer's photo of a problem; null when CHAT_PHOTO_MODELS is empty. */
  faultPhotoReader: IFaultPhotoReader | null;
  chatPhotoLimiter: IRateLimiter;
  /** One count for all visitors. */
  chatPhotoDayLimiter: IRateLimiter;
}

const HOUR_MS = 60 * 60_000;
const DAY_MS = 24 * HOUR_MS;

/** Shared Redis limits when Upstash is configured, else per-instance memory. */
function rateLimiter(name: string, maxRequests: number, windowMs: number): IRateLimiter {
  const memory = new InMemoryRateLimiter({ maxRequests, windowMs });
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return memory;
  return new RedisRateLimiter({ url, token, name, maxRequests, windowMs, fallback: memory });
}

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

// ============================================================================
// FACTORIES
// ============================================================================

function createLlmProvider(): ILlmProvider {
  const primary = parseModelSpec(env.AGENT_PRIMARY_MODEL, "google");
  const firstOf = (provider: ModelProvider) =>
    [primary, ...parseModelList(env.AGENT_FALLBACK_MODELS, "groq")].find(
      (s) => s.provider === provider,
    )?.modelId;
  switch (env.LLM_PROVIDER) {
    case "groq":
      return new GroqLlmAdapter(env.GROQ_API_KEY, firstOf("groq"));
    case "mock":
      return new MockLlmAdapter();
    case "gemini":
    default:
      return new GeminiLlmAdapter(env.GEMINI_API_KEY, firstOf("google"));
  }
}

function createEmailProvider(): IEmailProvider {
  switch (env.EMAIL_PROVIDER) {
    case "console":
      return new ConsoleEmailAdapter();
    case "resend":
    default:
      return new ResendEmailAdapter(env.RESEND_API_KEY);
  }
}

/**
 * Model chains built from "provider:model" specs (see model-specs.ts).
 * Failover happens inside the model layer (model-fallback.ts), so a
 * rate-limited model is replaced before the customer sees anything.
 *
 *   chat      — the customer-facing agent
 *   language  — small classifications (language, relevance, intent,
 *               routing, cache checks): fast model first, then the chat chain
 *   judge     — AI grading of answers (nightly sample, quality evals)
 */
function createChatModels() {
  const providers: Record<ModelProvider, ((modelId: string) => ChatModel) | null> = {
    google: createGoogleGenerativeAI({ apiKey: env.GEMINI_API_KEY }),
    groq: createGroq({ apiKey: env.GROQ_API_KEY }),
    mistral: env.MISTRAL_API_KEY ? createMistral({ apiKey: env.MISTRAL_API_KEY }) : null,
  };
  const hasKey = (p: ModelProvider) => providers[p] !== null;
  const build = (spec: ModelSpec): ChatModel => {
    const factory = providers[spec.provider];
    if (!factory) throw new Error(`No API key for model provider "${spec.provider}"`);
    return withoutThinkTags(factory(spec.modelId));
  };
  const chain = (specs: ModelSpec[]) => usableSpecs(specs, hasKey).map(build);

  const onFallback = (e: { from: string; to: string; error: unknown; retryable: boolean }) =>
    logger.warn("model failover", {
      from: e.from,
      to: e.to,
      retryable: e.retryable,
      err: e.error instanceof Error ? e.error.message : String(e.error),
    });

  const chatChain = chain([
    parseModelSpec(env.AGENT_PRIMARY_MODEL, "google"),
    ...parseModelList(env.AGENT_FALLBACK_MODELS, "groq"),
  ]);
  if (chatChain.length === 0)
    throw new Error("No usable chat model: check model specs and API keys");
  // The answers' own model last: reading the language with it would use up the
  // free tokens the answer needs in the same minute.
  const languageChain = chain([parseModelSpec(env.LANGUAGE_MODEL, "groq")]).concat(
    chatChain.slice(1),
    chatChain[0]!,
  );
  const judgeChain = chain(parseModelList(env.JUDGE_MODELS, "groq")).concat(languageChain);

  const wrap = ([first, ...rest]: ChatModel[]) =>
    withModelFallback(first!, rest, {
      onFallback,
      attemptTimeoutMs: env.MODEL_ATTEMPT_TIMEOUT_MS,
      rateLimitWaitMs: env.MODEL_RATE_LIMIT_WAIT_MS,
    });
  // One model, no fallback: when it is down the turn goes ahead without it.
  const [guard] = env.PROMPT_GUARD_MODEL
    ? chain([parseModelSpec(env.PROMPT_GUARD_MODEL, "groq")])
    : [];
  const [safeguard] = env.SAFEGUARD_MODEL
    ? chain([parseModelSpec(env.SAFEGUARD_MODEL, "groq")])
    : [];
  const [photo] = env.PRODUCT_PHOTO_MODEL
    ? chain([parseModelSpec(env.PRODUCT_PHOTO_MODEL, "groq")])
    : [];
  const chatPhotoChain = chain(parseModelList(env.CHAT_PHOTO_MODELS, "groq"));
  // Workshop (ADR-016 item 4): one setting reads and drafts, its first model also the chat's; another writes.
  const workshopChain = chain(parseModelList(env.WORKSHOP_MODELS, "groq"));
  const workshopWriterChain = chain(parseModelList(env.WORKSHOP_WRITER_MODELS, "google"));
  const workshopJudgeChain = chain(parseModelList(env.WORKSHOP_JUDGE_MODELS, "google"));
  const [workshopVideo] = env.WORKSHOP_VIDEO_MODEL
    ? chain([parseModelSpec(env.WORKSHOP_VIDEO_MODEL, "google")])
    : [];
  return {
    chat: wrap(chatChain),
    language: wrap(dedupe(languageChain)),
    judge: wrap(dedupe(judgeChain)),
    guard: guard ?? null,
    safeguard: safeguard ?? null,
    photo: photo ?? null,
    chatPhoto: chatPhotoChain.length > 0 ? wrap(chatPhotoChain) : null,
    workshop: workshopChain.length > 0 ? wrap(workshopChain) : null,
    workshopWriter: workshopWriterChain.length > 0 ? wrap(workshopWriterChain) : null,
    workshopVideo: workshopVideo ?? null,
    // Only its own models (never the live chat's); empty = the shared judge chain.
    workshopJudge:
      workshopJudgeChain.length > 0 ? wrap(workshopJudgeChain) : wrap(dedupe(judgeChain)),
  };
}

function dedupe(models: ChatModel[]): ChatModel[] {
  const seen = new Set<string>();
  return models.filter((m) => {
    const key = `${m.provider}:${m.modelId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ============================================================================
// CONTAINER ASSEMBLY
// ============================================================================

/**
 * Catalogue reads (products, images, categories, reviews, FAQs, gallery) go
 * through Next's shared data cache inside the Next server; scripts and
 * tests use the repositories directly.
 */
function catalogue<T extends object>(repo: T, tag: string): T {
  return process.env.NEXT_RUNTIME === "nodejs" ? cachedRepository(repo, tag) : repo;
}

function createOwnerAlert(devices: IPushDevices): IOwnerAlert | null {
  if (!env.PUSH_PRIVATE_KEY) return null;
  try {
    return new WebPushAlert(env.PUSH_PRIVATE_KEY, env.SITE_URL, devices);
  } catch {
    // Never the error itself: it could repeat the key.
    logger.error("PUSH_PRIVATE_KEY is not a valid key; owner alerts are off");
    return null;
  }
}

function buildContainer(): Container {
  const productRepository = catalogue(new SupabaseProductRepository(), "products");
  const productImageRepository = catalogue(new SupabaseProductImageRepository(), "product-images");
  const galleryRepository = catalogue(new SupabaseGalleryRepository(), "gallery");
  const conversationRepository = new SupabaseConversationRepository();
  const leadRepository = new SupabaseLeadRepository();
  const ticketRepository = new SupabaseTicketRepository();
  const embeddingProvider = new GeminiEmbeddingAdapter(env.GEMINI_API_KEY);
  const vectorStore = new SupabaseVectorAdapter();
  const storageProvider = new SupabaseStorageAdapter();
  const emailProvider = createEmailProvider();

  const shopSettingsService = new ShopSettingsService(new SupabaseShopSettingsRepository());
  const productImageService = new ProductImageService(productImageRepository, storageProvider);
  const pushDevices = new SupabasePushDevices();
  const ownerAlert = createOwnerAlert(pushDevices);
  const ownerNotifications = new OwnerNotificationService(
    emailProvider,
    () => shopSettingsService.get(),
    {
      from: env.EMAIL_FROM,
      to: [...parseAdminEmails(env.OWNER_EMAIL)],
      siteUrl: env.SITE_URL,
    },
    ownerAlert,
  );

  const models = createChatModels();
  const languageDetector = new LlmLanguageDetector(models.language);
  const auditLog = new SupabaseAuditLog();
  const toolDispatcher = new ToolDispatcher({
    embeddings: embeddingProvider,
    vectorStore,
    leads: leadRepository,
    tickets: ticketRepository,
    conversations: conversationRepository,
    productImages: productImageService,
    // The customer's answer doesn't wait for the owner's email and phone.
    notifier: {
      notifyLead: async (...of) => runAfterResponse(ownerNotifications.notifyLead(...of)),
      notifyTicket: async (...of) => runAfterResponse(ownerNotifications.notifyTicket(...of)),
    },
    audit: auditLog,
  });
  const faqRepository = catalogue(new SupabaseFaqRepository(), "faqs");
  // FAQs are retrieved from the knowledge base (FaqKnowledgeSync) instead
  // of being pasted into every prompt — ~1.6k fewer tokens per model call.
  const injectionGuard = models.guard ? new PromptGuard(models.guard) : null;
  const agentOrchestrator = new AgentOrchestrator({
    model: models.chat,
    languageDetector,
    injectionGuard: injectionGuard ?? undefined,
    injectionThreshold: env.PROMPT_GUARD_THRESHOLD,
    toolDispatcher,
    getShopSettings: () => shopSettingsService.get(),
    historyWindow: env.AGENT_HISTORY_WINDOW,
  });
  const multiAgentOrchestrator = new MultiAgentOrchestrator({
    base: agentOrchestrator,
    model: models.chat,
    routerModel: models.language,
  });

  const knowledgeDocRepository = new SupabaseKnowledgeDocRepository();
  const knowledgeChunkRepository = new SupabaseKnowledgeChunkRepository();
  const faqKnowledgeSync = new FaqKnowledgeSync(
    knowledgeDocRepository,
    knowledgeChunkRepository,
    embeddingProvider,
  );
  const semanticCache = new SemanticCacheService(
    new SupabaseSemanticCacheRepository(),
    new LlmCacheJudge(models.language),
    embeddingProvider,
    {
      // Paused while prices are on request: a cached answer could still quote one.
      enabled: env.SEMANTIC_CACHE_ENABLED && !env.PRICES_ON_REQUEST,
      ttlHours: env.SEMANTIC_CACHE_TTL_HOURS,
      minSimilarity: env.SEMANTIC_CACHE_MIN_SIMILARITY,
    },
  );

  const scoreSink: IScoreSink =
    env.LANGFUSE_PUBLIC_KEY && env.LANGFUSE_SECRET_KEY
      ? new LangfuseScoreSink({
          publicKey: env.LANGFUSE_PUBLIC_KEY,
          secretKey: env.LANGFUSE_SECRET_KEY,
          baseUrl: env.LANGFUSE_BASE_URL,
        })
      : noopScoreSink;
  const opsRepository = new SupabaseOpsRepository();
  const answerJudge = new LlmAnswerJudge(models.judge);
  const intentClassifier = new LlmIntentClassifier(models.language);
  const shopContext = async (at = new Date()) =>
    describeShopFacts(await shopSettingsService.get(), at, SHOP_CLOSURE, env.PRICES_ON_REQUEST);

  const copilotActions = new SupabaseCopilotActionRepository();
  const productService = new ProductService(
    productRepository,
    embeddingProvider,
    vectorStore,
    new LlmRelevanceJudge(models.language),
  );
  const categoryRepository = catalogue(new SupabaseCategoryRepository(), "categories");
  const onFaqChanged = async (faqId: string) => {
    const faq = await faqRepository.findById(faqId);
    if (faq) await faqKnowledgeSync.upsert(faq);
    else await faqKnowledgeSync.remove(faqId);
    await semanticCache.clear();
  };
  const copilotService = new CopilotService({
    actions: copilotActions,
    audit: auditLog,
    products: productRepository,
    categories: categoryRepository,
    leads: leadRepository,
    tickets: ticketRepository,
    faqs: faqRepository,
    saveProduct: (input, id) => productService.saveProduct(input, id),
    onFaqChanged,
  });

  const workshopJobs = new SupabaseWorkshopJobRepository();
  const repairRecords = new SupabaseRepairRecordRepository();
  const workshopService =
    models.workshop && models.workshopWriter
      ? new WorkshopService({
          jobs: workshopJobs,
          records: repairRecords,
          embeddings: embeddingProvider,
          web: env.TAVILY_API_KEY ? new TavilyWebSearch(env.TAVILY_API_KEY) : null,
          videos: env.YOUTUBE_API_KEY ? new YouTubeVideoSearch(env.YOUTUBE_API_KEY) : null,
          guard: injectionGuard,
          guardThreshold: env.PROMPT_GUARD_THRESHOLD,
          budgets: {
            web: rateLimiter("workshop-web", env.WORKSHOP_WEB_SEARCHES_PER_DAY, DAY_MS),
            videoSearch: rateLimiter("workshop-video", env.WORKSHOP_VIDEO_SEARCHES_PER_DAY, DAY_MS),
            videoMoment: rateLimiter("workshop-moment", env.WORKSHOP_VIDEO_MOMENTS_PER_DAY, DAY_MS),
          },
          model: models.workshop,
          writerModel: models.workshopWriter,
          videoModel: models.workshopVideo,
          memory: {
            minSimilarity: env.WORKSHOP_MEMORY_MIN_SIMILARITY,
            modelWeight: env.WORKSHOP_MODEL_MATCH_WEIGHT,
          },
          videoMaxSeconds: env.WORKSHOP_VIDEO_MAX_MINUTES * 60,
          tickets: ticketRepository,
          audit: auditLog,
          scores: scoreSink,
        })
      : null;

  return {
    logger,
    llmProvider: createLlmProvider(),
    embeddingProvider,
    vectorStore,
    agentModels: {
      primary: env.AGENT_PRIMARY_MODEL,
      fallbacks: splitList(env.AGENT_FALLBACK_MODELS),
      language: env.LANGUAGE_MODEL,
    },
    emailProvider,
    storageProvider,
    authProvider: new SupabaseAuthAdapter(),

    productRepository,
    productImageRepository,
    categoryRepository,
    conversationRepository,
    leadRepository,
    ticketRepository,
    reviewRepository: catalogue(new SupabaseReviewRepository(), "reviews"),
    galleryRepository,
    knowledgeDocRepository,
    knowledgeChunkRepository,
    faqRepository,

    productService,
    productImageService,
    galleryService: new GalleryService(galleryRepository, storageProvider),
    shopSettingsService,
    ownerNotifications,
    conversationService: new ConversationService(conversationRepository),
    analytics: new AnalyticsService(new SupabaseAnalyticsRepository(), scoreSink),
    semanticCache,
    faqKnowledgeSync,
    opsRepository,
    insightsRepository: new SupabaseInsightsRepository(),
    errorLog: new SupabaseErrorLogRepository(),
    scoreSink,
    answerSafeguard: models.safeguard ? new LlmSafeguard(models.safeguard) : null,
    answerJudge,
    createNightlyJob: () =>
      new NightlyJobService({
        ops: opsRepository,
        intentClassifier,
        judge: answerJudge,
        scores: scoreSink,
        getShopContext: shopContext,
        syncFaqKnowledge: async () => faqKnowledgeSync.syncAll(await faqRepository.findAll()),
        deleteExpiredCache: () => semanticCache.deleteExpired(),
        copilot: copilotActions,
        budgets: { intents: env.NIGHTLY_INTENT_BATCH, judge: env.NIGHTLY_JUDGE_SAMPLE },
        evaluator: "judge-v2",
        judgeModel: env.JUDGE_MODELS.split(",")[0]?.trim() || null,
      }),
    copilotService,
    copilotActions,
    auditLog,
    privacyRequests: new PrivacyRequestService(new SupabasePrivacyRepository(), auditLog),
    copilotModel: models.chat,
    ownerAlert,
    pushDevices,
    replyWriter: new LlmReplyWriter(models.chat),
    knowledgeGapFinder: new LlmKnowledgeGapFinder(models.judge),

    languageDetector,
    translator: new LlmTranslator(models.language),
    toolDispatcher,
    agentOrchestrator,
    multiAgentOrchestrator,
    shopContext,
    injectionGuard,
    judgeModel: models.judge,
    workshopJudgeModel: models.workshopJudge,

    workshopJobs,
    repairRecords,
    workshopModel: models.workshop,
    workshopWriterModel: models.workshopWriter,
    workshopVideoModel: models.workshopVideo,
    workshopService,
    workshopAskLimiter: rateLimiter("workshop-ask", env.WORKSHOP_ASKS_PER_HOUR, HOUR_MS),

    // Short burst guard per IP (anti-spam), plus the hourly quotas from
    // the acceptance criteria. Shared via Redis when Upstash is configured.
    chatBurstLimiter: rateLimiter(
      "chat-burst",
      env.CHAT_RATE_LIMIT_MAX ?? 20,
      env.CHAT_RATE_LIMIT_WINDOW_MS ?? 60_000,
    ),
    chatSessionLimiter: rateLimiter("chat-session", env.CHAT_SESSION_HOURLY_MAX, HOUR_MS),
    chatIpHourlyLimiter: rateLimiter("chat-ip-hour", env.CHAT_IP_HOURLY_MAX, HOUR_MS),
    loginRateLimiter: rateLimiter("login", env.LOGIN_MAX_ATTEMPTS, env.LOGIN_WINDOW_MS),
    accountLoginRateLimiter: rateLimiter("login-account", env.LOGIN_ACCOUNT_HOURLY_MAX, HOUR_MS),
    productPhotoReader: models.photo ? new LlmProductPhotoReader(models.photo) : null,
    faultPhotoReader: models.chatPhoto ? new LlmFaultPhotoReader(models.chatPhoto) : null,
    chatPhotoLimiter: rateLimiter("chat-photo", env.CHAT_PHOTO_HOURLY_MAX, HOUR_MS),
    chatPhotoDayLimiter: rateLimiter("chat-photo-day", env.CHAT_PHOTOS_PER_DAY, DAY_MS),
    // shortcut: per instance, like the analytics beacons below; the MCP tools only
    // read cached public data. Move to rateLimiter() if someone hammers it.
    mcpRateLimiter: new InMemoryRateLimiter({
      maxRequests: env.MCP_RATE_LIMIT_PER_MIN,
      windowMs: 60_000,
    }),
    // shortcut: analytics beacons stay per instance to keep them off the
    // free Redis command budget; move to rateLimiter() if beacon spam shows up.
    eventsRateLimiter: new InMemoryRateLimiter({
      maxRequests: env.EVENTS_RATE_LIMIT_PER_MIN,
      windowMs: 60_000,
    }),
  };
}

/** The application container singleton. */
export const container: Container = buildContainer();
