export type RendererErrorCode =
  | 'INVALID_SCENE'
  | 'INVALID_EXPRESSION'
  | 'RESOURCE_LIMIT'
  | 'WEBGL_UNAVAILABLE'
  | 'MISSING_ASSET'
  | 'RENDER_FAILED'
  | 'CANCELLED';

export class RendererError extends Error {
  constructor(readonly code: RendererErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'RendererError';
  }
}
