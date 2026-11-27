'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, FlaskConical, Play, RefreshCw } from 'lucide-react';
import { Button, ButtonLink } from '../../../components/ui/Button';
import {
  PHYSICS_LABS,
  PHYSICS_LAB_MODELS,
  PHYSICS_MODEL_API,
  physicsTopicForLab,
  type PhysicsLab,
  type PhysicsModelFunction,
} from '../physicsData';
import styles from './PhysicsLabPage.module.css';

type ModelFunction = (...args: unknown[]) => unknown;
type ModelRuntime = {
  physics?: Record<string, Record<string, ModelFunction>>;
};
type ArgumentField = {
  key: string;
  param: string;
  kind: 'number' | 'text' | 'json';
  defaultValue: string;
};

const loadedModels = new Map<string, Promise<void>>();

function ensureModel(file: string): Promise<void> {
  const existing = loadedModels.get(file);
  if (existing) return existing;
  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/physics-models/' + encodeURIComponent(file);
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('The physics model could not be loaded.'));
    document.head.appendChild(script);
  });
  loadedModels.set(file, promise);
  promise.catch(() => loadedModels.delete(file));
  return promise;
}

function isStructuredParam(name: string): boolean {
  return /^(p|raw|params|config|cfg|state|st|geometry|segments|points|data|equation|exp|sym|id|type|kind|name|mode|particle|planet)$/i.test(name);
}

function isTextParam(name: string): boolean {
  return /^(sym|id|type|kind|name|mode|particle|planet|unit|component)$/i.test(name);
}

function defaultArgument(model: string, functionName: string, param: string): { kind: ArgumentField['kind']; value: string } {
  if (isTextParam(param)) {
    const defaults: Record<string, string> = {
      type: 'resistor', component: 'resistor', particle: 'electron', planet: 'earth', unit: 'm',
      sym: 'N', id: 'default', name: 'object', mode: 'normal', kind: 'scalar',
    };
    return { kind: 'text', value: defaults[param] ?? 'default' };
  }
  if (isStructuredParam(param)) {
    let value: Record<string, unknown>;
    if (model === 'projectile') value = { v0: 20, angleDeg: 45, height: 0, g: 9.81, headingDeg: 0 };
    else if (model === 'lorentz3d') value = { particle: 'electron', speed: 1000000, angleDeg: 45, bField: 0.01 };
    else if (model === 'orbit3d') value = { planet: 'earth', altitude: 400000, inclinationDeg: 51.6 };
    else if (model === 'gyro3d') value = { mass: 1, radius: 0.1, spin: 100, tiltDeg: 15, g: 9.81 };
    else if (functionName.toLowerCase().includes('analy')) value = { m: 2, g: 9.81, mu: 0.2, v0: 10, angleDeg: 30, distance: 5 };
    else value = { value: 1 };
    return { kind: isTextParam(param) ? 'text' : 'json', value: JSON.stringify(value, null, 2) };
  }
  const p = param.toLowerCase();
  let value: number;
  if (/angle|theta|tilt|inclination/.test(p)) value = 45;
  else if (/(^|_)g$|gravity/.test(p)) value = 9.81;
  else if (/mass|time|period|length|radius|distance|height|area|resistance|voltage|force|speed|velocity|v0|temp|temperature|frequency|omega|pressure|density|charge|current|power/.test(p)) value = 2;
  else value = 1;
  if (/voltage|volt|supply/.test(p)) value = 12;
  if (/speed|velocity|v0|omega|frequency/.test(p)) value = 10;
  if (/temperature|temp/.test(p)) value = 300;
  if (/time|period/.test(p)) value = 2;
  return { kind: 'number', value: String(value) };
}

function buildFields(model: string, functionName: string, descriptor: PhysicsModelFunction | undefined): ArgumentField[] {
  if (!descriptor) return [];
  return descriptor.params.map((param, index) => {
    const def = defaultArgument(model, functionName, param);
    return { key: functionName + ':' + index, param, kind: def.kind, defaultValue: def.value };
  });
}

function serialise(value: unknown): string {
  if (typeof value === 'undefined') return 'undefined';
  if (typeof value === 'number' && !Number.isFinite(value)) return String(value);
  try {
    const json = JSON.stringify(value, null, 2);
    if (typeof json === 'string') return json.length > 12000 ? json.slice(0, 12000) + '\n… output truncated' : json;
  } catch {
    // Fall through to String for non-serialisable engine results.
  }
  return String(value);
}

