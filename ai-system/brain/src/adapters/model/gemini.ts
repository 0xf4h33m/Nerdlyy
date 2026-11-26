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
          generationConfig: { responseMimeType: 'application/json', responseJsonSchema: toGeminiJsonSchema(request.responseSchema), maxOutputTokens: request.maxOutputTokens, temperature: 0.3 },
        }),
      });
    } catch (error) {
      if (request.signal.aborted) throw error;
      throw new BrainError('PROVIDER_UNAVAILABLE', 'The model provider could not be reached.', true, { cause: error });
    }
    if (!response.ok) {
      const code = response.status === 429 ? 'RATE_LIMITED'
        : response.status === 408 || response.status === 504 ? 'PROVIDER_TIMEOUT'
          : 'PROVIDER_UNAVAILABLE';
      throw new BrainError(code, 'The model provider returned status ' + response.status + '.',
        response.status === 429 || response.status === 408 || response.status === 504 || response.status >= 500);
    }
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
      text: content,
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: geminiTokens(usage?.promptTokenCount) ?? Math.ceil(promptLength / 4),
        // Thinking tokens are billed as output even though they are never shown to the learner.
        outputTokens: (geminiTokens(usage?.candidatesTokenCount) ?? Math.ceil(content.length / 4))
          + (geminiTokens(usage?.thoughtsTokenCount) ?? 0),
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
          generationConfig: { responseMimeType: 'application/json', responseJsonSchema: toGeminiJsonSchema(request.responseSchema), maxOutputTokens: request.maxOutputTokens, temperature: 0.3 },
        }),
      });
    } catch (error) {
      if (request.signal.aborted) throw error;
      throw new BrainError('PROVIDER_UNAVAILABLE', 'The model provider could not be reached.', true, { cause: error });
    }
    if (!response.ok) throw providerStatusError(response.status);
    let content = '';
    let inputTokens = 0;
    let outputTokens = 0;
    let thoughtTokens = 0;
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
      if (typeof payload.usageMetadata?.thoughtsTokenCount === 'number') thoughtTokens = payload.usageMetadata.thoughtsTokenCount;
    }
    if (!content) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no response text.');
    const promptLength = request.messages.reduce((sum, item) => sum + item.content.length, 0);
    return {
      text: content,
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: inputTokens || Math.ceil(promptLength / 4),
        outputTokens: (outputTokens || Math.ceil(content.length / 4)) + thoughtTokens,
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

const GEMINI_SCHEMA_KEYS = new Set(['type', 'properties', 'required', 'additionalProperties', 'items', 'anyOf', 'oneOf', 'enum', 'minimum', 'maximum', 'minItems', 'maxItems', 'format', 'title', 'description']);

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
