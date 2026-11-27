import { describe, expect, it } from 'vitest';
import { TeacherAnimationError } from '../src/errors.js';
import {
  TEACHER_CLIP_SEMANTICS, TEACHER_POINT_CLIPS, TEACHER_SPEECH_STYLE_CLIPS, adaptBrainBehaviour,
  classifyTeacherClipLane, resolveTeacherClipPlan, validateTeacherAnimationIntent, validateTeacherVisemePose,
} from '../src/registry.js';

describe('Teacher semantic clip registry', () => {
  it('maps each Brain behaviour to an existing semantic intent and a curated body/face lane', () => {
    for (const kind of ['idle', 'listen', 'think', 'explain', 'emphasize', 'ask', 'celebrate'] as const) {
      const intent = adaptBrainBehaviour({ kind, intensity: 0.6 }, `turn-${kind}`);
      const plan = resolveTeacherClipPlan(intent);
      expect(plan.bodyClip).toMatch(/^NOVA_/u);
      expect(plan.intensity).toBe(0.6);
    }
    expect(classifyTeacherClipLane('NOVA_Face_Teacher_Definition')).toBe('face');
    expect(classifyTeacherClipLane('NOVA_Teacher_Explaining_Explain_With_Both_Hands')).toBe('body');
  });

  it('selects the requested speech-style and board-target clips from the checked clip inventory', () => {
    for (const [style, clips] of Object.entries(TEACHER_SPEECH_STYLE_CLIPS)) {
      expect(resolveTeacherClipPlan({ version: '1', eventId: `speech-${style}`, kind: 'speak', speechStyle: style }).bodyClip).toBe(clips.body);
      expect(resolveTeacherClipPlan({ version: '1', eventId: `speech-${style}`, kind: 'speak', speechStyle: style }).faceClip).toBe(clips.face);
    }
    for (const [target, clip] of Object.entries(TEACHER_POINT_CLIPS)) {
      expect(resolveTeacherClipPlan({ version: '1', eventId: `point-${target}`, kind: 'point', target }).bodyClip).toBe(clip);
    }
    expect(Object.values(TEACHER_CLIP_SEMANTICS).every((entry) => entry.body.startsWith('NOVA_'))).toBe(true);
  });

  it('rejects missing/irrelevant targets, unregistered clip injection, and malformed Brain behaviours', () => {
    expect(() => validateTeacherAnimationIntent({ version: '1', eventId: 'p', kind: 'point' })).toThrow(TeacherAnimationError);
    expect(() => validateTeacherAnimationIntent({ version: '1', eventId: 'x', kind: 'idle', target: 'upper-center' })).toThrow(TeacherAnimationError);
    expect(() => validateTeacherAnimationIntent({ version: '1', eventId: 'x', kind: 'idle', clipName: 'attacker-clip' })).toThrow(TeacherAnimationError);
    expect(() => adaptBrainBehaviour({ kind: 'dance' }, 'turn')).toThrow(TeacherAnimationError);
  });

  it('rejects accessor values without executing the getter', () => {
    let called = false;
    const value = Object.defineProperty({ version: '1', eventId: 'idle', kind: 'idle' }, 'kind', {
      enumerable: true, get: () => { called = true; return 'idle'; },
    });
    expect(() => validateTeacherAnimationIntent(value)).toThrow(TeacherAnimationError);
    expect(called).toBe(false);
  });
});

describe('Teacher viseme pose protocol', () => {
  it('accepts bounded coarticulation weights and rejects duplicates or excessive blends', () => {
    expect(validateTeacherVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.7 }, { viseme: 'ih', weight: 0.2 }] }).weights).toHaveLength(2);
    expect(() => validateTeacherVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.6 }, { viseme: 'aa', weight: 0.2 }] })).toThrow(TeacherAnimationError);
    expect(() => validateTeacherVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 1 }, { viseme: 'ih', weight: 0.5 }] })).toThrow(TeacherAnimationError);
  });
});
