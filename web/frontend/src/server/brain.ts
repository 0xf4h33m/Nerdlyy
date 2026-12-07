import 'server-only';
import {
  createBrain,
  createModelProvider,
  ConfiguredModelRouter,
  StaticCapabilityRegistry,
  type Brain,
  type BrainEvent,
  type EventPublisher,
  type Logger,
  type ModelRoute,
  type Principal,
  createMemoryRepositories,
} from '@nerdlyy/brain';
import type { BrainDb } from './brain-repositories';
import { createSupabaseBrainRepositories } from './brain-repositories';
import { createPathsAdminClient } from './paths-admin';
import { CLASSROOM_RESPONSE_MODEL_PRIORITIES } from './classroom-model-routing';

const brainLogger: Logger = {
  debug(fields, message) {
    if (process.env.NODE_ENV !== 'production') console.debug(`[Nerdlyy Brain] ${message}`, fields);
  },
  info(fields, message) {
    console.info(`[Nerdlyy Brain] ${message}`, fields);
  },
  warn(fields, message) {
    console.warn(`[Nerdlyy Brain] ${message}`, fields);
  },
  error(fields, message) {
    console.error(`[Nerdlyy Brain] ${message}`, fields);
  },
};

export const nerdlyyPrincipal = (userId: string): Principal => ({
  applicationId: 'nerdlyy-web',
  tenantId: 'default',
  userId,
  roles: ['student'],
});

export const nerdlyyGuestPrincipal = (requestId: string): Principal => ({
  applicationId: 'nerdlyy-web',
  tenantId: 'guest',
  userId: 'guest-' + requestId,
  roles: ['guest'],
});

