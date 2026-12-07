import { Value } from 'typebox/value';
import { MathInstructionSchema, VisualSceneSchema, type GraphScene, type MathInstruction, type SimulationScene, type ThreeScene, type VisualScene } from './contracts.js';
import { RendererError } from './errors.js';

export function validateVisualScene(value: unknown): VisualScene {
  assertJsonData(value);
  if (!Value.Check(VisualSceneSchema, value)) throw new RendererError('INVALID_SCENE', 'Visual scene does not match contract v1.');
  const scene = value as VisualScene;
  if (scene.kind === 'graph') validateGraph(scene);
  if (scene.kind === 'simulation') validateSimulation(scene);
  if (scene.kind === 'three') validateThree(scene);
  return scene;
}

function validateGraph(scene: GraphScene): void {
  if (scene.xRange.min >= scene.xRange.max || scene.yRange.min >= scene.yRange.max) {
    throw new RendererError('INVALID_SCENE', 'Graph ranges must increase from min to max.');
  }
  const ids = new Set<string>();
  for (const series of scene.series) {
    if (ids.has(series.id)) throw new RendererError('INVALID_SCENE', 'Graph series IDs must be unique.');
    ids.add(series.id);
    validateMathExpression(series.expression);
  }
}

function validateSimulation(scene: SimulationScene): void {
  if (scene.xRange.min >= scene.xRange.max || scene.yRange.min >= scene.yRange.max
    || Math.ceil(scene.duration / scene.timeStep) > 6_000) {
    throw new RendererError('INVALID_SCENE', 'Simulation ranges or total step count are invalid.');
  }
  if (scene.groundY !== undefined && (scene.groundY < scene.yRange.min || scene.groundY > scene.yRange.max)) {
    throw new RendererError('INVALID_SCENE', 'Simulation ground must be inside the vertical scene range.');
  }
  const ids = new Set<string>();
  for (const body of scene.bodies) {
    if (ids.has(body.id)) throw new RendererError('INVALID_SCENE', 'Simulation body IDs must be unique.');
    ids.add(body.id);
  }
}

function validateThree(scene: ThreeScene): void {
  const camera = scene.camera;
  const distance = Math.hypot(camera.position.x - camera.target.x, camera.position.y - camera.target.y, camera.position.z - camera.target.z);
  if (distance < 0.001) throw new RendererError('INVALID_SCENE', '3D camera position and target must differ.');
  const ids = new Set<string>();
  for (const object of scene.objects) {
    if (ids.has(object.id)) throw new RendererError('INVALID_SCENE', '3D object IDs must be unique.');
    ids.add(object.id);
  }
}

export function validateMathExpression(expression: readonly MathInstruction[]): void {
  if (expression.length < 1 || expression.length > 64) throw new RendererError('INVALID_EXPRESSION', 'Math expression has an invalid instruction count.');
  let stackDepth = 0;
  for (const instruction of expression) {
    if (!Value.Check(MathInstructionSchema, instruction)) throw new RendererError('INVALID_EXPRESSION', 'Math instruction is not in the allowlist.');
    if (instruction.op === 'x' || instruction.op === 'constant') { stackDepth += 1; continue; }
    const unary = ['sin', 'cos', 'tan', 'sqrt', 'abs'].includes(instruction.op);
    const required = unary ? 1 : 2;
    if (stackDepth < required) throw new RendererError('INVALID_EXPRESSION', 'Math expression has invalid operand order.');
    if (!unary) stackDepth -= 1;
  }
  if (stackDepth !== 1) throw new RendererError('INVALID_EXPRESSION', 'Math expression must leave exactly one result.');
}

