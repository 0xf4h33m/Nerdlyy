import type { DiagramElement, DiagramScene, GraphScene, SimulationScene, VisualScene } from './contracts.js';
import { graphPlotArea, graphToPixel, sampleGraph } from './graph.js';
import { simulateAt } from './simulation.js';
import { RendererError } from './errors.js';
import { validateVisualScene } from './validation.js';

export function drawSceneToCanvas(context: CanvasRenderingContext2D, value: unknown, time = 0): void {
  const scene = validateVisualScene(value);
  if (scene.kind === 'three' || scene.kind === 'image') throw new RendererError('INVALID_SCENE', 'Canvas2D fallback supports generated diagrams, graphs, and 2D simulations; image assets require the SVG renderer.');
  drawValidatedSceneToCanvas(context, scene, time);
}

/** Draws an already contract-validated scene. Playback re-renders 60×/s and
    the per-frame full-schema re-validation dominated every animation frame. */
export function drawValidatedSceneToCanvas(
  context: CanvasRenderingContext2D,
  scene: Exclude<VisualScene, { kind: 'three' | 'image' }>,
  time = 0,
): void {
  context.save();
  try {
    context.clearRect(0, 0, scene.width, scene.height);
    if (scene.background) { context.fillStyle = scene.background; context.fillRect(0, 0, scene.width, scene.height); }
    if (scene.kind === 'diagram') drawDiagram(context, scene);
    else if (scene.kind === 'graph') drawGraph(context, scene);
    else drawSimulation(context, scene, time);
  } finally {
    // Restore caller state even when a custom or platform context throws mid-draw.
    context.restore();
  }
}

function drawDiagram(context: CanvasRenderingContext2D, scene: DiagramScene): void {
  for (const element of scene.elements) drawElement(context, element);
}

function drawElement(context: CanvasRenderingContext2D, element: DiagramElement): void {
  context.beginPath();
  switch (element.type) {
    case 'line':
      context.strokeStyle = element.color; context.lineWidth = element.width;
      context.moveTo(element.from.x, element.from.y); context.lineTo(element.to.x, element.to.y); context.stroke();
      if (element.arrowEnd) drawArrow(context, element.from, element.to, element.color, element.width);
      break;
    case 'circle':
      context.arc(element.center.x, element.center.y, element.radius, 0, Math.PI * 2);
      context.fillStyle = element.fill; context.fill();
      if (element.stroke) { context.strokeStyle = element.stroke; context.lineWidth = element.strokeWidth ?? 1; context.stroke(); }
      break;
    case 'rectangle':
      context.fillStyle = element.fill; context.fillRect(element.x, element.y, element.width, element.height);
      if (element.stroke) { context.strokeStyle = element.stroke; context.lineWidth = element.strokeWidth ?? 1; context.strokeRect(element.x, element.y, element.width, element.height); }
      break;
    case 'polygon':
      context.moveTo(element.points[0]?.x ?? 0, element.points[0]?.y ?? 0);
      for (const point of element.points.slice(1)) context.lineTo(point.x, point.y);
      context.closePath(); context.fillStyle = element.fill; context.fill();
      if (element.stroke) { context.strokeStyle = element.stroke; context.lineWidth = element.strokeWidth ?? 1; context.stroke(); }
      break;
    case 'text':
      context.fillStyle = element.color; context.font = `${element.size}px system-ui, sans-serif`;
      context.textAlign = element.anchor === 'middle' ? 'center' : element.anchor ?? 'start';
      context.fillText(element.text, element.point.x, element.point.y);
      break;
  }
}

function drawArrow(context: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, color: string, width: number): void {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const size = Math.max(8, width * 3);
  context.beginPath(); context.fillStyle = color;
  context.moveTo(to.x, to.y);
  context.lineTo(to.x - size * Math.cos(angle - Math.PI / 6), to.y - size * Math.sin(angle - Math.PI / 6));
  context.lineTo(to.x - size * Math.cos(angle + Math.PI / 6), to.y - size * Math.sin(angle + Math.PI / 6));
  context.closePath(); context.fill();
}

