export type LearningErrorCode =
  | 'INVALID_SCOPE' | 'INVALID_ASSESSMENT' | 'INVALID_REPOSITORY_DATA'
  | 'DUPLICATE_ASSESSMENT' | 'REPOSITORY_UNAVAILABLE' | 'REQUEST_CANCELLED';

export class LearningError extends Error {
  readonly code: LearningErrorCode;
  constructor(code: LearningErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'LearningError';
    this.code = code;
  }
}
