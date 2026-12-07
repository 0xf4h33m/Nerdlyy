import { Value } from 'typebox/value';
import type { Static, TSchema } from 'typebox';
import { BrainError } from '../domain/errors.js';
import type { ModelProvider, ModelProviderRouter, ModelRequest, ModelResult } from '../ports/index.js';
import { ModelAnswerSchema, type ModelAnswer } from '../contracts/index.js';
import { JsonTextStreamDecoder } from './json-text-stream.js';

export interface ModelGatewayOptions {
  readonly timeoutMs: number;
  /** Maximum time spent on one provider before trying the next configured route. */
  readonly providerAttemptTimeoutMs?: number;
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly maxCostUsd: number;
  readonly inputUsdPerMillionTokens: number;
  readonly outputUsdPerMillionTokens: number;
  readonly maxRetries: number;
}

export class TurnModelBudget {
  private totalCostUsd = 0;
  private inputTokens = 0;
  private outputTokens = 0;

  get spentUsd(): number { return this.totalCostUsd; }
  get usage(): { readonly inputTokens: number; readonly outputTokens: number; readonly estimatedCostUsd: number } {
    return { inputTokens: this.inputTokens, outputTokens: this.outputTokens, estimatedCostUsd: this.totalCostUsd };
  }

  recordUsage(usage: { readonly inputTokens: number; readonly outputTokens: number }): void {
    this.inputTokens += usage.inputTokens;
    this.outputTokens += usage.outputTokens;
  }

  reserve(estimateUsd: number, maximumUsd: number): number {
    if (maximumUsd > 0 && this.totalCostUsd + estimateUsd > maximumUsd) {
      throw new BrainError('BUDGET_EXCEEDED', 'The request exceeds the configured turn cost budget.');
    }
    this.totalCostUsd += estimateUsd;
    return estimateUsd;
  }

  reconcile(reservedUsd: number, actualUsd: number, maximumUsd: number): void {
    this.totalCostUsd = Math.max(0, this.totalCostUsd + actualUsd - reservedUsd);
    if (maximumUsd > 0 && this.totalCostUsd > maximumUsd) {
      throw new BrainError('BUDGET_EXCEEDED', 'The model response exceeded the configured turn cost budget.');
    }
  }

  /** Returns a reservation for an attempt that produced no billable usage. */
  release(reservedUsd: number): void {
    this.totalCostUsd = Math.max(0, this.totalCostUsd - reservedUsd);
  }
}

export interface StructuredModelResult<T> {
  readonly answer: T;
  readonly raw: ModelResult;
  readonly fallbackUsed: boolean;
}

export interface ModelStreamCallbacks {
  readonly onTextDelta: (text: string) => void | Promise<void>;
  readonly onReset: (reason: 'provider-fallback' | 'invalid-output' | 'provider-failure') => void | Promise<void>;
}

type ProviderSource = ModelProvider | ModelProviderRouter;

function isRouter(source: ProviderSource): source is ModelProviderRouter {
  return 'select' in source && typeof source.select === 'function';
}

function abortCode(signal: AbortSignal, callerSignal?: AbortSignal): 'REQUEST_CANCELLED' | 'PROVIDER_TIMEOUT' {
  if (signal.reason instanceof Error && signal.reason.name === 'TimeoutError') return 'PROVIDER_TIMEOUT';
  return callerSignal?.aborted ? 'REQUEST_CANCELLED' : 'PROVIDER_TIMEOUT';
}

function awaitWithAbort<T>(operation: Promise<T>, signal: AbortSignal, callerSignal?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const cleanup = (): void => signal.removeEventListener('abort', onAbort);
    const onAbort = (): void => {
      cleanup();
      const code = abortCode(signal, callerSignal);
      reject(new BrainError(code, 'The model request was cancelled or timed out.', true));
    };
    signal.addEventListener('abort', onAbort, { once: true });
    operation.then(
      (value) => { cleanup(); resolve(value); },
      (error: unknown) => { cleanup(); reject(error); },
    );
    if (signal.aborted) onAbort();
  });
}

function delayWithAbort(delayMs: number, signal: AbortSignal, callerSignal?: AbortSignal): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      cleanup();
      resolve();
    }, delayMs);
    const onAbort = (): void => {
      clearTimeout(timer);
      cleanup();
      const code = abortCode(signal, callerSignal);
      reject(new BrainError(code, 'The model request was cancelled or timed out.', true));
    };
    const cleanup = (): void => signal.removeEventListener('abort', onAbort);
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function resetStreamSafely(
  stream: ModelStreamCallbacks | undefined,
  reason: 'provider-fallback' | 'invalid-output' | 'provider-failure',
): Promise<void> {
  try { await stream?.onReset(reason); } catch { /* A UI/event callback must not interrupt provider recovery. */ }
}

