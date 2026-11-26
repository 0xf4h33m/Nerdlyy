import { describe, expect, it, vi } from 'vitest';
import { Type } from 'typebox';
import { AiSystem, AiSystemError, ENGINE_PACKAGE_MANIFEST, type EngineId, type EngineModule } from '../src/index.js';

function module(id: EngineId, options: Partial<EngineModule> = {}): EngineModule {
  return {
    id, packageName: ENGINE_PACKAGE_MANIFEST[id].packageName, packageVersion: '1.0.0',
    runtime: ENGINE_PACKAGE_MANIFEST[id].defaultRuntime,
    capabilities: [], ...options,
  };
}

const stringCapability = {
  name: 'demo.echo', inputSchema: Type.String(), outputSchema: Type.String(),
  execute: (value: unknown) => value,
};

describe('AiSystem composition', () => {
  it('starts a partial server composition and executes a versioned capability', async () => {
    const system = new AiSystem({ systemId: 'server-demo', runtime: 'server', engines: [module('text', { capabilities: [stringCapability] })] });
    const events: string[] = [];
    system.subscribe((event) => events.push(event.type));
    expect((await system.start()).engines).toHaveLength(1);
    expect(await system.execute('demo.echo', 'hello', { requestId: 'request-1' })).toBe('hello');
    expect(events).toEqual(['engine.started', 'system.started', 'capability.started', 'capability.completed']);
    await system.close();
    expect(system.snapshot.state).toBe('stopped');
  });

  it('composes browser and server subsets independently and enforces runtime separation', () => {
    expect(() => new AiSystem({ systemId: 'bad-runtime', runtime: 'server', engines: [module('renderer')] })).toThrowError(AiSystemError);
    expect(() => new AiSystem({ systemId: 'server-browser-brain', runtime: 'browser', engines: [module('brain', { runtime: 'shared' })] })).toThrowError(AiSystemError);
    expect(new AiSystem({ systemId: 'browser-subset', runtime: 'browser', engines: [module('renderer')] }).snapshot.engines).toHaveLength(1);
  });

  it('validates package metadata, duplicate engines, and duplicate capability names', () => {
    expect(() => new AiSystem({ systemId: 'bad-metadata', runtime: 'server', engines: [module('text', { packageVersion: 'latest' })] })).toThrowError(AiSystemError);
    const system = new AiSystem({ systemId: 'duplicates', runtime: 'server', engines: [module('text', { capabilities: [stringCapability] })] });
    expect(() => system.registerEngine(module('text'))).toThrowError(AiSystemError);
    expect(() => system.registerEngine(module('learning', { capabilities: [stringCapability] }))).toThrowError(AiSystemError);
  });

  it('starts modules in dependency order and stops them in reverse', async () => {
    const calls: string[] = [];
    const system = new AiSystem({ systemId: 'ordered', runtime: 'server', engines: [
      module('learning', { dependencies: ['brain'], start: () => { calls.push('learning:start'); }, stop: () => { calls.push('learning:stop'); } }),
      module('brain', { start: () => { calls.push('brain:start'); }, stop: () => { calls.push('brain:stop'); } }),
    ] });
    await system.start();
    await system.close();
    expect(calls).toEqual(['brain:start', 'learning:start', 'learning:stop', 'brain:stop']);
  });

  it('reports missing dependencies and cycles without leaving startup locked', async () => {
    const missing = new AiSystem({ systemId: 'missing-dep', runtime: 'server', engines: [module('learning', { dependencies: ['brain'] })] });
    await expect(missing.start()).rejects.toMatchObject({ code: 'MISSING_DEPENDENCY' });
    expect(missing.snapshot.state).toBe('failed');
    await missing.close();
    const cycle = new AiSystem({ systemId: 'cycle', runtime: 'server', engines: [
      module('brain', { dependencies: ['learning'] }), module('learning', { dependencies: ['brain'] }),
    ] });
    await expect(cycle.start()).rejects.toMatchObject({ code: 'DEPENDENCY_CYCLE' });
    await cycle.close();
  });

  it('rolls back started modules when a later engine fails', async () => {
    const calls: string[] = [];
    const system = new AiSystem({ systemId: 'rollback', runtime: 'server', engines: [
      module('brain', { start: () => { calls.push('brain:start'); }, stop: () => { calls.push('brain:stop'); } }),
      module('learning', { dependencies: ['brain'], start: () => { throw new Error('secret details'); } }),
    ] });
    await expect(system.start()).rejects.toMatchObject({ code: 'ENGINE_FAILED' });
    expect(calls).toEqual(['brain:start', 'brain:stop']);
    expect(system.snapshot.state).toBe('failed');
  });

  it('validates input and output schemas and rejects non-JSON data', async () => {
    const system = new AiSystem({ systemId: 'validation', runtime: 'server', engines: [module('text', { capabilities: [{
      name: 'demo.number', inputSchema: Type.Number(), outputSchema: Type.Number(), execute: () => 'not a number',
    }] })] });
    await system.start();
    await expect(system.execute('demo.number', 'x', { requestId: 'request-bad-input' })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await expect(system.execute('demo.number', 1, { requestId: 'request-bad-output' })).rejects.toMatchObject({ code: 'INVALID_OUTPUT' });
    const cyclic: Record<string, unknown> = {}; cyclic['self'] = cyclic;
    await expect(system.execute('demo.number', cyclic, { requestId: 'request-cycle' })).rejects.toMatchObject({ code: 'INVALID_INPUT' });
    await system.close();
  });

  it('times out non-cooperative handlers, emits a normalized failure, then remains usable', async () => {
    const events: string[] = [];
    const system = new AiSystem({ systemId: 'timeouts', runtime: 'server', engines: [module('text', { capabilities: [
      { name: 'demo.slow', inputSchema: Type.Null(), outputSchema: Type.Null(), execute: () => new Promise(() => {}) },
      { name: 'demo.fast', inputSchema: Type.Null(), outputSchema: Type.String(), execute: () => 'ok' },
    ] })] });
    system.subscribe((event) => { if (event.type.startsWith('capability.')) events.push(event.type); });
    await system.start();
    await expect(system.execute('demo.slow', null, { requestId: 'request-slow', timeoutMs: 5 })).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(await system.execute('demo.fast', null, { requestId: 'request-fast' })).toBe('ok');
    expect(events).toEqual(['capability.started', 'capability.failed', 'capability.started', 'capability.completed']);
    await system.close();
  });

  it('enforces backpressure, unique active request IDs, cancellation, and close cleanup', async () => {
    let notifyStarted!: () => void;
    const started = new Promise<void>((resolve) => { notifyStarted = resolve; });
    const system = new AiSystem({ systemId: 'capacity', runtime: 'server', maxConcurrentCalls: 1, engines: [module('text', { capabilities: [{
      name: 'demo.wait', inputSchema: Type.Null(), outputSchema: Type.String(), execute: async (_value, context) => {
        notifyStarted();
        await new Promise<void>((resolve) => context.signal.addEventListener('abort', () => resolve(), { once: true }));
        throw new Error('cancelled');
      },
    }] })] });
    await system.start();
    const active = system.execute('demo.wait', null, { requestId: 'request-active' });
    await started;
    await expect(system.execute('demo.wait', null, { requestId: 'request-active' })).rejects.toMatchObject({ code: 'DUPLICATE_REQUEST' });
    await expect(system.execute('demo.wait', null, { requestId: 'request-full' })).rejects.toMatchObject({ code: 'BACKPRESSURE' });
    const closing = system.close();
    await expect(active).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    await closing;
    expect(system.snapshot.activeRequests).toBe(0);
    expect(system.snapshot.state).toBe('stopped');
  });

  it('honors an already aborted startup signal and makes lifecycle order deterministic', async () => {
    const start = vi.fn();
    const system = new AiSystem({ systemId: 'startup-cancel', runtime: 'server', engines: [module('brain', { start })] });
    const controller = new AbortController(); controller.abort();
    await expect(system.start(controller.signal)).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    expect(start).not.toHaveBeenCalled();
    expect(system.snapshot.state).toBe('failed');
  });

  it('bounds a stalled lifecycle hook and remains closable', async () => {
    const system = new AiSystem({
      systemId: 'stalled-start', runtime: 'server', lifecycleTimeoutMs: 20,
      engines: [module('brain', { start: () => new Promise(() => {}) })],
    });
    await expect(system.start()).rejects.toMatchObject({ code: 'TIMEOUT' });
    expect(system.snapshot.state).toBe('failed');
    await system.close();
    expect(system.snapshot.state).toBe('stopped');
  });

  it('cancels a stalled lifecycle hook when startup is aborted', async () => {
    const system = new AiSystem({
      systemId: 'stalled-cancel', runtime: 'server', lifecycleTimeoutMs: 30_000,
      engines: [module('brain', { start: () => new Promise(() => {}) })],
    });
    const controller = new AbortController();
    const starting = system.start(controller.signal);
    controller.abort();
    await expect(starting).rejects.toMatchObject({ code: 'REQUEST_CANCELLED' });
    await system.close();
  });

  it('keeps capability bookkeeping consistent when the event clock throws', async () => {
    let failClock = true;
    const system = new AiSystem({
      systemId: 'clock-failure', runtime: 'server',
      now: () => { if (failClock) throw new Error('clock offline'); return 1; },
      engines: [module('text', { capabilities: [stringCapability] })],
    });
    await system.start();
    failClock = false;
    expect(await system.execute('demo.echo', 'ok', { requestId: 'request-clock' })).toBe('ok');
    expect(system.snapshot.activeRequests).toBe(0);
    await system.close();
  });
});
