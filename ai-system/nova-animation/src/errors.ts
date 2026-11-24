export type NovaAnimationErrorCode =
  | 'INVALID_INTENT'
  | 'INVALID_VISEME_POSE'
  | 'INCOMPATIBLE_ASSET'
  | 'CLIP_UNAVAILABLE'
  | 'DISPOSED';

export class NovaAnimationError extends Error {
  constructor(readonly code: NovaAnimationErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'NovaAnimationError';
  }
}
