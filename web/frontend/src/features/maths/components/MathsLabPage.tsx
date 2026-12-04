'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, FlaskConical, Play, RefreshCw, Sigma } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import { RichText } from '../../../components/ui/RichText';
import {
  MATHS_LABS,
  MATHS_LAB_MODELS,
  MATHS_MODEL_API,
  mathsTopicForLab,
  type MathsLab,
  type MathsModelFunction,
} from '../mathsData';
import { FocusQuickAdd } from '../../focus/FocusQuickAdd';
import styles from './MathsLabPage.module.css';

type ModelFunction = (...args: unknown[]) => unknown;
type ModelRuntime = {
  maths?: Record<string, Record<string, ModelFunction>>;
};
type FieldKind = 'number' | 'text' | 'json';
type Field = {
  key: string;
  param: string;
  kind: FieldKind;
  defaultValue: string;
};
type ChartPoint = { x: number; y: number; label?: string };

const loadedModels = new Map<string, Promise<void>>();

function ensureModel(file: string): Promise<void> {
  const existing = loadedModels.get(file);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/maths-models/' + encodeURIComponent(file);
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('The maths model could not be loaded.'));
    document.head.appendChild(script);
  });
  loadedModels.set(file, promise);
  promise.catch(() => loadedModels.delete(file));
  return promise;
}

const TEXT_PARAMS = new Set(['setA', 'setB', 'universal', 'word', 'fnName', 'ratio', 'outer', 'inner', 'kind', 'elements']);

const TEXT_DEFAULTS: Record<string, string> = {
  setA: '1, 2, 3, 4',
  setB: '3, 4, 5, 6',
  universal: '1, 2, 3, 4, 5, 6, 7, 8',
  word: 'MATHS',
  fnName: 'sin',
  ratio: 'sin',
  outer: 'sin',
  inner: 'asin',
  kind: 'linear',
  elements: '0, 1, 2, 3, 4',
};

const JSON_DEFAULTS: Record<string, unknown> = {
  A: [[2, 1], [1, 3]],
  B: [[4, 2], [3, 1]],
  num: [1, 2],
  den: [1, -1],
  roots: [1, 2],
  coefficients: [1, -6, 11, -6],
  table: [[0, 1], [1, 2], [2, 3]],
};

const PARAM_DEFAULTS: Record<string, number> = {
  a: 1, b: 1, c: 1, d: 1, m: 2, n: 5, k: 2, r: 2, p: 0.5, q: 1,
  x: 2, y: 3, xMin: -10, xMax: 10, samples: 480, step: 1,
  minDeg: 0, maxDeg: 360, thetaDeg: 30, aDeg: 45, bDeg: 30, phiDeg: 30,
  angleDeg: 30, Adeg: 40, Bdeg: 75, Cdeg: 60, radius: 5, distance: 40,
  height: 20, multiplicity: 2, linearRoot: 2, root: 2, countMeans: 3,
  favourable: 3, total: 10, dice: 2, sides: 6, pA: 0.4, pB: 0.5, pBoth: 0.2,
};

const MODEL_DEFAULTS: Record<string, Record<string, number>> = {
  complex: { a: 3, b: 4, c: 1, d: -2, n: 3, r: 5, thetaDeg: 60 },
  functions: { a: 1, b: -2, c: -3, x: 2, m: 2, c1: 3, m1: 2, m2: 3, c2: -2, xMin: -10, xMax: 10, step: 1, samples: 240 },
  quadratic: { a: 1, b: -5, c: 6, x: 3, r: 2, xMin: -10, xMax: 10, samples: 240 },
  sequences: { a: 2, d: 3, r: 3, n: 6, b: 20, countMeans: 3 },
  counting: { n: 5, r: 2, k: 2, p: 0.5, dice: 2, sides: 6, favourable: 3, total: 10 },
  induction: { n: 6, k: 3 },
  binomial: { n: 5, k: 2, a: 1, b: 1, p: 0.5 },
  trigFundamentals: { value: 30, radius: 5, thetaDeg: 60, samples: 120 },
  trigIdentities: { thetaDeg: 30, aDeg: 45, bDeg: 30 },
  trigGraphs: { A: 1, B: 1, C: 0, D: 0, xMin: -360, xMax: 360, samples: 480 },
  triangle: { a: 7, b: 9, c: 12, Adeg: 40, Bdeg: 75, Cdeg: 60, value: 70, height: 20, distance: 40, angleDeg: 30 },
  inverseTrig: { x: 0.5, xMin: -1, xMax: 1, samples: 300 },
  trigEquations: { a: 2, b: -3, c: 0.5, k: 2, minDeg: 0, maxDeg: 360, phiDeg: 30, x: 0.5 },
  matrices: { n: 2 },
  partialFractions: { root: 2, multiplicity: 2, linearRoot: 2, p: 1, q: 1, x: 3 },
  sets: {},
  groups: { n: 5, a: 2 },
};

