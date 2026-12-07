import { Value } from 'typebox/value';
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


function structuredOutputMode(options: OpenAICompatibleOptions, task: ModelRequest['task']): 'json-schema' | 'json-object' {
  if (options.structuredOutputMode) return options.structuredOutputMode;
  // The GPT-OSS analysis schema is small enough for constrained decoding; keep
  // the larger teaching response on JSON-object mode so it remains streamable.
  return options.providerId === 'groq' ? (task === 'analysis' ? 'json-schema' : 'json-object') : 'json-schema';
}

function completionParameters(options: OpenAICompatibleOptions, request: ModelRequest): Record<string, unknown> {
  if (options.providerId !== 'groq') return { max_tokens: request.maxOutputTokens };
  const isGptOss = /^openai\/gpt-oss-(?:20b|120b)$/i.test(options.model);
  return {
    max_completion_tokens: request.maxOutputTokens,
    ...(isGptOss ? { reasoning_effort: 'low', include_reasoning: false } : {}),
  };
}

function extractGroqJsonObject(content: string): Record<string, unknown> | null {
  // Qwen may include a private <think> block before its JSON-object answer even
  // when JSON mode is enabled. Never forward that block into the learner answer.
  const withoutThinking = content.replace(/<think\b[^>]*>[\s\S]*?<\/think>/giu, '').trim();
  const fenced = withoutThinking
    .replace(/^\x60{3}(?:json)?\s*/iu, '')
    .replace(/\s*\x60{3}\s*$/u, '')
    .trim();
  const start = fenced.indexOf('{');
  if (start < 0) return null;

  // Walk balanced braces instead of slicing at the last brace: explanations can
  // contain JSON snippets inside quoted strings.
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let index = start; index < fenced.length; index += 1) {
    const character = fenced[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (character === '\\') escaped = true;
      else if (character === '"') inString = false;
      continue;
    }
    if (character === '"') { inString = true; continue; }
    if (character === '{') depth += 1;
    else if (character === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          const parsed: unknown = JSON.parse(fenced.slice(start, index + 1));
          return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? parsed as Record<string, unknown>
            : null;
        } catch {
          return null;
        }
      }
    }
  }
  return null;
}

function normalizeGroqResponse(text: string, options: OpenAICompatibleOptions, request: ModelRequest): string {
  if (options.providerId !== 'groq' || request.task !== 'response') return text;
  const response = extractGroqJsonObject(text);
  if (!response) {
    // Keep logs limited to shape metadata. Never log model content, learner
    // prompts, keys, or private reasoning tokens.
    console.warn('[Nerdlyy Brain] groq.response_normalization_failed', {
      model: options.model,
      reason: 'no-json-object',
      outputLength: text.length,
      hadThinkTag: /<think\b/iu.test(text),
      hadCodeFence: /^\s*\x60{3}/u.test(text),
    });
    return text;
  }

  // Agent responses use reply/actions internally, while Brain still owns the
  // public ModelAnswer contract. Convert the agent payload into ModelAnswer.text;
  // the HTTP handler parses and independently allowlists every action afterwards.
  const agentPayload = typeof response.reply === 'string'
    ? JSON.stringify({
      reply: response.reply,
      actions: Array.isArray(response.actions) ? response.actions : [],
    })
    : null;
  const candidate: Record<string, unknown> = {
    text: agentPayload ?? response.text,
    visuals: Array.isArray(response.visuals) ? response.visuals : [],
    ...(response.contextUpdate !== undefined ? { contextUpdate: response.contextUpdate } : {}),
  };
  const isValidAnswer = (value: unknown): boolean => Value.Check(request.responseSchema, value);
  if (isValidAnswer(candidate)) return JSON.stringify(candidate);

  // Optional context memory and visuals must not block a valid text explanation.
  const withoutContext = { text: candidate.text, visuals: candidate.visuals };
  if (isValidAnswer(withoutContext)) return JSON.stringify(withoutContext);

  const textOnly = { text: candidate.text, visuals: [] };
  if (isValidAnswer(textOnly)) return JSON.stringify(textOnly);

  const errors = [...Value.Errors(request.responseSchema, textOnly)]
    .slice(0, 8)
    .map((error) => ({ path: error.instancePath, keyword: error.keyword, message: error.message }));
  console.warn('[Nerdlyy Brain] groq.response_schema_mismatch', {
    model: options.model,
    keys: Object.keys(response).slice(0, 12),
    textType: typeof candidate.text,
    textLength: typeof candidate.text === 'string' ? candidate.text.length : null,
    visualsType: Array.isArray(candidate.visuals) ? 'array' : typeof candidate.visuals,
    contextUpdateType: response.contextUpdate === null ? 'null' : typeof response.contextUpdate,
    errors,
  });
  return text;
}

export class OpenAICompatibleProvider implements ModelProvider {
  readonly providerId: string;
  readonly modelId: string;

  constructor(private readonly options: OpenAICompatibleOptions) {
    this.providerId = options.providerId;
    this.modelId = options.model;
  }

  supportsStreaming(request?: ModelRequest): boolean {
    const mode = structuredOutputMode(this.options, request?.task ?? 'response');
    // Groq rejects streaming combined with JSON Schema structured output.
    return this.options.providerId !== 'groq' || mode !== 'json-schema';
  }

  async generate(request: ModelRequest): Promise<ModelResult> {
    const url = `${this.options.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const mode = structuredOutputMode(this.options, request.task);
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
          ...completionParameters(this.options, request),
          response_format: responseFormat,
          temperature: 0.3,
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
    if (!payload || typeof payload !== 'object') throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned an invalid response.');
    const choice = (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices?.[0];
    const content = choice?.message?.content;
    if (typeof content !== 'string') throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned no response text.');
    const usage = (payload as { usage?: { prompt_tokens?: number; completion_tokens?: number } }).usage;
    return {
      text: normalizeGroqResponse(content, this.options, request),
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: usage?.prompt_tokens ?? Math.ceil(toPrompt(request.messages).length / 4),
        outputTokens: usage?.completion_tokens ?? Math.ceil(content.length / 4),
      },
    };
  }

  async stream(request: ModelRequest, onDelta: (text: string) => void | Promise<void>): Promise<ModelResult> {
    // Pass the real request: defaulting to task 'response' made a Groq analysis
    // request (json-schema mode, which cannot stream) attempt streaming anyway
    // and get rejected by Groq.
    if (!this.supportsStreaming(request)) return this.generate(request);
    const url = `${this.options.baseUrl.replace(/\/$/, '')}/chat/completions`;
    const mode = structuredOutputMode(this.options, request.task);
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
          ...completionParameters(this.options, request),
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
    if (!response.ok) throw providerStatusError(response.status, this.providerId);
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
      text: normalizeGroqResponse(content, this.options, request),
      provider: this.providerId,
      model: this.modelId,
      usage: {
        inputTokens: inputTokens || Math.ceil(toPrompt(request.messages).length / 4),
        outputTokens: outputTokens || Math.ceil(content.length / 4),
      },
    };
  }
}