function assertJsonData(value: unknown): void {
  let nodeCount = 0;
  const ancestors = new WeakSet<object>();
  const visit = (current: unknown, depth: number): void => {
    nodeCount += 1;
    if (depth > 16 || nodeCount > 20_000) throw new RendererError('RESOURCE_LIMIT', 'Visual scene data exceeds validation limits.');
    if (current === null || typeof current === 'boolean') return;
    if (typeof current === 'string') {
      if (current.length > 20_000) throw new RendererError('RESOURCE_LIMIT', 'Visual scene string exceeds the size limit.');
      return;
    }
    if (typeof current === 'number' && Number.isFinite(current)) return;
    if (typeof current !== 'object') throw new RendererError('INVALID_SCENE', 'Visual scene must contain JSON data only.');
    if (ancestors.has(current)) throw new RendererError('INVALID_SCENE', 'Visual scene cannot contain cycles.');
    ancestors.add(current);
    try {
      if (Object.getOwnPropertySymbols(current).length > 0) throw new RendererError('INVALID_SCENE', 'Visual scene cannot contain symbol keys.');
      if (Array.isArray(current)) {
        if (current.length > 20_000) throw new RendererError('RESOURCE_LIMIT', 'Visual scene array exceeds the item limit.');
        for (let index = 0; index < current.length; index += 1) {
          const descriptor = Object.getOwnPropertyDescriptor(current, String(index));
          if (!descriptor || !('value' in descriptor)) throw new RendererError('INVALID_SCENE', 'Visual scene arrays cannot contain holes or accessors.');
          visit(descriptor.value, depth + 1);
        }
      } else {
        const prototype = Object.getPrototypeOf(current);
        if (prototype !== Object.prototype && prototype !== null) throw new RendererError('INVALID_SCENE', 'Visual scene objects must be plain JSON objects.');
        for (const key of Object.keys(current)) {
          const descriptor = Object.getOwnPropertyDescriptor(current, key);
          if (!descriptor || !('value' in descriptor)) throw new RendererError('INVALID_SCENE', 'Visual scene objects cannot contain accessor properties.');
          visit(descriptor.value, depth + 1);
        }
      }
    } finally {
      ancestors.delete(current);
    }
  };
  visit(value, 0);
}

export function evaluateMathExpression(expression: readonly MathInstruction[], x: number): number | undefined {
  validateMathExpression(expression);
  return evaluateValidatedMathExpression(expression, x);
}

/** Same evaluation without the per-call schema re-validation. Callers MUST have
    validated the expression once (validateMathExpression / validateVisualScene):
    graph sampling used to re-validate every sample, ≈1.5M schema checks per
    graph render. */
export function evaluateValidatedMathExpression(expression: readonly MathInstruction[], x: number): number | undefined {
  if (!Number.isFinite(x) || Math.abs(x) > 10_000) return undefined;
  const stack: number[] = [];
  for (const instruction of expression) {
    if (instruction.op === 'x') { stack.push(x); continue; }
    if (instruction.op === 'constant') { stack.push(instruction.value); continue; }
    if (['sin', 'cos', 'tan', 'sqrt', 'abs'].includes(instruction.op)) {
      const value = stack.pop();
      if (value === undefined) return undefined;
      const result = instruction.op === 'sin' ? Math.sin(value)
        : instruction.op === 'cos' ? Math.cos(value)
          : instruction.op === 'tan' ? Math.tan(value)
            : instruction.op === 'sqrt' ? Math.sqrt(value) : Math.abs(value);
      if (!Number.isFinite(result) || Math.abs(result) > 1e8) return undefined;
      stack.push(result);
      continue;
    }
    const right = stack.pop();
    const left = stack.pop();
    if (left === undefined || right === undefined) return undefined;
    const result = instruction.op === 'add' ? left + right
      : instruction.op === 'sub' ? left - right
        : instruction.op === 'mul' ? left * right
          : instruction.op === 'div' ? (right === 0 ? Number.NaN : left / right)
            : instruction.op === 'pow' ? left ** right
              : instruction.op === 'min' ? Math.min(left, right) : Math.max(left, right);
    if (!Number.isFinite(result) || Math.abs(result) > 1e8) return undefined;
    stack.push(result);
  }
  return stack.length === 1 ? stack[0] : undefined;
}
