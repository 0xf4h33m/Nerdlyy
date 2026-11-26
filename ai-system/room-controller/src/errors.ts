export type RoomControllerErrorCode = 'INVALID_PREFERENCES' | 'APPLY_FAILED' | 'ROLLBACK_FAILED' | 'DISPOSE_FAILED' | 'DISPOSED' | 'REENTRANT_UPDATE';

export class RoomControllerError extends Error {
  readonly code: RoomControllerErrorCode;
  constructor(code: RoomControllerErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'RoomControllerError';
    this.code = code;
  }
}
