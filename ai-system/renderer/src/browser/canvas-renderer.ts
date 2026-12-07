import type { SimulationScene, VisualScene } from '../contracts.js';
import { RendererError } from '../errors.js';
import { drawValidatedSceneToCanvas, canvasSize } from '../canvas.js';
import { validateVisualScene } from '../validation.js';

export type RenderQuality = 'low' | 'balanced' | 'high';
export type RenderPlaybackState = 'ready' | 'playing' | 'paused' | 'completed' | 'destroyed';

export interface RendererPlaybackEvent {
  readonly version: '1';
  readonly type: 'render.playback.started' | 'render.playback.paused' | 'render.playback.seeked' | 'render.playback.completed';
  readonly time: number;
}

export interface FrameScheduler {
  request(callback: (timestamp: number) => void): number;
  cancel(handle: number): void;
}

const qualityRatio: Record<RenderQuality, number> = { low: 1, balanced: 1.25, high: 1.5 };

export class CanvasSceneRenderer {
  readonly #canvas: HTMLCanvasElement;
  readonly #context: CanvasRenderingContext2D;
  readonly #scene: Exclude<VisualScene, { kind: 'three' | 'image' }>;
  readonly #scheduler: FrameScheduler;
  readonly #listeners = new Set<(event: RendererPlaybackEvent) => void>();
  #quality: RenderQuality;
  #state: RenderPlaybackState = 'ready';
  #time = 0;
  #speed = 1;
  #frame: number | undefined;
  #lastTimestamp: number | undefined;

  constructor(canvas: HTMLCanvasElement, sceneValue: unknown, options: { readonly quality?: RenderQuality; readonly scheduler?: FrameScheduler } = {}) {
    const scene = validateVisualScene(sceneValue);
    if (scene.kind === 'three' || scene.kind === 'image') throw new RendererError('INVALID_SCENE', 'Canvas2D can render generated diagrams, graphs, and 2D simulations only; use the SVG renderer for approved images.');
    const context = canvas.getContext('2d', { alpha: true, desynchronized: true });
    if (!context) throw new RendererError('RENDER_FAILED', 'Canvas2D is unavailable in this browser.');
    this.#canvas = canvas;
    // Retain a deep copy: the scene is plain validated JSON, and the old code
    // kept the caller's object — a host mutation mid-playback corrupted frames.
    this.#scene = structuredClone(scene);
    this.#context = context;
    this.#quality = options.quality ?? 'low';
    assertQuality(this.#quality);
    this.#scheduler = options.scheduler ?? nativeScheduler;
    this.#resizeCanvas();
    this.render();
  }

  get state(): RenderPlaybackState { return this.#state; }
  get time(): number { return this.#time; }

  subscribe(listener: (event: RendererPlaybackEvent) => void): () => void {
    if (typeof listener !== 'function') throw new TypeError('Renderer listener must be a function.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  setQuality(quality: RenderQuality): void {
    this.#assertActive();
    assertQuality(quality);
    this.#quality = quality;
    this.#resizeCanvas();
    this.render();
  }

  render(time = this.#time): void {
    this.#assertActive();
    if (!Number.isFinite(time)) throw new TypeError('Render time must be finite.');
    if (this.#scene.kind === 'simulation') this.#time = Math.max(0, Math.min(this.#scene.duration, time));
    // The scene was validated (and copied) in the constructor; re-running the
    // full schema validation 60×/s during playback wasted the frame budget.
    drawValidatedSceneToCanvas(this.#context, this.#scene, this.#time);
  }

  seek(time: number): void {
    this.#assertActive();
    if (this.#scene.kind !== 'simulation') throw new RendererError('INVALID_SCENE', 'Only simulation scenes have a timeline.');
    this.render(time);
    this.#emit('render.playback.seeked');
  }

  setSpeed(speed: number): void {
    this.#assertActive();
    if (!Number.isFinite(speed) || speed < 0.25 || speed > 4) throw new TypeError('Render playback speed must be between 0.25 and 4.');
    this.#speed = speed;
  }

  play(): void {
    this.#assertActive();
    if (this.#scene.kind !== 'simulation') throw new RendererError('INVALID_SCENE', 'Only simulation scenes can be played.');
    if (this.#state === 'playing') return;
    if (this.#time >= this.#scene.duration) this.#time = 0;
    this.#state = 'playing';
    this.#lastTimestamp = undefined;
    this.#emit('render.playback.started');
    this.#frame = this.#scheduler.request((timestamp) => this.#tick(timestamp));
  }

  pause(): void {
    this.#assertActive();
    if (this.#state !== 'playing') return;
    this.#state = 'paused';
    if (this.#frame !== undefined) this.#scheduler.cancel(this.#frame);
    this.#frame = undefined;
    this.#lastTimestamp = undefined;
    this.#emit('render.playback.paused');
  }

  destroy(): void {
    if (this.#state === 'destroyed') return;
    if (this.#frame !== undefined) this.#scheduler.cancel(this.#frame);
    this.#frame = undefined;
    this.#state = 'destroyed';
    this.#listeners.clear();
    this.#canvas.width = 0;
    this.#canvas.height = 0;
  }

  #tick(timestamp: number): void {
    this.#frame = undefined;
    if (this.#state !== 'playing' || this.#scene.kind !== 'simulation') return;
    const previous = this.#lastTimestamp ?? timestamp;
    const delta = Math.max(0, Math.min(250, timestamp - previous));
    this.#lastTimestamp = timestamp;
    this.#time = Math.min(this.#scene.duration, this.#time + delta / 1_000 * this.#speed);
    try {
      this.render(this.#time);
    } catch {
      // An exception in the rAF callback kills the loop while state stays
      // 'playing', permanently bricking playback. Stop the loop cleanly.
      this.#lastTimestamp = undefined;
      return;
    }
    if (this.#time >= this.#scene.duration) {
      this.#state = 'completed';
      this.#lastTimestamp = undefined;
      this.#emit('render.playback.completed');
    } else this.#frame = this.#scheduler.request((next) => this.#tick(next));
  }

  #resizeCanvas(): void {
    const size = canvasSize(this.#scene, globalThis.devicePixelRatio || 1, qualityRatio[this.#quality]);
    this.#canvas.width = size.width;
    this.#canvas.height = size.height;
    // Keep the CSS box at scene dimensions so the larger HiDPI backing store is
    // scaled down visually instead of blowing up the layout.
    this.#canvas.style.width = `${this.#scene.width}px`;
    this.#canvas.style.height = `${this.#scene.height}px`;
    this.#context.setTransform(size.width / this.#scene.width, 0, 0, size.height / this.#scene.height, 0, 0);
  }

  #emit(type: RendererPlaybackEvent['type']): void {
    const event = { version: '1', type, time: this.#time } as const;
    for (const listener of this.#listeners) {
      try { listener(event); } catch { /* Observer failures cannot break rendering. */ }
    }
  }

  #assertActive(): void {
    if (this.#state === 'destroyed') throw new RendererError('CANCELLED', 'Renderer has been destroyed.');
  }
}

const nativeScheduler: FrameScheduler = {
  request: (callback) => requestAnimationFrame(callback),
  cancel: (handle) => cancelAnimationFrame(handle),
};

function assertQuality(quality: RenderQuality): void {
  if (!Object.prototype.hasOwnProperty.call(qualityRatio, quality)) throw new TypeError('Render quality must be low, balanced, or high.');
}

export type Browser2DScene = SimulationScene | Exclude<VisualScene, { kind: 'simulation' | 'three' | 'image' }>;
