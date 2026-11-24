import { describe, expect, it } from 'vitest';
import { NovaAnimationError } from '../src/errors.js';
import {
  NOVA_CLIP_SEMANTICS, NOVA_POINT_CLIPS, NOVA_SPEECH_STYLE_CLIPS, adaptBrainBehaviour,
  classifyNovaClipLane, resolveNovaClipPlan, validateNovaAnimationIntent, validateNovaVisemePose,
} from '../src/registry.js';

describe('NOVA semantic clip registry', () => {
  it('maps each Brain behaviour to an existing semantic intent and a curated body/face lane', () => {
    for (const kind of ['idle', 'listen', 'think', 'explain', 'emphasize', 'ask', 'celebrate'] as const) {
      const intent = adaptBrainBehaviour({ kind, intensity: 0.6 }, `turn-${kind}`);
      const plan = resolveNovaClipPlan(intent);
      expect(plan.bodyClip).toMatch(/^NOVA_/u);
      expect(plan.intensity).toBe(0.6);
    }
    expect(classifyNovaClipLane('NOVA_Face_Teacher_Definition')).toBe('face');
    expect(classifyNovaClipLane('NOVA_Teacher_Explaining_Explain_With_Both_Hands')).toBe('body');
  });

  it('selects the requested speech-style and board-target clips from the checked clip inventory', () => {
    for (const [style, clips] of Object.entries(NOVA_SPEECH_STYLE_CLIPS)) {
      expect(resolveNovaClipPlan({ version: '1', eventId: `speech-${style}`, kind: 'speak', speechStyle: style }).bodyClip).toBe(clips.body);
      expect(resolveNovaClipPlan({ version: '1', eventId: `speech-${style}`, kind: 'speak', speechStyle: style }).faceClip).toBe(clips.face);
    }
    for (const [target, clip] of Object.entries(NOVA_POINT_CLIPS)) {
      expect(resolveNovaClipPlan({ version: '1', eventId: `point-${target}`, kind: 'point', target }).bodyClip).toBe(clip);
    }
    expect(Object.values(NOVA_CLIP_SEMANTICS).every((entry) => entry.body.startsWith('NOVA_'))).toBe(true);
  });

  it('rejects missing/irrelevant targets, unregistered clip injection, and malformed Brain behaviours', () => {
    expect(() => validateNovaAnimationIntent({ version: '1', eventId: 'p', kind: 'point' })).toThrow(NovaAnimationError);
    expect(() => validateNovaAnimationIntent({ version: '1', eventId: 'x', kind: 'idle', target: 'upper-center' })).toThrow(NovaAnimationError);
    expect(() => validateNovaAnimationIntent({ version: '1', eventId: 'x', kind: 'idle', clipName: 'attacker-clip' })).toThrow(NovaAnimationError);
    expect(() => adaptBrainBehaviour({ kind: 'dance' }, 'turn')).toThrow(NovaAnimationError);
  });

  it('rejects accessor values without executing the getter', () => {
    let called = false;
    const value = Object.defineProperty({ version: '1', eventId: 'idle', kind: 'idle' }, 'kind', {
      enumerable: true, get: () => { called = true; return 'idle'; },
    });
    expect(() => validateNovaAnimationIntent(value)).toThrow(NovaAnimationError);
    expect(called).toBe(false);
  });
});

describe('NOVA viseme pose protocol', () => {
  it('accepts bounded coarticulation weights and rejects duplicates or excessive blends', () => {
    expect(validateNovaVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.7 }, { viseme: 'ih', weight: 0.2 }] }).weights).toHaveLength(2);
    expect(() => validateNovaVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.6 }, { viseme: 'aa', weight: 0.2 }] })).toThrow(NovaAnimationError);
    expect(() => validateNovaVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 1 }, { viseme: 'ih', weight: 0.5 }] })).toThrow(NovaAnimationError);
  });
});
