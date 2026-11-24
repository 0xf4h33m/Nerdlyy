import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import type { NovaAnimationIntent, NovaBehavior, NovaClipPlan, NovaExpression, NovaVisemePose } from '../contracts.js';
import { NovaAnimationError } from '../errors.js';
import { NOVA_FACE_TARGET_NAMES, adaptBrainBehaviour, classifyNovaClipLane, resolveNovaClipPlan, validateNovaExpression, validateNovaVisemePose } from '../registry.js';

export type NovaAnimationState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'gesturing' | 'paused' | 'disposed';
export type NovaAnimationEventType =
  | 'nova.animation.started' | 'nova.animation.completed' | 'nova.animation.interrupted'
  | 'nova.animation.paused' | 'nova.animation.resumed' | 'nova.animation.capability-unavailable'
  | 'nova.expression.changed' | 'nova.viseme.changed';

export interface NovaAnimationEvent {
  readonly version: '1';
  readonly sequence: number;
  readonly type: NovaAnimationEventType;
  readonly state: NovaAnimationState;
  readonly eventId?: string;
  readonly semantic?: NovaBehavior;
  readonly bodyClip?: string;
  readonly faceClip?: string;
  readonly message?: string;
}

export interface NovaAnimationSnapshot {
  readonly version: '1';
  readonly state: NovaAnimationState;
  readonly semantic?: NovaBehavior;
  readonly bodyClip?: string;
  readonly faceClip?: string;
  readonly paused: boolean;
}

export interface NovaAnimationOptions {
  readonly crossfadeSeconds?: number;
  readonly strictFaceTargets?: boolean;
}

type ActionLane = 'body' | 'face';
type FinishedEvent = { readonly action: THREE.AnimationAction };
type ActiveActions = { body?: THREE.AnimationAction; face?: THREE.AnimationAction };
type FaceMesh = THREE.Mesh & { morphTargetDictionary: Record<string, number>; morphTargetInfluences: number[] };

const expressionTargets: Readonly<Record<NovaExpression, string>> = {
  neutral: 'Expr_Neutral', happy: 'Expr_Happy', confident: 'Expr_Confident', curious: 'Expr_Curious',
  thinking: 'Expr_Thinking', confused: 'Expr_Confused', surprised: 'Expr_Surprised', listening: 'Expr_Listening',
  speaking: 'Expr_Speaking',
};
const visemeTargets = {
  rest: 'Viseme_REST', aa: 'Viseme_AA', ee: 'Viseme_EE', ih: 'Viseme_IH', oh: 'Viseme_OH',
  oo: 'Viseme_OO', fv: 'Viseme_FV', mbp: 'Viseme_MBP', th: 'Viseme_TH', l: 'Viseme_L',
} as const;
const expressionNames = Object.values(expressionTargets);
const visemeNames = Object.values(visemeTargets);

/** Controls the supplied NOVA clone. Frame updates remain owned by the host render loop. */
export class NovaAnimationController {
  readonly actor: THREE.Object3D;
  readonly #mixer: THREE.AnimationMixer;
  readonly #clips: ReadonlyMap<string, THREE.AnimationClip>;
  readonly #faceMeshes: readonly FaceMesh[];
  readonly #morphIndicesByMesh: readonly ReadonlyMap<string, number>[];
  readonly #crossfadeSeconds: number;
  readonly #listeners = new Set<(event: NovaAnimationEvent) => void>();
  readonly #onFinished: (event: FinishedEvent) => void;
  #actions: ActiveActions = {};
  #currentPlan: NovaClipPlan | undefined;
  #state: NovaAnimationState = 'idle';
  #paused = false;
  #disposed = false;
  #sequence = 0;
  #pendingFinished: THREE.AnimationAction | undefined;
  #manualExpression: { readonly name: NovaExpression; readonly weight: number } | undefined;
  #visemePose: NovaVisemePose | undefined;

