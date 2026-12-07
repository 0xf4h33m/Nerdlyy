import type { GraphScene, MathInstruction, Point2 } from './contracts.js';
import { evaluateValidatedMathExpression } from './validation.js';
import { validateVisualScene } from './validation.js';

export interface SampledGraphSeries {
  readonly id: string;
  readonly label?: string;
  readonly color: string;
  readonly width: number;
  readonly points: readonly (Point2 | undefined)[];
}

export function sampleGraph(value: unknown): { scene: GraphScene; series: readonly SampledGraphSeries[] } {
  const scene = validateVisualScene(value);
  if (scene.kind !== 'graph') throw new TypeError('Graph samples require a graph scene.');
  // Expressions are already validated by validateVisualScene above; sampling
  // uses the unchecked evaluator (the old per-sample re-validation cost
  // ≈1.5M schema checks per graph render).
  const series = scene.series.map((item) => {
    const points = Array.from({ length: item.samples }, (_, index) => {
      const x = scene.xRange.min + (scene.xRange.max - scene.xRange.min) * index / (item.samples - 1);
      const y = evaluateValidatedMathExpression(item.expression as readonly MathInstruction[], x);
      if (y === undefined) return undefined;
      // Clip to the plot range instead of dropping the sample: an out-of-range
      // sample used to punch a hole into an otherwise continuous curve.
      return { x, y: Math.min(scene.yRange.max, Math.max(scene.yRange.min, y)) };
    });
    return { id: item.id, ...(item.label ? { label: item.label } : {}), color: item.color, width: item.width, points };
  });
  return { scene, series };
}

export function graphToPixel(scene: GraphScene, point: Point2): Point2 {
  const margin = { left: 60, right: 20, top: 28, bottom: 48 };
  const drawableWidth = scene.width - margin.left - margin.right;
  const drawableHeight = scene.height - margin.top - margin.bottom;
  return {
    x: margin.left + (point.x - scene.xRange.min) / (scene.xRange.max - scene.xRange.min) * drawableWidth,
    y: margin.top + (scene.yRange.max - point.y) / (scene.yRange.max - scene.yRange.min) * drawableHeight,
  };
}

export function graphPlotArea(scene: GraphScene): { x: number; y: number; width: number; height: number } {
  return { x: 60, y: 28, width: scene.width - 80, height: scene.height - 76 };
}
