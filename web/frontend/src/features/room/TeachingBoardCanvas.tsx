'use client';

import { renderSceneToSvg } from '@nerdlyy/renderer';
import type { LessonVisual } from '@nerdlyy/brain';
import { useEffect, useRef } from 'react';
import styles from './ImmersiveRoom.module.css';
import type { ClassroomPerformanceProfile } from './classroomPerformance';
import type { ClassroomBoardTheme } from './classroomPreferences';
import { getMathRaster, latexToPlainText } from './mathRenderer';
import { findMathOnlyFenceLineIndexes } from './boardMathFence';
import { resolveBoardVisualAsset } from './boardVisualAssets';
import { getRevealedBoardPageIndex } from './boardPagination';

// All lesson layout is authored in a stable 1600x900 space (the board is 16:9).
// The uploaded texture scales with the active graphics tier so integrated GPUs do
// not upload a 2048x1152 canvas at full rate while the 3D scene is also rendering.
const WIDTH = 1600;
const HEIGHT = 900;
const MAX_TEXTURE_SCALE = 1.28;
const MAX_TEXTURE_WIDTH = Math.round(WIDTH * MAX_TEXTURE_SCALE);
const MAX_TEXTURE_HEIGHT = Math.round(HEIGHT * MAX_TEXTURE_SCALE);
const BOARD_TEXTURE_SCALES: Record<ClassroomPerformanceProfile['tier'], number> = {
  cinematic: 1.28,
  high: 1.12,
  balanced: 0.96,
  efficient: 0.78,
  minimal: 0.66,
};

// The lesson is part of the board, so its size is fixed relative to the board; the camera
// scales and tilts both together.
const BOARD_FONT_SCALE = 1;

// The lesson is painted straight onto the enlarged classroom board: the room GLB's flat
// 8.208 m x 4.617 m (16:9) screen mesh, which has a material of its own. As a texture on that mesh it is mapped
// by the GPU with the board's own perspective projection, so it lines up with the board's edges
// and foreshortens exactly as the board does when the POV or zoom changes.
const BOARD_MATERIAL = 'MAT_BOARD_SCREEN';

const BOARD_THEME_PALETTES: Record<ClassroomBoardTheme, { top: string; middle: string; bottom: string; visualBackground: string; border: string }> = {
  midnight: { top: '#17263A', middle: '#101D2E', bottom: '#0B1422', visualBackground: '#101D2E', border: 'rgba(141, 181, 244, 0.28)' },
  black: { top: '#0B0E14', middle: '#05080E', bottom: '#020408', visualBackground: '#05080E', border: 'rgba(141, 181, 244, 0.22)' },
  slate: { top: '#263445', middle: '#1D2B3C', bottom: '#142132', visualBackground: '#1D2B3C', border: 'rgba(174, 199, 230, 0.28)' },
};
const BOARD_ATTACH_RETRIES = 180;
type BoardTexture = { source: { element?: HTMLCanvasElement; update: () => void } };

type BoardMaterial = {
  name: string;
  isLoaded?: boolean;
  ensureLoaded?: () => Promise<void>;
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
  pageIndex: number;
  onPageCountChange?: (pageCount: number, revealedPageIndex: number) => void;
  performanceProfile: ClassroomPerformanceProfile;
  boardTheme: ClassroomBoardTheme;
};

type BoardFrame = BoardCanvasProps;

type BoardPage = {
  start: number;
  end: number;
  prefix: string;
  suffix: string;
};

type LoadedVisual = {
  image: HTMLImageElement;
  title: string;
  readyAt: number;
};