const LAB_DEFAULT_FUNCTIONS: Record<string, string> = {
  'de-moivre-lab': 'roots',
  'set-operations': 'union',
  'function-explorer': 'plot',
  'determinant-inverse': 'determinant',
  'linear-system-lab': 'solveCramer',
  'quadratic-explorer': 'plot',
  'polynomial-division': 'syntheticDivide',
  'partial-fraction-decomposer': 'distinctLinear',
  'sequence-explorer': 'plotAP',
  'series-sum-lab': 'infiniteSum',
  'counting-lab': 'permutations',
  'probability-lab': 'diceDistribution',
  'induction-lab': 'verify',
  'binomial-lab': 'expand',
  'angle-lab': 'circlePoints',
  'trig-ratio-lab': 'ratios',
  'product-sum-lab': 'sumToProduct',
  'sine-graph-lab': 'sample',
  'trig-transform-lab': 'sample',
  'triangle-solver': 'trianglePoints',
  'bearing-lab': 'bearing',
  'inverse-trig-lab': 'plot',
  'inverse-identity-lab': 'identity',
  'trig-equation-lab': 'unitCircleSolutions',
  'trig-equation-solver': 'solveInterval',
};

function fieldKind(modelKey: string, param: string): FieldKind {
  if (modelKey === 'matrices' && (param === 'A' || param === 'B')) return 'json';
  if (modelKey === 'partialFractions' && (param === 'num' || param === 'den' || param === 'roots')) return 'json';
  if (modelKey === 'quadratic' && param === 'coefficients') return 'json';
  if (modelKey === 'groups' && param === 'table') return 'json';
  if (TEXT_PARAMS.has(param)) return 'text';
  return 'number';
}

function defaultArgument(modelKey: string, functionName: string, param: string): { kind: FieldKind; value: string } {
  const kind = fieldKind(modelKey, param);
  if (kind === 'text') return { kind, value: TEXT_DEFAULTS[param] ?? 'default' };
  if (kind === 'json') {
    if (modelKey === 'groups' && functionName === 'checkTable') {
      return {
        kind,
        value: JSON.stringify([
          [0, 1, 2, 3, 4],
          [1, 2, 3, 4, 0],
          [2, 3, 4, 0, 1],
          [3, 4, 0, 1, 2],
          [4, 0, 1, 2, 3],
        ], null, 2),
      };
    }
    if (modelKey === 'matrices' && param === 'B' && functionName.indexOf('solve') === 0) {
      return { kind, value: JSON.stringify([[5], [7]], null, 2) };
    }
    const value = JSON_DEFAULTS[param] ?? [1, 2, 3];
    return { kind, value: JSON.stringify(value, null, 2) };
  }
  const specific = MODEL_DEFAULTS[modelKey]?.[param];
  if (modelKey === 'sequences' && functionName === 'infiniteSum' && param === 'r') {
    return { kind, value: '0.5' };
  }
  const value = specific ?? PARAM_DEFAULTS[param] ?? 1;
  return { kind, value: String(value) };
}

