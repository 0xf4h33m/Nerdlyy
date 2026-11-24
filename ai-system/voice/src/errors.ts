export type VoiceErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_AUDIO'
  | 'AUDIO_TOO_LARGE'
  | 'INVALID_PROVIDER_OUTPUT'
  | 'PROVIDER_FAILED'
  | 'DEVICE_UNAVAILABLE'
  | 'PERMISSION_DENIED'
  | 'PLAYBACK_FAILED'
  | 'SESSION_BUSY'
  | 'SESSION_CLOSED'
  | 'REQUEST_CANCELLED';

export class VoiceError extends Error {
  constructor(readonly code: VoiceErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'VoiceError';
  }
}
