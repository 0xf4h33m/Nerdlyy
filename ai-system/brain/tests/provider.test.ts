import { afterEach, describe, expect, it, vi } from 'vitest';
import { GeminiProvider } from '../src/adapters/model/gemini.js';
import { OpenAICompatibleProvider } from '../src/adapters/model/openai-compatible.js';
import { ConfiguredModelRouter } from '../src/adapters/model/router.js';
import { providerStatusError, readSseJson } from '../src/adapters/model/sse.js';
import { ModelGateway } from '../src/application/model-gateway.js';
import { BrainError } from '../src/domain/errors.js';
import { IntentAnalysisSchema, ModelAnswerSchema } from '../src/contracts/index.js';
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
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(frames, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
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
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 200 },
    });
    expect(JSON.parse(result.text)).toMatchObject({
      text: 'Inertia resists a change in motion.',
      visuals: [],
    });
    expect(result).toMatchObject({ provider: 'gemini', model: 'gemini-test', usage: { inputTokens: 10, outputTokens: 11 } });
  });

  it('omits unsupported sampling parameters for Gemini 3.8 Flash', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"text":"A valid Gemini 3.8 response."}' }] } }],
      usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 10 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-3.8-flash' });
    await provider.generate(request);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.generationConfig).toMatchObject({ responseMimeType: 'application/json', maxOutputTokens: 200 });
    expect(body.generationConfig).not.toHaveProperty('temperature');
    expect(body.generationConfig).not.toHaveProperty('topP');
    expect(body.generationConfig).not.toHaveProperty('topK');
  });

  it('keeps constrained JSON schema for Gemini intent analysis', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: '{"intent":"explanation","objective":"Explain inertia","complexity":"simple","confidence":0.9,"ambiguous":false,"needsClarification":false,"learnerLevel":"unknown","candidateStrategies":[]}' }] } }],
      usageMetadata: { promptTokenCount: 8, candidatesTokenCount: 12 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-test' });
    const analysisRequest: ModelRequest = {
      ...request,
      task: 'analysis',
      responseSchema: IntentAnalysisSchema,
    };
    await provider.generate(analysisRequest);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.generationConfig.responseJsonSchema).toBeDefined();
    expect(body.generationConfig.responseMimeType).toBe('application/json');
  });

  it('streams Gemini structured output and normalizes the stream endpoint', async () => {
    const generated = JSON.stringify({ text: 'A Gemini stream.', contextUpdate: { summary: null }, visuals: [] });
    const frames = [
      { candidates: [{ content: { parts: [{ text: generated.slice(0, 12) }] } }] },
      { candidates: [{ content: { parts: [{ text: generated.slice(12) }] } }], usageMetadata: { promptTokenCount: 7, candidatesTokenCount: 10 } },
    ].map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(frames, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-test' });
    const chunks: string[] = [];
    const result = await provider.stream(request, (chunk) => { chunks.push(chunk); });
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://models.example/v1beta/models/gemini-test:streamGenerateContent?alt=sse');
    expect(chunks.join('')).toBe(generated);
    expect(result.usage).toEqual({ inputTokens: 7, outputTokens: 10 });
  });

  it('keeps valid GPT-OSS text when optional visuals are omitted', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      choices: [{ message: { content: '{"text":"The net force changes an object’s motion."}' } }],
      usage: { prompt_tokens: 12, completion_tokens: 16 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1', apiKey: 'groq-test-key', model: 'openai/gpt-oss-120b',
    });
    const result = await provider.generate(request);
    expect(JSON.parse(result.text)).toEqual({
      text: 'The net force changes an object’s motion.',
      visuals: [],
    });
  });

  it('extracts Qwen JSON after a private thinking block and markdown fence', async () => {
    const modelContent = '<think>private reasoning that must never be shown</think>\n```json\n'
      + JSON.stringify({
        text: 'An identity is true for every allowed value of its variable.',
        contextUpdate: { summary: null, providerMetadata: 'ignored' },
        visuals: 'not-an-array',
      })
      + '\n```\n';
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      choices: [{ message: { content: modelContent } }],
      usage: { prompt_tokens: 18, completion_tokens: 24 },
    }), { status: 200 })));
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1',
      apiKey: 'groq-test-key', model: 'qwen/qwen3.8-27b',
    });
    const result = await provider.generate(request);
    const answer = JSON.parse(result.text) as { text: string; visuals: unknown[] };
    expect(answer.text).toBe('An identity is true for every allowed value of its variable.');
    expect(answer.visuals).toEqual([]);
    expect(result.text).not.toContain('private reasoning');
  });

  it('wraps Nerdlyy Agent reply/actions inside the Brain ModelAnswer text contract', async () => {
    const agentPayload = { reply: 'The fifth line states the identity must hold for every allowed x.', actions: [] };
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify(agentPayload) } }],
      usage: { prompt_tokens: 18, completion_tokens: 24 },
    }), { status: 200 })));
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1',
      apiKey: 'groq-test-key', model: 'qwen/qwen3.8-27b',
    });
    const result = await provider.generate(request);
    const answer = JSON.parse(result.text) as { text: string; visuals: unknown[] };
    expect(JSON.parse(answer.text)).toEqual(agentPayload);
    expect(answer.visuals).toEqual([]);
    expect(answer.text).not.toContain('contextUpdate');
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

  it('classifies provider auth, model, request, rate-limit, and timeout failures without exposing bodies', async () => {
    expect(providerStatusError(401, 'groq')).toMatchObject({
      code: 'PROVIDER_AUTH_FAILED', retryable: false,
      details: { provider: 'groq', upstreamStatus: 401 },
    });
    expect(providerStatusError(404, 'gemini')).toMatchObject({
      code: 'PROVIDER_MODEL_NOT_FOUND', retryable: false,
      details: { provider: 'gemini', upstreamStatus: 404 },
    });
    expect(providerStatusError(422)).toMatchObject({ code: 'PROVIDER_REQUEST_REJECTED', retryable: false });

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

  it('prefers Groq Qwen for classroom responses and keeps Gemini as an independent backup', () => {
    const groq: ModelProvider = { providerId: 'groq', modelId: 'groq-classroom', async generate() { throw new Error('unused'); } };
    const gemini: ModelProvider = { providerId: 'gemini', modelId: 'gemini-classroom', async generate() { throw new Error('unused'); } };
    const router = new ConfiguredModelRouter([
      { provider: groq, tasks: ['response'], priority: 50, quality: 0.9, latency: 0.95, costEfficiency: 0.9 },
      { provider: groq, tasks: ['analysis'], priority: 30, quality: 0.9, latency: 0.95, costEfficiency: 0.9 },
      { provider: gemini, tasks: ['response'], priority: 40, quality: 0.95, latency: 0.8, costEfficiency: 0.7 },
      { provider: gemini, tasks: ['analysis'], priority: 10, quality: 0.95, latency: 0.8, costEfficiency: 0.7 },
    ]);
    expect(router.select({ task: 'response', reasoningDepth: 'fast', maxOutputTokens: 300 }).map((item) => item.providerId))
      .toEqual(['groq', 'gemini']);
    expect(router.select({ task: 'analysis', reasoningDepth: 'fast', maxOutputTokens: 100 }).map((item) => item.providerId))
      .toEqual(['groq', 'gemini']);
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

  it('fails over from a rejected Gemini key to the independent Groq provider', async () => {
    const primary: ModelProvider = {
      providerId: 'gemini', modelId: 'misconfigured',
      async generate() {
        throw new BrainError('PROVIDER_AUTH_FAILED', 'Provider rejected its configuration.', false, {
          details: { provider: 'gemini', upstreamStatus: 401 },
        });
      },
    };
    const fallback: ModelProvider = {
      providerId: 'groq', modelId: 'healthy',
      async generate() {
        return {
          text: JSON.stringify({ text: 'Secondary provider recovered the lesson.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 12, outputTokens: 9, estimatedCostUsd: 0 },
        };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: primary, quality: 1, latency: 1, costEfficiency: 1 },
      { provider: fallback, quality: 0.5, latency: 0.5, costEfficiency: 0.5 },
    ]), {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });

    await expect(gateway.generate({
      messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'fast',
    })).resolves.toMatchObject({
      answer: { text: 'Secondary provider recovered the lesson.' },
      raw: { provider: 'groq' },
      fallbackUsed: true,
    });
  });

  it('skips sibling models that share a failed provider key before using the independent key', async () => {
    const attempts: string[] = [];
    const groqAnalysis: ModelProvider = {
      providerId: 'groq', modelId: 'qwen-analysis',
      async generate() { attempts.push('groq-analysis'); throw new BrainError('PROVIDER_AUTH_FAILED', 'Key rejected.', false); },
    };
    const groqResponse: ModelProvider = {
      providerId: 'groq', modelId: 'gpt-oss-response',
      async generate() { attempts.push('groq-response'); throw new Error('must not retry the same invalid key'); },
    };
    const gemini: ModelProvider = {
      providerId: 'gemini', modelId: 'gemini-analysis',
      async generate() {
        attempts.push('gemini');
        return {
          text: JSON.stringify({ intent: 'explanation', objective: 'Explain inertia', complexity: 'simple', confidence: 0.9, ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 10, outputTokens: 12, estimatedCostUsd: 0 },
        };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: groqAnalysis, tasks: ['analysis'], priority: 30, quality: 0.9, latency: 0.9, costEfficiency: 0.9 },
      { provider: groqResponse, priority: 20, quality: 0.9, latency: 0.9, costEfficiency: 0.9 },
      { provider: gemini, tasks: ['analysis'], priority: 10, quality: 0.9, latency: 0.8, costEfficiency: 0.7 },
    ]), {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });
    const result = await gateway.generateStructured({
      messages: request.messages, maxOutputTokens: 100, responseSchema: IntentAnalysisSchema,
      task: 'analysis', reasoningDepth: 'balanced',
    });
    expect(result.raw.provider).toBe('gemini');
    expect(result.fallbackUsed).toBe(true);
    expect(attempts).toEqual(['groq-analysis', 'gemini']);
  });

  it('tries the next model on the same provider when the selected model is unavailable', async () => {
    const attempts: string[] = [];
    const unavailableModel: ModelProvider = {
      providerId: 'groq',
      modelId: 'retired-qwen-model',
      async generate() {
        attempts.push(this.modelId);
        throw new BrainError('PROVIDER_MODEL_NOT_FOUND', 'The configured model is no longer available.', false);
      },
    };
    const healthyModel: ModelProvider = {
      providerId: 'groq',
      modelId: 'openai/gpt-oss-20b',
      async generate() {
        attempts.push(this.modelId);
        return {
          text: JSON.stringify({ text: 'The backup model answered successfully.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId,
          model: this.modelId,
          usage: { inputTokens: 12, outputTokens: 10, estimatedCostUsd: 0 },
        };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: unavailableModel, priority: 50, quality: 1, latency: 1, costEfficiency: 1 },
      { provider: healthyModel, priority: 40, quality: 0.9, latency: 0.9, costEfficiency: 0.9 },
    ]), {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });

    await expect(gateway.generate({
      messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'balanced',
    })).resolves.toMatchObject({
      answer: { text: 'The backup model answered successfully.' },
      raw: { provider: 'groq', model: 'openai/gpt-oss-20b' },
      fallbackUsed: true,
    });
    expect(attempts).toEqual(['retired-qwen-model', 'openai/gpt-oss-20b']);
  });

  it('retries one transient network failure on the same provider before failing over', async () => {
    let attempts = 0;
    const primary: ModelProvider = {
      providerId: 'groq', modelId: 'qwen-classroom',
      async generate() {
        attempts += 1;
        if (attempts === 1) throw new BrainError('PROVIDER_UNAVAILABLE', 'Temporary connection reset.', true);
        return {
          text: JSON.stringify({ text: 'The provider recovered after a transient failure.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 12, outputTokens: 9, estimatedCostUsd: 0 },
        };
      },
    };
    const gateway = new ModelGateway(primary, {
      timeoutMs: 1_000, providerAttemptTimeoutMs: 500,
      maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 1,
    });
    await expect(gateway.generate({ messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'balanced' }))
      .resolves.toMatchObject({ answer: { text: 'The provider recovered after a transient failure.' }, raw: { provider: 'groq' } });
    expect(attempts).toBe(2);
  });

  it('fails over when the primary provider exceeds its per-attempt timeout', async () => {
    const slow: ModelProvider = {
      providerId: 'primary', modelId: 'slow-primary',
      async generate(modelRequest) {
        await new Promise<void>((_resolve, reject) => {
          modelRequest.signal.addEventListener('abort', () => reject(modelRequest.signal.reason), { once: true });
        });
        throw new Error('unreachable');
      },
    };
    const fallback: ModelProvider = {
      providerId: 'fallback', modelId: 'responsive-secondary',
      async generate() {
        return {
          text: JSON.stringify({ text: 'The secondary provider completed the lesson.', contextUpdate: { summary: null }, visuals: [] }),
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 10, outputTokens: 9, estimatedCostUsd: 0 },
        };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: slow, quality: 1, latency: 1, costEfficiency: 1 },
      { provider: fallback, quality: 0.5, latency: 0.5, costEfficiency: 0.5 },
    ]), {
      timeoutMs: 300, providerAttemptTimeoutMs: 25,
      maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });

    await expect(gateway.generate({
      messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'fast',
    })).resolves.toMatchObject({
      answer: { text: 'The secondary provider completed the lesson.' },
      raw: { provider: 'fallback' },
      fallbackUsed: true,
    });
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

  it('uses constrained Groq analysis and low-effort JSON-object streaming for GPT-OSS', async () => {
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1',
      apiKey: 'groq-test-key', model: 'openai/gpt-oss-120b',
    });
    const analysisRequest: ModelRequest = { ...request, task: 'analysis', responseSchema: IntentAnalysisSchema };
    expect(provider.supportsStreaming(analysisRequest)).toBe(false);
    expect(provider.supportsStreaming(request)).toBe(true);

    const analysisFetch = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({
        intent: 'explanation', objective: 'Explain inertia', complexity: 'simple', confidence: 0.95,
        ambiguous: false, needsClarification: false, learnerLevel: 'unknown', candidateStrategies: [],
      }) } }], usage: { prompt_tokens: 10, completion_tokens: 20 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', analysisFetch);
    await provider.generate(analysisRequest);
    const analysisBody = JSON.parse(String(analysisFetch.mock.calls[0]?.[1]?.body));
    expect(analysisBody).toMatchObject({ response_format: { type: 'json_schema' }, max_completion_tokens: 200, reasoning_effort: 'low', include_reasoning: false });
    expect(analysisBody).not.toHaveProperty('max_tokens');

    const streamed = JSON.stringify({ text: 'Inertia resists a change in motion.', contextUpdate: { summary: null }, visuals: [] });
    const frames = [
      { choices: [{ delta: { content: streamed } }] },
      { choices: [], usage: { prompt_tokens: 10, completion_tokens: 20 } },
    ].map((event) => 'data: ' + JSON.stringify(event) + '\n\n').join('') + 'data: [DONE]\n\n';
    const responseFetch = vi.fn<typeof fetch>(async () => new Response(frames, { status: 200, headers: { 'content-type': 'text/event-stream' } }));
    vi.stubGlobal('fetch', responseFetch);
    const chunks: string[] = [];
    await provider.stream(request, (chunk) => { chunks.push(chunk); });
    expect(chunks.join('')).toBe(streamed);
    const responseBody = JSON.parse(String(responseFetch.mock.calls[0]?.[1]?.body));
    expect(responseBody).toMatchObject({
      response_format: { type: 'json_object' }, max_completion_tokens: 200,
      reasoning_effort: 'low', include_reasoning: false, stream: true,
    });
  });

  it('preserves Groq teaching text while discarding only invalid optional visual scenes', async () => {
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1',
      apiKey: 'groq-test-key', model: 'openai/gpt-oss-120b',
    });
    const malformedVisual = {
      id: 'inertia-scene', educationalPurpose: 'Show inertia', altText: 'A moving ball',
      relatedBlockIds: [], scene: { elements: [{ id: 'ball', type: 'sphere' }] },
    };
    const modelContent = JSON.stringify({
      text: 'Inertia is resistance to a change in motion.',
      visuals: [malformedVisual],
    });
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      choices: [{ message: { content: modelContent } }],
      usage: { prompt_tokens: 12, completion_tokens: 20 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await provider.generate(request);
    const normalized = JSON.parse(result.text) as { text: string; visuals: unknown[] };
    expect(normalized.text).toBe('Inertia is resistance to a change in motion.');
    expect(normalized.visuals).toEqual([]);
  });

  it('normalizes malformed GPT-OSS visuals on the streamed Classroom response path', async () => {
    const provider = new OpenAICompatibleProvider({
      providerId: 'groq', baseUrl: 'https://models.example/openai/v1',
      apiKey: 'groq-test-key', model: 'openai/gpt-oss-120b',
    });
    const streamedContent = JSON.stringify({
      text: 'Inertia is resistance to a change in motion.',
      visuals: [{
        id: 'inertia-scene', educationalPurpose: 'Show inertia', altText: 'A moving ball',
        relatedBlockIds: [], scene: { elements: [{ id: 'ball', type: 'sphere' }] },
      }],
    });
    const frames = 'data: ' + JSON.stringify({
      choices: [{ delta: { content: streamedContent } }],
    }) + '\n\n' + 'data: [DONE]\n\n';
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response(frames, { status: 200, headers: { 'content-type': 'text/event-stream' } })));

    const deltas: string[] = [];
    const result = await provider.stream(request, (chunk) => { deltas.push(chunk); });
    const normalized = JSON.parse(result.text) as { text: string; visuals: unknown[] };
    expect(deltas.join('')).toBe(streamedContent);
    expect(normalized.text).toBe('Inertia is resistance to a change in motion.');
    expect(normalized.visuals).toEqual([]);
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

  it('skips a route whose availability check throws instead of failing routing', () => {
    const healthy: ModelProvider = {
      providerId: 'healthy', modelId: 'available',
      async generate() { throw new Error('selection only'); },
    };
    const router = new ConfiguredModelRouter([
      {
        provider: { providerId: 'broken', modelId: 'health', async generate() { throw new Error('must not run'); } },
        quality: 1, latency: 1, costEfficiency: 1,
        available() { throw new Error('health endpoint failed'); },
      },
      { provider: healthy, quality: 0.5, latency: 0.5, costEfficiency: 0.5, available: () => true },
    ]);
    expect(router.select({ task: 'response', reasoningDepth: 'fast', maxOutputTokens: 100 }).map((item) => item.providerId))
      .toEqual(['healthy']);
  });

  it('releases reserved budget when a provider attempt fails before producing usage', async () => {
    const failing: ModelProvider = {
      providerId: 'primary', modelId: 'down',
      async generate() { throw new BrainError('PROVIDER_UNAVAILABLE', 'Unavailable.', true); },
    };
    const fallback: ModelProvider = {
      providerId: 'fallback', modelId: 'available',
      async generate() {
        return {
          text: '{"text":"Recovered.","contextUpdate":{"summary":null},"visuals":[]}',
          provider: this.providerId, model: this.modelId,
          usage: { inputTokens: 8, outputTokens: 4, estimatedCostUsd: 0 },
        };
      },
    };
    const gateway = new ModelGateway(new ConfiguredModelRouter([
      { provider: failing, quality: 1, latency: 1, costEfficiency: 1 },
      { provider: fallback, quality: 0.5, latency: 0.5, costEfficiency: 0.5 },
    ]), {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0.001, inputUsdPerMillionTokens: 1, outputUsdPerMillionTokens: 1, maxRetries: 0,
    });
    const budget = gateway.createTurnBudget();
    const result = await gateway.generate({ messages: request.messages, maxOutputTokens: 100, reasoningDepth: 'fast' }, budget);
    expect(result.answer.text).toBe('Recovered.');
    expect(budget.spentUsd).toBe(0);
  });

  it('cancels the SSE body when a consumer stops reading early', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"first":true}\n\n'));
      },
      cancel() { cancelled = true; },
    });
    const events: unknown[] = [];
    for await (const event of readSseJson(new Response(body))) {
      events.push(event);
      break;
    }
    expect(events).toEqual([{ first: true }]);
    expect(cancelled).toBe(true);
  });

  it('stops at the SSE done sentinel and cancels the remaining body', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('data: {"first":true}\n\ndata: [DONE]\n\n'));
      },
      cancel() { cancelled = true; },
    });
    const events: unknown[] = [];
    for await (const event of readSseJson(new Response(body))) events.push(event);
    expect(events).toEqual([{ first: true }]);
    expect(cancelled).toBe(true);
  });

  it('excludes Gemini thought parts from the answer and counts thinking tokens', async () => {
    const visible = '{"text":"Visible answer.","contextUpdate":{"summary":null},"visuals":[]}';
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({
      candidates: [{ content: { parts: [
        { text: 'private reasoning', thought: true },
        { text: visible.slice(0, 25) },
        { text: visible.slice(25) },
      ] } }],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 9, thoughtsTokenCount: 7 },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-test' });
    const result = await provider.generate(request);
    expect(result.text).toBe(visible);
    expect(result.usage).toEqual({ inputTokens: 10, outputTokens: 16 });
  });

  it('does not stream Gemini thought parts', async () => {
    const visible = '{"text":"Shown.","contextUpdate":{"summary":null},"visuals":[]}';
    const frames = [
      { candidates: [{ content: { parts: [{ text: 'hidden chain of thought', thought: true }] } }] },
      { candidates: [{ content: { parts: [{ text: visible.slice(0, 15) }] } }] },
      {
        candidates: [{ content: { parts: [{ text: visible.slice(15) }] } }],
        usageMetadata: { promptTokenCount: 5, candidatesTokenCount: 8, thoughtsTokenCount: 3 },
      },
    ].map((event) => `data: ${JSON.stringify(event)}\n\n`).join('');
    vi.stubGlobal('fetch', vi.fn<typeof fetch>(async () => new Response(frames, { status: 200, headers: { 'content-type': 'text/event-stream' } })));
    const provider = new GeminiProvider({ baseUrl: 'https://models.example/v1beta', apiKey: 'gemini-test-key', model: 'gemini-test' });
    const chunks: string[] = [];
    const result = await provider.stream(request, (chunk) => { chunks.push(chunk); });
    expect(chunks.join('')).toBe(visible);
    expect(result.text).toBe(visible);
    expect(result.usage).toEqual({ inputTokens: 5, outputTokens: 11 });
  });

  it('rejects an invalid output token limit before contacting a provider', async () => {
    let calls = 0;
    const provider: ModelProvider = {
      providerId: 'unused', modelId: 'unused',
      async generate() { calls += 1; throw new Error('must not run'); },
    };
    const gateway = new ModelGateway(provider, {
      timeoutMs: 2_000, maxInputTokens: 8_000, maxOutputTokens: 800,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0, maxRetries: 0,
    });
    await expect(gateway.generate({ messages: request.messages, maxOutputTokens: 0, reasoningDepth: 'fast' }))
      .rejects.toMatchObject({ code: 'INVALID_REQUEST' });
    expect(calls).toBe(0);
  });
});

describe('SSE stream framing', () => {
  const asSse = (body: string, contentType = 'text/event-stream'): Response => new Response(body, {
    headers: { 'content-type': contentType },
  });

  it('supports bare carriage-return event separators and line endings', async () => {
    const events: unknown[] = [];
    for await (const event of readSseJson(asSse('data: {"text":"one"}\r\rdata: {"text":"two"}\r\r'))) {
      events.push(event);
    }
    expect(events).toEqual([{ text: 'one' }, { text: 'two' }]);
  });

  it('rejects an explicit non-SSE response content type', async () => {
    const stream = readSseJson(asSse('{"error":"gateway html response"}', 'application/json'));
    await expect(stream.next()).rejects.toMatchObject({ code: 'INVALID_MODEL_OUTPUT' });
  });

  it('enforces the pending-event limit in UTF-8 bytes', async () => {
    const body = 'data: ' + JSON.stringify({ text: '中'.repeat(43_000) }) + '\n\n';
    const stream = readSseJson(asSse(body));
    await expect(stream.next()).rejects.toMatchObject({ code: 'INVALID_MODEL_OUTPUT' });
  });
});
