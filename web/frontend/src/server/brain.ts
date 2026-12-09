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
import { AGENT_RESPONSE_MODEL_PRIORITIES, CLASSROOM_RESPONSE_MODEL_PRIORITIES } from './classroom-model-routing';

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

/** Numeric env fallbacks with NaN guards: `Number('garbage')` silently became
    NaN and broke timeouts/token budgets (or threw deep inside the gateway). */
function positiveIntEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value?.trim());
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function nonNegativeNumberEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value?.trim());
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/** Comma-separated ordered model failover list. Set to off/none/disabled to opt out. */
function modelFallbackListEnv(value: string | undefined, defaults: readonly string[] = []): string[] {
  const configured = value?.trim();
  if (!configured) return [...new Set(defaults.map((model) => model.trim()).filter(Boolean))].slice(0, 8);
  if (/^(off|none|disabled)$/iu.test(configured)) return [];
  return [...new Set(configured.split(',').map((model) => model.trim()).filter(Boolean))].slice(0, 8);
}

export function createNerdlyyBrain(
  publish?: (event: BrainEvent) => Promise<void>,
  options: { allowMockProvider?: boolean; ephemeralStorage?: boolean; maxOutputTokens?: number; maxCostUsd?: number; preferGeminiForResponses?: boolean; preferGroqForResponses?: boolean; geminiModel?: string; modelTimeoutMs?: number; providerAttemptTimeoutMs?: number } = {},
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
  // Keep production fallbacks on stable/GA model IDs. Environment-provided
  // lists replace these defaults and preserve the listed order.
  const groqFallbackModelIds = modelFallbackListEnv(
    process.env.GROQ_FALLBACK_MODELS,
    ['openai/gpt-oss-20b'],
  ).filter((model) => model !== groq?.modelId && model !== groqAnalysis?.modelId);
  const geminiFallbackModelIds = modelFallbackListEnv(
    process.env.GEMINI_FALLBACK_MODELS,
    ['gemini-3.5-flash-lite'],
  ).filter((model) => model !== gemini?.modelId);
  const groqFallbacks = groqKey ? groqFallbackModelIds.map((model) => createModelProvider({
    provider: 'groq', apiKey: groqKey, baseUrl: 'https://api.groq.com/openai/v1', model,
  })) : [];
  const geminiFallbacks = geminiKey ? geminiFallbackModelIds.map((model) => createModelProvider({
    provider: 'gemini', apiKey: geminiKey, baseUrl: 'https://generativelanguage.googleapis.com/v1beta', model,
  })) : [];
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
  const compatBaseUrl = compatProviderName
    ? process.env.MODEL_BASE_URL?.trim() || compatDefaults[compatProviderName].baseUrl
    : undefined;
  const compatModel = compatProviderName
    ? process.env.MODEL_NAME?.trim() || compatDefaults[compatProviderName].model
    : undefined;
  const compatProviderConfig = !groq && !gemini && !useSessionOnlyMock && compatKey && compatProviderName && compatBaseUrl && compatModel
    ? createModelProvider({
      provider: compatProviderName,
      apiKey: compatKey,
      baseUrl: compatBaseUrl,
      model: compatModel,
    })
    : undefined;
  const compatFallbackDefaults = compatProviderName === 'groq'
    ? ['openai/gpt-oss-20b']
    : compatProviderName === 'gemini'
      ? ['gemini-3.5-flash-lite']
      : [];
  const compatFallbackModelIds = modelFallbackListEnv(
    process.env.MODEL_FALLBACK_MODELS,
    compatFallbackDefaults,
  ).filter((model) => model !== compatProviderConfig?.modelId);
  const compatFallbacks = compatProviderConfig && compatKey && compatProviderName && compatBaseUrl
    ? compatFallbackModelIds.map((model) => createModelProvider({
      provider: compatProviderName,
      apiKey: compatKey,
      baseUrl: compatBaseUrl,
      model,
    }))
    : [];
  const brainTimeoutMs = options.modelTimeoutMs ?? positiveIntEnv(process.env.BRAIN_TIMEOUT_MS, 30_000);
  const providerAttemptTimeoutMs = options.providerAttemptTimeoutMs ?? positiveIntEnv(process.env.BRAIN_PROVIDER_ATTEMPT_TIMEOUT_MS, 18_000);
  // Explicit priority beats the quality/latency score. Each workflow may choose
  // its own response primary while retaining the other configured provider routes.
  // Agent uses Groq Qwen first; classroom keeps its existing Gemini-first routing.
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
    if (options.preferGroqForResponses) {
      // Agent responses use schema-reliable Qwen as the first response route.
      // Gemini is retained below as an independent provider fallback.
      routes.push({
        provider: groqAnalysis,
        tasks: ['response'],
        priority: AGENT_RESPONSE_MODEL_PRIORITIES.qwenPrimary,
        quality: 0.92,
        latency: 0.92,
        costEfficiency: 0.94,
      });
    } else if (options.preferGeminiForResponses) {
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
    // GPT-OSS remains a secondary route. If this model is retired or rejects
    // this task's schema, the gateway advances to the next Groq model.
    routes.push({
      provider: groq,
      ...((options.preferGeminiForResponses || options.preferGroqForResponses) ? { tasks: ['analysis'] as const } : {}),
      priority: 20, quality: 0.90, latency: 0.95, costEfficiency: 0.88,
    });
    if (options.preferGeminiForResponses || options.preferGroqForResponses) {
      routes.push({
        provider: groq,
        tasks: ['response'],
        priority: options.preferGroqForResponses ? AGENT_RESPONSE_MODEL_PRIORITIES.groqSecondary : 35,
        quality: 0.88,
        latency: 0.92,
        costEfficiency: 0.93,
      });
    }
  }
  groqFallbacks.forEach((provider, index) => {
    routes.push({
      provider,
      ...((options.preferGeminiForResponses || options.preferGroqForResponses) ? { tasks: ['response'] as const } : {}),
      priority: options.preferGroqForResponses ? AGENT_RESPONSE_MODEL_PRIORITIES.groqFallback - index : (options.preferGeminiForResponses ? 30 : 15) - index,
      quality: 0.84,
      latency: 0.94,
      costEfficiency: 0.97,
    });
    if (options.preferGeminiForResponses || options.preferGroqForResponses) {
      routes.push({
        provider,
        tasks: ['analysis'],
        priority: 15 - index,
        quality: 0.84,
        latency: 0.94,
        costEfficiency: 0.97,
      });
    }
  });
  if (gemini) {
    if (options.preferGeminiForResponses) {
      // Gemini is the classroom-response primary; its stable Flash-Lite sibling
      // is tried before switching to the independent Groq provider.
      routes.push({ provider: gemini, tasks: ['response'], priority: CLASSROOM_RESPONSE_MODEL_PRIORITIES.geminiPrimary, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
      routes.push({ provider: gemini, tasks: ['analysis'], priority: 10, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
      geminiFallbacks.forEach((provider, index) => {
        routes.push({ provider, tasks: ['response'], priority: 45 - index, quality: 0.90, latency: 0.96, costEfficiency: 0.96 });
        routes.push({ provider, tasks: ['analysis'], priority: 9 - index, quality: 0.90, latency: 0.96, costEfficiency: 0.96 });
      });
    } else if (options.preferGroqForResponses) {
      // Keep Gemini and Flash-Lite available after the preferred Groq routes.
      routes.push({ provider: gemini, tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.geminiFallback, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
      routes.push({ provider: gemini, tasks: ['analysis'], priority: 10, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
      geminiFallbacks.forEach((provider, index) => {
        routes.push({ provider, tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.geminiModelFallback - index, quality: 0.90, latency: 0.96, costEfficiency: 0.96 });
        routes.push({ provider, tasks: ['analysis'], priority: 9 - index, quality: 0.90, latency: 0.96, costEfficiency: 0.96 });
      });
    } else {
      routes.push({ provider: gemini, priority: 10, quality: 0.95, latency: 0.80, costEfficiency: 0.70 });
      geminiFallbacks.forEach((provider, index) => {
        routes.push({ provider, priority: 9 - index, quality: 0.90, latency: 0.96, costEfficiency: 0.96 });
      });
    }
  }
  if (compatProviderConfig) {
    routes.push({ provider: compatProviderConfig, priority: 20, quality: 0.85, latency: 0.75, costEfficiency: 0.80 });
    compatFallbacks.forEach((provider, index) => {
      routes.push({ provider, priority: 19 - index, quality: 0.84, latency: 0.90, costEfficiency: 0.95 });
    });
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
      turnTimeoutMs: positiveIntEnv(process.env.BRAIN_TURN_TIMEOUT_MS, 55_000),
      modelGateway: {
        timeoutMs: brainTimeoutMs,
        providerAttemptTimeoutMs: Math.min(providerAttemptTimeoutMs, brainTimeoutMs),
        maxInputTokens: positiveIntEnv(process.env.BRAIN_MAX_INPUT_TOKENS, 12_000),
        maxOutputTokens: options.maxOutputTokens ?? positiveIntEnv(process.env.BRAIN_MAX_OUTPUT_TOKENS, 1_400),
        maxCostUsd: options.maxCostUsd ?? nonNegativeNumberEnv(process.env.BRAIN_MAX_COST_USD, 0.05),
        inputUsdPerMillionTokens: nonNegativeNumberEnv(process.env.BRAIN_INPUT_USD_PER_MILLION, 1),
        outputUsdPerMillionTokens: nonNegativeNumberEnv(process.env.BRAIN_OUTPUT_USD_PER_MILLION, 4),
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
