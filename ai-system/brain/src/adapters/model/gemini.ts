import { Value } from 'typebox/value';
import { BrainError } from '../../domain/errors.js';
import type { ModelProvider, ModelRequest } from '../../ports/index.js';
import type { TSchema } from 'typebox';
import { providerStatusError, readSseJson, streamedProviderError } from './sse.js';

export interface GeminiOptions {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
}

export class GeminiProvider implements ModelProvider {
  readonly providerId = 'gemini';
  readonly modelId: string;

  constructor(private readonly options: GeminiOptions) {
    this.modelId = options.model;
  }

  async generate(request: ModelRequest) {
    const endpoint = `${this.options.baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(this.options.model)}:generateContent`;
    const system = request.messages.filter((item) => item.role === 'system').map((item) => item.content).join('\n\n');
    const contents = request.messages.filter((item) => item.role !== 'system').map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }],
    }));
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.options.apiKey },
        signal: request.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: geminiGenerationConfig(request, this.options.model),
        }),
      });
    } catch (error) {
      if (request.signal.aborted) throw error;
      throw new BrainError('PROVIDER_UNAVAILABLE', 'The model provider could not be reached.', true, { cause: error });
    }
    if (!response.ok) throw providerStatusError(response.status, this.providerId);
    let payload: unknown;
    try {
      payload = await response.json() as unknown;
    } catch (error) {
      throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned malformed JSON.', false, { cause: error });
    }
    if (!payload || typeof payload !== 'object') {
      throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned an invalid response.');
    }
    const candidate = (payload as { candidates?: Array<{ content?: { parts?: GeminiPart[] } }> }).candidates?.[0];
    const content = geminiText(candidate?.content?.parts);
    if (!content) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no response text.');
    const usage = (payload as { usageMetadata?: GeminiUsage }).usageMetadata;
    const promptLength = request.messages.reduce((sum, item) => sum + item.content.length, 0);
    return {
      text: normalizeGeminiAnswer(content, request),
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: geminiTokens(usage?.promptTokenCount) ?? Math.ceil(promptLength / 4),
        // Thinking tokens are billed as output even though they are never shown
        // to the learner. Count them exactly once via totalTokenCount: API
        // versions differ on whether candidatesTokenCount already includes
        // thoughts, and summing both produced false BUDGET_EXCEEDED near limits.
        outputTokens: geminiOutputTokens(usage) ?? Math.ceil(content.length / 4),
      },
    };
  }

  supportsStreaming(): boolean { return true; }

  async stream(request: ModelRequest, onDelta: (text: string) => void | Promise<void>) {
    const endpoint = `${this.options.baseUrl.replace(/\/$/, '')}/models/${encodeURIComponent(this.options.model)}:streamGenerateContent?alt=sse`;
    const system = request.messages.filter((item) => item.role === 'system').map((item) => item.content).join('\n\n');
    const contents = request.messages.filter((item) => item.role !== 'system').map((item) => ({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content }],
    }));
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.options.apiKey },
        signal: request.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: geminiGenerationConfig(request, this.options.model),
        }),
      });
    } catch (error) {
      if (request.signal.aborted) throw error;
      throw new BrainError('PROVIDER_UNAVAILABLE', 'The model provider could not be reached.', true, { cause: error });
    }
    if (!response.ok) throw providerStatusError(response.status, this.providerId);
    let content = '';
    let inputTokens = 0;
    let outputTokens = 0;
    let lastUsage: GeminiUsage | undefined;
    for await (const event of readSseJson(response)) {
      const providerError = streamedProviderError(event);
      if (providerError) throw providerError;
      if (!event || typeof event !== 'object') continue;
      const payload = event as {
        candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
        usageMetadata?: GeminiUsage;
      };
      for (const part of payload.candidates?.[0]?.content?.parts ?? []) {
        // Gemini thinking parts must never reach the learner or the JSON stream decoder.
        if (part.thought === true) continue;
        if (typeof part.text !== 'string' || !part.text) continue;
        if (content.length + part.text.length > 48_000) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider response exceeded the output size limit.');
        content += part.text;
        await onDelta(part.text);
      }
      if (typeof payload.usageMetadata?.promptTokenCount === 'number') inputTokens = payload.usageMetadata.promptTokenCount;
      if (typeof payload.usageMetadata?.candidatesTokenCount === 'number') outputTokens = payload.usageMetadata.candidatesTokenCount;
      if (payload.usageMetadata) lastUsage = payload.usageMetadata;
    }
    if (!content) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no response text.');
    const promptLength = request.messages.reduce((sum, item) => sum + item.content.length, 0);
    return {
      text: normalizeGeminiAnswer(content, request),
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: inputTokens || Math.ceil(promptLength / 4),
        // Same exact-once accounting as generate(): totalTokenCount-derived
        // output tokens, falling back to candidatesTokenCount / length estimate.
        outputTokens: geminiOutputTokens(lastUsage) ?? (outputTokens || Math.ceil(content.length / 4)),
      },
    };
  }
}

