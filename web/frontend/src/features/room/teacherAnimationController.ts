import type { ModelViewerAnimationHost } from '../../components/3d/ModelViewer';
import type { ClassroomPerformanceProfile, TeacherFaceRole } from './classroomPerformance';

export type TeacherAnimationLane = 'body' | 'face';
export type TeacherAnimationRole =
  | 'idle'
  | 'greeting'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'explaining'
  | 'pointing'
  | 'asking'
  | 'demonstrating'
  | 'emphasizing'
  | 'summarizing'
  | 'happy';

type ActiveClip = {
  name: string;
  loop: boolean;
};

type TeacherAnimationStatus = (message: string) => void;

const ROLE_STATUS: Record<TeacherAnimationRole, string> = {
  idle: 'Teacher is ready.',
  greeting: 'Teacher is greeting you.',
  listening: 'Teacher is listening.',
  thinking: 'Teacher is thinking.',
  speaking: 'Teacher is speaking.',
  explaining: 'Teacher is explaining.',
  pointing: 'Teacher is pointing to the board.',
  asking: 'Teacher is inviting you to think and respond.',
  demonstrating: 'Teacher is demonstrating the worked steps.',
  emphasizing: 'Teacher is emphasizing the key idea.',
  summarizing: 'Teacher is summarizing the lesson.',
  happy: 'Teacher is responding to your progress.',
};

const TEACHER_MODEL_INDEX = 1;
const CROSSFADE_SECONDS = 0.18;

