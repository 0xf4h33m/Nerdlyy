import 'server-only';
import {
  createBrain,
  createModelProvider,
  ConfiguredModelRouter,
  StaticCapabilityRegistry,
  type Brain,
  type BrainEvent,
  type EventPublisher,
  type Principal,
  createMemoryRepositories,
} from '@nerdlyy/brain';
import type { BrainDb } from './brain-repositories';
import { createSupabaseBrainRepositories } from './brain-repositories';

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
  options: { allowMockProvider?: boolean; ephemeralStorage?: boolean } = {},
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
  const gemini = geminiKey ? createModelProvider({
    provider: 'gemini',
    apiKey: geminiKey,
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    model: process.env.GEMINI_MODEL?.trim() || 'gemini-3.8-flash',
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
  const providerAdapter = useSessionOnlyMock
    ? createModelProvider({ provider: 'mock' })
    : groq && gemini
      ? new ConfiguredModelRouter([
        { provider: gemini, quality: 0.95, latency: 0.80, costEfficiency: 0.70 },
        { provider: groq, quality: 0.88, latency: 0.95, costEfficiency: 0.88 },
      ])
      : groq || gemini || compatProviderConfig;
  if (!providerAdapter) {
    throw new Error('Set GROQ_API_KEY and GEMINI_API_KEY, or configure a supported MODEL_PROVIDER and MODEL_API_KEY.');
  }
  if (!db && !options.ephemeralStorage) throw new Error('An authenticated Supabase client or request-scoped memory store is required.');
  const events: EventPublisher = { publish: async (event) => publish?.(event) };
  const repositories = db ? createSupabaseBrainRepositories(db) : createMemoryRepositories();

  return createBrain({
    modelProvider: providerAdapter,
    repositories,
    configuration: {
      modelGateway: {
        timeoutMs: Number(process.env.BRAIN_TIMEOUT_MS || 30_000),
        maxInputTokens: Number(process.env.BRAIN_MAX_INPUT_TOKENS || 12_000),
        maxOutputTokens: Number(process.env.BRAIN_MAX_OUTPUT_TOKENS || 1_400),
        maxCostUsd: Number(process.env.BRAIN_MAX_COST_USD || 0.05),
        inputUsdPerMillionTokens: Number(process.env.BRAIN_INPUT_USD_PER_MILLION || 1),
        outputUsdPerMillionTokens: Number(process.env.BRAIN_OUTPUT_USD_PER_MILLION || 4),
        maxRetries: 0,
      },
      contextMessageLimit: 14,
      learnerMemoryLimit: 16,
    },
    capabilities: new StaticCapabilityRegistry(['show_graph', 'show_diagram', 'show_simulation']),
    teachingProfile: { id: 'nerdlyy-student', responseStyle: 'clear, encouraging, and focused on understanding' },
    events,
  });
}
