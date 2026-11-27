'use client';

import { renderSceneToSvg } from '@nerdlyy/renderer';
import type { LessonVisual } from '@nerdlyy/brain';
import { useEffect, useRef } from 'react';
import styles from './ImmersiveRoom.module.css';

// Everything is authored in a stable 1600x900 space (the board is 16:9). The bitmap that goes
// to the GPU is TEXTURE_SCALE times larger, so text stays crisp when the camera zooms in.
const WIDTH = 1600;
const HEIGHT = 900;
const TEXTURE_SCALE = 1.28;
const TEXTURE_WIDTH = Math.round(WIDTH * TEXTURE_SCALE);
const TEXTURE_HEIGHT = Math.round(HEIGHT * TEXTURE_SCALE);

// The lesson is part of the board, so its size is fixed relative to the board; the camera
// scales and tilts both together.
const BOARD_FONT_SCALE = 1;

// The lesson is painted straight onto the classroom board: the room GLB's flat 7.6 m x 4.275 m
// (16:9) screen mesh, which has a material of its own. As a texture on that mesh it is mapped
// by the GPU with the board's own perspective projection, so it lines up with the board's edges
// and foreshortens exactly as the board does when the POV or zoom changes.
const BOARD_MATERIAL = 'MAT_BOARD_SCREEN';
const BOARD_PUBLISH_INTERVAL_MS = 32;
const BOARD_ATTACH_RETRIES = 180;
type BoardTexture = { source: { element?: HTMLCanvasElement; update: () => void } };

type BoardMaterial = {
  name: string;
  setEmissiveFactor: (rgb: [number, number, number]) => void;
  emissiveTexture: { setTexture: (texture: BoardTexture | null) => void } | null;
  pbrMetallicRoughness: {
    baseColorTexture: { setTexture: (texture: BoardTexture | null) => void } | null;
    setBaseColorFactor: (rgba: [number, number, number, number]) => void;
  };
};

type BoardViewer = HTMLElement & {
  loaded?: boolean;
  model?: { materials: BoardMaterial[] };
  createCanvasTexture?: () => BoardTexture;
};

type BoardCanvasProps = {
  text: string;
  busy: boolean;
  visuals: LessonVisual[];
};

type BoardFrame = {
  text: string;
  busy: boolean;
  visuals: LessonVisual[];
};

type LoadedVisual = {
  image: HTMLImageElement;
  title: string;
  readyAt: number;
};