function buildFields(modelKey: string, functionName: string, descriptor: MathsModelFunction | undefined): Field[] {
  if (!descriptor) return [];
  return descriptor.params.map((param, index) => {
    const def = defaultArgument(modelKey, functionName, param);
    return { key: functionName + ':' + index, param, kind: def.kind, defaultValue: def.value };
  });
}

function parseField(field: Field, raw: string): unknown {
  if (field.kind === 'number') {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) throw new Error('Enter a valid finite number for ' + field.param + '.');
    return parsed;
  }
  if (field.kind === 'json') {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      throw new Error('The ' + field.param + ' field must contain valid JSON.');
    }
  }
  return raw;
}

function serialise(value: unknown): string {
  if (typeof value === 'undefined') return 'undefined';
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  try {
    const json = JSON.stringify(value, null, 2);
    if (typeof json === 'string') return json.length > 8000 ? json.slice(0, 8000) + '\n… output truncated' : json;
  } catch {
    // Fall through to String for non-serialisable engine results.
  }
  return String(value);
}

function formatResult(value: unknown): string {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    if (typeof record.re === 'number' && typeof record.im === 'number') {
      const imaginary = Math.abs(record.im);
      const imaginaryTerm = (imaginary === 1 ? '' : String(imaginary)) + 'i';
      if (imaginary === 0) return String(record.re);
      return String(record.re) + (record.im < 0 ? ' − ' : ' + ') + imaginaryTerm;
    }
  }
  if (typeof value === 'undefined') return 'No result returned.';
  if (value === null || typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') {
    return String(value);
  }
  return serialise(value);
}

function pointOf(value: unknown): ChartPoint | null {
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0]);
    const y = Number(value[1]);
    return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const x = Number(record.x);
    const y = Number(record.y);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return { x, y, label: typeof record.label === 'string' ? record.label : undefined };
    }
  }
  return null;
}

function formatTick(value: number): string {
  if (Math.abs(value) >= 1000) return Math.round(value).toLocaleString('en-US');
  const rounded = Math.round(value * 100) / 100;
  return String(rounded);
}

