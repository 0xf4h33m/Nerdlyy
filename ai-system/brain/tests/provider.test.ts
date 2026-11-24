import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiProvider } from '../src/adapters/model/gemini.js';
import { OpenAICompatibleProvider } from '../src/adapters/model/openai-compatible.js';
import { ConfiguredModelRouter } from '../src/adapters/model/router.js';
import { ModelGateway } from '../src/application/model-gateway.js';
import { BrainError } from '../src/domain/errors.js';
import { ModelAnswerSchema } from '../src/contracts/index.js';
import type { ModelProvider, ModelRequest } from '../src/ports/index.js';

afterEach(() => vi.unstubAllGlobals());

const request: ModelRequest = {
  messages: [
    { role: 'system', content: 'Answer as JSON.' },
    { role: 'user', content: 'Explain inertia.' },
  ],
  maxOutputTokens: 200,
  responseSchema: ModelAnswerSchema,
  task: 'response',
  reasoningDepth: 'balanced',
  signal: new AbortController().signal,
};

describe('model providers and routing', () => {
  it('sends credentials and JSON settings to OpenAI-compatible APIs', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"text":"An object keeps its motion unless a force changes it."}' } }],
      usage: { prompt_tokens: 12, completion_tokens: 14 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAICompatibleProvider({
      providerId: 'openai', baseUrl: 'https://models.example/v1', apiKey: 'server-side-test-key', model: 'model-test',
    });
    const result = await provider.generate(request);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://models.example/v1/chat/completions');
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer server-side-test-key');
    expect(JSON.parse(String(init?.body))).toMatchObject({ model: 'model-test', response_format: { type: 'json_schema', json_schema: { strict: false, schema: { properties: { visuals: { type: 'array' } } } } } });
    expect(result).toMatchObject({ provider: 'openai', model: 'model-test', usage: { inputTokens: 12, outputTokens: 14 } });
  });

  it('streams OpenAI-compatible structured output over SSE and collects usage', async () => {
    const generated = JSON.stringify({ text: 'A streamed answer.', contextUpdate: { summary: null }, visuals: [] });
    const frames = [
      { choices: [{ delta: { content: generated.slice(0, 17) } }] },
      { choices: [{ delta: { content: generated.slice(17) } }] },
      { choices: [], usage: { prompt_tokens: 9, completion_tokens: 13 } },
    ].map((event) => `data: ${JSON.stringify(event)}\r\n\r\n`).join('') + 'data: [DONE]\r\n\r\n';
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(frames, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAICompatibleProvider({
      providerId: 'openai', baseUrl: 'https://models.example/v1', apiKey: 'server-side-test-key', model: 'model-test',
    });
    const chunks: string[] = [];
    const result = await provider.stream(request, (chunk) => { chunks.push(chunk); });
    expect(chunks.join('')).toBe(generated);
    expect(result).toMatchObject({ text: generated, usage: { inputTokens: 9, outputTokens: 13 } });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({ stream: true, stream_options: { include_usage: true } });
  });

  it('maps Gemini contents and keeps its key in a request header', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"text":"Inertia resists a change in motion."}' }] } }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 11 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-test' });
    const result = await provider.generate(request);
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe('https://models.example/v1beta/models/gemini-test:generateContent');
    expect(new Headers(init?.headers).get('x-goog-api-key')).toBe('gemini-test-key');
    expect(JSON.parse(String(init?.body))).toMatchObject({
      systemInstruction: { parts: [{ text: 'Answer as JSON.' }] },
      contents: [{ role: 'user', parts: [{ text: 'Explain inertia.' }] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: expect.objectContaining({ properties: expect.objectContaining({ visuals: expect.objectContaining({ type: 'array' }) }) }), maxOutputTokens: 200 },
    });
    expect(result).toMatchObject({ provider: 'gemini', model: 'gemini-test', usage: { inputTokens: 10, outputTokens: 11 } });
  });

  it('streams Gemini structured output and normalizes the stream endpoint', async () => {
    const generated = JSON.stringify({ text: 'A Gemini stream.', contextUpdate: { summary: null }, visuals: [] });
    const frames = [
      { candidates: [{ content: { parts: [{ text: generated.slice(0, 12) }] } }] },
      { candidates: [{ content: { parts: [{ text: generated.slice(12) }] } }], usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 10 } },
    ].map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(frames, { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-test' });
    const chunks: string[] = [];
    const result = await provider.stream(request, (chunk) => { chunks.push(chunk); });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://models.example/v1beta/models/gemini-test:streamGenerateContent?alt=sse');
    expect(chunks.join('')).toBe(generated);
    expect(result.usage).toEqual({ inputTokens: 7, outputTokens: 10 });
  });

  it('normalizes malformed provider JSON without exposing the provider response body', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response('secret provider error details', { status: 200 })));
    const provider = new OpenAICompatibleProvider({
      providerId: 'openai', baseUrl: 'https://models.example/v1', apiKey: 'server-side-test-key', model: 'model-test',
    });
    await expect(provider.generate(request)).rejects.toMatchObject({
      name: 'BrainError', code: 'INVALID_MODEL_OUTPUT', message: 'The model provider returned malformed JSON.',
    });
  });

  it('normalizes rate limits and transient provider timeouts to typed retryable errors', async () => {
    const provider = new OpenAICompatibleProvider({
      providerId: 'openai', baseUrl: 'https://models.example/v1', apiKey: 'server-side-test-key', model: 'model-test',
    });
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response('private provider detail', { status: 429 })));
    await expect(provider.generate(request)).rejects.toMatchObject({ code: 'RATE_LIMITED', retryable: true });
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response('private provider detail', { status: 504 })));
    await expect(provider.generate(request)).rejects.toMatchObject({ code: 'PROVIDER_TIMEOUT', retryable: true });
  });

  it('routes fast work toward efficiency and deep work toward model quality', () => {
    const economical: ModelProvider = { providerId: 'economical', modelId: 'quick', async generate() { throw new Error('unused'); } };
    const highQuality: ModelProvider = { providerId: 'quality', modelId: 'reasoning', async generate() { throw new Error('unused'); } };
    const router = new ConfiguredModelRouter([
      { provider: economical, quality: 0.65, latency: 0.95, costEfficiency: 0.98 },
      { provider: highQuality, quality: 1, latency: 0.3, costEfficiency: 0.2 },
    ]);
    expect(router.select({ task: 'response', reasoningDepth: 'fast', maxOutputTokens: 100 })[0]?.providerId).toBe('economical');
    expect(router.select({ task: 'analysis', reasoningDepth: 'deep', maxOutputTokens: 300 })[0]?.providerId).toBe('quality');
  });

  it('fails over to a configured provider when a route is temporarily unavailable', async () => {
    const failing: ModelProvider = {
      providerId: 'primary', modelId: 'temporarily-down',
      async generate() { throw new BrainError('PROVIDER_UNAVAILABLE', 'Unavailable.', true); },
    };
    const fallback: ModelProvider = {
      providerId: 'fallback', modelId: 'available',
      async generate() {
        return {
          text: JSON.stringify({ text: 'Fallback answer.', contextUpdate: { summary: null }, visuals: [] }), provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 12, outputTokens: 8, estimatedCostUsd: 0 },
        };
      },
    };
    const router = new ConfiguredModelRouter([
      { provider: failing, quality: 0.5, latency: 1, costEfficiency: 1 },
      { provider: fallback, quality: 0.8, latency: 0.6, costEfficiency: 0.7 },
    ]);
    const gateway = new ModelGateway(router, {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });
    const result = await gateway.generate({ messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'balanced' });
    expect(result.answer.text).toBe('Fallback answer.');
    expect(result.raw.provider).toBe('fallback');
    expect(result.fallbackUsed).toBe(true);
  });

  it('fails over when a provider returns a schema-valid JSON object with a blank answer', async () => {
    const blank: ModelProvider = {
      providerId: 'primary', modelId: 'blank',
      async generate() {
        return { text: '{"text":"   ","contextUpdate":{"summary":null},"visuals":[]}', provider: this.providerId, model: this.modelId, usage: { inputTokens: 8, outputTokens: 2 } };
      },
    };
    const valid: ModelProvider = {
      providerId: 'fallback', modelId: 'valid',
      async generate() {
        return { text: '{"text":"Valid answer.","contextUpdate":{"summary":null},"visuals":[]}', provider: this.providerId, model: this.modelId, usage: { inputTokens: 8, outputTokens: 4 } };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: blank, quality: 1, latency: 1, costEfficiency: 1 },
      { provider: valid, quality: 0.5, latency: 0.5, costEfficiency: 0.5 },
    ]), {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });
    await expect(gateway.generate({ messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'fast' }))
      .resolves.toMatchObject({ answer: { text: 'Valid answer.' }, fallbackUsed: true });
  });

  it('emits only the decoded top-level text field and resets provisional text before provider fallback', async () => {
    const streaming: ModelProvider = {
      providerId: 'primary', modelId: 'streaming',
      async generate() { throw new Error('stream path expected'); },
      async stream(_request, onDelta) {
        await onDelta('{"contextUpdate":{"summary":null},"text":"Partial \\"quote\\"');
        await onDelta(' answer.","visuals":[]}');
        return {
          text: '{"text":"Partial \\"quote\\" answer.","contextUpdate":{"summary":null}}',
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 8, outputTokens: 8 },
        };
      },
    };
    const fallback: ModelProvider = {
      providerId: 'fallback', modelId: 'available',
      async generate() {
        return {
          text: JSON.stringify({ text: 'Fallback answer.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 8, outputTokens: 5 },
        };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: streaming, quality: 1, latency: 1, costEfficiency: 1 },
      { provider: fallback, quality: 0.8, latency: 0.8, costEfficiency: 0.8 },
    ]), {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });
    const deltas: string[] = [];
    const resets: string[] = [];
    const result = await gateway.generate({
      messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'fast',
      stream: { onTextDelta: (delta) => { deltas.push(delta); }, onReset: (reason) => { resets.push(reason); } },
    });
    expect(result.answer.text).toBe('Fallback answer.');
    expect(deltas.join('')).toBe('Partial "quote" answer.');
    expect(resets).toEqual(['provider-fallback']);
  });

  it('keeps Groq on its non-streaming path when configured for JSON Schema mode', async () => {
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1', apiKey: 'groq-test-key', model: 'model-test', structuredOutputMode: 'json-schema',
    });
    expect(provider.supportsStreaming()).toBe(false);
  });

  it('cancels a streamed provider request and clears its provisional text', async () => {
    let markPartial = (): void => {};
    const partial = new Promise<void>((resolve) => { markPartial = resolve; });
    const provider: ModelProvider = {
      providerId: 'streaming', modelId: 'slow-stream',
      async generate() { throw new Error('stream path expected'); },
      async stream(modelRequest, onDelta) {
        await onDelta('{"text":"partial answer');
        markPartial();
        return new Promise((_resolve, reject) => {
          modelRequest.signal.addEventListener('abort', () => reject(modelRequest.signal.reason), { once: true });
        });
      },
    };
    const gateway = new ModelGateway(provider, {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });
    const controller = new AbortController();
    const resets: string[] = [];
    const output = gateway.generate({
      messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'fast', signal: controller.signal,
      stream: { onTextDelta() {}, onReset: (reason) => { resets.push(reason); } },
    });
    await partial;
    controller.abort();
    await expect(output).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(resets).toEqual(['provider-failure']);
  });
});
