import type {
  VoiceActivityEvent, VoiceAudioChunk, VoiceRecognitionEvent, VoiceRecognitionRequest, VoiceSynthesisRequest,
} from './contracts.js';

export interface RecognitionProviderRequest extends VoiceRecognitionRequest {
  readonly audio: AsyncIterable<VoiceAudioChunk>;
  readonly signal: AbortSignal;
}

export interface SynthesisProviderRequest extends VoiceSynthesisRequest {
  readonly signal: AbortSignal;
}

export interface VoiceRecognitionProvider {
  recognize(request: RecognitionProviderRequest): AsyncIterable<VoiceRecognitionEvent>;
}

export interface VoiceSynthesisProvider {
  synthesize(request: SynthesisProviderRequest): AsyncIterable<VoiceAudioChunk>;
}

export interface VoiceCaptureOptions {
  readonly requestId: string;
  readonly mimeType?: string;
  readonly timesliceMs?: number;
  readonly signal: AbortSignal;
}

export interface VoiceCapture {
  readonly audio: AsyncIterable<VoiceAudioChunk>;
  readonly activity: AsyncIterable<VoiceActivityEvent>;
  stop(): Promise<void>;
  cancel(): Promise<void>;
}

export interface VoiceCaptureProvider {
  start(options: VoiceCaptureOptions): Promise<VoiceCapture>;
}

export interface VoicePlaybackOptions {
  readonly signal: AbortSignal;
  readonly onChunk?: (chunk: VoiceAudioChunk) => void;
}

export interface VoicePlaybackProvider {
  play(audio: AsyncIterable<VoiceAudioChunk>, options: VoicePlaybackOptions): Promise<void>;
  stop(): void;
}

export interface VoiceProviderPorts {
  readonly recognition?: VoiceRecognitionProvider;
  readonly synthesis?: VoiceSynthesisProvider;
  readonly capture?: VoiceCaptureProvider;
  readonly playback?: VoicePlaybackProvider;
}