const TEACHER_ROLE_CANDIDATES: Record<TeacherAnimationRole, {
  body: string[];
  face?: string[];
}> = {
  idle: {
    // Prefer visible hand dynamics and a natural weight shift over the nearly
    // imperceptible breathing-only loop. Breathing remains the lightweight fallback.
    body: ['NOVA_Idle_Loop_HandDynamics', 'NOVA_Human_Idle_Weight_Shift_Left_Right', 'NOVA_Human_Idle_Breathing_Sway_Loop', 'NOVA_Idle_Loop', 'NOVA_Human_Idle_Attentive_Ready', 'NOVA_Human_Idle_Thoughtful_Posture_Shift'],
    face: ['NOVA_Idle_Loop_HandDynamics_Face', 'NOVA_Human_Idle_Weight_Shift_Left_Right_Face', 'NOVA_Human_Idle_Breathing_Sway_Loop_Face'],
  },
  greeting: {
    body: ['NOVA_Teacher_Human_Warm_Greeting_Wave', 'NOVA_Teacher_Welcome_Gentle_Hello_Wave', 'NOVA_Teacher_Welcome_Enthusiastic_Hello_Wave', 'NOVA_Teacher_Welcome_Both_Hands_Welcome', 'NOVA_Teacher_Welcome_Good_Morning', 'NOVA_Teacher_Welcome_Good_Afternoon', 'NOVA_Teacher_Welcome_Introduce_Teacher', 'NOVA_Teacher_Welcome_Meet_The_Class', 'NOVA_Teacher_Welcome_Welcome_Class', 'NOVA_Teacher_Welcome_Begin_Lesson', 'NOVA_Teacher_Welcome_Settle_In', 'NOVA_Greeting_Wave'],
    face: ['NOVA_Teacher_Human_Warm_Greeting_Wave_Face', 'NOVA_Greeting_Wave_Face'],
  },
  listening: {
    body: ['NOVA_Teacher_Human_Listen_Attentive_Loop', 'NOVA_Teacher_Listening_Thinking_Listen_Attentively', 'NOVA_Teacher_Listening_Thinking_Listen_And_Nod', 'NOVA_Teacher_Listening_Thinking_Curious_Head_Tilt', 'NOVA_Teacher_Listening_Thinking_Consider_Another_View', 'NOVA_Teacher_Listening_Thinking_Recall_An_Example', 'NOVA_Teacher_Listening_Thinking_Reconsider_An_Idea', 'NOVA_Teacher_Listening_Thinking_Wait_Thoughtfully', 'NOVA_Teacher_Questions_Wait_For_Answer', 'NOVA_Teacher_Questions_Invite_Hands_Up', 'NOVA_Teacher_Questions_Invite_Answer_Left', 'NOVA_Teacher_Questions_Invite_Answer_Right', 'NOVA_Teacher_Questions_Pose_Class_Question', 'NOVA_Listening'],
    face: ['NOVA_Teacher_Human_Listen_Attentive_Loop_Face', 'NOVA_Human_Idle_Attentive_Ready_Face', 'NOVA_Listening_Face', 'NOVA_Nod_Acknowledge_Face'],
  },
  thinking: {
    body: ['NOVA_Thinking', 'NOVA_Teacher_Listening_Thinking_Ponder_An_Answer', 'NOVA_Teacher_Listening_Thinking_Think_Hand_To_Head', 'NOVA_Teacher_Listening_Thinking_Confused_Question', 'NOVA_Teacher_Listening_Thinking_Curious_Head_Tilt', 'NOVA_Teacher_Listening_Thinking_Recall_An_Example', 'NOVA_Teacher_Listening_Thinking_Reconsider_An_Idea', 'NOVA_Teacher_Listening_Thinking_Consider_Another_View', 'NOVA_Teacher_Listening_Thinking_Wait_Thoughtfully', 'NOVA_Teacher_Questions_Check_Understanding'],
    face: ['NOVA_Thinking_Face', 'NOVA_Human_Idle_Thoughtful_Posture_Shift_Face', 'NOVA_Nod_Acknowledge_Face'],
  },
  speaking: {
    body: ['NOVA_Teacher_Human_Explain_Conversational_Loop', 'NOVA_Teacher_Speaking_Loops_Concept_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Contrast_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Example_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Instruction_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Quick_Emphasis_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Recap_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Slow_Emphasis_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Story_Beat_Loop_V2_Facial', 'NOVA_Teacher_Speaking_Loops_Transition_Beat_Loop_V2_Facial', 'NOVA_Speaking_Loop'],
    face: ['NOVA_Teacher_Human_Explain_Conversational_Loop_Face', 'NOVA_Face_Teacher_Definition', 'NOVA_Speaking_Loop_Face'],
  },
  explaining: {
    body: ['NOVA_Teacher_Human_Explain_Conversational_Loop', 'NOVA_Teacher_Human_Emphasize_Key_Point', 'NOVA_Teacher_Explaining_Explain_With_Both_Hands', 'NOVA_Teacher_Explaining_Cause_And_Effect', 'NOVA_Teacher_Explaining_Compare_Two_Ideas', 'NOVA_Teacher_Explaining_Elaborate_Left', 'NOVA_Teacher_Explaining_Elaborate_Right', 'NOVA_Teacher_Explaining_Emphasize_Key_Idea', 'NOVA_Teacher_Explaining_Present_Open_Palm', 'NOVA_Teacher_Explaining_Show_First_Step', 'NOVA_Teacher_Explaining_Show_Next_Step', 'NOVA_Teacher_Explaining_Summarize_Concept', 'NOVA_Teacher_Human_Compare_Concepts_Left_Right', 'NOVA_Teacher_Human_Enumerate_Points_1_2_3', 'NOVA_Teacher_Human_Present_Open_Hands', 'NOVA_Teacher_Human_Think_Hand_Chin', 'NOVA_Explain_Gesture'],
    face: ['NOVA_Teacher_Human_Explain_Conversational_Loop_Face', 'NOVA_Teacher_Human_Emphasize_Key_Point_Face', 'NOVA_Teacher_Human_Enumerate_Points_1_2_3_Face', 'NOVA_Face_Teacher_Definition'],
  },
  pointing: {
    body: ['NOVA_Teacher_Human_Point_Board_Upper_Right', 'NOVA_Teacher_Human_Point_Board_Middle_Left', 'NOVA_Teacher_Board_Pointing_Point_Upper_Center', 'NOVA_Teacher_Board_Pointing_Point_Upper_Left', 'NOVA_Teacher_Board_Pointing_Point_Upper_Right', 'NOVA_Teacher_Board_Pointing_Point_Middle_Left', 'NOVA_Teacher_Board_Pointing_Point_Middle_Right', 'NOVA_Teacher_Board_Pointing_Point_Lower_Left', 'NOVA_Teacher_Board_Pointing_Point_Lower_Center', 'NOVA_Teacher_Board_Pointing_Point_Lower_Right', 'NOVA_Teacher_Board_Pointing_Circle_Key_Idea', 'NOVA_Teacher_Board_Pointing_Underline_Key_Line', 'NOVA_Teacher_Board_Work_Point_To_Equation', 'NOVA_Point_Right', 'NOVA_Point_Left'],
    face: ['NOVA_Teacher_Human_Point_Board_Upper_Right_Face', 'NOVA_Point_Right_Face'],
  },
  asking: {
    body: ['NOVA_Teacher_Human_Invite_Student_Question', 'NOVA_Teacher_Questions_Pose_Class_Question', 'NOVA_Teacher_Questions_Check_Understanding', 'NOVA_Teacher_Questions_Ask_Follow_Up', 'NOVA_Teacher_Questions_Wait_For_Answer'],
    face: ['NOVA_Teacher_Human_Invite_Student_Question_Face'],
  },
  demonstrating: {
    body: ['NOVA_Teacher_Demonstration_Hold_Imaginary_Object', 'NOVA_Teacher_Demonstration_Compare_Sizes', 'NOVA_Teacher_Explaining_Show_First_Step', 'NOVA_Teacher_Explaining_Show_Next_Step', 'NOVA_Teacher_Explaining_Compare_Two_Ideas', 'NOVA_Teacher_Demonstration_Trace_Circle', 'NOVA_Teacher_Demonstration_Trace_Triangle', 'NOVA_Teacher_Demonstration_Show_Angle', 'NOVA_Teacher_Demonstration_Measure_Height', 'NOVA_Teacher_Demonstration_Measure_Width'],
  },
  emphasizing: {
    body: ['NOVA_Teacher_Human_Emphasize_Key_Point', 'NOVA_Teacher_Explaining_Emphasize_Key_Idea'],
    face: ['NOVA_Teacher_Human_Emphasize_Key_Point_Face'],
  },
  summarizing: {
    body: ['NOVA_Teacher_Explaining_Summarize_Concept', 'NOVA_Teacher_Lesson_Closure_Invite_Final_Questions'],
  },
  happy: {
    body: ['NOVA_Teacher_Human_Encourage_And_Nod', 'NOVA_Happy_Reaction', 'NOVA_Teacher_Feedback_Celebrate_Success', 'NOVA_Teacher_Feedback_Approve_Answer', 'NOVA_Teacher_Feedback_Correct_Answer', 'NOVA_Teacher_Feedback_Encourage_Student', 'NOVA_Teacher_Feedback_Gentle_Correction', 'NOVA_Teacher_Feedback_Great_Work', 'NOVA_Teacher_Feedback_High_Five_Invitation', 'NOVA_Teacher_Feedback_Reassure_Class', 'NOVA_Teacher_Feedback_Thank_You_Gesture', 'NOVA_Teacher_Feedback_Try_Again', 'NOVA_Teacher_Questions_Invite_Answer_Left', 'NOVA_Teacher_Questions_Invite_Answer_Right'],
    face: ['NOVA_Teacher_Human_Encourage_And_Nod_Face', 'NOVA_Happy_Reaction_Face', 'NOVA_Nod_Acknowledge_Face'],
  },
};

