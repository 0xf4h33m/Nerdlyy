export type BrainErrorCode =
  | 'INVALID_REQUEST'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'REQUEST_CANCELLED'
  | 'BUDGET_EXCEEDED'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_AUTH_FAILED'
  | 'PROVIDER_MODEL_NOT_FOUND'
  | 'PROVIDER_REQUEST_REJECTED'
  | 'PROVIDER_TIMEOUT'
  | 'RATE_LIMITED'
  | 'INVALID_MODEL_OUTPUT'
  | 'CONTEXT_UNAVAILABLE'
  | 'MEMORY_UNAVAILABLE'
  | 'PERSISTENCE_UNAVAILABLE'
  | 'INTERNAL_ERROR';

export interface BrainErrorOptions extends ErrorOptions {
  /** Safe, structured diagnostics only. Never store prompts, credentials, or provider response bodies here. */
  readonly details?: Readonly<Record<string, string | number | boolean | null>>;
}

export class BrainError extends Error {
  readonly details: Readonly<Record<string, string | number | boolean | null>>;

  constructor(
    readonly code: BrainErrorCode,
    message: string,
    readonly retryable = false,
    options?: BrainErrorOptions,
  ) {
    super(message, options);
    this.name = 'BrainError';
    this.details = options?.details ?? {};
  }
}

export function asBrainError(error: unknown): BrainError {
  if (error instanceof BrainError) return error;
  if (error instanceof Error && error.name === 'AbortError') {
    return new BrainError('PROVIDER_TIMEOUT', 'The request was cancelled or timed out.', true, { cause: error });
  }
  return new BrainError('INTERNAL_ERROR', 'The request could not be completed.', false, {
    cause: error instanceof Error ? error : undefined,
  });
}
