import { Value } from 'typebox/value';
import {
  TeacherAnimationIntentSchema, TeacherExpressionSchema, TeacherVisemePoseSchema,
  type TeacherAnimationIntent, type TeacherBehavior, type TeacherClipPlan, type TeacherExpression,
  type TeacherPointTarget, type TeacherSpeechStyle, type TeacherVisemePose,
} from './contracts.js';
import { TeacherAnimationError } from './errors.js';

export const TEACHER_CLIP_SEMANTICS: Readonly<Record<TeacherBehavior, {
  readonly body: string;
  readonly face?: string;
  readonly loop: boolean;
}>> = {
  idle: { body: 'NOVA_Idle_Loop_HandDynamics', face: 'NOVA_Idle_Loop_HandDynamics_Face', loop: true },
  listen: { body: 'NOVA_Listening', face: 'NOVA_Listening_Face', loop: true },
  think: { body: 'NOVA_Thinking', face: 'NOVA_Thinking_Face', loop: true },
  speak: { body: 'NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Definition', loop: true },
  explain: { body: 'NOVA_Teacher_Explaining_Explain_With_Both_Hands', face: 'NOVA_Face_Teacher_Concept', loop: false },
  emphasize: { body: 'NOVA_Teacher_Explaining_Emphasize_Key_Idea', face: 'NOVA_Face_Teacher_Quick_Emphasis', loop: false },
  ask: { body: 'NOVA_Teacher_Questions_Pose_Class_Question', loop: false },
  celebrate: { body: 'NOVA_Teacher_Feedback_Celebrate_Success', face: 'NOVA_Happy_Reaction_Face', loop: false },
  greet: { body: 'NOVA_Teacher_Welcome_Gentle_Hello_Wave', face: 'NOVA_Greeting_Wave_Face', loop: false },
  point: { body: 'NOVA_Teacher_Board_Pointing_Point_Upper_Center', loop: false },
  demonstrate: { body: 'NOVA_Teacher_Demonstration_Hold_Imaginary_Object', face: 'NOVA_Face_Teacher_Example', loop: false },
  summarize: { body: 'NOVA_Teacher_Explaining_Summarize_Concept', face: 'NOVA_Face_Teacher_Recap', loop: false },
};

export const TEACHER_SPEECH_STYLE_CLIPS: Readonly<Record<TeacherSpeechStyle, { readonly body: string; readonly face: string }>> = {
  concept: { body: 'NOVA_Teacher_Speaking_Loops_Concept_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Concept' },
  contrast: { body: 'NOVA_Teacher_Speaking_Loops_Contrast_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Contrast' },
  definition: { body: 'NOVA_Teacher_Speaking_Loops_Definition_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Definition' },
  example: { body: 'NOVA_Teacher_Speaking_Loops_Example_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Example' },
  instruction: { body: 'NOVA_Teacher_Speaking_Loops_Instruction_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Instruction' },
  'quick-emphasis': { body: 'NOVA_Teacher_Speaking_Loops_Quick_Emphasis_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Quick_Emphasis' },
  recap: { body: 'NOVA_Teacher_Speaking_Loops_Recap_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Recap' },
  'slow-emphasis': { body: 'NOVA_Teacher_Speaking_Loops_Slow_Emphasis_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Slow_Emphasis' },
  story: { body: 'NOVA_Teacher_Speaking_Loops_Story_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Story' },
  transition: { body: 'NOVA_Teacher_Speaking_Loops_Transition_Beat_Loop_V2_Facial', face: 'NOVA_Face_Teacher_Transition' },
};

export const TEACHER_POINT_CLIPS: Readonly<Record<TeacherPointTarget, string>> = {
  'upper-left': 'NOVA_Teacher_Board_Pointing_Point_Upper_Left',
  'upper-center': 'NOVA_Teacher_Board_Pointing_Point_Upper_Center',
  'upper-right': 'NOVA_Teacher_Board_Pointing_Point_Upper_Right',
  'middle-left': 'NOVA_Teacher_Board_Pointing_Point_Middle_Left',
  'middle-right': 'NOVA_Teacher_Board_Pointing_Point_Middle_Right',
  'lower-left': 'NOVA_Teacher_Board_Pointing_Point_Lower_Left',
  'lower-center': 'NOVA_Teacher_Board_Pointing_Point_Lower_Center',
  'lower-right': 'NOVA_Teacher_Board_Pointing_Point_Lower_Right',
};

export const TEACHER_FACE_TARGET_NAMES = [
  'Expr_Neutral', 'Expr_Happy', 'Expr_Confident', 'Expr_Curious', 'Expr_Thinking', 'Expr_Confused',
  'Expr_Surprised', 'Expr_Listening', 'Expr_Speaking', 'Viseme_REST', 'Viseme_AA', 'Viseme_EE',
  'Viseme_IH', 'Viseme_OH', 'Viseme_OO', 'Viseme_FV', 'Viseme_MBP', 'Viseme_TH', 'Viseme_L',
  'Blink_L', 'Blink_R', 'Eye_L_Squint', 'Eye_R_Squint', 'Eye_L_Wide', 'Eye_R_Wide',
] as const;

export function validateTeacherAnimationIntent(value: unknown): TeacherAnimationIntent {
  assertPlainJson(value);
  if (!Value.Check(TeacherAnimationIntentSchema, value)) throw new TeacherAnimationError('INVALID_INTENT', 'Teacher animation intent does not match contract v1.');
  const intent = value as TeacherAnimationIntent;
  if (intent.kind === 'point' && !intent.target) throw new TeacherAnimationError('INVALID_INTENT', 'Pointing intents require a board target.');
  if (intent.kind !== 'point' && intent.target) throw new TeacherAnimationError('INVALID_INTENT', 'Only pointing intents can set a target.');
  if (intent.kind !== 'speak' && intent.speechStyle) throw new TeacherAnimationError('INVALID_INTENT', 'Speech style is valid only for speaking intents.');
  return intent;
}

