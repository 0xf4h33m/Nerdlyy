import { describe, expect, it, vi } from 'vitest';
import type { TeacherAnimationController } from './teacherAnimationController';
import { createTeacherAnimationCommander, selectTeacherAnimationCue } from './teacherAnimationCommander';

function controllerMock() {
  return {
    playIdle: vi.fn(),
    playGreeting: vi.fn(),
    playThinking: vi.fn(),
    playWriteBoard: vi.fn(() => true),
    playListening: vi.fn(),
    playSpeaking: vi.fn(),
    playExplaining: vi.fn(),
    playPointing: vi.fn(),
    playHappy: vi.fn(),
    playRole: vi.fn(() => true),
  } as unknown as TeacherAnimationController;
}

describe('Teacher animation commander', () => {
  it('selects a board-pointing cue when the lesson includes a visual', () => {
    expect(selectTeacherAnimationCue({ prompt: 'Explain electric fields', answer: 'Here is the diagram.', hasVisuals: true }))
      .toBe('pointing');
  });

  it('selects a demonstration for worked examples and calculations', () => {
    expect(selectTeacherAnimationCue({ prompt: 'Solve this', answer: 'Worked example: Step 1 — substitute the values.' }))
      .toBe('demonstrating');
  });

  it('invites the learner to respond when the explanation ends with a check', () => {
    expect(selectTeacherAnimationCue({ prompt: 'Explain loops', answer: 'Your turn: what does this loop print?' }))
      .toBe('asking');
  });

  it('uses a recap gesture for summaries and an explaining loop by default', () => {
    expect(selectTeacherAnimationCue({ prompt: 'Explain', answer: 'In summary, current is charge per second.' }))
      .toBe('summarizing');
    expect(selectTeacherAnimationCue({ prompt: 'Explain a concept', answer: 'The idea follows from the definition.' }))
      .toBe('explaining');
  });

  it('sends lesson phases to the controller and ignores stale turn events', () => {
    const controller = controllerMock();
    const commander = createTeacherAnimationCommander(controller);

    expect(commander.beginLesson('turn-1')).toBe(true);
    expect(commander.contentStarted('turn-1')).toBe(true);
    expect(commander.completeLesson('turn-1', { prompt: 'Explain', answer: 'A clear explanation.' })).toBe('explaining');
    expect(commander.contentStarted('turn-1')).toBe(false);
    expect(commander.completeLesson('old-turn', { prompt: 'Compare', answer: 'Differences.' })).toBeNull();

    expect(controller.playThinking).toHaveBeenCalledTimes(1);
    expect(controller.playWriteBoard).toHaveBeenCalledTimes(1);
    expect(controller.playExplaining).toHaveBeenCalledTimes(1);
    commander.dispose();
  });

  it('maps live voice and speech lifecycle states to speaking, listening and idle', () => {
    const controller = controllerMock();
    const commander = createTeacherAnimationCommander(controller);

    commander.voiceState('listening', 'voice-1');
    commander.voiceState('speaking', 'voice-2');
    commander.speechStarted('tts-1');
    commander.speechEnded('tts-1');
    commander.voiceState('closed', 'voice-3');

    expect(controller.playListening).toHaveBeenCalledTimes(1);
    expect(controller.playSpeaking).toHaveBeenCalledTimes(2);
    expect(controller.playIdle).toHaveBeenCalledTimes(2);
  });

  it('does not issue commands after disposal', () => {
    const controller = controllerMock();
    const commander = createTeacherAnimationCommander(controller);
    commander.dispose();

    expect(commander.greet('late')).toBe(false);
    expect(commander.beginLesson('late-turn')).toBe(false);
    expect(controller.playGreeting).not.toHaveBeenCalled();
  });
});
