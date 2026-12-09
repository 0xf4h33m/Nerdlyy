import { describe, expect, it } from 'vitest';
import { ConfiguredModelRouter, type ModelProvider } from '@nerdlyy/brain';
import { AGENT_RESPONSE_MODEL_PRIORITIES, CLASSROOM_RESPONSE_MODEL_PRIORITIES } from './classroom-model-routing';

describe('Classroom response model routing', () => {
  it('tries stable Gemini before the Groq Qwen preview fallback', () => {
    expect(CLASSROOM_RESPONSE_MODEL_PRIORITIES.geminiPrimary)
      .toBeGreaterThan(CLASSROOM_RESPONSE_MODEL_PRIORITIES.qwenFallback);
  });
});

describe('Nerdlyy Agent response model routing', () => {
  it('prefers Groq Qwen, then Groq backups, before Gemini fallbacks', () => {
    expect(AGENT_RESPONSE_MODEL_PRIORITIES.qwenPrimary)
      .toBeGreaterThan(AGENT_RESPONSE_MODEL_PRIORITIES.groqSecondary);
    expect(AGENT_RESPONSE_MODEL_PRIORITIES.groqSecondary)
      .toBeGreaterThan(AGENT_RESPONSE_MODEL_PRIORITIES.groqFallback);
    expect(AGENT_RESPONSE_MODEL_PRIORITIES.groqFallback)
      .toBeGreaterThan(AGENT_RESPONSE_MODEL_PRIORITIES.geminiFallback);
    expect(AGENT_RESPONSE_MODEL_PRIORITIES.geminiFallback)
      .toBeGreaterThan(AGENT_RESPONSE_MODEL_PRIORITIES.geminiModelFallback);
    expect(CLASSROOM_RESPONSE_MODEL_PRIORITIES.geminiPrimary)
      .toBeGreaterThan(CLASSROOM_RESPONSE_MODEL_PRIORITIES.qwenFallback);
  });

  it('selects the Qwen route before same-provider and cross-provider fallbacks', () => {
    const provider = (providerId: string, modelId: string): ModelProvider => ({
      providerId,
      modelId,
      generate: async () => ({
        text: '{}',
        provider: providerId,
        model: modelId,
        usage: { inputTokens: 1, outputTokens: 1 },
      }),
    });
    const routes = new ConfiguredModelRouter([
      { provider: provider('groq', 'qwen-primary'), tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.qwenPrimary, quality: 0.92, latency: 0.92, costEfficiency: 0.94 },
      { provider: provider('groq', 'gpt-oss-secondary'), tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.groqSecondary, quality: 0.88, latency: 0.92, costEfficiency: 0.93 },
      { provider: provider('groq', 'gpt-oss-fallback'), tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.groqFallback, quality: 0.84, latency: 0.94, costEfficiency: 0.97 },
      { provider: provider('gemini', 'gemini-fallback'), tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.geminiFallback, quality: 0.95, latency: 0.80, costEfficiency: 0.70 },
      { provider: provider('gemini', 'gemini-lite-fallback'), tasks: ['response'], priority: AGENT_RESPONSE_MODEL_PRIORITIES.geminiModelFallback, quality: 0.90, latency: 0.96, costEfficiency: 0.96 },
    ]);

    expect(routes.select({ task: 'response', reasoningDepth: 'balanced', maxOutputTokens: 512 })
      .map((selected) => selected.modelId))
      .toEqual(['qwen-primary', 'gpt-oss-secondary', 'gpt-oss-fallback', 'gemini-fallback', 'gemini-lite-fallback']);
  });
});
