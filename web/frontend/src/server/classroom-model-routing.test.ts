import { describe, expect, it } from 'vitest';
import { CLASSROOM_RESPONSE_MODEL_PRIORITIES } from './classroom-model-routing';

describe('Classroom response model routing', () => {
  it('tries stable Gemini before the Groq Qwen preview fallback', () => {
    expect(CLASSROOM_RESPONSE_MODEL_PRIORITIES.geminiPrimary)
      .toBeGreaterThan(CLASSROOM_RESPONSE_MODEL_PRIORITIES.qwenFallback);
  });
});
