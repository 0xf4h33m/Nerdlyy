# Nerdlyy Voice Engine

Independent voice package with separate `@nerdlyy/voice/browser` and `@nerdlyy/voice/server` entry points. The core owns versioned audio/transcript contracts, streaming validation, cancellation, voice activity detection, and per-session lifecycle. It does not own teaching decisions or import Brain/Text.

The browser entry point owns microphone permission, recording, VAD sampling, and streamed playback. The server entry point owns HTTP speech-provider calls and accepts host-provided authorization headers; never import it into browser code. Both STT and TTS can be supplied by independently implemented provider ports.

```ts
import { createVoiceSession } from '@nerdlyy/voice';
import { BrowserAudioCapture, BrowserAudioPlayback } from '@nerdlyy/voice/browser';
import { FetchVoiceRecognitionProvider, FetchVoiceSynthesisProvider } from '@nerdlyy/voice/server';
```

`VoiceTranscript` v1 is the host-facing transcript contract. The host may map its text and locale into a Brain teaching-turn request; Voice does not construct or persist Brain sessions. `VoiceSynthesisRequest` v1 accepts Brain response text without a Brain package dependency.

Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run example`, and `npm run pack:check` here. The example uses deterministic providers. Actual microphone permissions, browser codec support, and external provider credentials require host/browser integration and are not simulated as live service evidence.
