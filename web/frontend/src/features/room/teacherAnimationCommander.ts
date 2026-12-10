import type { TeacherAnimationController } from './teacherAnimationController';

export type TeacherAnimationCue =
  | 'idle'
  | 'greeting'
  | 'thinking'
  | 'writing'
  | 'listening'
  | 'speaking'
  | 'explaining'
  | 'pointing'
  | 'asking'
  | 'demonstrating'
  | 'emphasizing'
  | 'summarizing'
  | 'happy';

export type TeacherLessonAnimationContext = {
  prompt: string;
  answer: string;
  hasVisuals?: boolean;
};

/**
 * The classroom's single animation decision point. UI/lesson events enter here;
 * this commander scopes commands to the active turn, rejects stale turn events,
 * deduplicates repeated events, and selects a semantic gesture for completed lessons.
 */
export type TeacherAnimationCommander = {
  greet: (eventId: string) => boolean;
  beginLesson: (turnId: string) => boolean;
  contentStarted: (turnId: string) => boolean;
  completeLesson: (turnId: string, context: TeacherLessonAnimationContext) => TeacherAnimationCue | null;
  failLesson: (turnId: string) => boolean;
  voiceState: (state: string, eventId: string) => boolean;
  speechStarted: (eventId: string) => boolean;
  speechEnded: (eventId: string) => boolean;
  explain: (eventId: string) => boolean;
  idle: (eventId: string) => boolean;
  dispose: () => void;
};

export function selectTeacherAnimationCue(context: TeacherLessonAnimationContext): TeacherAnimationCue {
  if (context.hasVisuals) return 'pointing';

  const prompt = context.prompt.toLocaleLowerCase();
  const answer = context.answer.toLocaleLowerCase();
  const combined = `${prompt}\n${answer}`;

  if (/\b(great work|well done|excellent work|you got it|correct answer)\b/u.test(answer)) return 'happy';
  if (/\b(in summary|to summar(?:y|ise|ize)|recap|key takeaways|to conclude)\b/u.test(answer)) return 'summarizing';
  if (/\b(worked example|step[- ]by[- ]step|step 1|first step|let(?:'|’)s calculate|solve for|substitute the values)\b/u.test(combined)) {
    return 'demonstrating';
  }
  if (/\b(your turn|try this|check your understanding|what do you think|which of these|can you explain why)\b/u.test(answer)) {
    return 'asking';
  }
  if (/\b(compare|comparison|in contrast|whereas|difference between)\b/u.test(prompt)) return 'emphasizing';
  if (/\b(important|key idea|remember that|the main point|crucial)\b/u.test(answer)) return 'emphasizing';

  return 'explaining';
}

export function createTeacherAnimationCommander(
  controller: TeacherAnimationController,
): TeacherAnimationCommander {
  let activeTurnId: string | null = null;
  let disposed = false;
  const handledEvents = new Set<string>();

  const run = (cue: TeacherAnimationCue, eventId: string): boolean => {
    if (disposed || !eventId.trim()) return false;
    const key = `${cue}:${eventId}`;
    if (handledEvents.has(key)) return false;
    handledEvents.add(key);
    if (handledEvents.size > 64) {
      const oldest = handledEvents.values().next().value as string | undefined;
      if (oldest) handledEvents.delete(oldest);
    }

    switch (cue) {
      case 'idle': controller.playIdle(); return true;
      case 'greeting': controller.playGreeting(); return true;
      case 'thinking': controller.playThinking(); return true;
      case 'writing': return controller.playWriteBoard();
      case 'listening': controller.playListening(); return true;
      case 'speaking': controller.playSpeaking(); return true;
      case 'explaining': controller.playExplaining(); return true;
      case 'pointing': controller.playPointing(); return true;
      case 'asking': return controller.playRole('asking', false);
      case 'demonstrating': return controller.playRole('demonstrating', false);
      case 'emphasizing': return controller.playRole('emphasizing', false);
      case 'summarizing': return controller.playRole('summarizing', false);
      case 'happy': controller.playHappy(); return true;
    }
  };

  return {
    greet: (eventId) => run('greeting', eventId),

    beginLesson: (turnId) => {
      if (disposed || !turnId.trim()) return false;
      activeTurnId = turnId;
      return run('thinking', `${turnId}:thinking`);
    },

    contentStarted: (turnId) => {
      if (disposed || activeTurnId !== turnId) return false;
      return run('writing', `${turnId}:content-started`);
    },

    completeLesson: (turnId, context) => {
      if (disposed || activeTurnId !== turnId) return null;
      const cue = selectTeacherAnimationCue(context);
      run(cue, `${turnId}:completed:${cue}`);
      activeTurnId = null;
      return cue;
    },

    failLesson: (turnId) => {
      if (disposed || activeTurnId !== turnId) return false;
      activeTurnId = null;
      return run('idle', `${turnId}:failed`);
    },

    voiceState: (state, eventId) => {
      const cue = state === 'connecting' || state === 'thinking'
        ? 'thinking'
        : state === 'speaking'
          ? 'speaking'
          : state === 'listening' || state === 'interrupted'
            ? 'listening'
            : 'idle';
      if (state === 'closed' || state === 'failed' || state === 'idle') activeTurnId = null;
      return run(cue, `voice:${eventId}:${state}`);
    },

    speechStarted: (eventId) => run('speaking', `speech:${eventId}:started`),

    explain: (eventId) => run('explaining', `explain:${eventId}`),

    speechEnded: (eventId) => {
      activeTurnId = null;
      return run('idle', `speech:${eventId}:ended`);
    },

    idle: (eventId) => {
      activeTurnId = null;
      return run('idle', eventId);
    },

    dispose: () => {
      disposed = true;
      activeTurnId = null;
      handledEvents.clear();
    },
  };
}
