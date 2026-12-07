import { describe, expect, it, vi } from 'vitest';
import { CanvasSceneRenderer, type FrameScheduler } from '../src/browser/canvas-renderer.js';
import { canvasSize } from '../src/canvas.js';
import type { SimulationScene } from '../src/contracts.js';

const simulation: SimulationScene = {
  version: '1', kind: 'simulation', width: 640, height: 420,
  xRange: { min: -10, max: 10 }, yRange: { min: -2, max: 12 }, gravity: { x: 0, y: -9.8 },
  duration: 0.2, timeStep: 0.01,
  bodies: [{ id: 'ball', position: { x: 0, y: 0 }, velocity: { x: 2, y: 10 }, radius: 0.2, color: '#ff785d' }],
};

function fakeContext(): CanvasRenderingContext2D {
  return {
    save: vi.fn(), restore: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), beginPath: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), arc: vi.fn(), fill: vi.fn(), closePath: vi.fn(), rect: vi.fn(), clip: vi.fn(),
    strokeRect: vi.fn(), fillText: vi.fn(), setTransform: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

class ManualScheduler implements FrameScheduler {
  #nextId = 0;
  readonly callbacks = new Map<number, (timestamp: number) => void>();
  request(callback: (timestamp: number) => void): number { const id = ++this.#nextId; this.callbacks.set(id, callback); return id; }
  cancel(handle: number): void { this.callbacks.delete(handle); }
  frame(timestamp: number): void {
    const first = this.callbacks.entries().next().value as [number, (timestamp: number) => void] | undefined;
    if (!first) throw new Error('No animation frame was scheduled.');
    this.callbacks.delete(first[0]); first[1](timestamp);
  }
}

describe('CanvasSceneRenderer lifecycle', () => {
  it('uses on-demand frames, deterministic seek/pause, quality caps, and cleanup', () => {
    const context = fakeContext();
    const canvas = { width: 0, height: 0, style: { width: '', height: '' }, getContext: () => context } as unknown as HTMLCanvasElement;
    const scheduler = new ManualScheduler();
    const renderer = new CanvasSceneRenderer(canvas, simulation, { quality: 'low', scheduler });
    const events: string[] = [];
    renderer.subscribe((event) => events.push(event.type));
    expect(canvas.width).toBe(640);
    expect(canvas.height).toBe(420);
    expect(canvas.style.width).toBe('640px');
    expect(canvas.style.height).toBe('420px');
    expect(context.save).toHaveBeenCalledTimes(2);

    renderer.seek(0.05);
    renderer.setSpeed(2);
    renderer.play();
    scheduler.frame(100);
    scheduler.frame(150);
    expect(renderer.time).toBeCloseTo(0.15);
    renderer.pause();
    expect(scheduler.callbacks.size).toBe(0);
    renderer.seek(0.15);
    renderer.setQuality('high');
    expect(canvas.width).toBe(640);
    expect(canvasSize(simulation, 2, 1.5).width).toBe(960);
    renderer.play();
    scheduler.frame(200);
    scheduler.frame(225);
    expect(renderer.state).toBe('completed');
    expect(events).toEqual([
      'render.playback.seeked', 'render.playback.started', 'render.playback.paused',
      'render.playback.seeked', 'render.playback.started', 'render.playback.completed',
    ]);
    renderer.destroy();
    expect(canvas.width).toBe(0);
    expect(renderer.state).toBe('destroyed');
    expect(() => renderer.render()).toThrow();
  });
});