function Chart({ value }: { value: Record<string, unknown> }) {
  const chart = typeof value.chart === 'string' ? value.chart : value.points ? 'line' : '';
  const rawPoints = Array.isArray(value.points) ? value.points : [];
  const points = rawPoints.map(pointOf).filter((point): point is ChartPoint => point !== null);
  const asymptotes = Array.isArray(value.asymptotes) ? value.asymptotes.map(Number).filter(Number.isFinite) : [];
  const unitCircle = value.unitCircle === true;

  if (chart === 'bars') {
    const rawBars = Array.isArray(value.bars) ? value.bars : [];
    const bars = rawBars.map((bar) => {
      const record = bar as Record<string, unknown>;
      return { label: String(record.label ?? ''), value: Number(record.value) };
    }).filter((bar) => Number.isFinite(bar.value));
    if (!bars.length) return null;
    const width = 720;
    const height = 300;
    const margin = { left: 46, right: 18, top: 18, bottom: 40 };
    const max = Math.max(...bars.map((bar) => bar.value), 1);
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;
    const slot = innerW / bars.length;
    const barW = Math.max(4, slot * 0.62);
    return (
      <div className={styles.chartWrap}>
        <svg viewBox={'0 0 ' + width + ' ' + height} className={styles.chart} role="img" aria-label="Bar chart of the calculated values">
          {[0, 0.25, 0.5, 0.75, 1].map((fraction) => {
            const y = margin.top + innerH * (1 - fraction);
            return (
              <g key={fraction}>
                <line x1={margin.left} y1={y} x2={width - margin.right} y2={y} className={styles.gridLine} />
                <text x={margin.left - 8} y={y + 4} className={styles.tick} textAnchor="end">{formatTick(max * fraction)}</text>
              </g>
            );
          })}
          {bars.map((bar, index) => {
            const h = (bar.value / max) * innerH;
            const x = margin.left + slot * index + (slot - barW) / 2;
            return (
              <g key={bar.label + index}>
                <rect x={x} y={margin.top + innerH - h} width={barW} height={h} rx={4} className={styles.bar} />
                <text x={x + barW / 2} y={margin.top + innerH - h - 5} className={styles.barValue} textAnchor="middle">{formatTick(bar.value)}</text>
                <text x={x + barW / 2} y={height - margin.bottom + 17} className={styles.tick} textAnchor="middle">{bar.label}</text>
              </g>
            );
          })}
          <line x1={margin.left} y1={margin.top + innerH} x2={width - margin.right} y2={margin.top + innerH} className={styles.axis} />
        </svg>
      </div>
    );
  }

  if (!points.length) return null;

  const width = 720;
  const height = 340;
  const margin = { left: 48, right: 18, top: 18, bottom: 38 };
  let xMin = Math.min(...points.map((point) => point.x));
  let xMax = Math.max(...points.map((point) => point.x));
  let yValues = points.map((point) => point.y).sort((a, b) => a - b);
  if (chart === 'line' && yValues.length > 40) {
    const low = yValues[Math.floor(yValues.length * 0.02)];
    const high = yValues[Math.floor(yValues.length * 0.98)];
    yValues = [low, high];
  }
  let yMin = Math.min(...yValues, 0);
  let yMax = Math.max(...yValues, 0);
  if (unitCircle) {
    xMin = Math.min(xMin, -1.15);
    xMax = Math.max(xMax, 1.15);
    yMin = Math.min(yMin, -1.15);
    yMax = Math.max(yMax, 1.15);
  }
  if (xMax - xMin < 1e-9) { xMin -= 1; xMax += 1; }
  if (yMax - yMin < 1e-9) { yMin -= 1; yMax += 1; }
  const padX = (xMax - xMin) * 0.06;
  const padY = (yMax - yMin) * 0.08;
  xMin -= padX; xMax += padX; yMin -= padY; yMax += padY;

  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;
  const sx = (x: number) => margin.left + ((x - xMin) / (xMax - xMin)) * innerW;
  const sy = (y: number) => margin.top + ((yMax - y) / (yMax - yMin)) * innerH;
  const path = points.map((point, index) => (index === 0 ? 'M' : 'L') + sx(point.x).toFixed(2) + ' ' + sy(point.y).toFixed(2)).join(' ');
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const zeroX = xMin <= 0 && xMax >= 0 ? sx(0) : null;
  const zeroY = yMin <= 0 && yMax >= 0 ? sy(0) : null;

  return (
    <div className={styles.chartWrap}>
      <svg viewBox={'0 0 ' + width + ' ' + height} className={styles.chart} role="img" aria-label="Graph of the calculated values">
        {ticks.map((fraction) => {
          const x = margin.left + innerW * fraction;
          const y = margin.top + innerH * (1 - fraction);
          return (
            <g key={fraction}>
              <line x1={x} y1={margin.top} x2={x} y2={margin.top + innerH} className={styles.gridLine} />
              <line x1={margin.left} y1={y} x2={width - margin.right} y2={y} className={styles.gridLine} />
              <text x={x} y={height - margin.bottom + 16} className={styles.tick} textAnchor="middle">{formatTick(xMin + (xMax - xMin) * fraction)}</text>
              <text x={margin.left - 8} y={y + 4} className={styles.tick} textAnchor="end">{formatTick(yMin + (yMax - yMin) * fraction)}</text>
            </g>
          );
        })}
        {zeroX !== null ? <line x1={zeroX} y1={margin.top} x2={zeroX} y2={margin.top + innerH} className={styles.axis} /> : null}
        {zeroY !== null ? <line x1={margin.left} y1={zeroY} x2={width - margin.right} y2={zeroY} className={styles.axis} /> : null}
        {asymptotes.map((x, index) => (
          <line key={'asymptote-' + index} x1={sx(x)} y1={margin.top} x2={sx(x)} y2={margin.top + innerH} className={styles.asymptote} />
        ))}
        {unitCircle ? (
          <ellipse cx={sx(0)} cy={sy(0)} rx={Math.abs(sx(1) - sx(0))} ry={Math.abs(sy(0) - sy(1))} className={styles.circle} />
        ) : null}
        {chart === 'polygon' ? <polygon points={points.map((point) => sx(point.x) + ',' + sy(point.y)).join(' ')} className={styles.polygon} /> : null}
        {chart === 'line' ? <path d={path} className={styles.line} /> : null}
        {chart === 'scatter' || chart === 'polygon' ? points.map((point, index) => (
          <g key={'point-' + index}>
            <circle cx={sx(point.x)} cy={sy(point.y)} r={5} className={styles.point} />
            {point.label ? <text x={sx(point.x) + 8} y={sy(point.y) - 8} className={styles.pointLabel}>{point.label}</text> : null}
          </g>
        )) : null}
      </svg>
    </div>
  );
}

