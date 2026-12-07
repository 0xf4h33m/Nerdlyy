import type { DiagramElement, DiagramScene, GraphScene, ImageScene, SimulationScene, ThreeScene } from './contracts.js';
import { graphPlotArea, graphToPixel, sampleGraph } from './graph.js';
import { simulateAt } from './simulation.js';
import { validateVisualScene } from './validation.js';
import { RendererError } from './errors.js';

export interface SvgRenderOptions { readonly time?: number; readonly theme?: 'light' | 'dark'; readonly resolveImageAsset?: (assetId: string) => string | undefined }

let svgRenderCounter = 0;

export function renderSceneToSvg(value: unknown, options: SvgRenderOptions = {}): string {
  const scene = validateVisualScene(value);
  // Marker IDs must be unique per rendered SVG: scene-relative `arrow-0` IDs
  // collided across inline SVGs on the same page — every url(#arrow-0)
  // resolved to the first document match and arrows got the wrong colors.
  const markerSalt = (++svgRenderCounter).toString(36);
  const content = scene.kind === 'image' ? renderImage(scene, options.resolveImageAsset)
    : scene.kind === 'diagram' ? renderDiagram(scene, markerSalt)
      : scene.kind === 'graph' ? renderGraph(scene)
        : scene.kind === 'simulation' ? renderSimulation(scene, options.time ?? 0)
          : renderThreeFallback(scene);
  const title = scene.title ? '<title>' + escapeXml(scene.title) + '</title>' : '';
  const dark = options.theme === 'dark';
  const background = dark ? '#142337' : scene.background ?? '#ffffff';
  const aria = scene.title ? ' aria-label="' + escapeXml(scene.title) + '"' : '';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + scene.width
    + '" height="' + scene.height + '" viewBox="0 0 ' + scene.width + ' ' + scene.height
    + '" role="img"' + aria + '>' + title + '<rect width="100%" height="100%" fill="'
    + background + '"/>' + content + '</svg>';
  const themedSvg = dark ? enforceDarkSvgContrast(svg, background) : svg;
  if (themedSvg.length > 2_000_000) throw new RendererError('RESOURCE_LIMIT', 'SVG output exceeds the 2 MB safety limit.');
  return themedSvg;
}


function renderImage(scene: ImageScene, resolveImageAsset?: (assetId: string) => string | undefined): string {
  const source = resolveImageAsset?.(scene.assetId);
  // Asset URLs must be same-origin static imports supplied by the host allowlist.
  // Never accept remote URLs, protocol-relative URLs, data URLs, or arbitrary paths.
  if (!source || !source.startsWith('/') || source.startsWith('//') || source.includes('\\')) {
    return '<text x="' + scene.width / 2 + '" y="' + scene.height / 2
      + '" fill="#dbe7f5" font-size="18" text-anchor="middle">Approved teaching image unavailable</text>';
  }
  const preserve = scene.fit === 'cover' ? 'xMidYMid slice' : 'xMidYMid meet';
  return '<image x="0" y="0" width="' + scene.width + '" height="' + scene.height
    + '" href="' + escapeXml(source) + '" preserveAspectRatio="' + preserve + '"/>';
}

function renderDiagram(scene: DiagramScene, markerSalt: string): string {
  return scene.elements.map((element, index) => renderElement(element, index, markerSalt)).join('');
}

