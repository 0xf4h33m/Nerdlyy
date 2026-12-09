import { describe, expect, it, vi } from 'vitest';
import type { ModelViewerAnimationHost } from '../../components/3d/ModelViewer';
import type { ClassroomPerformanceProfile } from './classroomPerformance';
import { createTeacherAnimationController } from './teacherAnimationController';

type AnimationCall = {
  name: string;
  options?: { modelIndex?: number; repetitions?: number | null; fade?: boolean | number };
};

class FakeAnimationViewer extends EventTarget {
  availableAnimations: string[];
  appendedAnimations: string[] = [];
  appendCalls: AnimationCall[] = [];
  detachCalls: AnimationCall[] = [];

  constructor(availableAnimations: string[]) {
    super();
    this.availableAnimations = availableAnimations;
  }

  appendAnimation(name: string, options?: AnimationCall['options']): void {
    this.appendCalls.push({ name, options });
    if (!this.appendedAnimations.includes(name)) this.appendedAnimations.push(name);
  }

  detachAnimation(name: string, options?: AnimationCall['options']): void {
    this.detachCalls.push({ name, options });
    this.appendedAnimations = this.appendedAnimations.filter((item) => item !== name);
  }

  finishAnimation(name: string): void {
    this.appendedAnimations = this.appendedAnimations.filter((item) => item !== name);
    this.dispatchEvent(new Event('finished'));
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
    ambientIdleAnimation: true,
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

    expect(viewer.detachCalls.map((call) => call.name)).toContain(greetingFace);
    expect(viewer.appendedAnimations).not.toContain(greetingFace);
    expect(viewer.appendedAnimations).toContain('NOVA_Human_Step_Side_Right');

    controller.dispose();
  });


  it('keeps a paired body gesture and facial take together until both finish', () => {
    const greetingBody = 'NOVA_Teacher_Human_Warm_Greeting_Wave';
    const greetingFace = 'NOVA_Teacher_Human_Warm_Greeting_Wave_Face';
    const idleBody = 'NOVA_Idle_Loop_HandDynamics';
    const idleFace = 'NOVA_Idle_Loop_HandDynamics_Face';
    const viewer = new FakeAnimationViewer([greetingBody, greetingFace, idleBody, idleFace]);
    const controller = createTeacherAnimationController(viewer as unknown as ModelViewerAnimationHost, undefined, profile());

    controller.playGreeting();
    expect(viewer.appendCalls.slice(0, 2).map((call) => call.name)).toEqual([greetingBody, greetingFace]);
    expect(viewer.appendCalls.slice(0, 2).every((call) => call.options?.modelIndex === 1)).toBe(true);
    expect(viewer.appendCalls.slice(0, 2).every((call) => call.options?.repetitions === 1)).toBe(true);

    // The body can finish first, but it must not start an idle loop while the
    // matching facial animation is still playing.
    viewer.finishAnimation(greetingBody);
    expect(viewer.appendedAnimations).toContain(greetingFace);
    expect(viewer.appendedAnimations).not.toContain(idleBody);

    viewer.finishAnimation(greetingFace);
    expect(viewer.appendedAnimations).toContain(idleBody);
    expect(viewer.appendedAnimations).toContain(idleFace);
    expect(viewer.appendedAnimations).not.toContain(greetingBody);
    expect(viewer.appendedAnimations).not.toContain(greetingFace);

    controller.dispose();
  });

  it('keeps only one active body gesture when a new teaching role interrupts the previous one', () => {
    const pointing = 'NOVA_Teacher_Human_Point_Board_Upper_Right';
    const explaining = 'NOVA_Teacher_Human_Explain_Conversational_Loop';
    const viewer = new FakeAnimationViewer([pointing, explaining]);
    const controller = createTeacherAnimationController(viewer as unknown as ModelViewerAnimationHost, undefined, profile());

    controller.playPointing();
    controller.playExplaining();
    expect(viewer.appendedAnimations.filter((name) => [pointing, explaining].includes(name))).toEqual([explaining]);
    expect(viewer.detachCalls.map((call) => call.name)).toContain(pointing);

    controller.dispose();
  });


  it('continues from the one-shot board-writing gesture into a teaching loop', () => {
    const writer = 'NOVA_Teacher_Human_Write_Board_Phrase';
    const writerFace = 'NOVA_Teacher_Human_Write_Board_Phrase_Face';
    const explain = 'NOVA_Teacher_Human_Explain_Conversational_Loop';
    const explainFace = 'NOVA_Teacher_Human_Explain_Conversational_Loop_Face';
    const viewer = new FakeAnimationViewer([writer, writerFace, explain, explainFace]);
    const controller = createTeacherAnimationController(viewer as unknown as ModelViewerAnimationHost, undefined, profile());

    expect(controller.playWriteBoard()).toBe(true);
    expect(viewer.appendedAnimations).toContain(writer);

    viewer.finishAnimation(writer);
    // The face take can outlive the body take; the continuation starts only
    // after both parts of the writing gesture have finished.
    expect(viewer.appendedAnimations).toContain(writerFace);
    expect(viewer.appendedAnimations).not.toContain(explain);

    viewer.finishAnimation(writerFace);
    expect(viewer.appendedAnimations).not.toContain(writer);
    expect(viewer.appendedAnimations).not.toContain(writerFace);
    expect(viewer.appendedAnimations).toContain(explain);
    expect(viewer.appendedAnimations).toContain(explainFace);

    controller.dispose();
  });

  it('does not keep rescheduling ambient timers when the model has no ambient clips', () => {
    vi.useFakeTimers();
    try {
      const viewer = new FakeAnimationViewer(['NOVA_Idle_Loop_HandDynamics']);
      const controller = createTeacherAnimationController(viewer as unknown as ModelViewerAnimationHost, undefined, profile());

      controller.playIdle();
      expect(vi.getTimerCount()).toBe(1);
      vi.advanceTimersByTime(60_000);
      expect(vi.getTimerCount()).toBe(0);
      controller.dispose();
    } finally {
      vi.useRealTimers();
    }
  });

});
