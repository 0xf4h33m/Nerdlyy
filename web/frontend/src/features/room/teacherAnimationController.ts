import type { ModelViewerAnimationHost } from '../../components/3d/ModelViewer';

export type TeacherAnimationLane = 'body' | 'face';
export type TeacherAnimationRole =
  | 'idle'
  | 'greeting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'explaining'
  | 'pointing'
  | 'happy';

type ActiveClip = {
  name: string;
  loop: boolean;
};

type TeacherAnimationStatus = (message: string) => void;

const TEACHER_MODEL_INDEX = 1;
const CROSSFADE_SECONDS = 0.18;

const TEACHER_ROLE_CANDIDATES: Record<TeacherAnimationRole, {
  body: string[];
  face?: string[];
}> = {
  idle: {
    body: ['NOVA_Idle_Loop_HandDynamics', 'NOVA_Idle_Loop'],
    face: ['NOVA_Idle_Loop_HandDynamics_Face', 'NOVA_Idle_Loop_Face'],
  },
  greeting: {
    body: ['NOVA_Teacher_Welcome_Gentle_Hello_Wave', 'NOVA_Greeting_Wave'],
  },
  listening: {
    body: ['NOVA_Listening', 'NOVA_Teacher_Listening_Thinking_Listen_Attentively'],
    face: ['NOVA_Listening_Face'],
  },
  thinking: {
    body: ['NOVA_Thinking', 'NOVA_Teacher_Listening_Thinking_Ponder_An_Answer'],
    face: ['NOVA_Thinking_Face'],
  },
  speaking: {
    body: [
      'NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial',
      'NOVA_Speaking_Loop',
    ],
    face: ['NOVA_Face_Teacher_Definition', 'NOVA_Speaking_Loop_Face'],
  },
  explaining: {
    body: ['NOVA_Teacher_Explaining_Explain_With_Both_Hands', 'NOVA_Explain_Gesture'],
    face: ['NOVA_Face_Teacher_Definition'],
  },
  pointing: {
    body: ['NOVA_Teacher_Board_Pointing_Point_Upper_Center', 'NOVA_Point_Right'],
  },
  happy: {
    body: ['NOVA_Happy_Reaction', 'NOVA_Teacher_Feedback_Celebrate_Success'],
    face: ['NOVA_Happy_Reaction_Face'],
  },
};

function isFaceClip(name: string): boolean {
  return name.startsWith('NOVA_Face_') || name.endsWith('_Face');
}

function isLoopClip(name: string): boolean {
  return /_Loop|Beat_Loop/u.test(name);
}

function firstAvailable(names: string[] | undefined, available: Set<string>): string | null {
  return names?.find((name) => available.has(name)) ?? null;
}

export type TeacherAnimationController = {
  readonly availableAnimations: readonly string[];
  playClip: (name: string, lane?: TeacherAnimationLane | 'auto', loop?: boolean) => boolean;
  playRole: (role: TeacherAnimationRole, loop?: boolean) => boolean;
  playIdle: () => void;
  playGreeting: () => void;
  playListening: () => void;
  playThinking: () => void;
  playSpeaking: () => void;
  playExplaining: () => void;
  playPointing: () => void;
  playHappy: () => void;
  stop: () => void;
  dispose: () => void;
};

/**
 * Controls the animated Teacher GLB loaded as <extra-model> at modelIndex 1.
 * Body and face clips share Teacher's animation mixer but are tracked as independent
 * lanes so a face expression can run alongside a body gesture.
 */