function drawGraph(context: CanvasRenderingContext2D, scene: GraphScene): void {
  const area = graphPlotArea(scene);
  if (scene.grid ?? true) {
    context.strokeStyle = '#dce3ec'; context.lineWidth = 1;
    for (let tick = 0; tick <= 4; tick += 1) {
      const x = area.x + area.width * tick / 4;
      const y = area.y + area.height * tick / 4;
      const xValue = scene.xRange.min + (scene.xRange.max - scene.xRange.min) * tick / 4;
      const yValue = scene.yRange.max - (scene.yRange.max - scene.yRange.min) * tick / 4;
      context.beginPath(); context.moveTo(x, area.y); context.lineTo(x, area.y + area.height); context.stroke();
      context.beginPath(); context.moveTo(area.x, y); context.lineTo(area.x + area.width, y); context.stroke();
      context.fillStyle = '#526071'; context.font = '11px system-ui, sans-serif'; context.textAlign = 'center';
      context.fillText(formatTick(xValue), x, area.y + area.height + 20);
      context.textAlign = 'right'; context.fillText(formatTick(yValue), area.x - 8, y + 4);
    }
  }
  if (scene.axes ?? true) {
    context.strokeStyle = '#4a5565'; context.lineWidth = 1.5;
    const x = scene.xRange.min <= 0 && scene.xRange.max >= 0 ? graphToPixel(scene, { x: 0, y: scene.yRange.min }).x : area.x;
    const y = scene.yRange.min <= 0 && scene.yRange.max >= 0 ? graphToPixel(scene, { x: scene.xRange.min, y: 0 }).y : area.y + area.height;
    context.beginPath(); context.moveTo(x, area.y); context.lineTo(x, area.y + area.height); context.stroke();
    context.beginPath(); context.moveTo(area.x, y); context.lineTo(area.x + area.width, y); context.stroke();
  }
  for (const series of sampleGraph(scene).series) {
    context.beginPath(); context.strokeStyle = series.color; context.lineWidth = series.width;
    let penDown = false;
    for (const point of series.points) {
      if (!point) { penDown = false; continue; }
      const pixel = graphToPixel(scene, point);
      if (!penDown) context.moveTo(pixel.x, pixel.y); else context.lineTo(pixel.x, pixel.y);
      penDown = true;
    }
    context.stroke();
  }
}

function drawSimulation(context: CanvasRenderingContext2D, scene: SimulationScene, time: number): void {
  const frame = simulateAt(scene, time);
  const graphLike = { ...scene, kind: 'graph' as const, series: [], axes: false, grid: false } as unknown as GraphScene;
  const area = graphPlotArea(graphLike);
  if (scene.groundY !== undefined) {
    const y = graphToPixel(graphLike, { x: scene.xRange.min, y: scene.groundY }).y;
    context.beginPath(); context.strokeStyle = '#718096'; context.lineWidth = 2; context.moveTo(area.x, y); context.lineTo(area.x + area.width, y); context.stroke();
  }
  // Bodies are clipped to the plot area: an escaped body used to paint over
  // the axes and margins (the integrator itself now also keeps bodies bounded).
  context.save();
  context.beginPath();
  context.rect(area.x, area.y, area.width, area.height);
  context.clip();
  for (const body of frame.bodies) {
    const center = graphToPixel(graphLike, body.position);
    const edge = graphToPixel(graphLike, { x: body.position.x + body.radius, y: body.position.y });
    context.beginPath(); context.arc(center.x, center.y, Math.max(2, Math.abs(edge.x - center.x)), 0, Math.PI * 2);
    context.fillStyle = body.color; context.fill();
  }
  context.restore();
}

function formatTick(value: number): string { return Number(value.toPrecision(3)).toString(); }

export function canvasSize(scene: VisualScene, devicePixelRatio: number, maximumPixelRatio = 1.5): { width: number; height: number } {
  if (!Number.isFinite(devicePixelRatio) || devicePixelRatio <= 0 || !Number.isFinite(maximumPixelRatio) || maximumPixelRatio <= 0) {
    throw new TypeError('Canvas pixel ratios must be positive finite numbers.');
  }
  const ratio = Math.min(devicePixelRatio, maximumPixelRatio, 1.5);
  return { width: Math.round(scene.width * ratio), height: Math.round(scene.height * ratio) };
}
