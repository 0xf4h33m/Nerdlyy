export type AiSystemErrorCode =
  | 'INVALID_CONFIGURATION' | 'DUPLICATE_ENGINE' | 'MISSING_DEPENDENCY' | 'DEPENDENCY_CYCLE'
  | 'RUNTIME_MISMATCH' | 'DUPLICATE_CAPABILITY' | 'CAPABILITY_UNAVAILABLE' | 'INVALID_INPUT'
  | 'INVALID_OUTPUT' | 'NOT_STARTED' | 'ALREADY_STARTED' | 'SYSTEM_BUSY' | 'BACKPRESSURE'
  | 'DUPLICATE_REQUEST' | 'REQUEST_CANCELLED' | 'TIMEOUT' | 'ENGINE_FAILED' | 'DISPOSE_FAILED';

export class AiSystemError extends Error {
  readonly code: AiSystemErrorCode;
  constructor(code: AiSystemErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'AiSystemError';
    this.code = code;
  }
}