// Renders nothing visible. This canvas is the drawing surface for the board texture, and it
// sits inside <model-viewer> so the texture binding can find the viewer it belongs to.
export function TeachingBoardCanvas({ text, busy, visuals }: BoardCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<BoardFrame>({ text, busy, visuals });
  const loadedVisuals = useRef<LoadedVisual[]>([]);
  const repaint = useRef<() => void>(() => undefined);
  const publishFrame = useRef<() => void>(() => undefined);

  useEffect(() => {
    frame.current = { text, busy, visuals };
  }, [text, busy, visuals]);

  useEffect(() => {
    let disposed = false;
    const objectUrls: string[] = [];
    loadedVisuals.current = [];

    for (const visual of visuals.slice(0, 2)) {
      try {
        const scene = visual.scene as { background?: string; title?: string };
        const svg = renderSceneToSvg({ ...scene, background: scene.background ?? '#f7faff' });
        const boardSvg = svg
          .replace(/<rect width="100%" height="100%" fill="#[0-9A-Fa-f]{6}"\/>/iu, '')
          .replace(/#(?:334155|24384b|526071|4a5565|1e293b|475569)\b/giu, '#dce7f3');
        const objectUrl = URL.createObjectURL(new Blob([boardSvg], { type: 'image/svg+xml' }));
        objectUrls.push(objectUrl);
        const image = new Image();
        image.onload = () => {
          if (disposed) return;
          loadedVisuals.current = [...loadedVisuals.current, { image, title: scene.title ?? visual.purpose, readyAt: performance.now() }];
          repaint.current();
        };
        image.src = objectUrl;
      } catch {
        // Invalid or unsupported visual instructions are omitted safely.
      }
    }

    return () => {
      disposed = true;
      for (const objectUrl of objectUrls) URL.revokeObjectURL(objectUrl);
    };
  }, [visuals]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d', { alpha: false });
    if (!element || !context) return;

    let visibleCharacters = 0;
    let previousText = '';
    let previousTime = performance.now();
    let animationFrame = 0;
    let lastPublish = -Infinity;

    const draw = (now: number) => {
      animationFrame = 0;
      // Re-applied every frame: resetting a canvas (context loss, resize) clears its transform,
      // and the board must never silently fall back to drawing at the wrong scale.
      context.setTransform(TEXTURE_SCALE, 0, 0, TEXTURE_SCALE, 0, 0);

      const current = frame.current;
      if (current.text !== previousText && !current.text.startsWith(previousText)) {
        visibleCharacters = 0;
      }
      const delta = Math.min(80, Math.max(0, now - previousTime));
      previousTime = now;
      previousText = current.text;
      visibleCharacters = Math.min(current.text.length, visibleCharacters + delta * 0.095);

      drawBoard(
        context,
        current.text.slice(0, Math.floor(visibleCharacters)),
        current.busy,
        loadedVisuals.current,
        now,
        BOARD_FONT_SCALE,
      );

      const visualsFading = loadedVisuals.current.some((visual) => now - visual.readyAt < 700);
      const animating = current.busy || visibleCharacters < current.text.length || visualsFading;
      // Uploading a texture is the expensive part, so copy to the board at ~30fps while the
      // writing animates, and always on the final frame so the settled text is exact.
      if (!animating || now - lastPublish >= BOARD_PUBLISH_INTERVAL_MS) {
        publishFrame.current();
        lastPublish = now;
      }
      if (animating) animationFrame = requestAnimationFrame(draw);
    };

    repaint.current = () => {
      if (!animationFrame) animationFrame = requestAnimationFrame(draw);
    };
    repaint.current();

    return () => {
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  useEffect(() => {
    repaint.current();
  }, [text, busy, visuals]);


  // Bind the live canvas to the room's board material. The GLB includes a placeholder
  // emissive texture slot; without it model-viewer exposes a null TextureInfo and the
  // previous implementation threw before the first lesson could appear.
  useEffect(() => {
    const source = canvas.current;
    const viewer = source?.closest('model-viewer') as BoardViewer | null | undefined;
    if (!source || !viewer) {
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let retryFrame = 0;
    let material: BoardMaterial | undefined;
    let baseColorSlot: BoardMaterial['pbrMetallicRoughness']['baseColorTexture'] = null;
    let emissiveSlot: BoardMaterial['emissiveTexture'] = null;
    let texture: BoardTexture | undefined;
    let target: HTMLCanvasElement | undefined;
    let targetContext: CanvasRenderingContext2D | null = null;

    const publish = () => {
      if (!texture || !target || !targetContext) return;
      targetContext.setTransform(1, 0, 0, -1, 0, TEXTURE_HEIGHT);
      targetContext.drawImage(source, 0, 0);
      texture.source.update();
    };

    let attach: () => void = () => undefined;

    const retryOrFail = (reason: string) => {
      if (cancelled) return;
      if (attempts++ < BOARD_ATTACH_RETRIES) {
        retryFrame = requestAnimationFrame(attach);
        return;
      }
      console.warn('[Teacher board] ' + reason + '. The physical board texture could not be attached.');
    };

    attach = () => {
      if (cancelled) return;
      const boardMaterial = viewer.model?.materials.find((item) => item.name === BOARD_MATERIAL);
      const baseSlot = boardMaterial?.pbrMetallicRoughness.baseColorTexture;
      const lightSlot = boardMaterial?.emissiveTexture ?? null;
      if (!boardMaterial || !baseSlot || !viewer.createCanvasTexture) {
        retryOrFail(!boardMaterial
          ? 'Material "' + BOARD_MATERIAL + '" was not found'
          : !baseSlot
            ? 'Material "' + BOARD_MATERIAL + '" has no base-colour texture slot'
            : 'Canvas texture support is unavailable');
        return;
      }

      const boardTexture = viewer.createCanvasTexture();
      const element = boardTexture.source.element;
      if (!element) {
        retryOrFail('The board texture did not expose a canvas source');
        return;
      }

      element.width = TEXTURE_WIDTH;
      element.height = TEXTURE_HEIGHT;
      const elementContext = element.getContext('2d', { alpha: false });
      if (!elementContext) {
        retryOrFail('A 2D context could not be created for the board texture');
        return;
      }

      try {
        // Base-colour mapping is the primary visible path. Emissive mapping is kept
        // as a supplementary path so the board remains legible in dark studio lighting.
        boardMaterial.pbrMetallicRoughness.setBaseColorFactor([1, 1, 1, 1]);
        baseSlot.setTexture(boardTexture);
        boardMaterial.setEmissiveFactor([1, 1, 1]);
        lightSlot?.setTexture(boardTexture);
      } catch (error) {
        console.error('[Teacher board] Texture attachment failed:', error);
        retryOrFail('The board texture could not be attached');
        return;
      }

      material = boardMaterial;
      baseColorSlot = baseSlot;
      emissiveSlot = lightSlot;
      texture = boardTexture;
      target = element;
      targetContext = elementContext;
      publishFrame.current = publish;
      publish();
    };

    if (viewer.loaded) attach();
    else viewer.addEventListener('load', attach, { once: true });

    return () => {
      cancelled = true;
      cancelAnimationFrame(retryFrame);
      viewer.removeEventListener('load', attach);
      publishFrame.current = () => undefined;
      try {
        baseColorSlot?.setTexture(null);
        emissiveSlot?.setTexture(null);
        material?.setEmissiveFactor([0, 0, 0]);
      } catch {
        // The viewer may already be torn down with the page.
      }
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      className={styles.boardSource}
      width={TEXTURE_WIDTH}
      height={TEXTURE_HEIGHT}
      aria-hidden="true"
    />
  );
}

function drawBoard(context: CanvasRenderingContext2D, text: string, busy: boolean, visuals: LoadedVisual[], now: number, fontScale: number): void {
  // Painted edge to edge: this plate becomes the whole lit surface of the classroom board.
  const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, '#162D4B');
  gradient.addColorStop(0.55, '#10233C');
  gradient.addColorStop(1, '#0B192D');
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = 'rgba(141, 181, 244, 0.38)';
  context.lineWidth = 3;
  context.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);
  context.textBaseline = 'top';
  context.lineJoin = 'round';
  context.lineCap = 'round';

  const hasText = text.trim().length > 0;
  const visualArea = visuals.length > 0;
  const left = 120;
  const top = 72;
  const textWidth = visualArea ? 730 : WIDTH - left * 2;

  if (!hasText) {
    drawWelcome(context, busy, now, fontScale);
  } else {
    const cursor = drawLessonText(context, text, left, top, textWidth, HEIGHT - top - 72, fontScale);
    if (busy && Math.floor(now / 460) % 2 === 0) {
      context.fillStyle = '#FF6B50';
      context.shadowColor = '#FF6B50';
      context.shadowBlur = 14;
      context.fillRect(cursor.x, cursor.y, 5 * fontScale, 40 * fontScale);
      context.shadowBlur = 0;
    }
  }

  if (visualArea) drawVisuals(context, visuals, now, fontScale);
}

function drawWelcome(context: CanvasRenderingContext2D, busy: boolean, now: number, fontScale: number): void {
  const compact = fontScale > 1.5;
  const pulse = 0.66 + Math.sin(now / 900) * 0.14;
  const titleSize = (compact ? 42 : 55) * fontScale;
  const subtitleSize = (compact ? 24 : 30) * fontScale;
  const titleY = HEIGHT / 2 - (compact ? 80 : 28);
  const subtitleY = HEIGHT / 2 + (compact ? 35 : 53);

  context.textAlign = 'center';
  context.fillStyle = `rgba(216, 229, 244, ${busy ? 0.68 : pulse})`;
  context.shadowColor = '#8DB5F4';
  context.shadowBlur = compact ? 10 : 18;
  context.font = '600 ' + titleSize + 'px Inter, system-ui, sans-serif';
  context.fillText(
    busy ? 'Teacher IS THINKING' : 'What would you like to understand?',
    WIDTH / 2,
    titleY,
    WIDTH - (compact ? 160 : 180),
  );
  context.shadowBlur = 0;
  context.fillStyle = '#9aafc4';
  context.font = subtitleSize + 'px Inter, system-ui, sans-serif';
  context.fillText(
    busy ? 'Your lesson is on its way' : 'Ask Teacher a question to begin your lesson',
    WIDTH / 2,
    subtitleY,
    WIDTH - 200,
  );
  if (busy && Math.floor(now / 440) % 2 === 0) {
    context.fillStyle = '#FF6B50';
    context.beginPath();
    context.arc(WIDTH / 2, HEIGHT / 2 + 116 * fontScale, 7 * fontScale, 0, Math.PI * 2);
    context.fill();
  }
  context.textAlign = 'left';
}

function drawLessonText(context: CanvasRenderingContext2D, text: string, left: number, top: number, maxWidth: number, maxHeight: number, fontScale: number): { x: number; y: number } {
  let y = top;
  let lastX = left;
  let mathMode = false;
  let codeMode = false;
  let codeLang = '';
  const lines = text.split(/\r?\n/u);
  const bottom = top + maxHeight;

  const ensureSpace = (needed: number): boolean => {
    if (y + needed > bottom) {
      context.shadowBlur = 0;
      context.fillStyle = '#9bb2c8';
      context.font = (28 * fontScale) + 'px Inter, system-ui, sans-serif';
      context.fillText('Continue reading in the lesson panel', left, bottom - 34 * fontScale);
      return false;
    }
    return true;
  };

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i]!;
    const trimmed = rawLine.trim();

    // Fenced code / diagram blocks
    const fence = trimmed.match(/^```(\w*)\s*$/u);
    if (fence) {
      if (codeMode) {
        codeMode = false;
        codeLang = '';
        y += 18 * fontScale;
      } else {
        codeMode = true;
        codeLang = fence[1] ?? '';
        y += 10 * fontScale;
      }
      continue;
    }

    if (trimmed === '$$' || trimmed === '\\[' || trimmed === '\\]') {
      mathMode = !mathMode;
      y += 12 * fontScale;
      continue;
    }

    if (!trimmed) {
      y += (codeMode ? 14 : 18) * fontScale;
      continue;
    }

    // ASCII / box-drawing diagram detection (even outside fences)
    const isDiagramLine = isAsciiDiagramLine(trimmed);
    if (isDiagramLine && !codeMode) {
      // Collect consecutive diagram lines for a clean mono block
      const block: string[] = [];
      let j = i;
      while (j < lines.length) {
        const t = lines[j]!.trim();
        if (!t || !isAsciiDiagramLine(t)) break;
        block.push(lines[j]!);
        j += 1;
      }
      if (block.length >= 2) {
        const result = drawMonoBlock(context, block, left, y, maxWidth, bottom, true, fontScale);
        if (!result.ok) return { x: lastX, y: bottom - 28 };
        y = result.y + 16 * fontScale;
        lastX = left + 20;
        i = j - 1;
        continue;
      }
    }

    if (codeMode) {
      // Collect consecutive code lines until next fence or end
      const block: string[] = [rawLine];
      let j = i + 1;
      while (j < lines.length) {
        const next = lines[j]!;
        if (/^```\w*\s*$/u.test(next.trim())) break;
        block.push(next);
        j += 1;
      }
      const result = drawMonoBlock(context, block, left, y, maxWidth, bottom, codeLang === 'diagram' || codeLang === 'ascii', fontScale);
      if (!result.ok) return { x: lastX, y: bottom - 28 };
      y = result.y + 12 * fontScale;
      lastX = left + 20;
      i = j - 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/u);
    const bullet = trimmed.match(/^(?:[-*+]\s+|\d+[.)]\s+)(.*)$/u);
    const source = heading?.[2] ?? bullet?.[1] ?? trimmed;
    const fontSize = (heading ? (heading[1]!.length === 1 ? 52 : heading[1]!.length === 2 ? 42 : 36) : mathMode ? 40 : 34) * fontScale;
    const indent = bullet ? 40 * fontScale : 0;
    const family = mathMode ? 'Georgia, "Times New Roman", serif' : 'Inter, system-ui, sans-serif';
    const weight = heading ? '650' : '400';

    if (!ensureSpace(fontSize + 8 * fontScale)) return { x: lastX, y: bottom - 28 };

    if (bullet) {
      context.shadowBlur = 0;
      context.fillStyle = '#FF6B50';
      context.beginPath();
      context.arc(left + 10 * fontScale, y + fontSize * 0.52, 5.5 * fontScale, 0, Math.PI * 2);
      context.fill();
    }

    // Draw with inline bold/italic segments
    const segments = parseInlineMarkdown(source);
    const wrappedRows = wrapSegments(context, segments, maxWidth - indent, `${weight} ${fontSize}px ${family}`);
    for (const row of wrappedRows) {
      if (!ensureSpace(fontSize + 4 * fontScale)) return { x: lastX, y: bottom - 28 };
      let x = left + indent;
      for (const seg of row) {
        context.font = `${seg.bold ? '700' : weight} ${seg.italic ? 'italic ' : ''}${fontSize}px ${family}`;
        context.fillStyle = heading ? '#FFAD9B' : mathMode ? '#FFE2BB' : seg.bold ? '#B8D3FF' : '#E4EDF8';
        context.shadowColor = heading ? '#FF6B50' : '#8DB5F4';
        context.shadowBlur = heading ? 9 : seg.bold ? 5 : 3;
        context.fillText(seg.text, x, y);
        x += context.measureText(seg.text).width;
      }
      lastX = x + 6;
      y += fontSize * (heading ? 1.2 : 1.38);
    }
    context.shadowBlur = 0;
    y += (heading ? 18 : 10) * fontScale;
  }

  context.shadowBlur = 0;
  return { x: Math.min(lastX, left + maxWidth - 6), y: Math.min(y, bottom - 28) };
}

