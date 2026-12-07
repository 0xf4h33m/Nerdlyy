import type { Point2 } from './contracts.js';
import { RendererError } from './errors.js';
import { validateVisualScene } from './validation.js';

export interface SimulatedBody {
  readonly id: string;
  readonly position: Point2;
  readonly velocity: Point2;
  readonly radius: number;
  readonly color: string;
}

export interface SimulationFrame {
  readonly version: '1';
  readonly kind: 'simulation.frame';
  readonly time: number;
  readonly bodies: readonly SimulatedBody[];
}

/** Deterministically advances bounded 2D bodies with fixed-size gravity steps. */
export function simulateAt(value: unknown, requestedTime: number): SimulationFrame {
  const scene = validateVisualScene(value);
  if (scene.kind !== 'simulation') throw new RendererError('INVALID_SCENE', 'Simulation frames require a simulation scene.');
  if (!Number.isFinite(requestedTime)) throw new RendererError('INVALID_SCENE', 'Simulation time must be finite.');
  const time = Math.max(0, Math.min(scene.duration, requestedTime));
  const steps = Math.floor(time / scene.timeStep + 1e-9); // epsilon guards float miscounts such as floor(0.3/0.1)
  const remainder = time - steps * scene.timeStep;
  const bodies = scene.bodies.map((initial) => {
    let x = initial.position.x;
    let y = initial.position.y;
    let vx = initial.velocity.x;
    let vy = initial.velocity.y;
    for (let index = 0; index < steps; index += 1) {
      vx += scene.gravity.x * scene.timeStep;
      vy += scene.gravity.y * scene.timeStep;
      x += vx * scene.timeStep;
      y += vy * scene.timeStep;
      if (scene.groundY !== undefined && y - initial.radius < scene.groundY && vy < 0) {
        y = scene.groundY + initial.radius;
        vy = -vy * (scene.restitution ?? 0);
      }
    }
    vx += scene.gravity.x * remainder;
    vy += scene.gravity.y * remainder;
    x += vx * remainder;
    y += vy * remainder;
    if (![x, y, vx, vy].every((component) => Number.isFinite(component) && Math.abs(component) <= 1e8)) {
      throw new RendererError('RESOURCE_LIMIT', 'Simulation exceeded the safe numeric range.');
    }
    return {
      id: initial.id, position: { x, y }, velocity: { x: vx, y: vy }, radius: initial.radius, color: initial.color,
    };
  });
  return { version: '1', kind: 'simulation.frame', time, bodies };
}
