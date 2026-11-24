export type BoardErrorCode =
  | 'INVALID_PRESENTATION'
  | 'UNSUPPORTED_VERSION'
  | 'INVALID_OPERATION'
  | 'DESTROYED';

export class BoardError extends Error {
  constructor(readonly code: BoardErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'BoardError';
  }
}
