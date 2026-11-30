import { describe, expect, it } from 'vitest';
import { evaluateMathExpression, validateMathExpression, validateVisualScene } from '../src/validation.js';
import { sampleGraph } from '../src/graph.js';
import { simulateAt } from '../src/simulation.js';
import { renderSceneToSvg } from '../src/svg.js';
import { RendererError } from '../src/errors.js';

const diagram = {
  version: '1', kind: 'diagram', width: 640, height: 420, title: 'Vectors',
  elements: [
    { type: 'line', from: { x: 40, y: 380 }, to: { x: 300, y: 80 }, color: '#3366cc', width: 3, arrowEnd: true },
    { type: 'text', point: { x: 320, y: 100 }, text: 'v₀', color: '#111111', size: 20 },
  ],
} as const;

const graph = {
  version: '1', kind: 'graph', width: 640, height: 420, title: 'Square function',
  xRange: { min: -2, max: 2 }, yRange: { min: 0, max: 4 }, axes: true, grid: true,
  series: [{ id: 'square', label: 'x squared', color: '#ff6600', width: 3, samples: 5, expression: [{ op: 'x' }, { op: 'x' }, { op: 'mul' }] }],
} as const;

const simulation = {
  version: '1', kind: 'simulation', width: 640, height: 420,
  xRange: { min: -10, max: 10 }, yRange: { min: -2, max: 12 },
  gravity: { x: 0, y: -9.8 }, duration: 2, timeStep: 0.01, groundY: -2, restitution: 0.5,
  bodies: [{ id: 'ball', position: { x: 0, y: 0 }, velocity: { x: 2, y: 10 }, radius: 0.2, color: '#ff785d' }],
} as const;

const three = {
  version: '1', kind: 'three', width: 640, height: 420, background: '#f5f8fc',
  camera: { position: { x: 4, y: 3, z: 6 }, target: { x: 0, y: 0, z: 0 }, fov: 45 },
  objects: [
    { id: 'ball-1', shape: 'sphere', radius: 0.5, color: '#ff785d', position: { x: 0, y: 0, z: 0 } },
    { id: 'ball-2', shape: 'sphere', radius: 0.5, color: '#ff785d', position: { x: 1, y: 0, z: 0 } },
  ],
} as const;

describe('versioned visual contracts and safe math', () => {
  it('validates supported diagrams, graph programs, simulations, and procedural 3D specs', () => {
    expect(validateVisualScene(diagram).kind).toBe('diagram');
    expect(validateVisualScene(graph).kind).toBe('graph');
    expect(validateVisualScene(simulation).kind).toBe('simulation');
    expect(validateVisualScene(three).kind).toBe('three');
  });

  it('evaluates bounded allowlisted RPN expressions without executing text as code', () => {
    const expression = [{ op: 'x' }, { op: 'constant', value: 2 }, { op: 'pow' }] as const;
    expect(evaluateMathExpression(expression, 3)).toBe(9);
    expect(evaluateMathExpression([{ op: 'x' }, { op: 'constant', value: 0 }, { op: 'div' }], 1)).toBeUndefined();
    expect(() => validateMathExpression([{ op: 'add' }])).toThrow(RendererError);
    expect(() => evaluateMathExpression([{ op: 'arbitrary' } as never], 1)).toThrow(RendererError);
    expect(() => validateVisualScene({ ...graph, series: [{ ...graph.series[0], expression: [{ op: 'eval', value: 'alert(1)' }] }] }))
      .toThrow(RendererError);
  });

  it('rejects duplicate object IDs, inverted ranges, oversized scenes, and out-of-budget simulations', () => {
    expect(() => validateVisualScene({ ...graph, xRange: { min: 2, max: -2 } })).toThrow(RendererError);
    expect(() => validateVisualScene({ ...three, objects: [...three.objects, { ...three.objects[0], id: 'ball-1' }] }))
      .toThrow(RendererError);
    expect(() => validateVisualScene({ ...simulation, duration: 61, timeStep: 0.01 })).toThrow(RendererError);
    expect(() => validateVisualScene({ ...diagram, elements: Array.from({ length: 501 }, () => diagram.elements[0]) })).toThrow(RendererError);
    let getterCalled = false;
    const accessor = Object.defineProperty({ ...diagram }, 'title', {
      enumerable: true, configurable: true, get: () => { getterCalled = true; return 'unsafe'; },
    });
    expect(() => validateVisualScene(accessor)).toThrow(RendererError);
    expect(getterCalled).toBe(false);
  });
});