function renderElement(element: DiagramElement, index: number, markerSalt: string): string {
  switch (element.type) {
    case 'line':
      return `<line x1="${element.from.x}" y1="${element.from.y}" x2="${element.to.x}" y2="${element.to.y}" stroke="${element.color}" stroke-width="${element.width}"${element.arrowEnd ? ` marker-end="url(#arrow-${markerSalt}-${index})"` : ''}/>${element.arrowEnd ? `<defs><marker id="arrow-${markerSalt}-${index}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="${element.color}"/></marker></defs>` : ''}`;
    case 'circle':
      return `<circle cx="${element.center.x}" cy="${element.center.y}" r="${element.radius}" fill="${element.fill}"${element.stroke ? ` stroke="${element.stroke}" stroke-width="${element.strokeWidth ?? 1}"` : ''}/>`;
    case 'rectangle':
      return `<rect x="${element.x}" y="${element.y}" width="${element.width}" height="${element.height}" fill="${element.fill}"${element.stroke ? ` stroke="${element.stroke}" stroke-width="${element.strokeWidth ?? 1}"` : ''}/>`;
    case 'polygon':
      return `<polygon points="${element.points.map((point) => `${point.x},${point.y}`).join(' ')}" fill="${element.fill}"${element.stroke ? ` stroke="${element.stroke}" stroke-width="${element.strokeWidth ?? 1}"` : ''}/>`;
    case 'text':
      return `<text x="${element.point.x}" y="${element.point.y}" fill="${element.color}" font-size="${element.size}" text-anchor="${element.anchor ?? 'start'}">${escapeXml(element.text)}</text>`;
  }
}

function renderGraph(scene: GraphScene): string {
  const { series } = sampleGraph(scene);
  const area = graphPlotArea(scene);
  const parts: string[] = [];
  if (scene.grid ?? true) {
    for (let tick = 0; tick <= 4; tick += 1) {
      const x = area.x + area.width * tick / 4;
      const y = area.y + area.height * tick / 4;
      const xValue = scene.xRange.min + (scene.xRange.max - scene.xRange.min) * tick / 4;
      const yValue = scene.yRange.max - (scene.yRange.max - scene.yRange.min) * tick / 4;
      parts.push(`<line x1="${x}" y1="${area.y}" x2="${x}" y2="${area.y + area.height}" stroke="#dce3ec" stroke-width="1"/>`);
      parts.push(`<line x1="${area.x}" y1="${y}" x2="${area.x + area.width}" y2="${y}" stroke="#dce3ec" stroke-width="1"/>`);
      parts.push(`<text x="${x}" y="${area.y + area.height + 20}" fill="#526071" font-size="11" text-anchor="middle">${formatTick(xValue)}</text>`);
      parts.push(`<text x="${area.x - 8}" y="${y + 4}" fill="#526071" font-size="11" text-anchor="end">${formatTick(yValue)}</text>`);
    }
  }
  if (scene.axes ?? true) {
    const zeroX = scene.xRange.min <= 0 && scene.xRange.max >= 0 ? graphToPixel(scene, { x: 0, y: scene.yRange.min }).x : area.x;
    const zeroY = scene.yRange.min <= 0 && scene.yRange.max >= 0 ? graphToPixel(scene, { x: scene.xRange.min, y: 0 }).y : area.y + area.height;
    parts.push(`<line x1="${zeroX}" y1="${area.y}" x2="${zeroX}" y2="${area.y + area.height}" stroke="#4a5565" stroke-width="1.5"/>`);
    parts.push(`<line x1="${area.x}" y1="${zeroY}" x2="${area.x + area.width}" y2="${zeroY}" stroke="#4a5565" stroke-width="1.5"/>`);
  }
  for (const [index, entry] of series.entries()) {
    let path = '';
    let penDown = false;
    for (const point of entry.points) {
      if (!point) { penDown = false; continue; }
      const pixel = graphToPixel(scene, point);
      path += `${penDown ? 'L' : 'M'}${pixel.x.toFixed(2)} ${pixel.y.toFixed(2)} `;
      penDown = true;
    }
    parts.push(`<path d="${path.trim()}" fill="none" stroke="${entry.color}" stroke-width="${entry.width}" stroke-linecap="round" stroke-linejoin="round"/>`);
    if (entry.label) parts.push(`<text x="${area.x + 8}" y="${area.y + 20 + (index + 1) * 16}" fill="${entry.color}" font-size="14">${escapeXml(entry.label)}</text>`);
  }
  return parts.join('');
}