// Renders nothing visible. This canvas is the drawing surface for the board texture, and it
// sits inside <model-viewer> so the texture binding can find the viewer it belongs to.
export function TeachingBoardCanvas({ text, busy, visuals, pageIndex, onPageCountChange, performanceProfile, boardTheme = 'midnight' }: BoardCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<BoardFrame>({ text, busy, visuals, pageIndex, onPageCountChange, performanceProfile, boardTheme });
  const loadedVisuals = useRef<LoadedVisual[]>([]);
  const pages = useRef<BoardPage[]>([{ start: 0, end: 0, prefix: '', suffix: '' }]);
  const repaint = useRef<() => void>(() => undefined);
  const publishFrame = useRef<() => void>(() => undefined);

  useEffect(() => {
    frame.current = { text, busy, visuals, pageIndex, onPageCountChange, performanceProfile, boardTheme };
  }, [text, busy, visuals, pageIndex, onPageCountChange, performanceProfile, boardTheme]);

  useEffect(() => {
    let disposed = false;
    const objectUrls: string[] = [];
    loadedVisuals.current = [];

    for (const visual of visuals.slice(0, 2)) {
      try {
        const scene = visual.scene as { background?: string; title?: string };
        const boardSvg = renderSceneToSvg({ ...scene, background: (BOARD_THEME_PALETTES[boardTheme] ?? BOARD_THEME_PALETTES.midnight).visualBackground }, { theme: 'dark', resolveImageAsset: resolveBoardVisualAsset });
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
  }, [visuals, boardTheme]);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d', { alpha: false });
    if (!element || !context) return;

    const measureCanvas = document.createElement('canvas');
    measureCanvas.width = 1;
    measureCanvas.height = 1;
    const measureContext = measureCanvas.getContext('2d');
    if (!measureContext) return;

    let visibleGraphemes = 0;
    let visibleUtf16Length = 0;
    let previousText = '';
    let previousLayoutText = '';
    let previousVisualCount = -1;
    let graphemes: string[] = [];
    let revealProgress = 0;
    let punctuationPause = 0;
    let previousTime = performance.now();
    let animationFrame = 0;
    let lastPublish = -Infinity;
    let lastReportedPageCount = 0;
    let lastReportedRevealPageIndex = -1;
    let lastLayoutAt = -Infinity;
    const prefersReducedMotionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = prefersReducedMotionQuery?.matches ?? false;
    const handleReducedMotionChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
      if (prefersReducedMotion) {
        visibleGraphemes = graphemes.length;
        visibleUtf16Length = frame.current.text.length;
        revealProgress = 0;
        punctuationPause = 0;
      }
      repaint.current();
    };
    prefersReducedMotionQuery?.addEventListener?.('change', handleReducedMotionChange);
    const handleMathReady = () => {
      lineLayoutCache.clear();
      lastLayoutAt = -Infinity;
      repaint.current();
    };

    const draw = (now: number) => {
      animationFrame = 0;
      const current = frame.current;
      const hasRecentVisuals = loadedVisuals.current.some((visual) => now - visual.readyAt < 700);
      const publishInterval = current.performanceProfile.boardPublishIntervalMs;
      const layoutInterval = current.performanceProfile.boardLayoutIntervalMs;
      // This value describes the previous frame only. The text buffer may change
      // below, so the final animation decision must be made after that update.
      const wasRevealing = visibleGraphemes < graphemes.length;
      const busyCursorOnly = current.busy && !wasRevealing && !hasRecentVisuals;
      const activePublishInterval = busyCursorOnly
        ? Math.max(180, publishInterval)
        : publishInterval;
      const revealIsActive = wasRevealing || hasRecentVisuals || current.busy;

      // Publish at the active graphics tier's cadence. Avoid repainting or laying out
      // the same board between texture uploads: those discarded intermediate frames are
      // invisible to the learner and waste main-thread time during streamed explanations.
      if (revealIsActive && now - lastPublish < activePublishInterval) {
        animationFrame = requestAnimationFrame(draw);
        return;
      }

      const boardFrameStartedAt = performance.now();

      const textureScale = BOARD_TEXTURE_SCALES[current.performanceProfile.tier];
      const textureWidth = Math.round(WIDTH * textureScale);
      const textureHeight = Math.round(HEIGHT * textureScale);
      if (element.width !== textureWidth || element.height !== textureHeight) {
        // Resizing resets the bitmap/context transform; set the selected tier's
        // dimensions first, then restore the stable 1600x900 drawing coordinate space.
        element.width = textureWidth;
        element.height = textureHeight;
      }
      context.setTransform(textureScale, 0, 0, textureScale, 0, 0);

      if (current.text !== previousText) {
        const isAppendedStreamChunk = current.text.startsWith(previousText);
        if (isAppendedStreamChunk) {
          // Only the trailing grapheme can be extended by newly streamed code points
          // (combining marks, variation selectors, regional indicators, or ZWJ emoji).
          // Keep the stable prefix and re-segment that tail plus the new chunk.
          const oldGraphemes = graphemes;
          const oldVisibleCount = visibleGraphemes;
          const resegmentFrom = Math.max(0, oldGraphemes.length - 1);
          const stablePrefix = oldGraphemes.slice(0, resegmentFrom);
          const appendedText = current.text.slice(previousText.length);
          const trailingText = oldGraphemes.slice(resegmentFrom).join('') + appendedText;
          graphemes = [...stablePrefix, ...splitGraphemes(trailingText)];

          // Preserve the visible prefix and reconcile only its final grapheme.
          // This avoids an O(total answer length) offset rebuild for every token delta.
          const previousVisibleLast = oldGraphemes[oldVisibleCount - 1] ?? '';
          const stableVisibleCount = Math.max(0, oldVisibleCount - 1);
          visibleGraphemes = Math.min(oldVisibleCount, graphemes.length);
          visibleUtf16Length = Math.max(0, visibleUtf16Length - previousVisibleLast.length);
          for (let index = stableVisibleCount; index < visibleGraphemes; index += 1) {
            visibleUtf16Length += graphemes[index]?.length ?? 0;
          }
        } else {
          // A replacement answer starts a fresh reveal and resets pagination progress.
          graphemes = splitGraphemes(current.text);
          visibleGraphemes = 0;
          visibleUtf16Length = 0;
          revealProgress = 0;
          punctuationPause = 0;
        }
        previousText = current.text;
      }

      const layoutChanged = current.text !== previousLayoutText
        || loadedVisuals.current.length !== previousVisualCount;
      const shouldReflow = layoutChanged && (
        now - lastLayoutAt >= layoutInterval
        || !current.busy
        || loadedVisuals.current.length !== previousVisualCount
        || current.text.endsWith('\n')
      );
      if (shouldReflow) {
        // Pagination measures against the same typography and available width used to draw the
        // live board. Text is never scaled down to force a long explanation onto one surface.
        pages.current = paginateBoardText(
          measureContext,
          current.text,
          loadedVisuals.current.length > 0 ? 780 : WIDTH - 200,
          // Must match drawLessonText's real geometry (top 64, bottom margin 64):
          // the old HEIGHT-112 probe packed one line more than the drawing area
          // holds, and the last line clipped off the board.
          HEIGHT - 128,
          handleMathReady,
        );
        previousLayoutText = current.text;
        previousVisualCount = loadedVisuals.current.length;
        lastLayoutAt = now;
      }

      const delta = Math.min(64, Math.max(0, now - previousTime));
      previousTime = now;
      if (prefersReducedMotion || current.performanceProfile.prefersReducedMotion) {
        visibleGraphemes = graphemes.length;
        visibleUtf16Length = current.text.length;
      } else if (visibleGraphemes < graphemes.length) {
        punctuationPause = Math.max(0, punctuationPause - delta);
        if (punctuationPause === 0) {
          // A calm handwriting-like pace. Brief pauses after punctuation let each idea land
          // without making streamed answers feel sluggish.
          revealProgress += (delta / 1000) * current.performanceProfile.boardRevealGraphemesPerSecond;
          // Keep each published texture update visually incremental. Even if a
          // frame is delayed or the AI response arrives all at once, never dump a
          // large burst of queued glyphs onto the board in one repaint.
          let advancedThisFrame = 0;
          while (
            revealProgress >= 1
            && visibleGraphemes < graphemes.length
            && advancedThisFrame < 2
          ) {
            const glyph = graphemes[visibleGraphemes] ?? '';
            visibleGraphemes += 1;
            visibleUtf16Length += glyph.length;
            revealProgress -= 1;
            advancedThisFrame += 1;
            if (/[.!?]/u.test(glyph)) punctuationPause += 150;
            else if (/[,;:]/u.test(glyph)) punctuationPause += 70;
            if (punctuationPause > 0) break;
          }
        }
      }

      // Recalculate after synchronizing the text buffer. Otherwise a completed
      // response that arrives while the previous buffer is empty can draw one frame
      // and then stop, leaving the rest of the answer permanently unrevealed.
      const isRevealing = visibleGraphemes < graphemes.length;
      const revealedPageIndex = getRevealedBoardPageIndex(pages.current, visibleUtf16Length);

      // Publish pagination only after advancing the reveal cursor. Reporting the
      // final page count before its text is visible used to jump the pager straight
      // to an empty page, which rendered the welcome state over an active lesson.
      if (pages.current.length !== lastReportedPageCount
        || revealedPageIndex !== lastReportedRevealPageIndex) {
        lastReportedPageCount = pages.current.length;
        lastReportedRevealPageIndex = revealedPageIndex;
        current.onPageCountChange?.(lastReportedPageCount, revealedPageIndex);
      }

      const pageIndex = Math.min(Math.max(0, current.pageIndex), pages.current.length - 1);
      const page = pages.current[pageIndex] ?? pages.current[0]!;
      const pageEnd = Math.max(page.start, Math.min(page.end, visibleUtf16Length));
      const pageText = page.prefix + (visibleUtf16Length > page.start
        ? current.text.slice(page.start, pageEnd)
        : '') + page.suffix;
      const isLatestPage = pageIndex === pages.current.length - 1;

      drawBoard(
        context,
        pageText,
        isLatestPage && (current.busy || isRevealing),
        loadedVisuals.current,
        now,
        BOARD_FONT_SCALE,
        pageIndex + 1,
        pages.current.length,
        current.boardTheme,
        handleMathReady,
      );

      const visualsFading = loadedVisuals.current.some((visual) => now - visual.readyAt < 700);
      const animating = current.busy || isRevealing || visualsFading;
      // Uploading a texture is the expensive part, so respect the active profile's
      // refresh cadence while writing and always publish the final settled frame.
      if (!animating || now - lastPublish >= activePublishInterval) {
        publishFrame.current();
        lastPublish = now;
      }

      // Attribute canvas/layout/texture work to the board instead of incorrectly
      // lowering 3D quality when the main-thread board renderer is the bottleneck.
      const room = element.closest('[data-nerdlyy-room]') as HTMLElement | null;
      if (room) {
        room.dataset.boardFrameMs = (performance.now() - boardFrameStartedAt).toFixed(2);
        room.dataset.boardFrameAt = now.toFixed(2);
      }

      if (animating) animationFrame = requestAnimationFrame(draw);
    };

    repaint.current = () => {
      if (!animationFrame) animationFrame = requestAnimationFrame(draw);
    };
    repaint.current();

    let disposed = false;
    void document.fonts?.ready.then(() => {
      if (disposed) return;
      lineLayoutCache.clear();
      monoLayoutCache.clear();
      repaint.current();
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      prefersReducedMotionQuery?.removeEventListener?.('change', handleReducedMotionChange);
    };
  }, []);

  useEffect(() => {
    repaint.current();
  }, [text, busy, visuals, pageIndex, onPageCountChange, performanceProfile, boardTheme]);


  // Bind the live canvas to the room's board material. The GLB has a base-colour
  // texture slot but no emissive texture; the emissive slot is therefore optional.
  useEffect(() => {
    const source = canvas.current;
    const viewer = source?.closest('model-viewer') as BoardViewer | null | undefined;
    if (!source || !viewer) {
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let retryFrame = 0;
    let attaching = false;
    let pendingAttach = false;
    let material: BoardMaterial | undefined;
    let baseColorSlot: BoardMaterial['pbrMetallicRoughness']['baseColorTexture'] = null;
    let emissiveSlot: BoardMaterial['emissiveTexture'] = null;
    let texture: BoardTexture | undefined;
    let pendingTexture: BoardTexture | undefined;
    let target: HTMLCanvasElement | undefined;
    let targetContext: CanvasRenderingContext2D | null = null;

    const publish = () => {
      if (!texture || !target || !targetContext) return;
      if (target.width !== source.width || target.height !== source.height) {
        target.width = source.width;
        target.height = source.height;
        targetContext = target.getContext('2d', { alpha: false });
        if (!targetContext) return;
      }
      // The baked board mesh has horizontally reversed U coordinates. Mirror
      // the destination canvas once so words read left-to-right on the screen;
      // do not invert the vertical axis, which turns glyphs upside down.
      targetContext.setTransform(-1, 0, 0, 1, source.width, 0);
      targetContext.drawImage(source, 0, 0);
      texture.source.update();
    };

    let attach: () => void = () => undefined;

    const scheduleAttach = () => {
      if (cancelled) return;
      if (attaching) {
        pendingAttach = true;
        return;
      }
      retryFrame = requestAnimationFrame(attach);
    };

    const retryOrFail = (reason: string) => {
      if (cancelled) return;
      if (attempts++ < BOARD_ATTACH_RETRIES) {
        scheduleAttach();
        return;
      }
      console.warn('[Teacher board] ' + reason + '. The physical board texture could not be attached.');
    };

    attach = async () => {
      if (cancelled) return;
      if (attaching) {
        pendingAttach = true;
        return;
      }
      const boardMaterial = viewer.model?.materials.find((item) =>
        item.name === BOARD_MATERIAL
        || item.name.startsWith(`${BOARD_MATERIAL}__BAKED_`)
        || item.name.includes('BOARD_SCREEN_SURFACE'),
      );
      if (!boardMaterial || !viewer.createCanvasTexture) {
        retryOrFail(!boardMaterial
          ? 'Material "' + BOARD_MATERIAL + '" was not found'
          : 'Canvas texture support is unavailable');
        return;
      }

      // model-viewer can expose scene-graph material facades before their backing
      // Three.js material has finished lazy loading. Accessing texture slots too
      // early throws or leaves the board unattached, so resolve the material first.
      attaching = true;
      try {
        await boardMaterial.ensureLoaded?.();
      } catch (error) {
        attaching = false;
        console.warn('[Teacher board] Material load failed; retrying attachment.', error);
        retryOrFail('Material "' + BOARD_MATERIAL + '" could not be loaded');
        if (pendingAttach) { pendingAttach = false; scheduleAttach(); }
        return;
      }
      attaching = false;
      if (cancelled) return;
      if (pendingAttach) { pendingAttach = false; scheduleAttach(); return; }

      const baseSlot = boardMaterial.pbrMetallicRoughness.baseColorTexture;
      const lightSlot = boardMaterial.emissiveTexture ?? null;
      if (!baseSlot) {
        retryOrFail('Material "' + BOARD_MATERIAL + '" has no base-colour texture slot');
        return;
      }

      // Reuse the same pending CanvasTexture across attachment retries. Creating a
      // new Three.js texture on every RAF retry needlessly allocates wrappers and
      // can retain GPU resources on browsers that defer texture disposal.
      const boardTexture = pendingTexture ?? viewer.createCanvasTexture();
      pendingTexture = boardTexture;
      const element = boardTexture.source.element;
      if (!element) {
        retryOrFail('The board texture did not expose a canvas source');
        return;
      }

      element.width = source.width;
      element.height = source.height;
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
      viewer.dataset.boardTexture = 'attached';
      viewer.dataset.boardTextureMaterial = boardMaterial.name;
      attempts = 0;
      publish();
      if (pendingAttach) { pendingAttach = false; scheduleAttach(); }
    };

    // The classroom GLB loads first and the larger Teacher GLB loads second.
    // model-viewer can rebuild its correlated scene graph at each load, which
    // invalidates a material facade attached during the first stage. Rebind the
    // same canvas texture after every load so the physical screen stays dark and
    // keeps its live lesson texture once Teacher is mounted too.
    const handleViewerLoad = () => scheduleAttach();
    viewer.addEventListener('load', handleViewerLoad);
    if (viewer.loaded) scheduleAttach();

    return () => {
      cancelled = true;
      cancelAnimationFrame(retryFrame);
      viewer.removeEventListener('load', handleViewerLoad);
      publishFrame.current = () => undefined;
      delete viewer.dataset.boardTexture;
      delete viewer.dataset.boardTextureMaterial;
      try {
        baseColorSlot?.setTexture(null);
        emissiveSlot?.setTexture(null);
        material?.setEmissiveFactor([0, 0, 0]);
      } catch {
        // The viewer may already be torn down with the page.
      }
      // Free the GPU texture on teardown: the 2048×1152 canvas texture used to
      // stay referenced forever after leaving the classroom (one leak per mount).
      try {
        (pendingTexture as { dispose?: () => void } | undefined)?.dispose?.();
        (texture as { dispose?: () => void } | undefined)?.dispose?.();
      } catch {
        // The texture may already be disposed with the viewer.
      }
      pendingTexture = undefined;
      texture = undefined;
    };
  }, []);

  return (
    <canvas
      ref={canvas}
      className={styles.boardSource}
      width={MAX_TEXTURE_WIDTH}
      height={MAX_TEXTURE_HEIGHT}
      aria-hidden="true"
    />
  );
}

const graphemeSegmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null;

function splitGraphemes(text: string): string[] {
  if (graphemeSegmenter) {
    return Array.from(graphemeSegmenter.segment(text), (part) => part.segment);
  }
  // Array.from at least keeps UTF-16 surrogate pairs together on older browsers.
  return Array.from(text);
}

function paginateBoardText(
  context: CanvasRenderingContext2D,
  source: string,
  maxWidth: number,
  maxHeight: number,
  onMathReady: () => void = () => undefined,
  fontScale = 1,
): BoardPage[] {
  if (!source.trim()) return [{ start: 0, end: 0, prefix: '', suffix: '' }];

  const lines = source.split('\n');
  const mathOnlyFenceLines = findMathOnlyFenceLineIndexes(lines);
  const offsets: number[] = [];
  let offset = 0;
  for (const line of lines) {
    offsets.push(offset);
    offset += line.length + 1;
  }

  const pages: BoardPage[] = [];
  let current: BoardPage | null = null;
  const fits = (page: BoardPage): boolean => {
    const candidate = page.prefix + source.slice(page.start, page.end) + page.suffix;
    // Probe with the REAL drawing geometry (left 100, top 64): the old probe
    // used 120/72, letting pagination place a line 24px below the actual
    // content bottom, where drawLessonText clipped it off the board.
    return drawLessonText(context, candidate, 100, 64, maxWidth, maxHeight, fontScale, true, onMathReady).fits;
  };
  const flush = (): void => {
    if (current) pages.push(current);
    current = null;
  };
  const appendNormalRange = (start: number, end: number): void => {
    if (end <= start) return;
    const candidate: BoardPage = current
      ? { ...current, end }
      : { start, end, prefix: '', suffix: '' };
    if (fits(candidate)) {
      current = candidate;
      return;
    }
    flush();
    const standalone = { start, end, prefix: '', suffix: '' };
    if (fits(standalone)) {
      current = standalone;
      return;
    }

    // A single exceptionally long paragraph is word-wrapped into independent page units.
    // Source offsets are retained so the writing animation still reveals the original text.
    const lineText = source.slice(start, end);
    const tokens = [...lineText.matchAll(/\S+\s*/gu)];
    const maxChars = Math.max(30, Math.floor(maxWidth / (17 * fontScale)));
    let chunkStart = start;
    let chunkEnd = start;
    let chunkLength = 0;
    for (const token of tokens) {
      const tokenStart = start + (token.index ?? 0);
      const tokenEnd = tokenStart + token[0].length;

      // A single URL, hash, generated identifier, or CJK run can itself exceed a
      // page-width chunk. Split oversized tokens at grapheme boundaries instead
      // of letting one unbreakable token become a page taller than the board.
      if (token[0].length > maxChars) {
        if (chunkEnd > chunkStart) appendWrappedChunk(chunkStart, chunkEnd);
        let partStart = tokenStart;
        let partLength = 0;
        let sourceOffset = 0;
        for (const glyph of splitGraphemes(token[0])) {
          if (partLength >= maxChars) {
            appendWrappedChunk(partStart, tokenStart + sourceOffset);
            partStart = tokenStart + sourceOffset;
            partLength = 0;
          }
          sourceOffset += glyph.length;
          partLength += 1;
        }
        if (partStart < tokenEnd) appendWrappedChunk(partStart, tokenEnd);
        chunkStart = tokenEnd;
        chunkEnd = tokenEnd;
        chunkLength = 0;
        continue;
      }

      if (chunkLength > 0 && chunkLength + token[0].length > maxChars) {
        appendWrappedChunk(chunkStart, chunkEnd);
        chunkStart = tokenStart;
        chunkLength = 0;
      }
      chunkEnd = tokenEnd;
      chunkLength += token[0].length;
    }
    if (chunkEnd > chunkStart) appendWrappedChunk(chunkStart, chunkEnd);
    if (!tokens.length) appendWrappedChunk(start, end);
  };
  const appendWrappedChunk = (start: number, end: number): void => {
    const chunk: BoardPage = { start, end, prefix: '', suffix: '' };
    if (current) {
      const candidate = { ...current, end };
      if (fits(candidate)) {
        current = candidate;
        return;
      }
      flush();
    }
    current = chunk;
  };

  let lineIndex = 0;
  while (lineIndex < lines.length) {
    const trimmed = lines[lineIndex]!.trim();
    if (mathOnlyFenceLines.has(lineIndex)) continue;
    if (!trimmed) {
      lineIndex += 1;
      continue;
    }

    const mathOpener = trimmed === '$$' ? '$$' : trimmed === '\\[' ? '\\[' : null;
    if (mathOpener) {
      const mathCloser = mathOpener === '$$' ? '$$' : '\\]';
      let closingIndex = lineIndex + 1;
      while (closingIndex < lines.length && lines[closingIndex]!.trim() !== mathCloser) {
        closingIndex += 1;
      }
      const hasClosing = closingIndex < lines.length;
      const blockEndLine = hasClosing ? closingIndex : lines.length - 1;
      const fullStart = offsets[lineIndex]!;
      const fullEnd = offsets[blockEndLine]! + lines[blockEndLine]!.length;
      const fullBlock: BoardPage = { start: fullStart, end: fullEnd, prefix: '', suffix: '' };
      const candidate: BoardPage = current ? { ...current, end: fullEnd } : fullBlock;
      if (fits(candidate)) {
        current = candidate;
        lineIndex = hasClosing ? closingIndex + 1 : lines.length;
        continue;
      }
      flush();
      if (fits(fullBlock)) {
        current = fullBlock;
        lineIndex = hasClosing ? closingIndex + 1 : lines.length;
        continue;
      }

      // Display math travels as a complete block. If it is tall, each page receives
      // its own opening/closing markers so the renderer never stays in math mode.
      const prefix = lines[lineIndex]! + '\n';
      const suffix = '\n' + mathCloser;
      let mathPage: BoardPage | null = null;
      for (let bodyLine = lineIndex + 1; bodyLine < blockEndLine; bodyLine += 1) {
        const start = offsets[bodyLine]!;
        const end = start + lines[bodyLine]!.length;
        const next: BoardPage = mathPage
          ? { ...mathPage, end }
          : { start, end, prefix, suffix };
        if (fits(next)) {
          mathPage = next;
        } else {
          if (mathPage) pages.push(mathPage);
          mathPage = { start, end, prefix, suffix };
        }
      }
      if (mathPage) pages.push(mathPage);
      else pages.push({ start: fullStart, end: fullEnd, prefix: '', suffix: '' });
      lineIndex = hasClosing ? closingIndex + 1 : lines.length;
      continue;
    }

    const fence = trimmed.match(/^```([\w-]*)\s*$/u);
    if (fence) {
      let closingIndex = lineIndex + 1;
      while (closingIndex < lines.length && !/^```\s*$/u.test(lines[closingIndex]!.trim())) {
        closingIndex += 1;
      }
      const blockEndLine = closingIndex < lines.length ? closingIndex : lines.length - 1;
      const fullStart = offsets[lineIndex]!;
      const fullEnd = offsets[blockEndLine]! + lines[blockEndLine]!.length;
      const fullBlock: BoardPage = { start: fullStart, end: fullEnd, prefix: '', suffix: '' };
      const candidate: BoardPage = current
        ? { ...current, end: fullEnd }
        : fullBlock;
      if (fits(candidate)) {
        current = candidate;
        lineIndex = closingIndex < lines.length ? closingIndex + 1 : lines.length;
        continue;
      }
      flush();
      if (fits(fullBlock)) {
        current = fullBlock;
        lineIndex = closingIndex < lines.length ? closingIndex + 1 : lines.length;
        continue;
      }

      // A long code fence becomes several complete code pages. Each page gets its own
      // fence wrapper, so syntax and indentation remain intact across a page turn.
      const bodyStartLine = lineIndex + 1;
      const bodyEndLine = closingIndex;
      const prefix = lines[lineIndex]! + '\n';
      const suffix = '\n```';
      const appendOversizedCodeLine = (start: number, end: number): void => {
        const glyphs = splitGraphemes(source.slice(start, end));
        const glyphOffsets = [0];
        for (const glyph of glyphs) {
          glyphOffsets.push(glyphOffsets[glyphOffsets.length - 1]! + glyph.length);
        }

        // Estimate a safe chunk from the code font's character width and available
        // board rows. The real canvas fit test below is authoritative and can shrink
        // the chunk further for unusual fonts, narrow visual layouts, or wide glyphs.
        const charsPerRow = Math.max(24, Math.floor((maxWidth - 36) / (26 * 0.62)));
        const rowsPerPage = Math.max(2, Math.floor((maxHeight - 28) / (26 * 1.35)));
        const estimatedChunkSize = Math.max(48, Math.floor(charsPerRow * rowsPerPage * 0.82));
        let glyphStart = 0;

        while (glyphStart < glyphs.length) {
          let glyphCount = Math.min(estimatedChunkSize, glyphs.length - glyphStart);
          let chunk: BoardPage | null = null;

          while (glyphCount >= 1) {
            const chunkStart = start + glyphOffsets[glyphStart]!;
            const chunkEnd = start + glyphOffsets[glyphStart + glyphCount]!;
            const candidate: BoardPage = { start: chunkStart, end: chunkEnd, prefix, suffix };
            if (fits(candidate)) {
              chunk = candidate;
              break;
            }
            glyphCount = Math.floor(glyphCount * 0.75);
          }

          // A single grapheme is always narrower and shorter than a full code page.
          // Keep a defensive fallback so unusual emoji/font metrics cannot drop source text.
          if (!chunk) {
            const chunkStart = start + glyphOffsets[glyphStart]!;
            const chunkEnd = start + glyphOffsets[glyphStart + 1]!;
            chunk = { start: chunkStart, end: chunkEnd, prefix, suffix };
            glyphCount = 1;
          }

          pages.push(chunk);
          glyphStart += glyphCount;
        }
      };

      let codePage: BoardPage | null = null;
      for (let bodyLine = bodyStartLine; bodyLine < bodyEndLine; bodyLine += 1) {
        const start = offsets[bodyLine]!;
        const end = start + lines[bodyLine]!.length;
        const next: BoardPage = codePage
          ? { ...codePage, end }
          : { start, end, prefix, suffix };
        if (fits(next)) {
          codePage = next;
        } else {
          if (codePage) {
            pages.push(codePage);
            codePage = null;
          }

          const singleLine: BoardPage = { start, end, prefix, suffix };
          if (fits(singleLine)) {
            codePage = singleLine;
          } else {
            appendOversizedCodeLine(start, end);
          }
        }
      }
      if (codePage) pages.push(codePage);
      else pages.push({ start: fullStart, end: fullEnd, prefix: '', suffix: '' });
      lineIndex = closingIndex < lines.length ? closingIndex + 1 : lines.length;
      continue;
    }

    if (isAsciiDiagramLine(trimmed)) {
      const firstDiagramLine = lineIndex;
      while (lineIndex < lines.length && lines[lineIndex]!.trim()
        && isAsciiDiagramLine(lines[lineIndex]!.trim())
        && !/^```[\w-]*\s*$/u.test(lines[lineIndex]!.trim())) {
        lineIndex += 1;
      }
      const lastDiagramLine = lineIndex - 1;
      // `>=` (not `>`): the loop above already advanced lineIndex past every
      // diagram line, so a SINGLE-line diagram used to fall through this guard
      // to the prose path — which starts at the line AFTER it — and the line
      // was silently dropped from every page.
      if (lastDiagramLine >= firstDiagramLine) {
        const start = offsets[firstDiagramLine]!;
        const end = offsets[lastDiagramLine]! + lines[lastDiagramLine]!.length;
        const candidate: BoardPage = current ? { ...current, end } : { start, end, prefix: '', suffix: '' };
        if (fits(candidate)) {
          current = candidate;
          continue;
        }
        flush();

        // Keep diagram rows together when possible; oversized diagrams continue
        // as diagram pages rather than being flattened into ordinary prose.
        let diagramPage: BoardPage | null = null;
        for (let diagramLine = firstDiagramLine; diagramLine <= lastDiagramLine; diagramLine += 1) {
          const rowStart = offsets[diagramLine]!;
          const rowEnd = rowStart + lines[diagramLine]!.length;
          const next: BoardPage = diagramPage
            ? { ...diagramPage, end: rowEnd }
            : { start: rowStart, end: rowEnd, prefix: '', suffix: '' };
          if (fits(next)) {
            diagramPage = next;
          } else {
            if (diagramPage) pages.push(diagramPage);
            diagramPage = { start: rowStart, end: rowEnd, prefix: '', suffix: '' };
          }
        }
        if (diagramPage) pages.push(diagramPage);
        continue;
      }
    }

    const firstLine = lineIndex;
    while (lineIndex < lines.length && lines[lineIndex]!.trim()
      && !/^```[\w-]*\s*$/u.test(lines[lineIndex]!.trim())
      && lines[lineIndex]!.trim() !== '$$'
      && lines[lineIndex]!.trim() !== '\\['
      && !isAsciiDiagramLine(lines[lineIndex]!.trim())) {
      lineIndex += 1;
    }
    const start = offsets[firstLine]!;
    const lastLine = lineIndex - 1;
    const end = offsets[lastLine]! + lines[lastLine]!.length;
    appendNormalRange(start, end);
  }

  flush();
  return pages.length ? pages : [{ start: 0, end: source.length, prefix: '', suffix: '' }];
}

/**
 * Reuse the primary classroom's real typography-aware pagination for rooms
 * that render the teaching surface outside <model-viewer>. The returned strings
 * include code/math fence wrappers where needed, so every page remains valid
 * when drawn independently by the alternate room.
 */
// eslint-disable-next-line react-refresh/only-export-components -- shared pure pagination helper
export function paginateTeachingBoardContent(
  source: string,
  hasVisuals = false,
  maxLines = Number.POSITIVE_INFINITY,
  maxWidth = hasVisuals ? 780 : WIDTH - 200,
  fontScale = 1,
  lineHeight = 44,
): string[] {
  if (!source.trim()) return [''];
  const measureCanvas = document.createElement('canvas');
  const measureContext = measureCanvas.getContext('2d');
  if (!measureContext) return [source];

  const safeLineCount = Number.isFinite(maxLines)
    ? Math.max(1, Math.floor(maxLines))
    : Number.POSITIVE_INFINITY;
  const safeLineHeight = Math.max(1, Number.isFinite(lineHeight) ? lineHeight : 44);
  const maxHeight = Math.min(HEIGHT - 128, safeLineCount * safeLineHeight);
  const pages = paginateBoardText(
    measureContext,
    source,
    maxWidth,
    maxHeight,
    undefined,
    fontScale,
  );
  return pages.map((page) => page.prefix + source.slice(page.start, page.end) + page.suffix);
}

/**
 * Single wrap owner for the alternate (Future Learning Studio) board. The
 * parent classroom paginates a lesson into pages and then computes the exact
 * display rows for one page with the SAME layout pieces the pagination probe
 * uses (wrapSegments + drawLessonText's line semantics). The alternate room
 * renders these rows verbatim: it never re-wraps and never discards, so the
 * pager count and the drawn rows always agree (root cause RC-2).
 */
// eslint-disable-next-line react-refresh/only-export-components -- shared pure layout helper
export function layoutTeachingBoardPageLines(
  pageText: string,
  maxWidth = WIDTH - 200,
  fontScale = 1,
  maxLines = Number.POSITIVE_INFINITY,
): string[] {
  const measureCanvas = document.createElement('canvas');
  const measureContext = measureCanvas.getContext('2d');
  // No 2D context: fall back to the source's own newlines rather than guessing.
  if (!measureContext) return pageText.split(/\r?\n/u);

  const rows: string[] = [];
  let overflowed = false;
  const pushRow = (value: string): void => {
    if (rows.length >= maxLines) {
      overflowed = true;
      return;
    }
    rows.push(value);
  };

  let mathMode = false;
  let codeMode = false;
  const lines = pageText.split(/\r?\n/u);
  const mathOnlyFenceLines = findMathOnlyFenceLineIndexes(lines);
  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i]!;
    const trimmed = rawLine.trim();
    if (mathOnlyFenceLines.has(i)) continue;

    // Fenced code: the parent board toggles on the fence and draws the block
    // verbatim in mono; each block line becomes exactly one alternate row.
    const fence = trimmed.match(/^```(\w*)\s*$/u);
    if (fence) {
      codeMode = !codeMode;
      continue;
    }
    if (codeMode) {
      if (trimmed) pushRow(rawLine);
      continue;
    }

    // Math block markers are consumed by the alternate board itself (they flip
    // its serif/centred equation renderer), so they travel with the page.
    if (trimmed === '$$' || trimmed === '\\[' || trimmed === '\\]') {
      mathMode = !mathMode;
      pushRow(trimmed);
      continue;
    }
    // The parent board renders blank lines as vertical space only; they never
    // become a visible row on the alternate board either.
    if (!trimmed) continue;

    // Mono-style content keeps its authored line breaks: ASCII/box diagrams and
    // markdown tables are laid out row-per-line by the parent board too.
    if (isAsciiDiagramLine(trimmed) || trimmed.startsWith('|') || isMarkdownTableSeparator(trimmed)) {
      pushRow(rawLine);
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/u);
    const bullet = trimmed.match(/^(?:[-*+]\s+|\d+[.)]\s+)(.*)$/u);
    const displayMath = trimmed.match(/^\$\$([\s\S]+)\$\$$/u)
      ?? trimmed.match(/^\\\[([\s\S]+)\\\]$/u);
    const source = displayMath?.[1] ?? heading?.[2] ?? bullet?.[1] ?? trimmed;
    const isMathLine = mathMode || Boolean(displayMath);
    if (isMathLine) {
      // Math is one centred row in the parent layout (wrapSegments never splits
      // a math segment); keep the LaTeX source for the alternate equation path.
      pushRow(source);
      continue;
    }

    const fontSize = (heading ? Math.max(28, 52 - (heading[1]!.length - 1) * 7) : 34) * fontScale;
    const indent = bullet ? 40 * fontScale : 0;
    const segmentRows = wrapSegments(
      measureContext,
      parseInlineMarkdown(source),
      maxWidth - indent,
      `${heading ? '650' : '400'} ${fontSize}px 'Inter Variable', Inter, system-ui, sans-serif`,
    );
    const wrapped = segmentRows.map((row) => row.map((seg) => seg.text).join(''));
    if (bullet) {
      const marker = rawLine.slice(0, rawLine.length - bullet[1]!.length).trimEnd();
      pushRow((marker + ' ' + wrapped[0]!.trim()).trim());
      for (let r = 1; r < wrapped.length; r += 1) pushRow(wrapped[r]!.trim());
    } else {
      for (const row of wrapped) pushRow(row.trim());
    }
  }

  if (overflowed) {
    console.warn('[TeachingBoard] alternate page exceeded the row budget; hard-capped with an ellipsis.');
    if (rows.length === maxLines) rows[maxLines - 1] = rows[maxLines - 1]!.replace(/\s*…\s*$/u, '') + ' …';
  }
  return rows;
}

function drawBoard(
  context: CanvasRenderingContext2D,
  text: string,
  busy: boolean,
  visuals: LoadedVisual[],
  now: number,
  fontScale: number,
  pageNumber: number,
  pageCount: number,
  boardTheme: ClassroomBoardTheme,
  onMathReady: () => void = () => undefined,
): void {
  // Painted edge to edge: this plate becomes the whole lit surface of the classroom board.
  const palette = BOARD_THEME_PALETTES[boardTheme] ?? BOARD_THEME_PALETTES.midnight;
  const gradient = context.createLinearGradient(0, 0, 0, HEIGHT);
  gradient.addColorStop(0, palette.top);
  gradient.addColorStop(0.52, palette.middle);
  gradient.addColorStop(1, palette.bottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = palette.border;
  context.lineWidth = 2;
  context.strokeRect(18, 18, WIDTH - 36, HEIGHT - 36);
  context.textBaseline = 'top';
  context.lineJoin = 'round';
  context.lineCap = 'round';

  if (pageCount > 1) {
    context.textAlign = 'right';
    context.fillStyle = '#B8CBE2';
    context.font = "600 18px 'Inter Variable', Inter, system-ui, sans-serif";
    context.fillText('BOARD  ' + pageNumber + ' / ' + pageCount, WIDTH - 70, 42);
    context.textAlign = 'left';
  }

  const hasText = text.trim().length > 0;
  const visualArea = visuals.length > 0;
  context.save();
  context.beginPath();
  context.rect(64, 64, WIDTH - 128, HEIGHT - 128);
  context.clip();
  const left = 100;
  const top = 64;
  const textWidth = visualArea ? 780 : WIDTH - left * 2;

  if (!hasText) {
    drawWelcome(context, busy, now, fontScale);
  } else {
    const cursor = drawLessonText(context, text, left, top, textWidth, HEIGHT - top - 64, fontScale, false, onMathReady);
    if (busy) {
      // Keep a soft ink cursor visible until the final glyph is on the board, even if
      // the AI stream has already completed. A slow pulse feels less mechanical than blinking.
      const pulse = 0.72 + Math.sin(now / 210) * 0.16;
      context.globalAlpha = pulse;
      context.fillStyle = '#FF8B73';
      context.shadowColor = '#FF6B50';
      context.shadowBlur = 18;
      roundRect(context, cursor.x + 1, cursor.y + 2, 4 * fontScale, 38 * fontScale, 2 * fontScale);
      context.fill();
      context.shadowBlur = 0;
      context.globalAlpha = 1;
    }
  }

  if (visualArea) drawVisuals(context, visuals, now, fontScale);
  context.restore();
}

function drawWelcome(context: CanvasRenderingContext2D, busy: boolean, now: number, fontScale: number): void {
  const compact = fontScale > 1.5;
  const pulse = 0.66 + Math.sin(now / 900) * 0.14;
  const titleSize = (compact ? 42 : 55) * fontScale;
  const subtitleSize = (compact ? 24 : 30) * fontScale;
  const titleY = HEIGHT / 2 - (compact ? 80 : 28);
  const subtitleY = HEIGHT / 2 + (compact ? 35 : 53);

  context.textAlign = 'center';
  // The board itself is dark navy; use the light brand ink so the welcome title
  // remains readable instead of blending into the board surface.
  context.fillStyle = `rgba(241, 245, 251, ${busy ? 0.98 : 0.94 + pulse * 0.06})`;
  context.shadowColor = '#8DB5F4';
  context.shadowBlur = compact ? 2 : 4;
  context.font = "600 " + titleSize + "px 'Inter Variable', Inter, system-ui, sans-serif";
  context.fillText(
    busy ? 'TEACHER IS THINKING' : 'What would you like to understand?',
    WIDTH / 2,
    titleY,
    WIDTH - (compact ? 160 : 180),
  );
  context.shadowBlur = 0;
  context.fillStyle = '#C1D0E2';
  context.font = subtitleSize + "px 'Inter Variable', Inter, system-ui, sans-serif";
  context.fillText(
    busy ? 'Your lesson is on its way' : 'Ask your teacher a question to begin your lesson',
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

function drawLessonText(
  context: CanvasRenderingContext2D,
  text: string,
  left: number,
  top: number,
  maxWidth: number,
  maxHeight: number,
  fontScale: number,
  measureOnly = false,
  onMathReady: () => void = () => undefined,
): { x: number; y: number; fits: boolean } {
  let y = top;
  let lastX = left;
  let mathMode = false;
  let codeMode = false;
  let codeLang = '';
  const lines = text.split(/\r?\n/u);
  const mathOnlyFenceLines = findMathOnlyFenceLineIndexes(lines);
  const bottom = top + maxHeight;

  const ensureSpace = (needed: number): boolean => y + needed <= bottom;

  for (let i = 0; i < lines.length; i += 1) {
    const rawLine = lines[i]!;
    const trimmed = rawLine.trim();
    if (mathOnlyFenceLines.has(i)) continue;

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
      const spacing = (codeMode ? 14 : 18) * fontScale;
      if (!ensureSpace(spacing)) return { x: lastX, y: bottom - 28, fits: false };
      y += spacing;
      continue;
    }

    // Markdown tables must be handled before ASCII-diagram detection. A table's
    // pipes and separator row previously caused it to be painted as a mono diagram,
    // which made normal lesson text tiny, misaligned, and hard to read on the board.
    if (i + 1 < lines.length && isMarkdownTableSeparator(lines[i + 1]!.trim())) {
      const tableRows = [splitMarkdownTableRow(rawLine)];
      let j = i + 2;
      while (j < lines.length && lines[j]!.trim().includes('|') && lines[j]!.trim()) {
        tableRows.push(splitMarkdownTableRow(lines[j]!));
        j += 1;
      }
      const result = drawMarkdownTable(context, tableRows, left, y, maxWidth, bottom, fontScale, measureOnly);
      if (!result.ok) return { x: lastX, y: bottom - 28, fits: false };
      y = result.y + 16 * fontScale;
      lastX = left + maxWidth;
      i = j - 1;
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
        const result = drawMonoBlock(context, block, left, y, maxWidth, bottom, true, fontScale, measureOnly);
        if (!result.ok) return { x: lastX, y: bottom - 28, fits: false };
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
      const result = drawMonoBlock(context, block, left, y, maxWidth, bottom, codeLang === 'diagram' || codeLang === 'ascii', fontScale, measureOnly);
      if (!result.ok) return { x: lastX, y: bottom - 28, fits: false };
      y = result.y + 12 * fontScale;
      lastX = left + 20;
      i = j - 1;
      continue;
    }

    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/u);
    const bullet = trimmed.match(/^(?:[-*+]\s+|\d+[.)]\s+)(.*)$/u);
    const displayMath = trimmed.match(/^\$\$([\s\S]+)\$\$$/u)
      ?? trimmed.match(/^\\\[([\s\S]+)\\\]$/u);
    const source = displayMath?.[1] ?? heading?.[2] ?? bullet?.[1] ?? trimmed;
    const isMathLine = mathMode || Boolean(displayMath);
    const fontSize = (heading ? Math.max(28, 52 - (heading[1]!.length - 1) * 7) : isMathLine ? 40 : 34) * fontScale;
    const indent = bullet ? 40 * fontScale : 0;
    const family = isMathLine
      ? 'Georgia, "Times New Roman", serif'
      : "'Inter Variable', Inter, system-ui, sans-serif";
    const weight = heading ? '650' : '400';

    if (!ensureSpace(fontSize + 8 * fontScale)) return { x: lastX, y: bottom - 28, fits: false };

    if (bullet && !measureOnly) {
      context.shadowBlur = 0;
      context.fillStyle = '#FF6B50';
      context.beginPath();
      context.arc(left + 10 * fontScale, y + fontSize * 0.52, 5.5 * fontScale, 0, Math.PI * 2);
      context.fill();
    }

    // Draw with inline bold/italic segments
    const cacheKey = `${fontSize}| ${indent}| ${maxWidth}| ${isMathLine ? 1 : 0}| ${weight}| ${family}| ${source}`;
    let wrappedRows = lineLayoutCache.get(cacheKey);
    if (!wrappedRows) {
      const segments: TextSegment[] = isMathLine
        ? [{ text: source, math: true, display: true }]
        : parseInlineMarkdown(source);
      wrappedRows = wrapSegments(context, segments, maxWidth - indent, `${weight} ${fontSize}px ${family}`, onMathReady);
      if (lineLayoutCache.size >= 512) {
        const oldestKey = lineLayoutCache.keys().next().value;
        if (oldestKey !== undefined) lineLayoutCache.delete(oldestKey);
      }
      lineLayoutCache.set(cacheKey, wrappedRows);
    }
    for (const row of wrappedRows) {
      if (!ensureSpace(fontSize + 4 * fontScale)) return { x: lastX, y: bottom - 28, fits: false };
      let rowWidth = 0;
      if (isMathLine) {
        for (const seg of row) {
          if (seg.math) {
            const raster = getMathRaster(seg.text, Boolean(seg.display), fontSize, '#D9E8FF', onMathReady);
            rowWidth += raster
              ? Math.min(maxWidth - indent, raster.width)
              : context.measureText(latexToPlainText(seg.text)).width;
          } else {
            context.font = seg.code
              ? '500 ' + (fontSize * 0.9) + 'px ui-monospace, SFMono-Regular, Consolas, monospace'
              : (seg.bold ? '700' : weight) + ' ' + (seg.italic ? 'italic ' : '') + fontSize + 'px ' + family;
            rowWidth += context.measureText(seg.text).width;
          }
        }
      }
      let x = left + indent + (isMathLine
        ? Math.max(0, (maxWidth - indent - rowWidth) / 2)
        : 0);
      for (const seg of row) {
        if (seg.math) {
          const mathColor = '#D9E8FF';
          const raster = getMathRaster(seg.text, Boolean(seg.display), fontSize, mathColor, onMathReady);
          if (raster) {
            const allowedWidth = Math.max(24, maxWidth - indent);
            const drawScale = Math.min(1, allowedWidth / raster.width);
            const drawWidth = raster.width * drawScale;
            const drawHeight = raster.height * drawScale;
            const lineHeight = fontSize * (isMathLine ? 1.5 : 1.38);
            if (!measureOnly) {
              context.shadowBlur = 0;
              context.fillStyle = mathColor;
              context.drawImage(raster.canvas, x, y + (lineHeight - drawHeight) / 2, drawWidth, drawHeight);
            }
            x += drawWidth + 4 * fontScale;
          } else {
            const fallback = latexToPlainText(seg.text);
            if (!measureOnly) {
              context.font = `400 ${fontSize}px ${family}`;
              context.fillStyle = mathColor;
              context.shadowBlur = 0;
              context.fillText(fallback, x, y);
            }
            x += context.measureText(fallback).width + 4 * fontScale;
          }
          continue;
        }
        if (!measureOnly) {
          context.font = seg.code
            ? '500 ' + (fontSize * 0.9) + 'px ui-monospace, SFMono-Regular, Consolas, monospace'
            : (seg.bold ? '700' : weight) + ' ' + (seg.italic ? 'italic ' : '') + fontSize + 'px ' + family;
          context.fillStyle = seg.code ? '#9ED7FF' : heading ? '#AFCFFF' : isMathLine ? '#D9E8FF' : seg.bold ? '#FFB09F' : '#F1F5FB';
          context.shadowColor = heading ? '#FF6B50' : '#8DB5F4';
          // Ordinary body text does not need an expensive per-word blur.
          context.shadowBlur = 0;
          context.fillText(seg.text, x, y);
          x += context.measureText(seg.text).width;
        }
      }
      lastX = x + 6;
      y += fontSize * (heading ? 1.2 : 1.38);
    }
    if (!measureOnly) context.shadowBlur = 0;
    y += (heading ? 18 : 10) * fontScale;
  }

  if (!measureOnly) context.shadowBlur = 0;
  return { x: Math.min(lastX, left + maxWidth - 6), y: Math.min(y, bottom - 28), fits: true };
}

type TextSegment = { text: string; bold?: boolean; italic?: boolean; code?: boolean; math?: boolean; display?: boolean };

const lineLayoutCache = new Map<string, TextSegment[][]>();
const monoLayoutCache = new Map<string, string[]>();

function parseInlineMarkdown(source: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let cursor = 0;
  let index = 0;

  const appendMarkdown = (value: string) => {
    if (!value) return;
    const cleaned = value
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

    // Links are shown as readable labels rather than raw Markdown URL syntax.
    const normalized = cleaned.replace(/\[([^\]]+)\]\((?:https?:\/\/)?[^)]+\)/gu, '$1');
    const re = /(\x60[^\x60]+\x60|\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_)/gu;
    let last = 0;
    let match: RegExpExecArray | null;
    while ((match = re.exec(normalized)) !== null) {
      if (match.index > last) segments.push({ text: normalized.slice(last, match.index) });
      const token = match[0];
      if (token.charCodeAt(0) === 96) {
        segments.push({ text: token.slice(1, -1), code: true });
      } else {
        const marker = token.startsWith('**') || token.startsWith('__') ? 2 : 1;
        segments.push({
          text: token.slice(marker, -marker),
          bold: marker === 2,
          italic: marker === 1,
        });
      }
      last = match.index + token.length;
    }
    if (!normalized.length) return;
    if (last === 0) segments.push({ text: normalized });
    else if (last < normalized.length) segments.push({ text: normalized.slice(last) });
  };

  while (index < source.length) {
    let expressionStart = -1;
    let expressionEnd = -1;
    let expression = '';
    const display = false;

    if (source.startsWith('\\(', index)) {
      expressionStart = index;
      expressionEnd = source.indexOf('\\)', index + 2);
      if (expressionEnd >= 0) {
        expression = source.slice(index + 2, expressionEnd);
        expressionEnd += 2;
      }
    } else if (source[index] === '$' && source[index + 1] !== '$') {
      expressionStart = index;
      expressionEnd = source.indexOf('$', index + 1);
      if (expressionEnd >= 0 && source[expressionEnd + 1] !== '$') {
        expression = source.slice(index + 1, expressionEnd);
        expressionEnd += 1;
      } else expressionEnd = -1;
    }

    if (expressionStart >= 0 && expressionEnd > expressionStart && expression.trim()) {
      appendMarkdown(source.slice(cursor, expressionStart));
      segments.push({ text: expression.trim(), math: true, display });
      cursor = expressionEnd;
      index = expressionEnd;
    } else {
      index += 1;
    }
  }

  appendMarkdown(source.slice(cursor));
  if (!segments.length) segments.push({ text: '' });
  return segments;
}

function wrapSegments(
  context: CanvasRenderingContext2D,
  segments: TextSegment[],
  maxWidth: number,
  baseFont: string,
  onMathReady: () => void = () => undefined,
): TextSegment[][] {
  const rows: TextSegment[][] = [];
  let current: TextSegment[] = [];
  let width = 0;

  const sizeMatch = baseFont.match(/(\d+(?:\.\d+)?)px/);
  const size = sizeMatch ? Number(sizeMatch[1]) : 34;
  const family = baseFont.includes('Georgia')
    ? 'Georgia, "Times New Roman", serif'
    : "'Inter Variable', Inter, system-ui, sans-serif";
  const baseWeight = baseFont.match(/^(\d+)/u)?.[1] ?? '400';

  const measure = (seg: TextSegment, text: string) => {
    context.font = seg.code
      ? '500 ' + (size * 0.9) + 'px ui-monospace, SFMono-Regular, Consolas, monospace'
      : (seg.bold ? '700' : baseWeight) + ' ' + (seg.italic ? 'italic ' : '') + size + 'px ' + family;
    return context.measureText(text).width;
  };

  const measureSegment = (seg: TextSegment): number => {
    if (!seg.math) return measure(seg, seg.text);
    // Same color as the draw path: the raster cache key includes the color, and
    // a mismatched measure color rasterized EVERY formula twice (cache thrash).
    const raster = getMathRaster(seg.text, Boolean(seg.display), size, '#D9E8FF', onMathReady);
    if (raster) return Math.min(maxWidth, raster.width);
    return Math.min(maxWidth, measure(seg, latexToPlainText(seg.text)));
  };

  const flush = () => {
    if (current.length) rows.push(current);
    current = [];
    width = 0;
  };

  const appendRun = (text: string, style: TextSegment) => {
    const previous = current[current.length - 1];
    if (previous && !previous.math && previous.bold === style.bold && previous.italic === style.italic && previous.code === style.code) {
      previous.text += text;
    } else {
      current.push({ text, bold: style.bold, italic: style.italic, code: style.code });
    }
  };

  for (const seg of segments) {
    if (seg.math) {
      const segmentWidth = measureSegment(seg) + 4;
      if (width + segmentWidth > maxWidth && current.length > 0) flush();
      current.push({ ...seg });
      width += segmentWidth;
      continue;
    }

    const words = seg.text.split(/(\s+)/u);
    for (const word of words) {
      if (!word) continue;
      const w = measure(seg, word);
      const whitespace = /^\s+$/u.test(word);
      if (whitespace && current.length === 0) continue;
      if (!whitespace && w > maxWidth) {
        // Very long URLs, identifiers, and unbroken words still wrap at grapheme
        // boundaries instead of escaping the physical board's right edge.
        for (const glyph of splitGraphemes(word)) {
          const glyphWidth = measure(seg, glyph);
          if (width + glyphWidth > maxWidth && current.length > 0) flush();
          appendRun(glyph, seg);
          width += glyphWidth;
        }
        continue;
      }
      if (width + w > maxWidth && current.length > 0 && !whitespace) flush();
      appendRun(word, seg);
      width += w;
    }
  }
  flush();
  return rows.length ? rows : [[{ text: '' }]];
}

function isAsciiDiagramLine(line: string): boolean {
  // Markdown headings must stay text even when they contain TeX delimiters,
  // braces, or operators that would otherwise resemble ASCII diagram syntax.
  if (/^#{1,6}\s/u.test(line.trim())) return false;
  // Lines that look like boxes, trees, arrows, or dense mono diagrams
  const symbols = [...line].filter((char) => '|+-*=<>/\\_#@█░▒▓┌┐└┘├┤┬┴┼─│▲▼►◄()[]{}'.includes(char)).length;
  const letters = (line.match(/[A-Za-z0-9]/gu) || []).length;
  if (symbols >= 3 && symbols >= letters * 0.35) return true;
  if (/^[\s|+-]{4,}$/u.test(line)) return true;
  if (/\|.*\|/u.test(line) && line.includes('-')) return true;
  return false;
}


function isMarkdownTableSeparator(line: string): boolean {
  const cells = line.trim().replace(/^\|/u, '').replace(/\|$/u, '').split('|');
  return cells.length >= 2 && cells.every((cell) => /^\s*:?-{3,}:?\s*$/u.test(cell));
}

function splitMarkdownTableRow(line: string): string[] {
  return line.trim().replace(/^\|/u, '').replace(/\|$/u, '').split('|').map((cell) =>
    cell.trim().replace(/\\\|/gu, '|').replace(/\*\*(.*?)\*\*/gu, '$1').replace(/`([^`]+)`/gu, '$1'),
  );
}

function drawMarkdownTable(
  context: CanvasRenderingContext2D,
  rows: string[][],
  left: number,
  startY: number,
  maxWidth: number,
  bottom: number,
  fontScale: number,
  measureOnly: boolean,
): { ok: boolean; y: number } {
  const columnCount = Math.max(2, ...rows.map((row) => row.length));
  const padX = 13 * fontScale;
  const padY = 10 * fontScale;
  const fontSize = (columnCount > 4 ? 21 : 25) * fontScale;
  const lineHeight = fontSize * 1.3;
  const columnWidth = maxWidth / columnCount;
  const font = `400 ${fontSize}px 'Inter Variable', Inter, system-ui, sans-serif`;
  const headerFont = `700 ${fontSize}px 'Inter Variable', Inter, system-ui, sans-serif`;
  const prepared = rows.map((row, rowIndex) => {
    context.font = rowIndex === 0 ? headerFont : font;
    const cells = Array.from({ length: columnCount }, (_, index) =>
      wrapCanvasText(context, row[index] ?? '', Math.max(24, columnWidth - padX * 2), 4),
    );
    return { cells, height: Math.max(1, ...cells.map((cell) => cell.length)) * lineHeight + padY * 2 };
  });
  const totalHeight = prepared.reduce((sum, row) => sum + row.height, 0);
  if (startY + totalHeight > bottom) return { ok: false, y: bottom - 28 };
  if (measureOnly) return { ok: true, y: startY + totalHeight };

  context.save();
  context.fillStyle = 'rgba(20, 36, 55, 0.96)';
  roundRect(context, left - 3, startY - 3, maxWidth + 6, totalHeight + 6, 12);
  context.fill();
  let rowY = startY;
  prepared.forEach((row, rowIndex) => {
    context.fillStyle = rowIndex === 0 ? 'rgba(141, 181, 244, 0.20)' : rowIndex % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.075)';
    context.fillRect(left, rowY, maxWidth, row.height);
    context.font = rowIndex === 0 ? headerFont : font;
    context.fillStyle = rowIndex === 0 ? '#BFD8FA' : '#F1F5FB';
    row.cells.forEach((cell, columnIndex) => {
      cell.forEach((line, lineIndex) => {
        context.fillText(line, left + columnIndex * columnWidth + padX, rowY + padY + lineIndex * lineHeight);
      });
      if (columnIndex > 0) {
        context.strokeStyle = 'rgba(141, 181, 244, 0.18)';
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(left + columnIndex * columnWidth, rowY);
        context.lineTo(left + columnIndex * columnWidth, rowY + row.height);
        context.stroke();
      }
    });
    context.strokeStyle = 'rgba(141, 181, 244, 0.18)';
    context.beginPath();
    context.moveTo(left, rowY + row.height);
    context.lineTo(left + maxWidth, rowY + row.height);
    context.stroke();
    rowY += row.height;
  });
  context.restore();
  return { ok: true, y: startY + totalHeight };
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
  measureOnly = false,
): { ok: boolean; y: number } {
  const fontSize = (isDiagram ? 22 : 26) * fontScale;
  const lineHeight = fontSize * 1.35;
  const padX = 18 * fontScale;
  const padY = 14 * fontScale;
  const textWidth = maxWidth - padX * 2;
  const monoFont = `500 ${fontSize}px ui-monospace, SFMono-Regular, Consolas, monospace`;
  const monoKey = `${fontSize}|${textWidth}|${lines.join('\n')}`;
  let wrappedLines = monoLayoutCache.get(monoKey);
  if (!wrappedLines) {
    context.font = monoFont;
    // Canvas fillText(maxWidth) compresses an overlong line horizontally; that
    // makes code and ASCII diagrams unreadable. Wrap once by grapheme width.
    wrappedLines = lines.flatMap((line) => {
      const display = line.replace(/\t/gu, '  ');
      const glyphs = splitGraphemes(display);
      const rows: string[] = [];
      let row = '';
      for (const glyph of glyphs) {
        if (row && context.measureText(row + glyph).width > textWidth) {
          rows.push(row);
          row = '';
        }
        row += glyph;
      }
      rows.push(row);
      return rows;
    });
    if (monoLayoutCache.size >= 128) {
      const oldestKey = monoLayoutCache.keys().next().value;
      if (oldestKey !== undefined) monoLayoutCache.delete(oldestKey);
    }
    monoLayoutCache.set(monoKey, wrappedLines);
  }
  const blockHeight = padY * 2 + wrappedLines.length * lineHeight;
  if (startY + blockHeight > bottom) {
    return { ok: false, y: bottom - 28 };
  }

  if (measureOnly) return { ok: true, y: startY + blockHeight };

  // Always restore the intended monospace face. The layout cache can be warm
  // during the paint pass, so relying on the font set only during measurement
  // made code blocks inherit whichever font a previous paragraph happened to use.
  context.font = monoFont;

  // Soft card background so diagrams / code read cleanly on the board
  context.shadowBlur = 0;
  context.fillStyle = isDiagram ? 'rgba(35, 55, 78, 0.98)' : 'rgba(29, 47, 68, 0.98)';
  roundRect(context, left - 4, startY - 6, maxWidth + 8, blockHeight + 4, 12);
  context.fill();
  context.strokeStyle = isDiagram ? 'rgba(141, 181, 244, 0.55)' : 'rgba(255, 107, 80, 0.62)';
  context.lineWidth = 1.5 * fontScale;
  context.stroke();

  context.fillStyle = '#F1F5FB';
  context.shadowColor = '#8DB5F4';
  context.shadowBlur = 0;

  let y = startY + padY;
  for (const line of wrappedLines) {
    // Preserve leading spaces for alignment in diagrams.
    context.fillText(line, left + padX, y);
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
    context.fillStyle = 'rgba(30, 48, 70, 0.92)';
    roundRect(context, x - 12, itemY - 8, width + 24, itemHeight + 16, 12);
    context.fill();
    context.fillStyle = '#DCE9F8';
    context.shadowBlur = 0;
    context.font = '600 ' + (25 * fontScale) + "px 'Inter Variable', Inter, system-ui, sans-serif";
    const titleLines = wrapCanvasText(context, visual.title, width, 2);
    titleLines.forEach((line, lineIndex) => {
      context.fillText(line, x, itemY + 8 + lineIndex * 30 * fontScale);
    });
    const imageTop = itemY + 18 + titleLines.length * 30 * fontScale;
    const imageHeightLimit = Math.max(40, itemHeight - (imageTop - itemY) - 14);
    const scale = Math.min(width / visual.image.width, imageHeightLimit / visual.image.height);
    const imageWidth = visual.image.width * scale;
    const imageHeight = visual.image.height * scale;
    context.drawImage(visual.image, x + (width - imageWidth) / 2, imageTop + (imageHeightLimit - imageHeight) / 2, imageWidth, imageHeight);
    context.globalAlpha = 1;
  });
}

function wrapCanvasText(context: CanvasRenderingContext2D, value: string, maxWidth: number, maxLines: number): string[] {
  const words = value.trim().split(/\s+/u).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    if (context.measureText(word).width > maxWidth) {
      if (line) lines.push(line);
      let fragment = '';
      for (const glyph of splitGraphemes(word)) {
        if (fragment && context.measureText(fragment + glyph).width > maxWidth) {
          lines.push(fragment);
          fragment = glyph;
        } else {
          fragment += glyph;
        }
      }
      line = fragment;
      continue;
    }
    const candidate = line ? line + ' ' + word : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let finalLine = kept[maxLines - 1] ?? '';
  while (finalLine && context.measureText(finalLine + '…').width > maxWidth) {
    finalLine = splitGraphemes(finalLine).slice(0, -1).join('');
  }
  kept[maxLines - 1] = finalLine + '…';
  return kept;
}
