export type TextErrorCode =
  | 'INVALID_INPUT'
  | 'INVALID_DOCUMENT'
  | 'UNSUPPORTED_VERSION'
  | 'OUTPUT_TOO_LARGE'
  | 'INVALID_STREAM_CHUNK'
  | 'STREAM_SOURCE_FAILED'
  | 'REQUEST_CANCELLED';

export class TextError extends Error {
  constructor(readonly code: TextErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TextError';
  }
}
