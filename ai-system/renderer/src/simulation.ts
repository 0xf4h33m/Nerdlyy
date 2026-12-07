import type { Point2 } from './contracts.js';
import { RendererError } from './errors.js';
import { validateVisualScene } from './validation.js';
import type { SimulationScene } from './contracts.js';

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

interface SimulationBodyState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface SimulationRunState {
  steps: number;
  bodies: SimulationBodyState[];
}

/* Playback requests monotonically increasing times, and the old code
   re-integrated the whole simulation from t=0 on every animation frame
   (O(steps²) playback overall). Cache the last state per scene object:
   forward requests resume from it; a backward request (seek) rebuilds
   deterministically from zero in scene order. */
const simulationStateCache = new WeakMap<SimulationScene, SimulationRunState>();

/** Deterministically advances bounded 2D bodies with fixed-size gravity steps.
    Bodies bounce off the ground, the side walls (the scene x range), and each
    other (equal-mass collision resolved along the contact normal). */
export function simulateAt(value: unknown, requestedTime: number): SimulationFrame {
  const scene = validateVisualScene(value);
  if (scene.kind !== 'simulation') throw new RendererError('INVALID_SCENE', 'Simulation frames require a simulation scene.');
  if (!Number.isFinite(requestedTime)) throw new RendererError('INVALID_SCENE', 'Simulation time must be finite.');
  const time = Math.max(0, Math.min(scene.duration, requestedTime));
  const steps = Math.floor(time / scene.timeStep + 1e-9); // epsilon guards float miscounts such as floor(0.3/0.1)
  const remainder = time - steps * scene.timeStep;
  const restitution = scene.restitution ?? 0;

  const cached = simulationStateCache.get(scene);
  let bodies: SimulationBodyState[];
  let fromStep: number;
  if (cached && cached.steps <= steps) {
    bodies = cached.bodies.map((body) => ({ ...body }));
    fromStep = cached.steps;
  } else {
    bodies = scene.bodies.map((body) => ({
      x: body.position.x, y: body.position.y, vx: body.velocity.x, vy: body.velocity.y,
    }));
    fromStep = 0;
  }

  const advance = (body: SimulationBodyState, radius: number, dt: number): void => {
    body.vx += scene.gravity.x * dt;
    body.vy += scene.gravity.y * dt;
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    if (scene.groundY !== undefined && body.y - radius < scene.groundY && body.vy < 0) {
      body.y = scene.groundY + radius;
      body.vy = -body.vy * restitution;
    }
    // Side walls at the scene x range: the old integrator let bodies fly out
    // of the plot and paint over the axes/margins forever.
    if (body.x - radius < scene.xRange.min && body.vx < 0) {
      body.x = scene.xRange.min + radius;
      body.vx = -body.vx * restitution;
    } else if (body.x + radius > scene.xRange.max && body.vx > 0) {
      body.x = scene.xRange.max - radius;
      body.vx = -body.vx * restitution;
    }
  };

  const resolveCollisions = (): void => {
    for (let a = 0; a < bodies.length; a += 1) {
      for (let b = a + 1; b < bodies.length; b += 1) {
        const first = bodies[a]!;
        const second = bodies[b]!;
        const radiusA = scene.bodies[a]!.radius;
        const radiusB = scene.bodies[b]!.radius;
        const dx = second.x - first.x;
        const dy = second.y - first.y;
        const distance = Math.hypot(dx, dy);
        const minDistance = radiusA + radiusB;
        if (!Number.isFinite(distance) || distance === 0 || distance >= minDistance) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        // Separate the overlap symmetrically, then exchange normal velocity
        // (equal-mass impulse, damped by the scene restitution). Deterministic
        // in scene order, so every replay produces identical frames.
        const overlap = (minDistance - distance) / 2;
        first.x -= nx * overlap;
        first.y -= ny * overlap;
        second.x += nx * overlap;
        second.y += ny * overlap;
        const velocityFirstNormal = first.vx * nx + first.vy * ny;
        const velocitySecondNormal = second.vx * nx + second.vy * ny;
        if (velocityFirstNormal - velocitySecondNormal <= 0) continue;
        const impulse = (1 + restitution) * (velocityFirstNormal - velocitySecondNormal) / 2;
        first.vx -= impulse * nx;
        first.vy -= impulse * ny;
        second.vx += impulse * nx;
        second.vy += impulse * ny;
      }
    }
  };

  for (let step = fromStep; step < steps; step += 1) {
    for (const [index, body] of bodies.entries()) {
      advance(body, scene.bodies[index]!.radius, scene.timeStep);
    }
    resolveCollisions();
  }

  // The final partial step used to skip the ground test, letting a body end up
  // below the floor between steps; walls apply too.
  if (remainder > 0) {
    for (const [index, body] of bodies.entries()) {
      advance(body, scene.bodies[index]!.radius, remainder);
    }
    resolveCollisions();
  }

  for (const body of bodies) {
    if (![body.x, body.y, body.vx, body.vy].every((component) => Number.isFinite(component) && Math.abs(component) <= 1e8)) {
      throw new RendererError('RESOURCE_LIMIT', 'Simulation exceeded the safe numeric range.');
    }
  }

  simulationStateCache.set(scene, { steps, bodies: bodies.map((body) => ({ ...body })) });
  return {
    version: '1',
    kind: 'simulation.frame',
    time,
    bodies: bodies.map((body, index) => ({
      id: scene.bodies[index]!.id,
      position: { x: body.x, y: body.y },
      velocity: { x: body.vx, y: body.vy },
      radius: scene.bodies[index]!.radius,
      color: scene.bodies[index]!.color,
    })),
  };
}