export function createTeacherAnimationController(
  viewer: ModelViewerAnimationHost,
  onStatus?: TeacherAnimationStatus,
): TeacherAnimationController {
  const availableAnimations = [...viewer.availableAnimations];
  const available = new Set(availableAnimations);
  const active: Record<TeacherAnimationLane, ActiveClip | null> = {
    body: null,
    face: null,
  };
  let disposed = false;

  const playClip = (
    name: string,
    requestedLane: TeacherAnimationLane | 'auto' = 'auto',
    requestedLoop?: boolean,
  ): boolean => {
    if (disposed || !available.has(name)) {
      onStatus?.(`Animation unavailable: ${name}`);
      return false;
    }

    const lane: TeacherAnimationLane = requestedLane === 'auto'
      ? (isFaceClip(name) ? 'face' : 'body')
      : requestedLane;
    const previous = active[lane];
    const loop = requestedLoop ?? isLoopClip(name);

    if (previous) {
      viewer.detachAnimation(previous.name, {
        modelIndex: TEACHER_MODEL_INDEX,
        // Restarting the same clip needs an immediate stop; a short fade is used
        // when transitioning to a different motion.
        fade: previous.name === name ? 0 : CROSSFADE_SECONDS,
      });
    }

    viewer.appendAnimation(name, {
      modelIndex: TEACHER_MODEL_INDEX,
      repetitions: loop ? null : 1,
      fade: CROSSFADE_SECONDS,
      timeScale: 1,
      weight: 1,
    });
    active[lane] = { name, loop };
    onStatus?.(`Teacher · ${lane} · ${name}`);
    return true;
  };

  const playRole = (role: TeacherAnimationRole, loop?: boolean): boolean => {
    const candidates = TEACHER_ROLE_CANDIDATES[role];
    const body = firstAvailable(candidates.body, available);
    const face = firstAvailable(candidates.face, available);
    let played = false;

    if (body) {
      played = playClip(body, 'body', loop) || played;
    }
    if (face) {
      played = playClip(face, 'face', loop) || played;
    }

    if (!played) onStatus?.(`Teacher animation role unavailable: ${role}`);
    return played;
  };

  const returnLaneToIdle = (lane: TeacherAnimationLane) => {
    const idle = firstAvailable(
      lane === 'body'
        ? TEACHER_ROLE_CANDIDATES.idle.body
        : TEACHER_ROLE_CANDIDATES.idle.face,
      available,
    );
    active[lane] = null;
    if (idle && !disposed) playClip(idle, lane, true);
  };

  // model-viewer emits one "finished" event for each one-shot action. Restore
  // that lane independently; a paired face/body gesture may finish at different times.
  const handleFinished = () => {
    for (const lane of ['body', 'face'] as const) {
      const current = active[lane];
      if (!current || current.loop) continue;
      if (!viewer.appendedAnimations.includes(current.name)) {
        returnLaneToIdle(lane);
      }
    }
  };

  viewer.addEventListener('finished', handleFinished);

  const playIdle = () => { playRole('idle', true); };
  const playGreeting = () => {
    const faceIdle = firstAvailable(TEACHER_ROLE_CANDIDATES.idle.face, available);
    if (faceIdle) playClip(faceIdle, 'face', true);
    const greeting = firstAvailable(TEACHER_ROLE_CANDIDATES.greeting.body, available);
    if (greeting) playClip(greeting, 'body', false);
    else playIdle();
  };

  return {
    availableAnimations,
    playClip,
    playRole,
    playIdle,
    playGreeting,
    playListening: () => { playRole('listening', true); },
    playThinking: () => { playRole('thinking', true); },
    playSpeaking: () => { playRole('speaking', true); },
    playExplaining: () => { playRole('explaining', false); },
    playPointing: () => { playRole('pointing', false); },
    playHappy: () => { playRole('happy', false); },
    stop: () => {
      for (const lane of ['body', 'face'] as const) {
        const current = active[lane];
        if (current) {
          viewer.detachAnimation(current.name, { modelIndex: TEACHER_MODEL_INDEX, fade: 0 });
          active[lane] = null;
        }
      }
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      viewer.removeEventListener('finished', handleFinished);
      for (const lane of ['body', 'face'] as const) {
        const current = active[lane];
        if (current) {
          viewer.detachAnimation(current.name, { modelIndex: TEACHER_MODEL_INDEX, fade: 0 });
          active[lane] = null;
        }
      }
    },
  };
}
