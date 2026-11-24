import { createVoiceSession } from '../dist/index.js';

const fixtureAudio = async function* () {
  yield { version: '1', sequence: 0, mimeType: 'audio/webm;codecs=opus', bytes: new Uint8Array([1, 2, 3]) };
};

const session = createVoiceSession({
  sessionId: 'example-session',
  providers: {
    recognition: {
      async *recognize(request) {
        let bytes = 0;
        for await (const chunk of request.audio) bytes += chunk.bytes.byteLength;
        if (bytes === 0) throw new Error('Expected audio fixture.');
        yield { version: '1', type: 'transcription.partial', requestId: request.requestId, sequence: 0, text: 'Why is the sky' };
        yield { version: '1', type: 'transcription.completed', requestId: request.requestId, text: 'Why is the sky blue?', locale: 'en-US' };
      },
    },
    synthesis: {
      async *synthesize() {
        yield { version: '1', sequence: 0, mimeType: 'audio/mpeg', bytes: new Uint8Array([73, 68, 51]) };
      },
    },
  },
});

const transcript = await session.transcribe(fixtureAudio(), { requestId: 'voice-demo-1', locale: 'en-US' });
console.log('Transcript for host/Brain routing:', transcript);

let outputBytes = 0;
for await (const chunk of session.synthesize({
  version: '1', requestId: transcript.requestId, text: 'Air molecules scatter blue light.', locale: transcript.locale,
})) outputBytes += chunk.bytes.byteLength;
console.log('Synthesized audio bytes:', outputBytes, 'session state:', session.state);
await session.close();