function parseJson(text: string, schema: TSchema): unknown {
  let value: unknown;
  try {
    value = JSON.parse(text) as unknown;
  } catch (error) {
    throw new BrainError('INVALID_MODEL_OUTPUT', 'The model returned malformed structured data.', false, { cause: error });
  }
  if (!Value.Check(schema, value)) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model output did not match its required schema.');
  return value;
}

export class ModelGateway {
  constructor(private readonly source: ProviderSource, private readonly options: ModelGatewayOptions) {
    const positiveIntegers = [options.timeoutMs, options.maxInputTokens, options.maxOutputTokens];
    const providerAttemptTimeoutMs = options.providerAttemptTimeoutMs ?? options.timeoutMs;
    const nonNegativeNumbers = [options.maxCostUsd, options.inputUsdPerMillionTokens, options.outputUsdPerMillionTokens];
    if (positiveIntegers.some((value) => !Number.isSafeInteger(value) || value < 1)
      || !Number.isSafeInteger(providerAttemptTimeoutMs) || providerAttemptTimeoutMs < 1 || providerAttemptTimeoutMs > options.timeoutMs
      || options.timeoutMs > 2_147_483_647
      || nonNegativeNumbers.some((value) => !Number.isFinite(value) || value < 0)
      || !Number.isSafeInteger(options.maxRetries) || options.maxRetries < 0 || options.maxRetries > 3) {
      throw new TypeError('Model gateway limits must be finite, positive, and use at most three retries.');
    }
  }

  createTurnBudget(): TurnModelBudget { return new TurnModelBudget(); }

  hasProvider(input: {
    readonly task: ModelRequest['task'];
    readonly reasoningDepth: ModelRequest['reasoningDepth'];
    readonly maxOutputTokens: number;
  }): boolean {
    return isRouter(this.source)
      ? this.source.select(input).length > 0
      : true;
  }

  canAfford(input: {
    readonly messages: readonly ModelRequest['messages'][number][];
    readonly maxOutputTokens: number;
  }, budget: TurnModelBudget): boolean {
    const inputTokens = estimateTokens(input.messages);
    if (inputTokens > this.options.maxInputTokens) return false;
    if (this.options.maxCostUsd === 0) return true;
    const outputTokens = Math.min(input.maxOutputTokens, this.options.maxOutputTokens);
    const estimatedUsd = (inputTokens * this.options.inputUsdPerMillionTokens
      + outputTokens * this.options.outputUsdPerMillionTokens) / 1_000_000;
    return budget.spentUsd + estimatedUsd <= this.options.maxCostUsd;
  }

  async generate(
    request: Omit<ModelRequest, 'signal' | 'responseSchema' | 'task'> & {
      readonly signal?: AbortSignal;
      readonly reasoningDepth: ModelRequest['reasoningDepth'];
      readonly stream?: ModelStreamCallbacks;
    },
    budget = this.createTurnBudget(),
  ): Promise<StructuredModelResult<ModelAnswer>> {
    const result = await this.generateStructured({
      ...request,
      task: 'response',
      responseSchema: ModelAnswerSchema,
    }, budget);
    if (!result.answer.text.trim()) throw new BrainError('INVALID_MODEL_OUTPUT', 'The model returned an empty answer.');
    return result;
  }