describe('deterministic graph and simulation outputs', () => {
  it('samples graph expressions into screen-independent coordinates', () => {
    const sampled = sampleGraph(graph);
    expect(sampled.series[0]?.points).toEqual([
      { x: -2, y: 4 }, { x: -1, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 4 },
    ]);
  });

  it('clamps simulation time and gives repeatable projectile positions', () => {
    const frame = simulateAt(simulation, 1);
    const repeated = simulateAt(simulation, 1);
    expect(frame).toEqual(repeated);
    expect(frame.time).toBe(1);
    expect(frame.bodies[0]?.position.x).toBeCloseTo(2);
    expect(frame.bodies[0]?.position.y).toBeCloseTo(5.051, 2);
    expect(simulateAt(simulation, -1).time).toBe(0);
    expect(simulateAt(simulation, 10).time).toBe(2);
  });
});

describe('safe SVG rendering', () => {
  it('escapes learner text and emits only fixed allowlisted SVG elements', () => {
    const svg = renderSceneToSvg({ ...diagram, title: '<script>alert(1)</script>', elements: [
      { type: 'text', point: { x: 5, y: 30 }, text: '</text><script>bad()</script>', color: '#111111', size: 18 },
    ] });
    expect(svg).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(svg).toContain('&lt;/text&gt;&lt;script&gt;bad()&lt;/script&gt;');
    expect(svg).not.toContain('<script>');
  });

  it('renders graph axes/ticks/series and a low-end 3D SVG fallback', () => {
    const graphSvg = renderSceneToSvg(graph);
    expect(graphSvg).toContain('x squared');
    expect(graphSvg).toContain('<path');
    expect(graphSvg).toContain('stroke="#dce3ec"');
    const fallback = renderSceneToSvg(three);
    expect(fallback).toContain('2D fallback view');
    expect(fallback).toContain('fill="#ff785d"');
  });

  it('renders only host-resolved same-origin approved educational images', () => {
    const imageScene = {
      version: '1', kind: 'image', width: 640, height: 420, assetId: 'edu-phys-wave-anatomy',
      fit: 'contain',
    } as const;
    const resolved = renderSceneToSvg(imageScene, {
      theme: 'dark',
      resolveImageAsset: (assetId) => assetId === 'edu-phys-wave-anatomy' ? '/_next/static/media/wave.svg' : undefined,
    });
    expect(resolved).toContain('<image');
    expect(resolved).toContain('href="/_next/static/media/wave.svg"');
    const blocked = renderSceneToSvg(imageScene, {
      theme: 'dark',
      resolveImageAsset: () => 'https://untrusted.example/image.svg',
    });
    expect(blocked).not.toContain('https://untrusted.example');
    expect(blocked).toContain('Approved teaching image unavailable');
  });

  it('renders dark-board SVGs with a navy surface and readable contrast for authored dark colours', () => {
    const darkSvg = renderSceneToSvg({
      ...diagram,
      elements: [
        { type: 'text', point: { x: 24, y: 40 }, text: 'Readable label', color: '#111111', size: 20 },
        { type: 'line', from: { x: 30, y: 80 }, to: { x: 300, y: 80 }, color: '#24384b', width: 3 },
      ],
    }, { theme: 'dark' });
    expect(darkSvg).toContain('fill="#142337"');
    expect(darkSvg).not.toContain('fill="#111111"');
    expect(darkSvg).not.toContain('stroke="#24384b"');
    expect(darkSvg).toContain('<text');
  });

  it('renders a deterministic simulation frame and a bounded diagram', () => {
    expect(renderSceneToSvg(simulation, { time: 1 })).toContain('data-body="ball"');
    const bounded = { ...diagram, elements: Array.from({ length: 500 }, () => ({
      type: 'text', point: { x: 0, y: 20 }, text: 'x'.repeat(240), color: '#111111', size: 20,
    })) };
    expect(renderSceneToSvg(bounded).length).toBeLessThan(2_000_000);
  });
});