function renderSimulation(scene: SimulationScene, time: number): string {
  const frame = simulateAt(scene, time);
  const graphLike = { ...scene, kind: 'graph' as const, series: [], axes: false, grid: false } as unknown as GraphScene;
  const area = graphPlotArea(graphLike);
  const groundY = scene.groundY;
  const ground = groundY === undefined ? '' : `<line x1="${area.x}" y1="${graphToPixel(graphLike, { x: scene.xRange.min, y: groundY }).y}" x2="${area.x + area.width}" y2="${graphToPixel(graphLike, { x: scene.xRange.max, y: groundY }).y}" stroke="#718096" stroke-width="2"/>`;
  const bodies = frame.bodies.map((body) => {
    const center = graphToPixel(graphLike, body.position);
    const edge = graphToPixel(graphLike, { x: body.position.x + body.radius, y: body.position.y });
    return `<circle cx="${center.x.toFixed(2)}" cy="${center.y.toFixed(2)}" r="${Math.max(2, Math.abs(edge.x - center.x)).toFixed(2)}" fill="${body.color}" data-body="${escapeXml(body.id)}"/>`;
  }).join('');
  return `${ground}${bodies}`;
}

function renderThreeFallback(scene: ThreeScene): string {
  const scale = Math.min(scene.width, scene.height) / 12;
  const project = (point: { x: number; y: number; z: number }) => ({
    x: scene.width / 2 + (point.x - point.z) * scale * 0.7,
    y: scene.height * 0.68 - point.y * scale - (point.x + point.z) * scale * 0.35,
  });
  const content = scene.objects.map((object) => {
    const center = project(object.position);
    if (object.shape === 'sphere') return `<circle cx="${center.x}" cy="${center.y}" r="${Math.max(2, object.radius * scale * 0.65)}" fill="${object.color}"/>`;
    if (object.shape === 'asset') return `<text x="${center.x}" y="${center.y}" fill="#334155" font-size="12">${escapeXml(object.assetId)}</text>`;
    const width = object.shape === 'box' ? object.size.x * scale : object.shape === 'plane' ? object.width * scale : (object.shape === 'cylinder' ? object.radiusBottom : object.shape === 'cone' ? object.radius : object.radius) * scale * 1.5;
    const height = object.shape === 'box' ? object.size.y * scale : object.shape === 'plane' ? object.height * scale : ('height' in object ? object.height * scale : (object.tube * 2 + object.radius * 2) * scale);
    return `<rect x="${center.x - width / 2}" y="${center.y - height / 2}" width="${Math.max(2, width)}" height="${Math.max(2, height)}" fill="${object.color}"/>`;
  }).join('');
  const note = `<text x="12" y="${scene.height - 12}" fill="#64748b" font-size="12">2D fallback view</text>`;
  return `${content}${note}`;
}

export function escapeXml(text: string): string {
  return text.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;').replace(/"/gu, '&quot;').replace(/'/gu, '&apos;');
}

function formatTick(value: number): string {
  return Number(value.toPrecision(3)).toString();
}


/** Raises low-contrast authored SVG colours for the dark classroom board without changing hue. */
function enforceDarkSvgContrast(svg: string, background: string): string {
  const backgroundLuminance = relativeLuminance(background);
  const minimumRatio = 4.5;
  const cache = new Map<string, string>();
  return svg.replace(/#[0-9a-f]{6}/giu, (hex) => {
    const normalized = hex.toLowerCase();
    if (normalized === background.toLowerCase()) return hex;
    const cached = cache.get(normalized);
    if (cached) return cached;
    const rgb = [1, 3, 5].map((offset) => Number.parseInt(normalized.slice(offset, offset + 2), 16));
    let result = normalized;
    for (let blend = 0; blend <= 0.95; blend += 0.05) {
      const adjusted = rgb.map((channel) => Math.round(channel + (255 - channel) * blend));
      const candidate = '#' + adjusted.map((channel) => channel.toString(16).padStart(2, '0')).join('');
      const luminance = relativeLuminance(candidate);
      const ratio = (Math.max(luminance, backgroundLuminance) + 0.05)
        / (Math.min(luminance, backgroundLuminance) + 0.05);
      if (ratio >= minimumRatio) {
        result = candidate;
        break;
      }
    }
    cache.set(normalized, result);
    return result;
  });
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722;
}
