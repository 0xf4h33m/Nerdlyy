export type TeacherAnimationErrorCode =
  | 'INVALID_INTENT'
  | 'INVALID_VISEME_POSE'
  | 'INCOMPATIBLE_ASSET'
  | 'CLIP_UNAVAILABLE'
  | 'DISPOSED';

export class TeacherAnimationError extends Error {
  constructor(readonly code: TeacherAnimationErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'TeacherAnimationError';
  }
}