type TextSegment = { text: string; bold?: boolean; italic?: boolean };

function parseInlineMarkdown(source: string): TextSegment[] {
  const cleaned = source
    .replace(/\\times\b/gu, '×')
    .replace(/\\cdot\b/gu, '·')
    .replace(/\\pi\b/gu, 'π')
    .replace(/\\sqrt\b/gu, '√')
    .replace(/\\rightarrow\b/gu, '→')
    .replace(/\\leq\b/gu, '≤')
    .replace(/\\geq\b/gu, '≥')
    .replace(/\\approx\b/gu, '≈')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/gu, '$1⁄$2')
    .replace(/\^([0-9]+)/gu, (match) => [...match.slice(1)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)] ?? d).join(''))
    .replace(/\\[a-zA-Z]+/gu, '');

  const segments: TextSegment[] = [];
  const re = /(\*\*|__|\*|_)(.+?)\1/gu;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cleaned)) !== null) {
    if (m.index > last) segments.push({ text: cleaned.slice(last, m.index) });
    const marker = m[1]!;
    segments.push({
      text: m[2]!,
      bold: marker === '**' || marker === '__',
      italic: marker === '*' || marker === '_',
    });
    last = m.index + m[0].length;
  }
  if (last < cleaned.length) segments.push({ text: cleaned.slice(last) });
  if (segments.length === 0) segments.push({ text: cleaned });
  // Strip leftover single markers
  return segments.map((s) => ({ ...s, text: s.text.replace(/[*_`]/gu, '') })).filter((s) => s.text.length > 0);
}

function wrapSegments(
  context: CanvasRenderingContext2D,
  segments: TextSegment[],
  maxWidth: number,
  baseFont: string,
): TextSegment[][] {
  const rows: TextSegment[][] = [];
  let current: TextSegment[] = [];
  let width = 0;

  const measure = (seg: TextSegment, text: string) => {
    context.font = `${seg.bold ? '700' : '400'} ${seg.italic ? 'italic ' : ''}${baseFont.replace(/^\d+\s/, '')}`;
    // baseFont already includes size+family; rebuild carefully
    const sizeMatch = baseFont.match(/(\d+(?:\.\d+)?)px/);
    const size = sizeMatch ? sizeMatch[1] : '34';
    const family = baseFont.includes('Georgia') ? 'Georgia, "Times New Roman", serif' : 'Inter, system-ui, sans-serif';
    context.font = `${seg.bold ? '700' : baseFont.startsWith('650') || baseFont.startsWith('700') ? '650' : '400'} ${seg.italic ? 'italic ' : ''}${size}px ${family}`;
    return context.measureText(text).width;
  };

  for (const seg of segments) {
    const words = seg.text.split(/(\s+)/u);
    for (const word of words) {
      if (!word) continue;
      const w = measure(seg, word);
      if (width + w > maxWidth && current.length > 0 && !/^\s+$/u.test(word)) {
        rows.push(current);
        current = [];
        width = 0;
      }
      current.push({ text: word, bold: seg.bold, italic: seg.italic });
      width += w;
    }
  }
  if (current.length) rows.push(current);
  return rows.length ? rows : [[{ text: '' }]];
}

function isAsciiDiagramLine(line: string): boolean {
  // Lines that look like boxes, trees, arrows, or dense mono diagrams
  const symbols = [...line].filter((char) => '|+-*=<>/\\_#@█░▒▓┌┐└┘├┤┬┴┼─│▲▼►◄()[]{}'.includes(char)).length;
  const letters = (line.match(/[A-Za-z0-9]/gu) || []).length;
  if (symbols >= 3 && symbols >= letters * 0.35) return true;
  if (/^[\s|+-]{4,}$/u.test(line)) return true;
  if (/\|.*\|/u.test(line) && line.includes('-')) return true;
  return false;
}

function drawMonoBlock(
  context: CanvasRenderingContext2D,
  lines: string[],
  left: number,
  startY: number,
  maxWidth: number,
  bottom: number,
  isDiagram: boolean,
  fontScale: number,
): { ok: boolean; y: number } {
  const fontSize = (isDiagram ? 22 : 26) * fontScale;
  const lineHeight = fontSize * 1.35;
  const padX = 18 * fontScale;
  const padY = 14 * fontScale;
  const blockHeight = padY * 2 + lines.length * lineHeight;
  if (startY + blockHeight > bottom) {
    context.fillStyle = '#9bb2c8';
    context.font = (28 * fontScale) + 'px Inter, system-ui, sans-serif';
    context.fillText('Continue reading in the lesson panel', left, bottom - 34 * fontScale);
    return { ok: false, y: bottom - 28 };
  }

  // Soft card background so diagrams / code read cleanly on the board
  context.shadowBlur = 0;
  context.fillStyle = isDiagram ? 'rgba(30, 48, 72, 0.72)' : 'rgba(22, 36, 56, 0.78)';
  roundRect(context, left - 4, startY - 6, maxWidth + 8, blockHeight + 4, 12);
  context.fill();
  context.strokeStyle = isDiagram ? 'rgba(141, 181, 244, 0.52)' : 'rgba(255, 107, 80, 0.34)';
  context.lineWidth = 1.5 * fontScale;
  context.stroke();

  context.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Consolas, monospace`;
  context.fillStyle = isDiagram ? '#C8DEFF' : '#DCE7F3';
  context.shadowColor = '#8DB5F4';
  context.shadowBlur = 2;

  let y = startY + padY;
  for (const line of lines) {
    // Preserve leading spaces for alignment in diagrams
    const display = line.replace(/\t/gu, '  ');
    context.fillText(display, left + padX, y, maxWidth - padX * 2);
    y += lineHeight;
  }
  context.shadowBlur = 0;
  return { ok: true, y: startY + blockHeight };
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + w, y, x + w, y + h, radius);
  context.arcTo(x + w, y + h, x, y + h, radius);
  context.arcTo(x, y + h, x, y, radius);
  context.arcTo(x, y, x + w, y, radius);
  context.closePath();
}

function drawVisuals(context: CanvasRenderingContext2D, visuals: LoadedVisual[], now: number, fontScale: number): void {
  const x = 940;
  const y = 108;
  const width = 592;
  const height = 660;
  const gap = 28;
  const itemHeight = (height - gap * (visuals.length - 1)) / visuals.length;

  visuals.forEach((visual, index) => {
    const itemY = y + index * (itemHeight + gap);
    const reveal = Math.min(1, Math.max(0, (now - visual.readyAt) / 700));
    context.globalAlpha = reveal;
    context.fillStyle = '#8DB5F4';
    context.shadowColor = '#8DB5F4';
    context.shadowBlur = 8;
    context.font = '600 ' + (25 * fontScale) + 'px Inter, system-ui, sans-serif';
    context.fillText(visual.title.slice(0, 54), x, itemY - 18, width);
    context.shadowBlur = 0;
    const scale = Math.min(width / visual.image.width, itemHeight / visual.image.height);
    const imageWidth = visual.image.width * scale;
    const imageHeight = visual.image.height * scale;
    context.drawImage(visual.image, x + (width - imageWidth) / 2, itemY + (itemHeight - imageHeight) / 2, imageWidth, imageHeight);
    context.globalAlpha = 1;
  });
}
