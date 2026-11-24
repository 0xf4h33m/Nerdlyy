import { describe, expect, it } from 'vitest';
import { calculateRms, VoiceActivityDetector } from '../src/vad.js';

describe('voice activity detection', () => {
  it('uses minimum speech duration and a release hold to avoid flapping', () => {
    const detector = new VoiceActivityDetector({ threshold: 0.1, minSpeechMs: 100, holdMs: 200 });
    expect(detector.update(0.2, 0)).toBeUndefined();
    expect(detector.update(0.2, 100)).toMatchObject({ type: 'voice.activity.started', atMs: 100 });
    expect(detector.update(0, 200)).toBeUndefined();
    expect(detector.update(0, 399)).toBeUndefined();
    expect(detector.update(0, 400)).toMatchObject({ type: 'voice.activity.ended', atMs: 400 });
    expect(detector.speaking).toBe(false);
  });

  it('computes normalized RMS and rejects invalid samples', () => {
    expect(calculateRms(new Float32Array([0.5, -0.5]))).toBeCloseTo(0.5);
    expect(calculateRms([])).toBe(0);
    expect(() => calculateRms([Number.NaN])).toThrow(TypeError);
  });
});