  constructor(actor: THREE.Object3D, clips: readonly THREE.AnimationClip[], options: NovaAnimationOptions = {}) {
    if (clips.length > 500) throw new NovaAnimationError('INCOMPATIBLE_ASSET', 'NOVA animation catalog exceeds 500 clips.');
    const fade = options.crossfadeSeconds ?? 0.22;
    if (!Number.isFinite(fade) || fade < 0 || fade > 1.5) throw new TypeError('NOVA crossfade must be between zero and 1.5 seconds.');
    const clipMap = new Map<string, THREE.AnimationClip>();
    for (const clip of clips) {
      if (!clip.name || clip.name.length > 180 || !Number.isFinite(clip.duration) || clip.duration <= 0 || clip.duration > 120 || clip.tracks.length > 1_000) {
        throw new NovaAnimationError('INCOMPATIBLE_ASSET', `NOVA clip "${clip.name || '(unnamed)'}" exceeds supported limits.`);
      }
      if (clipMap.has(clip.name)) throw new NovaAnimationError('INCOMPATIBLE_ASSET', `NOVA clip name "${clip.name}" is duplicated.`);
      clipMap.set(clip.name, clip);
    }
    if (!clipMap.has('NOVA_Idle_Loop_HandDynamics')) throw new NovaAnimationError('INCOMPATIBLE_ASSET', 'NOVA idle clip is missing from the loaded GLB.');
    const faceMeshes: FaceMesh[] = [];
    actor.traverse((object) => {
      if (object instanceof THREE.Mesh && object.name.startsWith('NOVA_face_graphics')
        && object.morphTargetDictionary && object.morphTargetInfluences) faceMeshes.push(object as FaceMesh);
    });
    const primaryFace = faceMeshes[0];
    if (!primaryFace) throw new NovaAnimationError('INCOMPATIBLE_ASSET', 'NOVA_face_graphics morph meshes were not found.');
    const missing = options.strictFaceTargets === false ? [] : faceMeshes.flatMap((mesh, index) =>
      NOVA_FACE_TARGET_NAMES.filter((name) => mesh.morphTargetDictionary[name] === undefined).map((name) => `${index}:${name}`));
    if (missing.length > 0) throw new NovaAnimationError('INCOMPATIBLE_ASSET', `NOVA face rig is missing ${missing.length} expected expression or viseme targets.`);

    this.actor = actor;
    this.#mixer = new THREE.AnimationMixer(actor);
    this.#clips = clipMap;
    this.#faceMeshes = faceMeshes;
    this.#morphIndicesByMesh = faceMeshes.map((mesh) => new Map(Object.entries(mesh.morphTargetDictionary)));
    this.#crossfadeSeconds = fade;
    this.#onFinished = (event) => {
      if (event.action === this.#actions.body && this.#currentPlan && !this.#currentPlan.loop) this.#pendingFinished = event.action;
    };
    this.#mixer.addEventListener('finished', this.#onFinished);
    this.play({ version: '1', eventId: 'nova-initial-idle', kind: 'idle' });
  }

