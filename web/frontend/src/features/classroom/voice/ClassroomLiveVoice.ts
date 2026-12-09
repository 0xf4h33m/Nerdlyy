export type LiveVoiceState = 'connecting' | 'listening' | 'thinking' | 'speaking' | 'interrupted' | 'closed' | 'failed';

export interface LiveVoiceCallbacks {
  onState(state: LiveVoiceState): void;
  onUserTurn(text: string): void;
  onTeacherTranscript(text: string): void;
  onError(message: string): void;
}

type GeminiServerMessage = {
  error?: { message?: string };
  setupComplete?: unknown;
  serverContent?: {
    modelTurn?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string }; text?: string }> };
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    interrupted?: boolean;
    turnComplete?: boolean;
  };
  goAway?: unknown;
};

// Ephemeral auth_tokens are only supported by the Live API v1alpha endpoint.
const LIVE_ENDPOINT = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained';
const INPUT_RATE = 16_000;
const OUTPUT_RATE = 24_000;

export class ClassroomLiveVoice {
  readonly #callbacks: LiveVoiceCallbacks;
  readonly #systemInstruction: string;
  #socket: WebSocket | null = null;
  #stream: MediaStream | null = null;
  #audioContext: AudioContext | null = null;
  #processor: ScriptProcessorNode | null = null;
  #inputSource: MediaStreamAudioSourceNode | null = null;
  #mutedGain: GainNode | null = null;
  #playing = new Set<AudioBufferSourceNode>();
  #turnFinished = false;
  #nextPlaybackAt = 0;
  #inputTranscript = '';
  #teacherTranscript = '';
  #teacherTurnActive = false;
  // Null lets the initial connecting transition be delivered exactly once.
  #state: LiveVoiceState | null = null;
  #discardAudio = false;
  #discardTimer: ReturnType<typeof setTimeout> | null = null;
  #closed = false;
  #setupComplete = false;
  #setupResolve: (() => void) | null = null;
  #setupReject: ((error: Error) => void) | null = null;
  #setupTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(callbacks: LiveVoiceCallbacks, context = '') {
    this.#callbacks = callbacks;
    this.#systemInstruction = [
      'You are Teacher, the warm, patient, highly capable robot teacher inside Nerdlyy.',
      'This is a live spoken conversation, not a one-question-at-a-time voice form.',
      'Speak naturally and conversationally. Keep spoken answers concise, clear and age-appropriate.',
      'Teach by asking short follow-up questions when useful. Explain concepts step by step, use examples, and adapt to the learner.',
      'Listen continuously. If the learner interrupts, stop immediately and respond to the new thing they say. Never insist that they submit a prompt.',
      'Do not claim to control the classroom board. The web app separately records learner turns for lesson notes.',
      'Avoid reading markdown, code fences, JSON, or long lists aloud. For code, explain the idea verbally and offer a short snippet in the text classroom.',
      context ? `Current classroom context: ${context.slice(0, 5000)}` : '',
    ].filter(Boolean).join('\n');
  }

  get isClosed(): boolean {
    return this.#closed;
  }

  async start(): Promise<void> {
    if (this.#socket || this.#closed) throw new Error('This live voice session has already been started.');
    this.#setState('connecting');
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Live voice needs a modern browser with microphone and audio support.');
    }
    try { this.#audioContext = new AudioContextConstructor({ sampleRate: 24_000, latencyHint: 'interactive' }); }
    catch { this.#audioContext = new AudioContextConstructor({ latencyHint: 'interactive' }); }
    await this.#audioContext.resume();
    if (this.#closed) throw new Error('Live voice connection was cancelled.');

    // Request microphone access while the learner is explicitly starting voice.
    // Doing this before network provisioning gives permission errors immediately
    // and avoids leaving a half-open Gemini session when access is denied.
    try {
      this.#stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
    } catch (error) {
      // Browsers reject getUserMedia with opaque DOMExceptions ("Permission
      // dismissed", "Requested device not found"). Map them to actions the
      // presenter or learner can actually take.
      const name = (error as DOMException)?.name ?? '';
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        throw new Error('Microphone access is blocked for this site. Allow the microphone in the browser, then start voice again.', { cause: error });
      }
      if (name === 'NotFoundError' || name === 'OverconstrainedError') {
        throw new Error('No microphone was found on this device. Connect one, or continue in text mode.', { cause: error });
      }
      if (name === 'NotReadableError' || name === 'AbortError') {
        throw new Error('The microphone is in use by another application or could not be read. Close other apps using it and try again.', { cause: error });
      }
      throw new Error('The microphone could not be started. Check the device and try again.', { cause: error });
    }
    if (this.#closed) {
      this.#stream.getTracks().forEach((track) => track.stop());
      this.#stream = null;
      throw new Error('Live voice connection was cancelled.');
    }

    // Manual timeout instead of AbortSignal.timeout: older Safari builds do not
    // ship AbortSignal.timeout, and a silent network stall must surface as a
    // clear, recoverable message rather than a generic "Failed to fetch".
    const tokenTimeout = new AbortController();
    const tokenTimer = setTimeout(() => tokenTimeout.abort(), 15_000);
    let tokenResponse: Response;
    try {
      tokenResponse = await fetch('/api/voice/live-token', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal: tokenTimeout.signal,
      });
    } catch (error) {
      clearTimeout(tokenTimer);
      if (tokenTimeout.signal.aborted) {
        throw new Error('Live voice is taking too long to reach the classroom service. Check the connection and try again.', { cause: error });
      }
      throw new Error('Live voice could not reach the classroom service. Check the connection and try again.', { cause: error });
    }
    // Keep the abort armed through the BODY read: the old code cleared the
    // timer as soon as headers arrived, so a stalled response body hung
    // start() forever with the spinner running.
    let tokenBody: { token?: string; model?: string; error?: string };
    try {
      tokenBody = await tokenResponse.json() as { token?: string; model?: string; error?: string };
    } catch (error) {
      clearTimeout(tokenTimer);
      if (tokenTimeout.signal.aborted) {
        throw new Error('Live voice is taking too long to reach the classroom service. Check the connection and try again.', { cause: error });
      }
      tokenBody = {};
    }
    clearTimeout(tokenTimer);
    if (this.#closed) throw new Error('Live voice connection was cancelled.');
    if (!tokenResponse.ok || !tokenBody.token || !tokenBody.model) {
      throw new Error(tokenBody.error || 'Live voice could not be initialized.');
    }

    const socket = new WebSocket(`${LIVE_ENDPOINT}?access_token=${encodeURIComponent(tokenBody.token)}`);
    this.#socket = socket;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Live voice connection timed out.')), 12_000);
      socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Could not connect to the live voice service.')); }, { once: true });
      socket.addEventListener('close', (event) => {
        clearTimeout(timer);
        const detail = event.reason || `connection closed (code ${event.code || 1006})`;
        reject(new Error(this.#closed ? 'Live voice connection was cancelled.' : `Live voice ${detail}.`));
      }, { once: true });
    });
    if (this.#closed) throw new Error('Live voice connection was cancelled.');

    socket.addEventListener('message', (event: MessageEvent<string>) => this.#handleMessage(event.data));
    socket.addEventListener('close', (event) => {
      if (this.#setupReject) {
        if (this.#setupTimer) clearTimeout(this.#setupTimer);
        this.#setupTimer = null;
        this.#setupReject(new Error(event.reason || 'The live voice session closed during setup.'));
        this.#setupReject = null;
      }
      if (!this.#closed) {
        this.#stopMicrophone();
        this.#stopAudio();
        this.#stream?.getTracks().forEach((track) => track.stop());
        this.#stream = null;
        void this.#audioContext?.close();
        this.#audioContext = null;
        this.#socket = null;
        this.#setState('failed');
        this.#callbacks.onError(`Live voice disconnected (code ${event.code || 1006}${event.reason ? `: ${event.reason}` : ''}). Start voice again to reconnect.`);
      }
    });

    await new Promise<void>((resolve, reject) => {
      this.#setupResolve = resolve;
      this.#setupReject = reject;
      this.#setupTimer = setTimeout(() => reject(new Error('The live voice model did not finish setting up.')), 12_000);
      socket.send(JSON.stringify({
        setup: {
          model: `models/${tokenBody.model}`,
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Aoede' } } },
          },
          systemInstruction: { parts: [{ text: this.#systemInstruction }] },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          realtimeInputConfig: {
            automaticActivityDetection: { disabled: false, startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH', endOfSpeechSensitivity: 'END_SENSITIVITY_LOW', prefixPaddingMs: 100, silenceDurationMs: 850 },
          },
          sessionResumption: {},
        },
      }));
    });
    if (this.#closed) throw new Error('Live voice connection was cancelled.');

    if (this.#closed) {
      this.#stream?.getTracks().forEach((track) => track.stop());
      this.#stream = null;
      throw new Error('Live voice connection was cancelled.');
    }
    this.#startMicrophone();
    this.#setState('listening');
  }

  sendText(text: string): void {
    const message = text.trim();
    if (!message || this.#closed || !this.#setupComplete || this.#socket?.readyState !== WebSocket.OPEN) return;
    const wasResponding = this.#state === 'thinking' || this.#state === 'speaking'
      || this.#teacherTurnActive || this.#playing.size > 0;
    this.#stopAudio();
    if (wasResponding) this.#beginDiscardWindow();
    else this.#clearDiscardWindow();
    this.#turnFinished = false;
    this.#teacherTranscript = '';
    // A stale mic transcript used to survive the typed turn: at turnComplete
    // the old transcript fired onUserTurn again — duplicate askTeacher call,
    // double quota spend.
    this.#inputTranscript = '';
    this.#teacherTurnActive = false;
    this.#callbacks.onTeacherTranscript('');
    this.#setState('thinking');
    this.#socket.send(JSON.stringify({ clientContent: {
      turns: [{ role: 'user', parts: [{ text: message }] }],
      turnComplete: true,
    } }));
  }

  interrupt(): void {
    if (this.#closed || !this.#setupComplete) return;
    this.#stopAudio();
    // Stop audible output immediately and signal a new learner activity to Gemini.
    // The microphone remains live so the learner can continue without restarting voice.
    this.#beginDiscardWindow();
    this.#turnFinished = false;
    this.#teacherTranscript = '';
    this.#teacherTurnActive = false;
    this.#callbacks.onTeacherTranscript('');
    if (this.#socket?.readyState === WebSocket.OPEN) {
      // Gemini's Live API only guarantees interruption when clientContent
      // carries turnComplete:true. Omitting turns avoids inventing a learner
      // utterance; the continuous microphone stream remains open afterwards.
      this.#socket.send(JSON.stringify({ clientContent: { turnComplete: true } }));
    }
    this.#setState('interrupted');
  }

  close(): void {
    if (this.#closed) return;
    this.#closed = true;
    this.#setupComplete = false;
    if (this.#setupTimer) clearTimeout(this.#setupTimer);
    this.#clearDiscardWindow();
    this.#stopMicrophone();
    this.#stopAudio();
    this.#stream?.getTracks().forEach((track) => track.stop());
    this.#stream = null;
    if (this.#socket && this.#socket.readyState < WebSocket.CLOSING) this.#socket.close(1000, 'Learner ended voice session');
    this.#socket = null;
    void this.#audioContext?.close();
    this.#audioContext = null;
    this.#setState('closed');
  }

  #startMicrophone(): void {
    if (!this.#audioContext || !this.#stream || !this.#socket) throw new Error('Microphone session is not ready.');
    const source = this.#audioContext.createMediaStreamSource(this.#stream);
    // The AudioContext requests 24 kHz, so 1024 frames produce ~43 ms packets.
    // Keep this small buffer for responsive interruption and voice-turn latency.
    const processor = this.#audioContext.createScriptProcessor(1024, 1, 1);
    const muted = this.#audioContext.createGain();
    muted.gain.value = 0;
    processor.onaudioprocess = (event) => {
      if (this.#closed || this.#socket?.readyState !== WebSocket.OPEN) return;
      const input = event.inputBuffer.getChannelData(0);
      const pcm = resampleToPcm16(input, this.#audioContext?.sampleRate ?? INPUT_RATE, INPUT_RATE);
      if (pcm.length) this.#socket.send(JSON.stringify({
        realtimeInput: { audio: { mimeType: 'audio/pcm;rate=16000', data: encodeBase64(pcm) } },
      }));
    };
    source.connect(processor);
    processor.connect(muted);
    muted.connect(this.#audioContext.destination);
    this.#inputSource = source;
    this.#processor = processor;
    this.#mutedGain = muted;
  }

  #stopMicrophone(): void {
    if (this.#processor) this.#processor.onaudioprocess = null;
    this.#inputSource?.disconnect();
    this.#processor?.disconnect();
    this.#mutedGain?.disconnect();
    this.#inputSource = null;
    this.#processor = null;
    this.#mutedGain = null;
  }

  #handleMessage(raw: string): void {
    let message: GeminiServerMessage;
    try { message = JSON.parse(raw) as GeminiServerMessage; }
    catch { return; }
    if (message.error) {
      const error = new Error(message.error.message || 'The live voice service rejected the session.');
      if (this.#setupReject) { this.#setupReject(error); this.#setupReject = null; }
      else {
        this.#callbacks.onError(error.message);
        this.#socket?.close(1011, 'Live voice service error');
      }
      return;
    }
    if (message.setupComplete) {
      this.#setupComplete = true;
      if (this.#setupTimer) clearTimeout(this.#setupTimer);
      this.#setupTimer = null;
      this.#setupResolve?.();
      this.#setupResolve = null;
      this.#setupReject = null;
      return;
    }
    const content = message.serverContent;
    if (!content) {
      if (message.goAway) {
        this.#callbacks.onError('This live voice session is nearing its connection limit. Reconnect to continue.');
        this.#socket?.close(1012, 'Live voice session is expiring');
      }
      return;
    }
    if (content.inputTranscription?.text) this.#inputTranscript += content.inputTranscription.text;
    if (content.outputTranscription?.text) {
      if (!this.#teacherTurnActive) {
        this.#teacherTranscript = '';
        this.#teacherTurnActive = true;
      }
      this.#teacherTranscript += content.outputTranscription.text;
      this.#setState('speaking');
      this.#callbacks.onTeacherTranscript(this.#teacherTranscript);
    }
    if (content.interrupted) {
      this.#stopAudio();
      this.#turnFinished = false;
      this.#clearDiscardWindow();
      this.#teacherTranscript = '';
      this.#teacherTurnActive = false;
      this.#callbacks.onTeacherTranscript('');
      this.#setState('interrupted');
    }
    for (const part of content.modelTurn?.parts ?? []) {
      if (part.inlineData?.data) {
        if (!this.#teacherTurnActive) {
          this.#teacherTranscript = '';
          this.#teacherTurnActive = true;
        }
        this.#scheduleAudio(part.inlineData.data, part.inlineData.mimeType);
      }
    }
    if (content.modelTurn?.parts?.some((part) => part.inlineData?.data) && !this.#discardAudio) this.#setState('speaking');
    if (content.turnComplete) {
      const learnerText = this.#inputTranscript.trim();
      this.#inputTranscript = '';
      this.#teacherTranscript = '';
      this.#teacherTurnActive = false;
      this.#clearDiscardWindow();
      this.#turnFinished = true;
      if (learnerText) {
        const responseAlreadyStarted = Boolean(content.outputTranscription?.text
          || content.modelTurn?.parts?.some((part) => Boolean(part.inlineData?.data)));
        if (!responseAlreadyStarted) this.#setState('thinking');
        this.#callbacks.onUserTurn(learnerText);
      }
      if (!content.interrupted && !learnerText && this.#playing.size === 0) this.#setState('listening');
    }
  }

  #scheduleAudio(encoded: string, mimeType = 'audio/pcm;rate=24000'): void {
    if (this.#discardAudio || !this.#audioContext || !mimeType.toLowerCase().includes('pcm')) return;
    const bytes = decodeBase64(encoded);
    const samples = new Int16Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.byteLength / 2));
    if (!samples.length) return;
    this.#turnFinished = false;
    const parsedRate = /rate=(\d+)/u.exec(mimeType)?.[1];
    const requestedRate = parsedRate ? Number(parsedRate) : OUTPUT_RATE;
    // Some provider/proxy errors have included rate=0. createBuffer throws for
    // that value, which used to escape the WebSocket message handler and leave
    // the voice state machine stuck. Use the protocol's expected output rate.
    const sampleRate = Number.isFinite(requestedRate) && requestedRate >= 8_000 && requestedRate <= 96_000
      ? requestedRate
      : OUTPUT_RATE;
    const audio = this.#audioContext.createBuffer(1, samples.length, sampleRate);
    const channel = audio.getChannelData(0);
    for (let index = 0; index < samples.length; index += 1) channel[index] = samples[index] / 32768;
    const source = this.#audioContext.createBufferSource();
    source.buffer = audio;
    source.connect(this.#audioContext.destination);
    const startAt = Math.max(this.#audioContext.currentTime + 0.025, this.#nextPlaybackAt);
    this.#nextPlaybackAt = startAt + audio.duration;
    this.#playing.add(source);
    source.onended = () => {
      this.#playing.delete(source);
      if (this.#turnFinished && this.#playing.size === 0 && !this.#discardAudio) this.#setState('listening');
    };
    source.start(startAt);
  }

  #stopAudio(): void {
    for (const source of this.#playing) {
      try { source.stop(); } catch { /* It may already have ended. */ }
      source.disconnect();
    }
    this.#playing.clear();
    this.#nextPlaybackAt = this.#audioContext?.currentTime ?? 0;
  }

  /* Discard stale audio from the interrupted teacher turn only briefly. An
     interrupted turn may never send turnComplete, so an untimed flag would
     otherwise discard the entire next answer. */
  #beginDiscardWindow(): void {
    this.#discardAudio = true;
    if (this.#discardTimer !== null) clearTimeout(this.#discardTimer);
    this.#discardTimer = setTimeout(() => {
      this.#discardTimer = null;
      this.#discardAudio = false;
    }, 600);
  }

  #clearDiscardWindow(): void {
    if (this.#discardTimer !== null) {
      clearTimeout(this.#discardTimer);
      this.#discardTimer = null;
    }
    this.#discardAudio = false;
  }

  #setState(state: LiveVoiceState): void {
    // Gemini may send many transcript/audio frames during one spoken turn.
    // Re-emitting the same state restarted Teacher's animation on every frame.
    if (this.#state === state) return;
    this.#state = state;
    this.#callbacks.onState(state);
  }
}

function resampleToPcm16(input: Float32Array, sourceRate: number, targetRate: number): Int16Array {
  if (sourceRate === targetRate) {
    const output = new Int16Array(input.length);
    for (let index = 0; index < input.length; index += 1) output[index] = Math.max(-1, Math.min(1, input[index])) * 32767;
    return output;
  }
  const ratio = sourceRate / targetRate;
  const length = Math.floor(input.length / ratio);
  const output = new Int16Array(length);
  for (let index = 0; index < length; index += 1) {
    const position = index * ratio;
    const left = Math.floor(position);
    const right = Math.min(left + 1, input.length - 1);
    const fraction = position - left;
    const sample = input[left] * (1 - fraction) + input[right] * fraction;
    output[index] = Math.max(-1, Math.min(1, sample)) * 32767;
  }
  return output;
}

function encodeBase64(samples: Int16Array): string {
  const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
  }
  return btoa(binary);
}

function decodeBase64(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