export function createNerdlyyBrain(
  publish?: (event: BrainEvent) => Promise<void>,
  options: { allowMockProvider?: boolean; ephemeralStorage?: boolean; maxOutputTokens?: number; maxCostUsd?: number; preferGeminiForResponses?: boolean; geminiModel?: string; modelTimeoutMs?: number; providerAttemptTimeoutMs?: number } = {},
  db?: BrainDb,
): Brain {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const compatProvider = process.env.MODEL_PROVIDER;
  const compatKey = process.env.MODEL_API_KEY?.trim();
  const useSessionOnlyMock = options.allowMockProvider && !groqKey && !geminiKey && (!compatProvider || !compatKey);
  const groq = groqKey ? createModelProvider({
    provider: 'groq',
    apiKey: groqKey,
    baseUrl: 'https://api.groq.com/openai/v1',
    model: process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-120b',
  }) : undefined;
  // GPT-OSS 120B rejects JSON-schema analysis on Groq with tool_use_failed and
  // returns partial JSON in json_object mode. Qwen follows the compact
  // IntentAnalysis schema reliably, so keep analysis on its own model. Classroom
  // answers prefer stable Gemini first and retain Qwen as an independent backup.
  const groqAnalysisModel = (process.env.GROQ_ANALYSIS_MODEL?.trim() || 'qwen/qwen3.8-27b');
  const groqAnalysis = groqKey && !/^(off|none|disabled)$/i.test(groqAnalysisModel)
    ? createModelProvider({
      provider: 'groq',
      apiKey: groqKey,
      baseUrl: 'https://api.groq.com/openai/v1',
      model: groqAnalysisModel,
    })
    : undefined;
  const gemini = geminiKey ? createModelProvider({
    provider: 'gemini',
    apiKey: geminiKey,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: options.geminiModel?.trim() || process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
  }) : undefined;
  const compatDefaults = {
    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4.1-mini' },
    groq: { baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b' },
    gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta', model: 'gemini-3.8-flash' },
  } as const;
  const compatProviderName = compatProvider === 'openai' || compatProvider === 'groq' || compatProvider === 'gemini'
    ? compatProvider
    : undefined;
  if (compatProvider && !compatProviderName && !groq && !gemini && !useSessionOnlyMock) {
    throw new Error('MODEL_PROVIDER must be one of: openai, groq, gemini.');
  }
  const compatProviderConfig = !groq && !gemini && !useSessionOnlyMock && compatKey && compatProviderName
    ? createModelProvider({
      provider: compatProviderName,
      apiKey: compatKey,
      baseUrl: process.env.MODEL_BASE_URL?.trim() || compatDefaults[compatProviderName].baseUrl,
      model: process.env.MODEL_NAME?.trim() || compatDefaults[compatProviderName].model,
    })
    : undefined;
  const brainTimeoutMs = options.modelTimeoutMs ?? Number(process.env.BRAIN_TIMEOUT_MS || 30_000);
  const providerAttemptTimeoutMs = options.providerAttemptTimeoutMs ?? Number(process.env.BRAIN_PROVIDER_ATTEMPT_TIMEOUT_MS || 18_000);
  // Explicit priority beats the quality/latency score. Classroom responses prefer
  // schema-reliable Groq Qwen and retain Gemini as an independent provider fallback.
  // Other Brain workflows keep their existing provider routing.
  const routes: ModelRoute[] = [];
  if (groqAnalysis) {
    routes.push({
      provider: groqAnalysis,
      tasks: ['analysis'],
      priority: 30,
      quality: 0.86,
      latency: 0.97,
      costEfficiency: 0.95,
    });
    if (options.preferGeminiForResponses) {
      routes.push({
        provider: groqAnalysis,
        tasks: ['response'],
        priority: CLASSROOM_RESPONSE_MODEL_PRIORITIES.qwenFallback,
        quality: 0.90,
        latency: 0.90,
        costEfficiency: 0.92,
      });
    }
  }
  if (groq) {
    // The classroom's GPT-OSS route has been observed returning invalid ModelAnswer JSON.
    // Keep it available for intent analysis; Qwen remains the independent
    // classroom-response backup behind stable Gemini.
    routes.push({
      provider: groq,
      ...(options.preferGeminiForResponses ? { tasks: ['analysis'] as const } : {}),
      priority: 20, quality: 0.90, latency: 0.95, costEfficiency: 0.88,
    });
  }
  if (gemini) {
    if (options.preferGeminiForResponses) {
      // Gemini is the stable classroom-response primary and an analysis
      // backup if Groq is unavailable or misconfigured.
      routes.push({ provider: gemini, tasks: ['response'], priority: CLASSROOM_RESPONSE_MODEL_PRIORITIES.geminiPrimary, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
      routes.push({ provider: gemini, tasks: ['analysis'], priority: 10, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
    } else {
      routes.push({ provider: gemini, priority: 10, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
    }
  }
  if (compatProviderConfig) {
    routes.push({ provider: compatProviderConfig, priority: 0, quality: 0.85, latency: 0.75, costEfficiency: 0.80 });
  }
  const providerAdapter = useSessionOnlyMock
    ? createModelProvider({ provider: 'mock' })
    : routes.length > 0
      ? new ConfiguredModelRouter(routes)
      : undefined;
  if (!providerAdapter) {
    throw new Error('Set GROQ_API_KEY and GEMINI_API_KEY, or configure a supported MODEL_PROVIDER and MODEL_API_KEY.');
  }
  if (!db && !options.ephemeralStorage) throw new Error('An authenticated Supabase client or request-scoped memory store is required.');
  const events: EventPublisher = { publish: async (event) => publish?.(event) };
  const repositories = db ? createSupabaseBrainRepositories(db, createPathsAdminClient()) : createMemoryRepositories();

  return createBrain({
    modelProvider: providerAdapter,
    repositories,
    logger: brainLogger,
    configuration: {
      turnTimeoutMs: Number(process.env.BRAIN_TURN_TIMEOUT_MS || 55_000),
      modelGateway: {
        timeoutMs: brainTimeoutMs,
        providerAttemptTimeoutMs: Math.min(providerAttemptTimeoutMs, brainTimeoutMs),
        maxInputTokens: Number(process.env.BRAIN_MAX_INPUT_TOKENS || 12_000),
        maxOutputTokens: options.maxOutputTokens ?? Number(process.env.BRAIN_MAX_OUTPUT_TOKENS || 1_400),
        maxCostUsd: options.maxCostUsd ?? Number(process.env.BRAIN_MAX_COST_USD || 0.05),
        inputUsdPerMillionTokens: Number(process.env.BRAIN_INPUT_USD_PER_MILLION || 1),
        outputUsdPerMillionTokens: Number(process.env.BRAIN_OUTPUT_USD_PER_MILLION || 4),
        // Retry one transient provider/network failure before failing over.
        maxRetries: 1,
      },
      contextMessageLimit: 14,
      learnerMemoryLimit: 16,
    },
    capabilities: new StaticCapabilityRegistry(['show_graph', 'show_diagram', 'show_simulation']),
    teachingProfile: { id: 'nerdlyy-student', responseStyle: 'clear, encouraging, and focused on understanding' },
    events,
  });
}
