import { performance } from 'node:perf_hooks';
import { SessionCoordinator } from '../dist/index.js';

const events = [];
const coordinator = new SessionCoordinator({ sessionId: 'perf', participants: { text: { execute: () => ({ ok: true }) } } });
coordinator.subscribe((event) => events.push(event));
const action = { version: '1', id: 'a', capability: 'text', command: 'text.append', payload: { text: 'x' }, failurePolicy: 'continue' };
const start = performance.now();
for (let index = 0; index < 1_000; index += 1) {
  await coordinator.submit({ version: '1', turnId: `t-${index}`, requestId: `r-${index}`, actions: [{ ...action, id: `a-${index}` }] });
}
const elapsedMs = performance.now() - start;
if (events.length !== 5_000 || elapsedMs > 5_000) throw new Error(`Session Sync perf check failed: ${events.length} events, ${elapsedMs.toFixed(1)}ms`);
console.log(JSON.stringify({ turns: 1_000, events: events.length, elapsedMs: Number(elapsedMs.toFixed(1)) }));
await coordinator.close();