export function resolveTeacherClipPlan(value: unknown): TeacherClipPlan {
  const intent = validateTeacherAnimationIntent(value);
  const base = TEACHER_CLIP_SEMANTICS[intent.kind];
  const speech = intent.kind === 'speak' ? TEACHER_SPEECH_STYLE_CLIPS[intent.speechStyle ?? 'definition'] : undefined;
  const bodyClip = intent.kind === 'point' ? TEACHER_POINT_CLIPS[intent.target!] : speech?.body ?? base.body;
  const faceClip = speech?.face ?? base.face;
  return {
    semantic: intent.kind, bodyClip, ...(faceClip ? { faceClip } : {}),
    loop: base.loop, intensity: intent.intensity ?? 0.8, eventId: intent.eventId,
  };
}

export function adaptBrainBehaviour(value: unknown, eventId: string): TeacherAnimationIntent {
  assertPlainJson(value);
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TeacherAnimationError('INVALID_INTENT', 'Brain behaviour must be an object.');
  const behaviour = value as { readonly kind?: unknown; readonly intensity?: unknown };
  const supported = ['idle', 'listen', 'think', 'explain', 'emphasize', 'ask', 'celebrate'];
  if (typeof behaviour.kind !== 'string' || !supported.includes(behaviour.kind)) {
    throw new TeacherAnimationError('INVALID_INTENT', 'Brain behaviour is not mapped by the Teacher animation contract.');
  }
  const intent = {
    version: '1', eventId, kind: behaviour.kind,
    ...(behaviour.intensity === undefined ? {} : { intensity: behaviour.intensity }),
  };
  return validateTeacherAnimationIntent(intent);
}

export function classifyTeacherClipLane(name: string): 'body' | 'face' {
  return name.startsWith('NOVA_Face_') || name.endsWith('_Face') ? 'face' : 'body';
}

export function validateTeacherExpression(value: unknown): TeacherExpression {
  if (!Value.Check(TeacherExpressionSchema, value)) throw new TeacherAnimationError('INVALID_INTENT', 'Teacher expression is not in the allowlist.');
  return value as TeacherExpression;
}

export function validateTeacherVisemePose(value: unknown): TeacherVisemePose {
  assertPlainJson(value);
  if (!Value.Check(TeacherVisemePoseSchema, value)) throw new TeacherAnimationError('INVALID_VISEME_POSE', 'Teacher viseme pose does not match contract v1.');
  const pose = value as TeacherVisemePose;
  const names = new Set<string>();
  let total = 0;
  for (const item of pose.weights) {
    if (names.has(item.viseme)) throw new TeacherAnimationError('INVALID_VISEME_POSE', 'A viseme can appear only once in a pose.');
    names.add(item.viseme);
    total += item.weight;
  }
  if (total > 1.1) throw new TeacherAnimationError('INVALID_VISEME_POSE', 'Viseme blend weights cannot exceed 1.1 in total.');
  return pose;
}

function assertPlainJson(value: unknown): void {
  const ancestors = new WeakSet<object>();
  let nodes = 0;
  const visit = (item: unknown, depth: number): void => {
    nodes += 1;
    if (depth > 8 || nodes > 128) throw new TeacherAnimationError('INVALID_INTENT', 'Animation input exceeds structural limits.');
    if (item === null || typeof item === 'boolean') return;
    if (typeof item === 'string') {
      if (item.length > 256) throw new TeacherAnimationError('INVALID_INTENT', 'Animation input text exceeds the size limit.');
      return;
    }
    if (typeof item === 'number' && Number.isFinite(item)) return;
    if (typeof item !== 'object') throw new TeacherAnimationError('INVALID_INTENT', 'Animation instructions must use JSON values only.');
    if (ancestors.has(item)) throw new TeacherAnimationError('INVALID_INTENT', 'Animation instructions cannot contain cycles.');
    ancestors.add(item);
    try {
      if (Object.getOwnPropertySymbols(item).length) throw new TeacherAnimationError('INVALID_INTENT', 'Animation instructions cannot use symbol keys.');
      if (Array.isArray(item)) {
        const names = Object.getOwnPropertyNames(item);
        if (names.length !== item.length + 1) throw new TeacherAnimationError('INVALID_INTENT', 'Animation instruction arrays cannot have holes or extra properties.');
        for (let index = 0; index < item.length; index += 1) {
          const descriptor = Object.getOwnPropertyDescriptor(item, String(index));
          if (!descriptor || !('value' in descriptor)) throw new TeacherAnimationError('INVALID_INTENT', 'Animation instruction arrays cannot contain getters.');
          visit(descriptor.value, depth + 1);
        }
      } else {
        const prototype = Object.getPrototypeOf(item);
        if (prototype !== Object.prototype && prototype !== null) throw new TeacherAnimationError('INVALID_INTENT', 'Animation instructions must be plain JSON objects.');
        for (const key of Object.keys(item)) {
          const descriptor = Object.getOwnPropertyDescriptor(item, key);
          if (!descriptor || !('value' in descriptor)) throw new TeacherAnimationError('INVALID_INTENT', 'Animation instructions cannot contain getters.');
          visit(descriptor.value, depth + 1);
        }
      }
    } finally {
      ancestors.delete(item);
    }
  };
  visit(value, 0);
}
