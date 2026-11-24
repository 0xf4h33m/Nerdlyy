import { performance } from 'node:perf_hooks';
import { renderSceneToSvg, simulateAt } from '../dist/index.js';

const expression = [{ op: 'x' }, { op: 'x' }, { op: 'mul' }];
const graph = {
  version: '1', kind: 'graph', width: 1280, height: 720,
  xRange: { min: -100, max: 100 }, yRange: { min: 0, max: 10_000 },
  series: Array.from({ length: 12 }, (_, index) => ({
    id: `series-${index}`, color: '#3366cc', width: 1.5, samples: 2_000, expression,
  })),
};
const simulation = {
  version: '1', kind: 'simulation', width: 1280, height: 720,
  xRange: { min: -100, max: 100 }, yRange: { min: -100, max: 100 },
  gravity: { x: 0, y: -9.8 }, duration: 60, timeStep: 0.01,
  bodies: Array.from({ length: 32 }, (_, index) => ({
    id: `body-${index}`, position: { x: index, y: 10 }, velocity: { x: 2, y: 8 }, radius: 0.1, color: '#ff785d',
  })),
};

const startedAt = performance.now();
const svg = renderSceneToSvg(graph);
for (let index = 0; index < 100; index += 1) simulateAt(simulation, 59.9);
const elapsedMs = performance.now() - startedAt;
if (svg.length === 0 || elapsedMs > 5_000) throw new Error(`Renderer performance check failed at ${elapsedMs.toFixed(1)} ms.`);
console.log(`Maximum 24k-point SVG graph + 100 × 32-body 6k-step simulations: ${elapsedMs.toFixed(1)} ms (limit 5000 ms).`);
