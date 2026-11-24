import { BrainError } from '../../domain/errors.js';
import type { ModelProvider, ModelRequest, ModelResult, ProviderMessage } from '../../ports/index.js';
import { providerStatusError, readSseJson, streamedProviderError } from './sse.js';

export interface OpenAICompatibleOptions {
  readonly providerId: 'openai' | 'groq' | string;
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
  readonly structuredOutputMode?: 'json-schema' | 'json-object';
}

function toPrompt(messages: readonly ProviderMessage[]): string {
  return messages.map((message) => `${message.role.toUpperCase()}:\n${message.content}`).join('\n\n');
}

export class OpenAICompatibleProvider implements ModelProvider {
  readonly providerId: string;
  readonly modelId: string;

  constructor(private readonly options: OpenAICompatibleOptions) {
    this.providerId = options.providerId;
    this.modelId = options.model;
  }

  supportsStreaming(): boolean {
    const mode = this.options.structuredOutputMode ?? (this.options.providerId === 'groq' ? 'json-object' : 'json-schema');
    // Groq currently rejects streaming combined with its JSON Schema structured-output mode.
    return this.options.providerId !== 'groq' || mode !== 'json-schema';
  }

  async generate(request: ModelRequest): Promise<ModelResult> {
    const url = `${this.options.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const mode = this.options.structuredOutputMode ?? (this.options.providerId === 'groq' ? 'json-object' : 'json-schema');
    const responseFormat = mode === 'json-schema'
      ? { type: 'json_schema', json_schema: { name: request.task === 'analysis' ? 'nerdlyy_analysis' : 'nerdlyy_teaching_response', strict: false, schema: request.responseSchema } }
      : { type: 'json_object' };
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.options.apiKey}`, 'content-type': 'application/json' },
        signal: request.signal,
        body: JSON.stringify({
          model: this.options.model,
          messages: request.messages.map(({ role, content }) => ({ role, content })),
          max_tokens: request.maxOutputTokens,
          response_format: responseFormat,
          temperature: 0.3,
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
    if (!payload || typeof payload !== 'object') throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned an invalid response.');
    const choice = (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices?.[0];
    const content = choice?.message?.content;
    if (typeof content !== 'string') throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no response text.');
    const usage = (payload as { usage?: { prompt_tokens?: number; completion_tokens?: number } }).usage;
    return {
      text: content,
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: usage?.prompt_tokens ?? Math.ceil(toPrompt(request.messages).length / 4),
        outputTokens: usage?.completion_tokens ?? Math.ceil(content.length / 4),
      },
    };
  }

  async stream(request: ModelRequest, onDelta: (text: string) => void | Promise<void>): Promise<ModelResult> {
    if (!this.supportsStreaming()) return this.generate(request);
    const url = `${this.options.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const mode = this.options.structuredOutputMode ?? (this.options.providerId === 'groq' ? 'json-object' : 'json-schema');
    const responseFormat = mode === 'json-schema'
      ? { type: 'json_schema', json_schema: { name: request.task === 'analysis' ? 'nerdlyy_analysis' : 'nerdlyy_teaching_response', strict: false, schema: request.responseSchema } }
      : { type: 'json_object' };
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { authorization: `Bearer ${this.options.apiKey}`, 'content-type': 'application/json' },
        signal: request.signal,
        body: JSON.stringify({
          model: this.options.model,
          messages: request.messages.map(({ role, content }) => ({ role, content })),
          max_tokens: request.maxOutputTokens,
          response_format: responseFormat,
          temperature: 0.3,
          stream: true,
          stream_options: { include_usage: true },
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
    for await (const event of readSseJson(response)) {
      const providerError = streamedProviderError(event);
      if (providerError) throw providerError;
      if (!event || typeof event !== 'object') continue;
      const payload = event as {
        choices?: Array<{ delta?: { content?: unknown }; finish_reason?: unknown }>;
        usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
      };
      const delta = payload.choices?.[0]?.delta?.content;
      if (typeof delta === 'string' && delta.length > 0) {
        if (content.length + delta.length > 48_000) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider response exceeded the output size limit.');
        content += delta;
        await onDelta(delta);
      }
      if (typeof payload.usage?.prompt_tokens === 'number') inputTokens = payload.usage.prompt_tokens;
      if (typeof payload.usage?.completion_tokens === 'number') outputTokens = payload.usage.completion_tokens;
    }
    if (!content) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no response text.');
    return {
      text: content,
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: inputTokens || Math.ceil(toPrompt(request.messages).length / 4),
        outputTokens: outputTokens || Math.ceil(content.length / 4),
      },
    };
  }
}
