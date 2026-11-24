import { performance } from 'node:perf_hooks';
import { boundedAudioChunks, VoiceActivityDetector } from '../dist/index.js';

const startedAt = performance.now();
const detector = new VoiceActivityDetector({ threshold: 0.04, holdMs: 360, minSpeechMs: 100 });
for (let index = 0; index < 100_000; index += 1) detector.update(index % 2 ? 0.05 : 0.01, index * 20);

const chunkCount = 128;
const chunkBytes = 64 * 1024;
async function* fixture() {
  for (let sequence = 0; sequence < chunkCount; sequence += 1) {
    yield { version: '1', sequence, mimeType: 'audio/webm', bytes: new Uint8Array(chunkBytes) };
  }
}
let totalBytes = 0;
for await (const chunk of boundedAudioChunks(fixture(), { maxBytes: 16 * 1024 * 1024 })) totalBytes += chunk.bytes.byteLength;
const elapsedMs = performance.now() - startedAt;
if (totalBytes !== chunkCount * chunkBytes || elapsedMs > 5_000) {
  throw new Error(`Voice performance check failed: ${totalBytes} bytes in ${elapsedMs.toFixed(1)} ms.`);
}
console.log(`VAD 100k samples + bounded 8 MiB stream: ${elapsedMs.toFixed(1)} ms (limit 5000 ms).`);
