import { Type, type Static } from 'typebox';
import { Value } from 'typebox/value';
import type { VoiceActivityEvent } from './contracts.js';

export const VoiceActivityOptionsSchema = Type.Object({
  threshold: Type.Number({ minimum: 0.001, maximum: 1 }),
  holdMs: Type.Integer({ minimum: 40, maximum: 2_000 }),
  minSpeechMs: Type.Integer({ minimum: 40, maximum: 2_000 }),
}, { additionalProperties: false });

export type VoiceActivityOptions = Static<typeof VoiceActivityOptionsSchema>;

export class VoiceActivityDetector {
  readonly #options: VoiceActivityOptions;
  #speaking = false;
  #aboveSince: number | undefined;
  #belowSince: number | undefined;

  constructor(options: VoiceActivityOptions = { threshold: 0.035, holdMs: 360, minSpeechMs: 100 }) {
    if (!Value.Check(VoiceActivityOptionsSchema, options)) throw new TypeError('Voice activity options are invalid.');
    this.#options = options;
  }

  get speaking(): boolean { return this.#speaking; }

  update(level: number, atMs: number): VoiceActivityEvent | undefined {
    if (!Number.isFinite(level) || level < 0 || level > 1 || !Number.isFinite(atMs) || atMs < 0) {
      throw new TypeError('Voice activity samples must contain a normalized level and non-negative timestamp.');
    }
    if (level >= this.#options.threshold) {
      this.#belowSince = undefined;
      this.#aboveSince ??= atMs;
      if (!this.#speaking && atMs - this.#aboveSince >= this.#options.minSpeechMs) {
        this.#speaking = true;
        return { version: '1', type: 'voice.activity.started', atMs, level };
      }
      return undefined;
    }
    this.#aboveSince = undefined;
    if (!this.#speaking) return undefined;
    this.#belowSince ??= atMs;
    if (atMs - this.#belowSince >= this.#options.holdMs) {
      this.#speaking = false;
      this.#belowSince = undefined;
      return { version: '1', type: 'voice.activity.ended', atMs, level };
    }
    return undefined;
  }

  reset(): void {
    this.#speaking = false;
    this.#aboveSince = undefined;
    this.#belowSince = undefined;
  }
}

export function calculateRms(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let squareSum = 0;
  for (let index = 0; index < samples.length; index += 1) {
    const value = samples[index] ?? 0;
    if (!Number.isFinite(value)) throw new TypeError('Audio samples must be finite.');
    squareSum += value * value;
  }
  return Math.min(1, Math.sqrt(squareSum / samples.length));
}
