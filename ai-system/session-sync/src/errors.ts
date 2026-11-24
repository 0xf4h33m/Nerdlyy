export type SessionSyncErrorCode =
  | 'INVALID_SESSION' | 'INVALID_PLAN' | 'SESSION_CLOSED' | 'BACKPRESSURE'
  | 'DUPLICATE_TURN' | 'TURN_LIMIT' | 'REQUEST_CANCELLED';

export class SessionSyncError extends Error {
  readonly code: SessionSyncErrorCode;
  constructor(code: SessionSyncErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'SessionSyncError';
    this.code = code;
  }
}