interface GeminiPart {
  readonly text?: unknown;
  readonly thought?: unknown;
}

interface GeminiUsage {
  readonly promptTokenCount?: unknown;
  readonly candidatesTokenCount?: unknown;
  readonly thoughtsTokenCount?: unknown;
  readonly totalTokenCount?: unknown;
}

function geminiText(parts: readonly GeminiPart[] | undefined): string {
  let text = '';
  for (const part of parts ?? []) {
    if (part.thought === true) continue;
    if (typeof part.text === 'string') text += part.text;
  }
  return text;
}

function geminiTokens(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
}

/** Output tokens counted exactly once: totalTokenCount - promptTokenCount is
    correct whether or not candidatesTokenCount already includes thinking
    tokens, so near-limit responses can no longer trip BUDGET_EXCEEDED twice. */
function geminiOutputTokens(usage: GeminiUsage | undefined): number | undefined {
  const total = geminiTokens(usage?.totalTokenCount);
  const prompt = geminiTokens(usage?.promptTokenCount);
  if (total !== undefined && prompt !== undefined && total >= prompt) return total - prompt;
  const candidates = geminiTokens(usage?.candidatesTokenCount);
  const thoughts = geminiTokens(usage?.thoughtsTokenCount);
  return candidates === undefined ? undefined : candidates + (thoughts ?? 0);
}

function geminiGenerationConfig(request: ModelRequest, modelId: string): Record<string, unknown> {
  return {
    responseMimeType: 'application/json',
    // The full response schema includes a deeply nested visual-scene union.
    // Gemini's constrained decoder rejects that schema as too complex. Keep
    // constrained decoding for compact intent analysis, and use JSON mode for
    // the teaching response; ModelGateway still validates the complete result.
    ...(request.task === 'analysis' ? { responseJsonSchema: toGeminiJsonSchema(request.responseSchema) } : {}),
    maxOutputTokens: request.maxOutputTokens,
    // Gemini 3.8 rejects temperature/top_p/top_k; use its native default
    // sampling behaviour instead of sending legacy generation parameters.
    ...( /^gemini-3\.8(?:-|$)/u.test(modelId) ? {} : { temperature: 0.3 }),
  };
}

function normalizeGeminiAnswer(text: string, request: ModelRequest): string {
  if (request.task !== 'response') return text;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return text;
    const source = parsed as Record<string, unknown>;
    const normalized: Record<string, unknown> = {
      ...source,
      visuals: Array.isArray(source.visuals) ? source.visuals : [],
    };

    // Visuals are optional teaching enhancements, not a reason to discard a
    // valid explanation. Keep only a complete ModelAnswer; otherwise retry
    // with text/context only. ModelGateway validates this result afterwards.
    const isValidAnswer = (candidate: unknown): boolean => Value.Check(request.responseSchema, candidate);
    if (isValidAnswer(normalized)) return JSON.stringify(normalized);
    normalized.visuals = [];
    if (isValidAnswer(normalized)) return JSON.stringify(normalized);
    const textOnly = { text: source.text, visuals: [] };
    if (isValidAnswer(textOnly)) return JSON.stringify(textOnly);
  } catch {
    // The gateway owns the final JSON/schema error and provider failover.
  }
  return text;
}

const GEMINI_SCHEMA_KEYS = new Set(['type', 'properties', 'required', 'additionalProperties', 'items', 'anyOf', 'oneOf', 'enum', 'minimum', 'maximum', 'minItems', 'maxItems', 'minLength', 'maxLength', 'pattern', 'format', 'title', 'description']);

function toGeminiJsonSchema(schema: TSchema): Record<string, unknown> {
  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(visit);
    if (!value || typeof value !== 'object') return value;
    const source = value as Record<string, unknown>;
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(source)) {
      if (key === 'const') { result.enum = [item]; continue; }
      if (key === 'properties' && item && typeof item === 'object' && !Array.isArray(item)) {
        result.properties = Object.fromEntries(Object.entries(item).map(([name, property]) => [name, visit(property)]));
        continue;
      }
      if (!GEMINI_SCHEMA_KEYS.has(key)) continue;
      result[key] = visit(item);
    }
    return result;
  };
  const output = visit(schema);
  if (!output || typeof output !== 'object' || Array.isArray(output)) throw new TypeError('Gemini response schema must be a JSON Schema object.');
  return output as Record<string, unknown>;
}
