import { describe, expect, it } from 'vitest';
import type { ModelViewerAnimationHost } from '../../components/3d/ModelViewer';
import type { ClassroomPerformanceProfile } from './classroomPerformance';
import { createTeacherAnimationController } from './teacherAnimationController';

class FakeAnimationViewer extends EventTarget {
  availableAnimations: string[];
  appendedAnimations: string[] = [];
  appendCalls: string[] = [];
  detachCalls: string[] = [];

  constructor(availableAnimations: string[]) {
    super();
    this.availableAnimations = availableAnimations;
  }

  appendAnimation(name: string): void {
    this.appendCalls.push(name);
    if (!this.appendedAnimations.includes(name)) this.appendedAnimations.push(name);
  }

  detachAnimation(name: string): void {
    this.detachCalls.push(name);
    this.appendedAnimations = this.appendedAnimations.filter((item) => item !== name);
  }
}

function profile(): ClassroomPerformanceProfile {
  return {
    tier: 'balanced',
    score: 70,
    minimumRenderScale: 0.62,
    shadowIntensity: 0.21,
    shadowSoftness: 0.72,
    useHdrEnvironment: true,
    faceAnimationRoles: ['idle', 'greeting', 'speaking'],
    ambientIdleAnimation: false,
    boardRevealGraphemesPerSecond: 195,
    boardPublishIntervalMs: 44,
    boardLayoutIntervalMs: 260,
    prefersReducedMotion: false,
    networkConstrained: false,
    signals: {} as ClassroomPerformanceProfile['signals'],
  };
}

describe('Teacher animation controller', () => {
  it('does not restart body and face clips when the same live voice role repeats', () => {
    const viewer = new FakeAnimationViewer([
      'NOVA_Teacher_Human_Explain_Conversational_Loop',
      'NOVA_Teacher_Human_Explain_Conversational_Loop_Face',
    ]);
    const controller = createTeacherAnimationController(
      viewer as unknown as ModelViewerAnimationHost,
      undefined,
      profile(),
    );

    expect(controller.playRole('speaking', true)).toBe(true);
    const initialCalls = [...viewer.appendCalls];

    expect(controller.playRole('speaking', true)).toBe(true);
    expect(controller.playRole('speaking', true)).toBe(true);

    expect(viewer.appendCalls).toEqual(initialCalls);
    expect(viewer.appendedAnimations).toHaveLength(2);
    expect(viewer.detachCalls).toEqual([]);

    controller.dispose();
  });

  it('detaches a previous face expression when the next body gesture has no paired face clip', () => {
    const greetingFace = 'NOVA_Teacher_Human_Warm_Greeting_Wave_Face';
    const viewer = new FakeAnimationViewer([
      'NOVA_Teacher_Human_Warm_Greeting_Wave',
      greetingFace,
      'NOVA_Human_Step_Side_Right',
    ]);
    const controller = createTeacherAnimationController(
      viewer as unknown as ModelViewerAnimationHost,
      undefined,
      profile(),
    );

    expect(controller.playRole('greeting', false)).toBe(true);
    expect(viewer.appendedAnimations).toContain(greetingFace);

    expect(controller.playStepRight()).toBe(true);

    expect(viewer.detachCalls).toContain(greetingFace);
    expect(viewer.appendedAnimations).not.toContain(greetingFace);
    expect(viewer.appendedAnimations).toContain('NOVA_Human_Step_Side_Right');

    controller.dispose();
  });
});
