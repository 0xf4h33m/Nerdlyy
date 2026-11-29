import katex from 'katex';
import { toCanvas } from 'html-to-image';
import 'katex/dist/katex.min.css';

export type MathRaster = {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
};

type PendingRender = Set<() => void>;

const MAX_CACHE_ENTRIES = 96;
const MAX_CACHE_PIXELS = 12_000_000; // Approximately 48 MiB of uncompressed RGBA raster data.
const rasterCache = new Map<string, MathRaster | null>();
const failedRenders = new Set<string>();
const pendingRenders = new Map<string, PendingRender>();
let cachedPixelCount = 0;

function makeCacheKey(expression: string, display: boolean, fontSize: number, color: string): string {
  return `${display ? 'display' : 'inline'}|${fontSize}|${color}|${expression}`;
}

/**
 * Returns a previously rasterized TeX expression, or queues one asynchronous render.
 * The hidden DOM stage uses KaTeX for layout and html-to-image to turn its typeset HTML
 * into a same-origin canvas image that can safely be painted onto the 3D board texture.
 */
export function getMathRaster(
  expression: string,
  display: boolean,
  fontSize: number,
  color: string,
  onReady: () => void,
): MathRaster | null {
  const normalized = expression.trim();
  if (!normalized) return null;

  const safeFontSize = Math.max(14, Math.min(64, Math.round(fontSize)));
  const key = makeCacheKey(normalized, display, safeFontSize, color);
  if (rasterCache.has(key)) {
    const cached = rasterCache.get(key);
    if (cached) {
      // Refresh insertion order so frequently used lesson formulas stay hot.
      rasterCache.delete(key);
      rasterCache.set(key, cached);
      return cached;
    }
    pendingRenders.get(key)?.add(onReady);
    return null;
  }
  if (failedRenders.has(key)) return null;

  pendingRenders.set(key, new Set([onReady]));
  rasterCache.set(key, null);
  void renderMath(normalized, display, safeFontSize, color)
    .then((raster) => {
      const pixelCount = raster.canvas.width * raster.canvas.height;
      if (pixelCount > MAX_CACHE_PIXELS) {
        failedRenders.add(key);
        rasterCache.delete(key);
      } else {
        rasterCache.set(key, raster);
        cachedPixelCount += pixelCount;
      }
      trimCache();
    })
    .catch((error: unknown) => {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[Nerdlyy math renderer] TeX rasterization failed.', error);
      }
      failedRenders.add(key);
      removeCachedRaster(key);
      trimCache();
    })
    .finally(() => {
      const callbacks = pendingRenders.get(key);
      pendingRenders.delete(key);
      callbacks?.forEach((callback) => {
        try { callback(); } catch { /* A repaint observer must not break TeX rendering. */ }
      });
      trimCache();
    });

  return null;
}

async function renderMath(
  expression: string,
  display: boolean,
  fontSize: number,
  color: string,
): Promise<MathRaster> {
  if (typeof document === 'undefined' || typeof document.fonts === 'undefined') {
    throw new Error('The browser font rendering environment is unavailable.');
  }

  const stage = document.createElement('div');
  stage.setAttribute('aria-hidden', 'true');
  stage.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    'z-index:-2147483647',
    'opacity:0',
    'display:inline-block',
    'width:max-content',
    'max-width:none',
    'height:auto',
    'overflow:visible',
    'white-space:nowrap',
    'padding:3px 5px',
    'margin:0',
    'border:0',
    'background:transparent',
    'pointer-events:none',
    `font-size:${fontSize}px`,
    `color:${color}`,
    'line-height:1.25',
  ].join(';');

  const localStyle = document.createElement('style');
  localStyle.textContent = '.katex-display{margin:0!important}.katex{font-size:1em!important}';
  stage.appendChild(localStyle);

  const rendered = document.createElement('span');
  rendered.innerHTML = katex.renderToString(expression, {
    displayMode: display,
    throwOnError: false,
    strict: 'ignore',
    trust: false,
    output: 'htmlAndMathml',
  });
  stage.appendChild(rendered);
  document.body.appendChild(stage);

  try {
    await document.fonts.ready;
    const rect = stage.getBoundingClientRect();
    if (!Number.isFinite(rect.width) || !Number.isFinite(rect.height) || rect.width <= 0 || rect.height <= 0) {
      throw new Error('The TeX expression produced an empty layout.');
    }
    if (rect.width > 3_200 || rect.height > 1_200) {
      throw new Error('The TeX expression exceeds the safe board rendering dimensions.');
    }

    const canvas = await toCanvas(stage, {
      width: Math.ceil(rect.width),
      height: Math.ceil(rect.height),
      pixelRatio: 2,
      backgroundColor: 'rgba(0,0,0,0)',
      skipAutoScale: true,
      cacheBust: false,
      // The source node is invisible and stacked behind the app. Render the cloned
      // node as normal flow content at the snapshot origin so glyphs stay in-frame.
      style: { opacity: '1', position: 'static', left: '0px', top: '0px', zIndex: 'auto' },
    });
    if (canvas.width <= 0 || canvas.height <= 0) {
      throw new Error('The TeX rasterizer returned an empty canvas.');
    }
    return {
      canvas,
      width: rect.width,
      height: rect.height,
    };
  } finally {
    stage.remove();
  }
}

function removeCachedRaster(key: string): void {
  const raster = rasterCache.get(key);
  if (raster) cachedPixelCount = Math.max(0, cachedPixelCount - raster.canvas.width * raster.canvas.height);
  rasterCache.delete(key);
}

function trimCache(): void {
  while (rasterCache.size > MAX_CACHE_ENTRIES || cachedPixelCount > MAX_CACHE_PIXELS) {
    const oldestKey = [...rasterCache.keys()].find((key) => !pendingRenders.has(key));
    if (oldestKey === undefined) return;
    removeCachedRaster(oldestKey);
    failedRenders.delete(oldestKey);
  }
  while (failedRenders.size > MAX_CACHE_ENTRIES) {
    const oldestKey = failedRenders.values().next().value;
    if (oldestKey === undefined) break;
    failedRenders.delete(oldestKey);
  }
}

/** Human-readable fallback while a formula is rasterizing or if a browser font fails. */
export function latexToPlainText(expression: string): string {
  return expression
    .replace(/\\(?:left|right|displaystyle|textstyle|scriptstyle)\b/gu, '')
    .replace(/\\(?:mathbf|mathrm|mathit|mathsf|mathtt|operatorname|text|textrm)\s*\{([^{}]*)\}/gu, '$1')
    .replace(/\\boxed\s*\{([^{}]*)\}/gu, '[$1]')
    .replace(/\\frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/gu, '($1)/($2)')
    .replace(/\\sqrt\s*\{([^{}]*)\}/gu, '√($1)')
    .replace(/\\times\b/gu, '×')
    .replace(/\\cdot\b/gu, '·')
    .replace(/\\pi\b/gu, 'π')
    .replace(/\\rightarrow\b/gu, '→')
    .replace(/\\leq\b/gu, '≤')
    .replace(/\\geq\b/gu, '≥')
    .replace(/\\approx\b/gu, '≈')
    .replace(/\\pm\b/gu, '±')
    .replace(/\\,|\\;|\\!/gu, ' ')
    .replace(/[{}]/gu, '')
    .replace(/\\[a-zA-Z]+/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}