const TEACHER_FACE_CLIP_ALIASES: Record<string, string> = {
  NOVA_Human_Step_Side_Left: 'NOVA_Human_Step_Side_Right_Face',
  NOVA_Human_Turn_InPlace_Left_90: 'NOVA_Human_Turn_InPlace_Right_90_Face',
  NOVA_Human_Walk_InPlace_Loop: 'NOVA_Human_Walk_Forward_Cycle_Face',
  NOVA_Teacher_Human_Point_Board_Middle_Left: 'NOVA_Teacher_Human_Point_Board_Upper_Right_Face',
  NOVA_Teacher_Listening_Thinking_Listen_And_Nod: 'NOVA_Nod_Acknowledge_Face',
  NOVA_Teacher_Board_Work_Step_Back_And_Review: 'NOVA_Nod_Acknowledge_Face',
};

// A calm but visibly alive classroom presence: small lateral steps, a short
// walk cycle, attentive nods and natural teaching gestures. Each clip is played
// once, then the stronger idle loop resumes before the next action.
const AMBIENT_PRESENCE_SEQUENCE = [
  // Lead with a clearly visible movement, not another tiny idle variation.
  'NOVA_Human_Step_Side_Left',
  'NOVA_Teacher_Human_Point_Board_Upper_Right',
  'NOVA_Teacher_Human_Explain_Conversational_Loop',
  'NOVA_Human_Step_Side_Right',
  'NOVA_Human_Walk_InPlace_Loop',
  'NOVA_Teacher_Human_Encourage_And_Nod',
  'NOVA_Teacher_Board_Work_Step_Back_And_Review',
  'NOVA_Teacher_Human_Emphasize_Key_Point',
  'NOVA_Teacher_Listening_Thinking_Listen_And_Nod',
  'NOVA_Human_Turn_InPlace_Left_90',
  'NOVA_Human_Turn_InPlace_Right_90',
] as const;