export function PhysicsLabPage({ labId }: { labId: string }) {
  const lab = PHYSICS_LABS[labId] as PhysicsLab | undefined;
  const modelMeta = PHYSICS_LAB_MODELS[labId];
  const topic = physicsTopicForLab(labId);
  const modelKey = modelMeta?.modelKey ?? null;
  const modelApi = modelKey ? PHYSICS_MODEL_API[modelKey] : undefined;
  const [readyFile, setReadyFile] = useState('');
  const [failedFile, setFailedFile] = useState('');
  const [loadError, setLoadError] = useState('');
  const [requestedFunctionName, setRequestedFunctionName] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState('');
  const [runError, setRunError] = useState('');
  const [running, setRunning] = useState(false);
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
  const functions = runtimeReady && modelKey ? runtime?.physics?.[modelKey] : undefined;
  const functionNames = useMemo(() => {
    const fromApi = Object.keys(modelApi?.functions ?? {});
    return fromApi.filter((name) => typeof functions?.[name] === 'function');
  }, [functions, modelApi]);

  const functionName = functionNames.includes(requestedFunctionName)
    ? requestedFunctionName
    : functionNames[0] ?? '';
  const descriptor = functionName ? modelApi?.functions[functionName] : undefined;
  const fields = useMemo(() => buildFields(modelKey ?? '', functionName, descriptor), [modelKey, functionName, descriptor]);

  if (!lab) {
    return (
      <div className={styles.missing}>
        <h1>Experiment not found</h1>
        <p>This experiment is not part of the Physics laboratory catalogue.</p>
        <ButtonLink to="/physics/labs">Back to Physics labs</ButtonLink>
      </div>
    );
  }

  const runModel = () => {
    if (!functionName || !functions?.[functionName] || !descriptor) return;
    setRunning(true);
    setRunError('');
    setResult('');
    try {
      const args = fields.map((field) => {
        const value = values[field.key] ?? '';
        if (field.kind === 'number') {
          const parsed = Number(value);
          if (!Number.isFinite(parsed)) throw new Error('Enter a valid finite number for ' + field.param + '.');
          return parsed;
        }
        if (field.kind === 'json') {
          try {
            return JSON.parse(value) as unknown;
          } catch {
            throw new Error('The ' + field.param + ' field must contain valid JSON.');
          }
        }
        return value;
      });
      const model = functions[functionName];
      const output = Reflect.apply(model, functions, args);
      setResult(serialise(output));
    } catch (error) {
      setRunError(error instanceof Error ? error.message : String(error));
    } finally {
      setRunning(false);
    }
  };

  const resetFields = () => {
    if (!descriptor) return;
    setValues((previous) => {
      const next = { ...previous };
      fields.forEach((field) => { next[field.key] = field.defaultValue; });
      return next;
    });
    setResult('');
    setRunError('');
  };

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.crumbs}>
          <Link href="/physics">Physics</Link><span>/</span>
          <Link href="/physics/labs">Laboratories</Link><span>/</span><span>{lab.name}</span>
        </div>

        <header className={styles.hero}>
          <div>
            <p className={styles.eyebrow}>Physics laboratory · {lab.sims}</p>
            <h1>{lab.name}</h1>
            <p>{lab.short}</p>
            <div className={styles.tags}>
              <span>{lab.status === 'complete' ? 'Model complete' : lab.status}</span>
              {lab.flagship ? <span>Flagship experiment</span> : null}
              {lab.supplemental ? <span>Supplemental</span> : null}
            </div>
          </div>
          <ButtonLink to="/physics/curriculum" variant="secondary" icon={<BookOpen size={16} />}>Back to syllabus</ButtonLink>
        </header>

        <div className={styles.labGrid}>
          <main className={styles.main}>
            <section className={styles.panel}>
              <div className={styles.panelHead}>
                <div><p className={styles.kicker}>Experiment model</p><h2>Interactive physics workbench</h2></div>
                <span className={styles.status} data-ready={runtimeReady}>{runtimeReady ? 'Engine ready' : 'Loading engine'}</span>
              </div>
              <p className={styles.summary}>{lab.summary}</p>

              {runtimeError ? (
                <div className={styles.notice}>
                  <strong>Model unavailable</strong>
                  <p>{runtimeError}</p>
                </div>
              ) : (
                <>
                  <div className={styles.functionBar}>
                    <label htmlFor="physics-model-function">Physics function</label>
                    <select id="physics-model-function" value={functionName} onChange={(event) => { setRequestedFunctionName(event.target.value); setResult(''); setRunError(''); }} disabled={!runtimeReady || functionNames.length === 0}>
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
                            rows={5}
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
                  {descriptor ? <p className={styles.functionHint}>Uses the original Nerdlyy equation model <code>{modelKey}.{functionName}()</code>. Parameters are passed to the model without re-implementing the physics.</p> : null}
                  <div className={styles.actions}>
                    <Button onClick={runModel} disabled={!runtimeReady || !functionName || running} icon={<Play size={16} />}>{running ? 'Calculating…' : 'Run calculation'}</Button>
                    <Button variant="secondary" onClick={resetFields} disabled={!descriptor} icon={<RefreshCw size={15} />}>Reset values</Button>
                  </div>
                  {runError ? <div className={styles.error}>{runError}</div> : null}
                  {result ? <div className={styles.result}><div><strong>Calculated result</strong><Button size="md" variant="ghost" onClick={() => setResult('')}>Clear</Button></div><pre>{result}</pre></div> : null}
                </>
              )}
            </section>
            <section className={styles.panel}>
              <p className={styles.kicker}>Understand the model</p>
              <h2>What this experiment demonstrates</h2>
              <p className={styles.summary}>{lab.summary}</p>
              {topic ? <ButtonLink to={'/physics/lessons/' + topic.id} variant="secondary">Review: {topic.name}</ButtonLink> : null}
            </section>
          </main>

          <aside className={styles.aside}>
            <div className={styles.panel}>
              <div className={styles.asideHead}><FlaskConical size={18} /><h2>Experiment details</h2></div>
              <p>{lab.short}</p>
              <dl>
                <div><dt>Simulation</dt><dd>{lab.sims}</dd></div>
                <div><dt>Model module</dt><dd>{modelKey ?? 'Not mapped'}</dd></div>
                <div><dt>Functions</dt><dd>{functionNames.length || '—'}</dd></div>
              </dl>
            </div>
            <div className={styles.panel}>
              <h2>More learning</h2>
              <Link href="/physics/labs">All Physics labs <ArrowRight size={14} /></Link>
              <Link href="/physics/curriculum">Physics syllabus <ArrowRight size={14} /></Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