  async generateStructured<S extends TSchema>(
    request: Omit<ModelRequest, 'signal'> & { readonly responseSchema: S; readonly signal?: AbortSignal; readonly stream?: ModelStreamCallbacks },
    budget = this.createTurnBudget(),
  ): Promise<StructuredModelResult<Static<S>>> {
    if (request.signal?.aborted) {
      throw new BrainError(abortCode(request.signal, request.signal), 'The model request was cancelled or timed out.', true);
    }
    if (!Number.isSafeInteger(request.maxOutputTokens) || request.maxOutputTokens < 1) {
      throw new BrainError('INVALID_REQUEST', 'The requested output token limit is invalid.');
    }
    const inputTokens = estimateTokens(request.messages);
    if (inputTokens > this.options.maxInputTokens) {
      throw new BrainError('BUDGET_EXCEEDED', 'The request context exceeds the input token budget.');
    }
    const maxOutputTokens = Math.min(request.maxOutputTokens, this.options.maxOutputTokens);
    const estimatedUsd = (inputTokens * this.options.inputUsdPerMillionTokens
      + maxOutputTokens * this.options.outputUsdPerMillionTokens) / 1_000_000;
    const providers = isRouter(this.source)
      ? this.source.select({ task: request.task, reasoningDepth: request.reasoningDepth, maxOutputTokens })
      : [this.source];
    if (providers.length === 0) throw new BrainError('PROVIDER_UNAVAILABLE', 'No configured model route supports this task.', true);

    const deadline = AbortSignal.timeout(this.options.timeoutMs);
    const signal = request.signal ? AbortSignal.any([request.signal, deadline]) : deadline;
    let lastError: BrainError | undefined;
    // Distinguish provider-wide outages from model-specific failures. A bad
    // model ID / unsupported schema must advance to a sibling model on the same
    // provider; an invalid key, rate limit, or provider outage should skip every
    // sibling route that shares that provider identity.
    const unavailableProviderIds = new Set<string>();
    const unavailableModelRoutes = new Set<string>();
    const routeKey = (provider: ModelProvider): string => JSON.stringify([provider.providerId, provider.modelId]);
    const isUnavailable = (provider: ModelProvider): boolean => (
      unavailableProviderIds.has(provider.providerId) || unavailableModelRoutes.has(routeKey(provider))
    );
    // Attempt epoch: in-flight delta callbacks from a failed attempt must stop
    // flowing the moment that attempt is abandoned — otherwise the next
    // provider's text interleaves with the previous one's tail.
    let epoch = 0;
    for (let providerIndex = 0; providerIndex < providers.length; providerIndex += 1) {
      const provider = providers[providerIndex];
      if (!provider || isUnavailable(provider)) continue;
      for (let attempt = 0; attempt <= this.options.maxRetries; attempt += 1) {
        if (signal.aborted) {
          throw new BrainError(abortCode(signal, request.signal), 'The model request was cancelled or timed out.', true);
        }
        const reservedUsd = budget.reserve(estimatedUsd, this.options.maxCostUsd);
        let settled = false;
        const myEpoch = epoch;
        const textStream = new JsonTextStreamDecoder();
        let streamedText = false;
        // A provider that stalls must not consume the entire stage deadline: the
        // remaining time belongs to the next independently configured provider.
        const attemptDeadline = AbortSignal.timeout(this.options.providerAttemptTimeoutMs ?? this.options.timeoutMs);
        const attemptSignal = AbortSignal.any([signal, attemptDeadline]);
        const modelRequest: ModelRequest = {
          messages: request.messages,
          maxOutputTokens,
          responseSchema: request.responseSchema,
          task: request.task,
          reasoningDepth: request.reasoningDepth,
          signal: attemptSignal,
        };
        const canStream = Boolean(request.stream && provider.stream
          && provider.supportsStreaming?.(modelRequest) !== false);
        try {
          const operation = canStream
            ? provider.stream!(modelRequest, async (chunk) => {
              await textStream.push(chunk, async (delta) => {
                if (myEpoch !== epoch) return;
                streamedText = true;
                await request.stream?.onTextDelta(delta);
              });
            })
            : provider.generate(modelRequest);
          const raw = await awaitWithAbort(operation, attemptSignal, request.signal);
          if (signal.aborted) {
            const code = abortCode(signal, request.signal);
            throw new BrainError(code, 'The model request was cancelled or timed out.', true);
          }
          if (!raw || typeof raw.text !== 'string' || raw.text.length > 48_000
            || !raw.usage || !Number.isSafeInteger(raw.usage.inputTokens) || raw.usage.inputTokens < 0
            || !Number.isSafeInteger(raw.usage.outputTokens) || raw.usage.outputTokens < 0
            || (raw.usage.estimatedCostUsd !== undefined
              && (!Number.isFinite(raw.usage.estimatedCostUsd) || raw.usage.estimatedCostUsd < 0))) {
            throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider returned invalid response metadata.');
          }
          if (raw.usage.inputTokens > this.options.maxInputTokens || raw.usage.outputTokens > maxOutputTokens) {
            // The provider ignored the configured limits — a provider-specific
            // failure, not turn-level budget exhaustion (which reserve/reconcile
            // still report as BUDGET_EXCEEDED). INVALID_MODEL_OUTPUT is
            // non-retryable but fallback-eligible, so a provider that returns
            // near-limit oversized responses no longer kills the whole turn.
            throw new BrainError('INVALID_MODEL_OUTPUT', 'The model provider ignored the configured token limits.', false, {
              details: { provider: provider.providerId, model: provider.modelId, stage: request.task },
            });
          }
          const actualUsd = raw.usage.estimatedCostUsd ?? (
            raw.usage.inputTokens * this.options.inputUsdPerMillionTokens
            + raw.usage.outputTokens * this.options.outputUsdPerMillionTokens
          ) / 1_000_000;
          budget.recordUsage(raw.usage);
          // Usage is billable from this point on, even if later validation rejects the answer.
          settled = true;
          budget.reconcile(reservedUsd, actualUsd, this.options.maxCostUsd);
          const answer = parseJson(raw.text, request.responseSchema) as Static<S>;
          // Completeness is only defined for ModelAnswer-shaped results; casting
          // every generic generateStructured<S> answer to ModelAnswer made the
          // check read `undefined` and fail for all non-answer schemas.
          const answerText = (answer as { text?: unknown }).text;
          // Reject empty structured answers inside the attempt loop. Checking
          // this only in generate() happens after the gateway has returned and
          // prevents the configured fallback model from ever being tried.
          if (request.task === 'response' && typeof answerText === 'string' && !answerText.trim()) {
            throw new BrainError('INVALID_MODEL_OUTPUT', 'The model returned an empty answer.');
          }
          if (canStream && streamedText && typeof answerText === 'string' && !textStream.isComplete(answerText)) {
            throw new BrainError('INVALID_MODEL_OUTPUT', 'The streamed text did not match the validated model response.');
          }
          return { answer, raw, fallbackUsed: providerIndex > 0 };
        } catch (error) {
          epoch += 1;
          if (!settled) budget.release(reservedUsd);
          if (signal.aborted) {
            if (streamedText) await resetStreamSafely(request.stream, 'provider-failure');
            const code = abortCode(signal, request.signal);
            throw new BrainError(code, 'The model request was cancelled or timed out.', true, {
              cause: error,
              details: { provider: provider.providerId, model: provider.modelId, stage: request.task },
            });
          }
          const providerDetails = { provider: provider.providerId, model: provider.modelId, stage: request.task };
          const normalized = error instanceof BrainError
            ? new BrainError(error.code, error.message, error.retryable, {
              cause: error.cause ?? error,
              details: { ...error.details, ...providerDetails },
            })
            : new BrainError('PROVIDER_UNAVAILABLE', 'The model provider could not complete this stage.', true, {
              cause: error instanceof Error ? error : undefined,
              details: providerDetails,
            });
          lastError = normalized;
          if (['PROVIDER_AUTH_FAILED', 'RATE_LIMITED', 'PROVIDER_UNAVAILABLE'].includes(normalized.code)) {
            unavailableProviderIds.add(provider.providerId);
          } else if ([
            'PROVIDER_MODEL_NOT_FOUND',
            'PROVIDER_REQUEST_REJECTED',
            'PROVIDER_TIMEOUT',
            'INVALID_MODEL_OUTPUT',
          ].includes(normalized.code)) {
            unavailableModelRoutes.add(routeKey(provider));
          }
          const hasAnotherRoute = providers.slice(providerIndex + 1).some((candidate) => !isUnavailable(candidate));
          // Retry brief connection resets, not exhausted model deadlines or explicit upstream failures.
          const hasUpstreamStatus = typeof normalized.details.upstreamStatus === 'number';
          const canRetry = normalized.retryable
            && attempt < this.options.maxRetries
            && normalized.code !== 'PROVIDER_TIMEOUT'
            && normalized.code !== 'RATE_LIMITED'
            && !(normalized.code === 'PROVIDER_UNAVAILABLE' && hasUpstreamStatus);
          // Authentication, rate-limit, and upstream outages advance to another
          // provider. Model 404s, request incompatibilities, timeouts, and invalid
          // output advance to the next model even when it uses the same provider.
          const providerSpecificFailure = normalized.code === 'PROVIDER_AUTH_FAILED';
          const modelSpecificFailure = normalized.code === 'PROVIDER_MODEL_NOT_FOUND'
            || normalized.code === 'PROVIDER_REQUEST_REJECTED'
            || normalized.code === 'INVALID_MODEL_OUTPUT';
          const canFallback = hasAnotherRoute && (
            normalized.retryable
            || normalized.code === 'PROVIDER_UNAVAILABLE'
            || providerSpecificFailure
            || modelSpecificFailure
          );
          if (streamedText) {
            await resetStreamSafely(request.stream, canRetry || canFallback
              ? 'provider-fallback'
              : normalized.code === 'INVALID_MODEL_OUTPUT' ? 'invalid-output' : 'provider-failure');
          }
          if (canRetry) {
            await delayWithAbort(Math.min(200 * (attempt + 1), 500), signal, request.signal);
            continue;
          }
          if (canFallback) break;
          throw normalized;
        }
      }
    }
    throw lastError ?? new BrainError('PROVIDER_UNAVAILABLE', 'No model provider completed the request.', true);
  }
}

function estimateTokens(messages: readonly ModelRequest['messages'][number][]): number {
  // Latin text averages ~4 characters per token; CJK text is closer to one
  // token per character. Counting both keeps input-budget gates honest for
  // multilingual lessons instead of underestimating CJK content ~4x.
  return messages.reduce((sum, message) => {
    let estimate = 0;
    for (const character of message.content) {
      estimate += /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF\u3040-\u30FF\uAC00-\uD7AF]/u.test(character) ? 1 : 0.25;
    }
    return sum + Math.max(1, Math.ceil(estimate));
  }, 0);
}