function FeatureSummary({ value }: { value: Record<string, unknown> }) {
  const features = value.features && typeof value.features === 'object' ? value.features as Record<string, unknown> : null;
  if (!features) return null;
  const rows: Array<[string, unknown]> = [];
  if (features.amplitude !== null && features.amplitude !== undefined) rows.push(['Amplitude', features.amplitude]);
  if (features.period !== null && features.period !== undefined) rows.push(['Period', features.period + '°']);
  if (features.phaseShift !== null && features.phaseShift !== undefined) rows.push(['Phase shift', features.phaseShift + '°']);
  if (features.verticalShift !== null && features.verticalShift !== undefined) rows.push(['Vertical shift', features.verticalShift]);
  if (features.range !== null && features.range !== undefined) rows.push(['Range', Array.isArray(features.range) ? '[' + features.range.join(', ') + ']' : features.range]);
  if (!rows.length) return null;
  return (
    <dl className={styles.features}>
      {rows.map(([label, item]) => <div key={label}><dt>{label}</dt><dd>{String(item)}</dd></div>)}
    </dl>
  );
}

export function MathsLabPage({ labId }: { labId: string }) {
  const lab = MATHS_LABS[labId] as MathsLab | undefined;
  const modelMeta = MATHS_LAB_MODELS[labId];
  const topic = mathsTopicForLab(labId);
  const modelKey = modelMeta?.modelKey ?? null;
  const modelApi = modelKey ? MATHS_MODEL_API[modelKey] : undefined;
  const [readyFile, setReadyFile] = useState('');
  const [failedFile, setFailedFile] = useState('');
  const [loadError, setLoadError] = useState('');
  const [requestedFunctionName, setRequestedFunctionName] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState('');
  const [resultValue, setResultValue] = useState<unknown>(null);
  const [runError, setRunError] = useState('');
  const [running, setRunning] = useState(false);
  const autoRan = useRef('');
  const runtimeReady = Boolean(modelMeta?.modelFile && readyFile === modelMeta.modelFile);
  const runtimeError = modelMeta?.modelFile
    ? (failedFile === modelMeta.modelFile ? loadError : '')
    : 'This experiment does not currently have a standalone numerical model attached.';

  useEffect(() => {
    const file = modelMeta?.modelFile;
    if (!file) return;
    let cancelled = false;
    void ensureModel(file).then(() => {
      if (!cancelled) setReadyFile(file);
    }).catch((error) => {
      if (!cancelled) {
        setFailedFile(file);
        setLoadError(error instanceof Error ? error.message : String(error));
      }
    });
    return () => { cancelled = true; };
  }, [modelMeta?.modelFile]);

  const runtime = (typeof window !== 'undefined'
    ? (window as Window & { NERDLYY?: ModelRuntime }).NERDLYY
    : undefined);
  const functions = runtimeReady && modelKey ? runtime?.maths?.[modelKey] : undefined;
  const functionNames = useMemo(() => {
    const fromApi = Object.keys(modelApi?.functions ?? {});
    return fromApi.filter((name) => typeof functions?.[name] === 'function');
  }, [functions, modelApi]);

  const preferredFunction = LAB_DEFAULT_FUNCTIONS[labId] ?? '';
  const functionName = functionNames.includes(requestedFunctionName)
    ? requestedFunctionName
    : functionNames.includes(preferredFunction)
      ? preferredFunction
      : functionNames[0] ?? '';
  const descriptor = functionName ? modelApi?.functions[functionName] : undefined;
  const fields = useMemo(() => buildFields(modelKey ?? '', functionName, descriptor), [modelKey, functionName, descriptor]);

  const runModel = useCallback(() => {
    if (!functionName || !functions?.[functionName] || !descriptor) return;
    setRunning(true);
    setRunError('');
    try {
      const args = fields.map((field) => parseField(field, values[field.key] ?? field.defaultValue));
      const model = functions[functionName];
      const output = Reflect.apply(model, functions, args);
      setResultValue(output);
      setResult(serialise(output));
    } catch (error) {
      setResultValue(null);
      setResult('');
      setRunError(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  }, [descriptor, fields, functionName, functions, setResult, setResultValue, setRunError, setRunning, values]);

  useEffect(() => {
    if (!runtimeReady || !functionName) return;
    const key = (modelKey ?? '') + ':' + functionName;
    if (autoRan.current === key) return;
    autoRan.current = key;
    const timer = window.setTimeout(runModel, 0);
    return () => window.clearTimeout(timer);
  }, [runtimeReady, functionName, modelKey, runModel]);

  if (!lab) {
    return (
      <div className={styles.missing}>
        <h1>Experiment not found</h1>
        <p>This experiment is not part of the Maths laboratory catalogue.</p>
        <ButtonLink to="/maths/labs">Back to Maths labs</ButtonLink>
      </div>
    );
  }

  const resetFields = () => {
    if (!descriptor) return;
    setValues((previous) => {
      const next = { ...previous };
      fields.forEach((field) => { next[field.key] = field.defaultValue; });
      return next;
    });
    setResult('');
    setResultValue(null);
    setRunError('');
  };

  const chartValue = resultValue && typeof resultValue === 'object' ? resultValue as Record<string, unknown> : null;

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}>
          <Link href="/maths">Maths</Link><span>/</span>
          <Link href="/maths/labs">Laboratories</Link><span>/</span><span><RichText value={lab.name} /></span>
        </div>

        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Maths laboratory · <RichText value={lab.sims} /></p>
            <h1><RichText value={lab.name} /></h1>
            <p><RichText value={lab.short} /></p>
            <div className={styles.tags}>
              <span>Interactive model</span>
              {lab.flagship ? <span>Flagship experiment</span> : null}
              {topic ? <span>Chapter {topic.num?.split('.')[0]}</span> : null}
            </div>
          </div>
          <ButtonLink to="/maths/curriculum" variant="secondary" icon={<BookOpen size={16} />}>Back to syllabus</ButtonLink>
        </header>
        <FocusQuickAdd title={lab.name} subject='mathematics' resourceType='lab' resourceId={labId} resourceUrl={'/maths/labs/' + labId} />

        <div className={styles.labGrid}>
          <section className={styles.main}>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><p className={styles.kicker}>Experiment model</p><h2>Interactive maths workbench</h2></div>
                <span className={styles.status} data-ready={runtimeReady}>{runtimeReady ? 'Engine ready' : 'Loading engine'}</span>
              </div>
              <p className={styles.summary}><RichText value={lab.summary} /></p>

              {runtimeError ? (
                <div className={styles.notice}>
                  <strong>Model unavailable</strong>
                  <p>{runtimeError}</p>
                </div>
              ) : (
                <>
                  <div className={styles.functionBar}>
                    <label htmlFor="maths-model-function">Maths function</label>
                    <select id="maths-model-function" value={functionName} onChange={(event) => { setRequestedFunctionName(event.target.value); setResult(''); setResultValue(null); setRunError(''); }} disabled={!runtimeReady || functionNames.length === 0}>
                      {functionNames.map((name) => <option key={name} value={name}>{name}</option>)}
                    </select>
                  </div>
                  {runtimeReady && functionNames.length === 0 ? (
                    <div className={styles.notice}><strong>Model loaded</strong><p>This model exposes structured operations rather than simple scalar inputs. The original solver is loaded, but this generic workbench has no safe scalar form for it yet.</p></div>
                  ) : null}
                  <div className={styles.fields}>
                    {fields.map((field) => (
                      <label className={styles.field} key={field.key}>
                        <span>{field.param}{field.kind === 'number' ? ' (numeric)' : field.kind === 'json' ? ' (JSON)' : ' (text)'}</span>
                        {field.kind === 'json' ? (
                          <textarea
                            value={values[field.key] ?? field.defaultValue}
                            onChange={(event) => setValues((prev) => ({ ...prev, [field.key]: event.target.value }))}
                            rows={4}
                            spellCheck={false}
                          />
                        ) : (
                          <input
                            type={field.kind === 'number' ? 'number' : 'text'}
                            step={field.kind === 'number' ? 'any' : undefined}
                            value={values[field.key] ?? field.defaultValue}
                            onChange={(event) => setValues((prev) => ({ ...prev, [field.key]: event.target.value }))}
                          />
                        )}
                      </label>
                    ))}
                  </div>
                  {descriptor ? <p className={styles.functionHint}>Uses the browser maths model <code>{modelKey}.{functionName}()</code>. Parameters are passed to the engine without re-implementing the mathematics in the page.</p> : null}
                  <div className={styles.actions}>
                    <Button onClick={runModel} disabled={!runtimeReady || !functionName || running} icon={<Play size={16} />}>{running ? 'Calculating…' : 'Run calculation'}</Button>
                    <Button variant="secondary" onClick={resetFields} disabled={!descriptor} icon={<RefreshCw size={15} />}>Reset values</Button>
                  </div>
                  {runError ? <div className={styles.error}>{runError}</div> : null}
                  {result ? (
                    <div className={styles.result}>
                      <div className={styles.resultHead}><strong>Calculated result</strong><Button size="md" variant="ghost" onClick={() => { setResult(''); setResultValue(null); }}>Clear</Button></div>
                      <p className={styles.resultValue} aria-live="polite">{formatResult(resultValue)}</p>
                      {chartValue ? <Chart value={chartValue} /> : null}
                      {chartValue ? <FeatureSummary value={chartValue} /> : null}
                      <details className={styles.raw}><summary>Raw engine output</summary><pre>{result}</pre></details>
                    </div>
                  ) : null}
                </>
              )}
            </section>
            <section className={styles.panel}>
              <p className={styles.kicker}>Understand the model</p>
              <h2>What this experiment demonstrates</h2>
              <p className={styles.summary}><RichText value={lab.summary} /></p>
              {topic ? <ButtonLink to={'/maths/lessons/' + topic.id} variant="secondary">Review: <RichText value={topic.name} /></ButtonLink> : null}
            </section>
          </section>

          <aside className={styles.aside}>
            <div className={styles.panel}>
              <div className={styles.asideHead}><FlaskConical size={18} /><h2>Experiment details</h2></div>
              <p><RichText value={lab.short} /></p>
              <dl>
                <div><dt>Simulation</dt><dd><RichText value={lab.sims} /></dd></div>
                <div><dt>Model module</dt><dd>{modelKey ?? 'Not mapped'}</dd></div>
                <div><dt>Functions</dt><dd>{functionNames.length || '—'}</dd></div>
              </dl>
            </div>
            <div className={styles.panel}>
              <div className={styles.asideHead}><Sigma size={18} /><h2>More learning</h2></div>
              <Link href="/maths/labs">All Maths labs <ArrowRight size={14} /></Link>
              <Link href="/maths/curriculum">Maths syllabus <ArrowRight size={14} /></Link>
              <Link href="/maths/formulas">Formula library <ArrowRight size={14} /></Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