function isFaceClip(name: string): boolean {
  return name.startsWith('NOVA_Face_') || name.endsWith('_Face');
}

function isLoopClip(name: string): boolean {
  return /_Loop|Beat_Loop/u.test(name);
}

function firstAvailable(names: string[] | undefined, available: Set<string>): string | null {
  return names?.find((name) => available.has(name)) ?? null;
}

function nextAvailable(
  names: string[] | undefined,
  available: Set<string>,
  cursors: Map<string, number>,
  key: string,
  loop?: boolean,
): string | null {
  const matches = (names ?? []).filter((name) => available.has(name));
  const preferred = loop === undefined ? matches : matches.filter((name) => isLoopClip(name) === loop);
  const pool = preferred.length ? preferred : matches;
  if (!pool.length) return null;
  const index = cursors.get(key) ?? 0;
  cursors.set(key, (index + 1) % pool.length);
  return pool[index % pool.length];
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
  playWalk: () => boolean;
  playWalkStart: () => boolean;
  playWalkStop: () => boolean;
  playTurnLeft: () => boolean;
  playTurnRight: () => boolean;
  playStepLeft: () => boolean;
  playStepRight: () => boolean;
  playSitDown: () => boolean;
  playSeatedIdle: () => boolean;
  playStandUp: () => boolean;
  playWriteBoard: () => boolean;
  setPerformanceProfile: (profile: ClassroomPerformanceProfile) => void;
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
  initialProfile?: ClassroomPerformanceProfile,
): TeacherAnimationController {
  const availableAnimations = [...viewer.availableAnimations];
  const available = new Set(availableAnimations);
  const roleCursors = new Map<string, number>();
  const active: Record<TeacherAnimationLane, ActiveClip | null> = {
    body: null,
    face: null,
  };
  let disposed = false;
  let performanceProfile = initialProfile;
  let activeFaceRole: TeacherFaceRole | null = null;
  let bodyContinuation: { trigger: string; next: string; loop: boolean } | null = null;
  // Body and face clips are paired takes of one gesture. Do not return either
  // lane to idle until both one-shot clips have actually finished.
  let activeOneShotPair: { body: string; face: string | null } | null = null;
  let isSeated = false;
  let ambientPresenceTimer: ReturnType<typeof setTimeout> | null = null;
  const clearAmbientPresenceTimer = () => {
    if (ambientPresenceTimer !== null) {
      clearTimeout(ambientPresenceTimer);
      ambientPresenceTimer = null;
    }
  };
  let scheduleAmbientPresence: () => void = () => undefined;

  const playClip = (
    name: string,
    requestedLane: TeacherAnimationLane | 'auto' = 'auto',
    requestedLoop?: boolean,
  ): boolean => {
    if (disposed || !available.has(name)) {
      onStatus?.('Teacher could not play that movement.');
      return false;
    }

    const lane: TeacherAnimationLane = requestedLane === 'auto'
      ? (isFaceClip(name) ? 'face' : 'body')
      : requestedLane;
    if (lane === 'body' && bodyContinuation?.trigger !== name) bodyContinuation = null;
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
    if (lane === 'body') {
      if (activeOneShotPair && activeOneShotPair.body !== name) activeOneShotPair = null;
      if (loop && TEACHER_ROLE_CANDIDATES.idle.body.includes(name)) scheduleAmbientPresence();
      else clearAmbientPresenceTimer();
    }
    if (lane === 'face') activeFaceRole = null;
    onStatus?.(lane === 'face' ? "Teacher's expression changed." : 'Teacher is moving.');
    return true;
  };

  const playRole = (role: TeacherAnimationRole, loop?: boolean): boolean => {
    if (isSeated && role === 'idle') return playSeatedIdle();
    const candidates = TEACHER_ROLE_CANDIDATES[role];

    // State callbacks can arrive repeatedly while one Gemini turn is streaming.
    // Keep a role's current body clip running instead of cycling to another clip
    // and crossfading the Teacher on every packet/transcript fragment.
    const currentBody = active.body;
    if (currentBody && candidates.body.includes(currentBody.name)
      && viewer.appendedAnimations.includes(currentBody.name)) {
      const expectedBodyLoop = loop === undefined ? isLoopClip(currentBody.name) : loop && isLoopClip(currentBody.name);
      if (currentBody.loop === expectedBodyLoop) {
        const faceEnabled = Boolean(performanceProfile?.faceAnimationRoles.includes(role));
        const face = firstAvailable(candidates.face, available);
        const faceLoop = face ? (loop === undefined ? isLoopClip(face) : loop && isLoopClip(face)) : false;
        const faceStillMatches = faceEnabled && face
          ? Boolean(active.face && (candidates.face ?? []).includes(active.face.name)
            && viewer.appendedAnimations.includes(active.face.name) && active.face.loop === faceLoop)
          : !active.face;

        if (!faceStillMatches) {
          if (active.face) {
            viewer.detachAnimation(active.face.name, { modelIndex: TEACHER_MODEL_INDEX, fade: CROSSFADE_SECONDS });
            active.face = null;
            activeFaceRole = null;
          }
          if (faceEnabled && face) {
            playClip(face, 'face', faceLoop);
            activeFaceRole = role;
          }
        }
        onStatus?.(ROLE_STATUS[role]);
        return true;
      }
    }

    const body = nextAvailable(candidates.body, available, roleCursors, `${role}:body`, loop);
    const face = nextAvailable(candidates.face, available, roleCursors, `${role}:face`, loop);
    let played = false;

    // A request for a new classroom role while seated first performs a proper
    // stand-up transition, then chains into the requested role's matching body/face clips.
    if (isSeated && body) {
      isSeated = false;
      return playBodySequence(
        'NOVA_Human_Stand_Up_Transition',
        body,
        false,
        loop ?? isLoopClip(body),
      );
    }

    let bodyLoop = false;
    let pairedFace: string | null = null;
    if (body) {
      // An explicitly requested loop is honored; `loop && isLoopClip(...)`
      // silently downgraded it to one-shot whenever the clip was not in the
      // loop-candidate list, freezing role changes that rely on repetition.
      bodyLoop = loop === undefined ? isLoopClip(body) : loop;
      played = playClip(body, 'body', bodyLoop) || played;
    }
    const faceEnabled = Boolean(performanceProfile?.faceAnimationRoles.includes(role));
    if (face && faceEnabled) {
      const faceLoop = loop === undefined ? isLoopClip(face) : loop;
      const facePlayed = playClip(face, 'face', faceLoop);
      played = facePlayed || played;
      if (facePlayed) {
        activeFaceRole = role;
        if (!faceLoop) pairedFace = face;
      }
    } else if (active.face) {
      viewer.detachAnimation(active.face.name, {
        modelIndex: TEACHER_MODEL_INDEX,
        fade: CROSSFADE_SECONDS,
      });
      active.face = null;
      activeFaceRole = null;
    }
    if (body && played && !bodyLoop) activeOneShotPair = { body, face: pairedFace };

    onStatus?.(played ? ROLE_STATUS[role] : 'Teacher cannot play that teaching action right now.');
    return played;
  };

  const playPairedBody = (name: string, loop: boolean): boolean => {
    const bodyPlayed = playClip(name, 'body', loop);
    if (!bodyPlayed) return false;
    // Exact duplicate facial clips are stored once. These aliases reuse the closest
    // existing expression so idle gestures do not look like a frozen mannequin.
    const faceName = TEACHER_FACE_CLIP_ALIASES[name] ?? name + '_Face';
    let pairedFace: string | null = null;
    if (available.has(faceName) && (performanceProfile?.faceAnimationRoles.length ?? 0) > 0) {
      if (playClip(faceName, 'face', loop)) {
        activeFaceRole = 'speaking';
        if (!loop) pairedFace = faceName;
      }
    } else if (active.face) {
      // Never leave the previous role's expression running when the next body
      // gesture has no matching face clip in this GLB.
      viewer.detachAnimation(active.face.name, { modelIndex: TEACHER_MODEL_INDEX, fade: CROSSFADE_SECONDS });
      active.face = null;
      activeFaceRole = null;
    }
    if (!loop) activeOneShotPair = { body: name, face: pairedFace };
    return true;
  };

  // Schedule short skeletal actions only while the teacher is in its idle loop.
  // The timer is deliberately low-frequency: no per-frame JS, procedural rig updates,
  // extra model, or continuous transform animation is added to the classroom.
  scheduleAmbientPresence = () => {
    clearAmbientPresenceTimer();
    if (disposed || !performanceProfile?.ambientIdleAnimation) return;
    const delay = performanceProfile.tier === 'cinematic'
      ? 4_200
      : performanceProfile.tier === 'high'
        ? 4_800
        : performanceProfile.tier === 'balanced'
          ? 5_500
          : performanceProfile.tier === 'efficient'
            ? 6_800
            : 8_500;
    ambientPresenceTimer = setTimeout(() => {
      ambientPresenceTimer = null;
      const liveProfile = performanceProfile;
      const current = active.body;
      if (
        disposed
        || !liveProfile?.ambientIdleAnimation
        || !current?.loop
        || !TEACHER_ROLE_CANDIDATES.idle.body.includes(current.name)
      ) return;

      const motion = nextAvailable(
        [...AMBIENT_PRESENCE_SEQUENCE],
        available,
        roleCursors,
        'ambient-presence',
      );
      // A model variant may not contain any of the optional ambient clips.
      // Do not create a permanent timer loop when there is nothing to play.
      if (!motion) return;
      playPairedBody(motion, false);
    }, delay);
  };

  const playSeatedIdle = (): boolean => {
    isSeated = true;
    if (active.body?.name === 'NOVA_Human_Seated_Idle_Loop'
      && viewer.appendedAnimations.includes(active.body.name)
      && active.body.loop) return true;
    return playPairedBody('NOVA_Human_Seated_Idle_Loop', true);
  };

  const playBodySequence = (trigger: string, next: string | null, triggerLoop = false, nextLoop = false): boolean => {
    bodyContinuation = next ? { trigger, next, loop: nextLoop } : null;
    const played = playPairedBody(trigger, triggerLoop);
    if (!played) bodyContinuation = null;
    return played;
  };

  const returnLaneToIdle = (lane: TeacherAnimationLane) => {
    if (lane === 'body' && isSeated) {
      active.body = null;
      if (!disposed) playPairedBody('NOVA_Human_Seated_Idle_Loop', true);
      return;
    }
    const idle = firstAvailable(
      lane === 'body'
        ? TEACHER_ROLE_CANDIDATES.idle.body
        : TEACHER_ROLE_CANDIDATES.idle.face,
      available,
    );
    active[lane] = null;
    if (lane === 'body' && performanceProfile?.ambientIdleAnimation === false) return;
    if (lane === 'face') {
      activeFaceRole = null;
      // Reduced motion suppresses the ambient facial idle as well as body sway,
      // while role-specific teaching expressions remain available.
      if (
        performanceProfile?.ambientIdleAnimation === false
        || !performanceProfile?.faceAnimationRoles.includes('idle')
      ) return;
    }
    if (idle && !disposed) {
      playClip(idle, lane, true);
      if (lane === 'face') activeFaceRole = 'idle';
    }
  };

  // model-viewer emits one `finished` event per one-shot clip. Paired body/face
  // takes return to idle together; unpaired expressions recover their own lane.
  const handleFinished = () => {
    if (activeOneShotPair) {
      const pair = activeOneShotPair;
      const bodyStillRunning = viewer.appendedAnimations.includes(pair.body);
      const faceStillRunning = Boolean(pair.face && viewer.appendedAnimations.includes(pair.face));
      // model-viewer dispatches one `finished` event per clip. Waiting for both
      // halves prevents the body from starting idle while the previous gesture's
      // face is still moving (and vice versa).
      if (bodyStillRunning || faceStillRunning) return;

      activeOneShotPair = null;
      if (active.body?.name === pair.body) active.body = null;
      if (pair.face && active.face?.name === pair.face) {
        active.face = null;
        activeFaceRole = null;
      }

      if (bodyContinuation?.trigger === pair.body) {
        const continuation = bodyContinuation;
        bodyContinuation = null;
        if (playPairedBody(continuation.next, continuation.loop)) return;
      }
      returnLaneToIdle('body');
      returnLaneToIdle('face');
      return;
    }

    // Unpaired clips (for example a face-only expression) still recover their
    // own lane independently. Paired body gestures are handled above.
    for (const lane of ['body', 'face'] as const) {
      const current = active[lane];
      if (!current || current.loop) continue;
      if (!viewer.appendedAnimations.includes(current.name)) returnLaneToIdle(lane);
    }
  };

  viewer.addEventListener('finished', handleFinished);

  const playIdle = () => {
    if (performanceProfile?.ambientIdleAnimation === false) {
      for (const lane of ['body', 'face'] as const) {
        const current = active[lane];
        if (current) {
          viewer.detachAnimation(current.name, { modelIndex: TEACHER_MODEL_INDEX, fade: CROSSFADE_SECONDS });
          active[lane] = null;
        }
      }
      activeFaceRole = null;
      return;
    }
    if (isSeated) playSeatedIdle();
    else playRole('idle', true);
  };
  const playGreeting = () => { playRole('greeting', false); };

  return {
    availableAnimations,
    playClip,
    playRole,
    playIdle,
    playGreeting,
    playListening: () => { playRole('listening', true); },
    playThinking: () => { playRole('thinking', false); },
    playSpeaking: () => { playRole('speaking', true); },
    // Keep an explanatory gesture loop active while the learner reads the answer;
    // a single four-second gesture followed by idle made the teacher look frozen.
    playExplaining: () => { playRole('explaining', true); },
    playPointing: () => { playRole('pointing', false); },
    playHappy: () => { playRole('happy', false); },
    playWalk: () => {
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Human_Walk_InPlace_Loop', false, true);
      }
      return playClip('NOVA_Human_Walk_InPlace_Loop', 'body', true);
    },
    playWalkStart: () => {
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Human_Walk_InPlace_Loop', false, true);
      }
      return playBodySequence('NOVA_Human_Walk_Start_Transition', 'NOVA_Human_Walk_InPlace_Loop', false, true);
    },
    playWalkStop: () => { isSeated = false; return playPairedBody('NOVA_Human_Walk_Stop_Settle', false); },
    playTurnLeft: () => {
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Human_Turn_InPlace_Left_90', false, false);
      }
      return playPairedBody('NOVA_Human_Turn_InPlace_Left_90', false);
    },
    playTurnRight: () => {
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Human_Turn_InPlace_Right_90', false, false);
      }
      return playPairedBody('NOVA_Human_Turn_InPlace_Right_90', false);
    },
    playStepLeft: () => {
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Human_Step_Side_Left', false, false);
      }
      return playPairedBody('NOVA_Human_Step_Side_Left', false);
    },
    playStepRight: () => {
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Human_Step_Side_Right', false, false);
      }
      return playPairedBody('NOVA_Human_Step_Side_Right', false);
    },
    playSitDown: () => {
      isSeated = true;
      return playBodySequence('NOVA_Human_Sit_Down_Transition', 'NOVA_Human_Seated_Idle_Loop', false, true);
    },
    playSeatedIdle,
    playStandUp: () => {
      isSeated = false;
      return playPairedBody('NOVA_Human_Stand_Up_Transition', false);
    },
    playWriteBoard: () => {
      // Writing is a short one-shot gesture. Chain it into a continuous teaching
      // loop so the Teacher never falls back to idle while streamed board text is
      // still arriving. If seated, stand up and continue into the teaching loop.
      if (isSeated) {
        isSeated = false;
        return playBodySequence('NOVA_Human_Stand_Up_Transition', 'NOVA_Teacher_Human_Explain_Conversational_Loop', false, true);
      }
      return playBodySequence('NOVA_Teacher_Human_Write_Board_Phrase', 'NOVA_Teacher_Human_Explain_Conversational_Loop', false, true);
    },
    setPerformanceProfile: (profile) => {
      const wasAmbientIdleEnabled = performanceProfile?.ambientIdleAnimation ?? true;
      performanceProfile = profile;
      if (!profile.ambientIdleAnimation) {
        clearAmbientPresenceTimer();
        if (active.body && TEACHER_ROLE_CANDIDATES.idle.body.includes(active.body.name)) {
          viewer.detachAnimation(active.body.name, { modelIndex: TEACHER_MODEL_INDEX, fade: CROSSFADE_SECONDS });
          active.body = null;
        }
        if (active.face && activeFaceRole === 'idle') {
          viewer.detachAnimation(active.face.name, { modelIndex: TEACHER_MODEL_INDEX, fade: CROSSFADE_SECONDS });
          active.face = null;
          activeFaceRole = null;
        }
      }
      if (!wasAmbientIdleEnabled && profile.ambientIdleAnimation && !active.body) {
        playRole('idle', true);
      } else if (
        profile.ambientIdleAnimation
        && active.body?.loop
        && TEACHER_ROLE_CANDIDATES.idle.body.includes(active.body.name)
      ) {
        scheduleAmbientPresence();
      }
      if (active.face && activeFaceRole && !profile.faceAnimationRoles.includes(activeFaceRole)) {
        viewer.detachAnimation(active.face.name, { modelIndex: TEACHER_MODEL_INDEX, fade: CROSSFADE_SECONDS });
        active.face = null;
        activeFaceRole = null;
      }
    },
    stop: () => {
      clearAmbientPresenceTimer();
      for (const lane of ['body', 'face'] as const) {
        const current = active[lane];
        if (current) {
          viewer.detachAnimation(current.name, { modelIndex: TEACHER_MODEL_INDEX, fade: 0 });
          active[lane] = null;
        }
      }
      activeFaceRole = null;
      bodyContinuation = null;
      activeOneShotPair = null;
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      clearAmbientPresenceTimer();
      viewer.removeEventListener('finished', handleFinished);
      for (const lane of ['body', 'face'] as const) {
        const current = active[lane];
        if (current) {
          viewer.detachAnimation(current.name, { modelIndex: TEACHER_MODEL_INDEX, fade: 0 });
          active[lane] = null;
        }
      }
      activeFaceRole = null;
      bodyContinuation = null;
      activeOneShotPair = null;
    },
  };
}