  get clipNames(): readonly string[] { return [...this.#clips.keys()]; }

  get snapshot(): NovaAnimationSnapshot {
    return Object.freeze({
      version: '1', state: this.#state,
      ...(this.#currentPlan ? { semantic: this.#currentPlan.semantic, bodyClip: this.#currentPlan.bodyClip } : {}),
      ...(this.#currentPlan?.faceClip ? { faceClip: this.#currentPlan.faceClip } : {}),
      paused: this.#paused,
    });
  }

  subscribe(listener: (event: NovaAnimationEvent) => void): () => void {
    this.#assertActive();
    if (typeof listener !== 'function') throw new TypeError('NOVA animation listener must be a function.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  play(intentValue: unknown): NovaAnimationSnapshot {
    this.#assertActive();
    const plan = resolveNovaClipPlan(intentValue);
    const bodyClip = this.#clips.get(plan.bodyClip);
    if (!bodyClip) {
      this.#emit('nova.animation.capability-unavailable', plan, `Body clip ${plan.bodyClip} is absent from this NOVA export.`);
      if (plan.semantic !== 'idle') return this.play({ version: '1', eventId: `${plan.eventId.slice(0, 105)}.idle-fallback`, kind: 'idle' });
      throw new NovaAnimationError('CLIP_UNAVAILABLE', 'Required NOVA idle animation is unavailable.');
    }
    this.#playLane('body', bodyClip, plan.loop, plan.intensity);
    if (plan.faceClip) {
      const faceClip = this.#clips.get(plan.faceClip);
      if (faceClip && classifyNovaClipLane(faceClip.name) === 'face') this.#playLane('face', faceClip, plan.loop, plan.intensity);
      else {
        this.#fadeLane('face');
        this.#emit('nova.animation.capability-unavailable', plan, `Facial clip ${plan.faceClip} is absent or is not a facial clip.`);
      }
    } else this.#fadeLane('face');
    this.#currentPlan = plan;
    this.#state = this.#paused ? 'paused' : stateFor(plan.semantic);
    this.#pendingFinished = undefined;
    this.#emit('nova.animation.started', plan);
    return this.snapshot;
  }

  playBrainBehaviour(behaviour: unknown, eventId: string): NovaAnimationSnapshot {
    return this.play(adaptBrainBehaviour(behaviour, eventId));
  }

  startSpeaking(eventId: string, style: NovaAnimationIntent['speechStyle'] = 'definition', intensity = 0.8): NovaAnimationSnapshot {
    return this.play({ version: '1', eventId, kind: 'speak', speechStyle: style, intensity });
  }

  stopSpeaking(eventId = 'speech-ended'): NovaAnimationSnapshot {
    return this.play({ version: '1', eventId, kind: 'idle' });
  }

  interrupt(eventId = 'nova-interrupted', returnTo: 'idle' | 'listen' = 'listen'): NovaAnimationSnapshot {
    this.#assertActive();
    this.#emit('nova.animation.interrupted', this.#currentPlan, 'Current animation was interrupted.');
    return this.play({ version: '1', eventId, kind: returnTo });
  }

  pause(): void {
    this.#assertActive();
    if (this.#paused) return;
    this.#paused = true;
    this.#mixer.timeScale = 0;
    this.#state = 'paused';
    this.#emit('nova.animation.paused', this.#currentPlan);
  }

  resume(): void {
    this.#assertActive();
    if (!this.#paused) return;
    this.#paused = false;
    this.#mixer.timeScale = 1;
    this.#state = this.#currentPlan ? stateFor(this.#currentPlan.semantic) : 'idle';
    this.#emit('nova.animation.resumed', this.#currentPlan);
  }

  setExpression(nameValue: unknown, weight: number): void {
    this.#assertActive();
    const name = validateNovaExpression(nameValue);
    if (!Number.isFinite(weight) || weight < 0 || weight > 1) throw new TypeError('NOVA expression weight must be between zero and one.');
    this.#manualExpression = { name, weight };
    this.#applyExpression();
    this.#emit('nova.expression.changed', this.#currentPlan, name);
  }

  clearExpression(): void {
    this.#assertActive();
    this.#manualExpression = undefined;
    for (const name of expressionNames) this.#setMorph(name, 0);
  }

  setVisemePose(value: unknown): void {
    this.#assertActive();
    this.#visemePose = validateNovaVisemePose(value);
    this.#applyVisemes();
    this.#emit('nova.viseme.changed', this.#currentPlan);
  }

  clearVisemePose(): void {
    this.#assertActive();
    this.#visemePose = undefined;
  }

  /** Call once from the host's frame loop while the avatar is visible. */
  update(deltaSeconds: number): void {
    this.#assertActive();
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) throw new TypeError('NOVA frame delta must be finite and nonnegative.');
    this.#mixer.update(Math.min(deltaSeconds, 0.05));
    this.#applyExpression();
    this.#applyVisemes();
    if (this.#pendingFinished && this.#pendingFinished === this.#actions.body) {
      const finishedPlan = this.#currentPlan;
      this.#pendingFinished = undefined;
      if (finishedPlan && !finishedPlan.loop) {
        this.#emit('nova.animation.completed', finishedPlan);
        this.play({ version: '1', eventId: 'nova-gesture-complete', kind: 'idle' });
      }
    }
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    this.#mixer.removeEventListener('finished', this.#onFinished);
    this.#mixer.stopAllAction();
    this.#mixer.uncacheRoot(this.actor);
    this.actor.removeFromParent();
    this.#actions = {};
    this.#currentPlan = undefined;
    this.#pendingFinished = undefined;
    this.#state = 'disposed';
    this.#listeners.clear();
  }

  #playLane(lane: ActionLane, clip: THREE.AnimationClip, loop: boolean, intensity: number): void {
    const action = this.#mixer.clipAction(clip, this.actor);
    const previous = this.#actions[lane];
    action.reset();
    action.enabled = true;
    action.setEffectiveTimeScale(1);
    action.setEffectiveWeight(intensity);
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    action.clampWhenFinished = !loop;
    if (previous && previous !== action) action.crossFadeFrom(previous, this.#crossfadeSeconds, true);
    else action.fadeIn(this.#crossfadeSeconds);
    action.play();
    this.#actions[lane] = action;
  }

  #fadeLane(lane: ActionLane): void {
    const action = this.#actions[lane];
    if (!action) return;
    action.fadeOut(this.#crossfadeSeconds);
    delete this.#actions[lane];
  }

  #applyExpression(): void {
    if (!this.#manualExpression) return;
    for (const name of expressionNames) this.#setMorph(name, 0);
    this.#setMorph(expressionTargets[this.#manualExpression.name], this.#manualExpression.weight);
  }

  #applyVisemes(): void {
    if (!this.#visemePose) return;
    for (const name of visemeNames) this.#setMorph(name, 0);
    for (const item of this.#visemePose.weights) this.#setMorph(visemeTargets[item.viseme], item.weight);
  }

  #setMorph(name: string, weight: number): void {
    this.#faceMeshes.forEach((mesh, index) => {
      const morphIndex = this.#morphIndicesByMesh[index]?.get(name);
      if (morphIndex !== undefined) mesh.morphTargetInfluences[morphIndex] = weight;
    });
  }

  #emit(type: NovaAnimationEventType, plan?: NovaClipPlan, message?: string): void {
    const event: NovaAnimationEvent = {
      version: '1', sequence: ++this.#sequence, type, state: this.#state,
      ...(plan ? { eventId: plan.eventId, semantic: plan.semantic, bodyClip: plan.bodyClip } : {}),
      ...(plan?.faceClip ? { faceClip: plan.faceClip } : {}), ...(message ? { message } : {}),
    };
    for (const listener of this.#listeners) { try { listener(event); } catch { /* Animation observers cannot break playback. */ } }
  }

  #assertActive(): void {
    if (this.#disposed) throw new NovaAnimationError('DISPOSED', 'NOVA animation controller has been disposed.');
  }
}

export interface NovaThreeActor {
  readonly object: THREE.Object3D;
  readonly controller: NovaAnimationController;
  dispose(): void;
}

/** Clones the supplied NOVA GLTF hierarchy; the source model and clips stay caller-owned. */
export function createNovaThreeActor(
  source: THREE.Object3D,
  animations: readonly THREE.AnimationClip[],
  options: NovaAnimationOptions = {},
): NovaThreeActor {
  const object = cloneSkinned(source);
  try {
    const controller = new NovaAnimationController(object, animations, options);
    return { object, controller, dispose: () => controller.dispose() };
  } catch (error) {
    object.removeFromParent();
    throw error;
  }
}

function stateFor(behavior: NovaBehavior): NovaAnimationState {
  if (behavior === 'idle') return 'idle';
  if (behavior === 'listen') return 'listening';
  if (behavior === 'think') return 'thinking';
  if (behavior === 'speak') return 'speaking';
  return 'gesturing';
}
