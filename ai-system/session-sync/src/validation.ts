import { Value } from 'typebox/value';
import { SessionTurnPlanSchema, type JsonData, type SessionTurnPlan } from './contracts.js';
import { SessionSyncError } from './errors.js';

const MAX_JSON_CHARACTERS = 65_536;

export function assertJsonData(value: unknown, label: string): asserts value is JsonData {
  const ancestors = new Set<object>();
  let nodes = 0;
  const visit = (item: unknown, depth: number): void => {
    nodes += 1;
    if (nodes > 20_000 || depth > 24) throw new SessionSyncError('INVALID_PLAN', `${label} exceeds safe data limits.`);
    if (item === null || typeof item === 'string' || typeof item === 'boolean') return;
    if (typeof item === 'number' && Number.isFinite(item)) return;
    if (typeof item !== 'object') throw new SessionSyncError('INVALID_PLAN', `${label} must contain JSON data only.`);
    if (ancestors.has(item)) throw new SessionSyncError('INVALID_PLAN', `${label} cannot contain cycles.`);
    const isArray = Array.isArray(item);
    const prototype = Object.getPrototypeOf(item) as object | null;
    if ((!isArray && prototype !== Object.prototype && prototype !== null)
      || (isArray && prototype !== Array.prototype && prototype !== null)) {
      throw new SessionSyncError('INVALID_PLAN', `${label} must use plain objects.`);
    }
    ancestors.add(item);
    if (isArray) {
      for (let index = 0; index < item.length; index += 1) {
        const descriptor = Object.getOwnPropertyDescriptor(item, String(index));
        if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) {
          throw new SessionSyncError('INVALID_PLAN', `${label} cannot contain sparse arrays or accessors.`);
        }
        visit(descriptor.value, depth + 1);
      }
      for (const key of Reflect.ownKeys(item)) {
        if (typeof key !== 'string' || (key !== 'length' && !/^(0|[1-9][0-9]*)$/.test(key))) {
          throw new SessionSyncError('INVALID_PLAN', `${label} array contains a non-index property.`);
        }
      }
    } else {
      for (const key of Reflect.ownKeys(item)) {
        if (typeof key !== 'string') throw new SessionSyncError('INVALID_PLAN', `${label} cannot contain symbol keys.`);
        const descriptor = Object.getOwnPropertyDescriptor(item, key);
        if (!descriptor || !('value' in descriptor) || !descriptor.enumerable) {
          throw new SessionSyncError('INVALID_PLAN', `${label} cannot contain accessors or hidden properties.`);
        }
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
          throw new SessionSyncError('INVALID_PLAN', `${label} contains a reserved object key.`);
        }
        visit(descriptor.value, depth + 1);
      }
    }
    ancestors.delete(item);
  };
  visit(value, 0);
  let serialized: string;
  try { serialized = JSON.stringify(value); }
  catch (error) { throw new SessionSyncError('INVALID_PLAN', `${label} cannot be serialized.`, { cause: error }); }
  if (serialized === undefined || serialized.length > MAX_JSON_CHARACTERS) {
    throw new SessionSyncError('INVALID_PLAN', `${label} exceeds the maximum serialized size.`);
  }
}

export function validateTurnPlan(value: unknown): SessionTurnPlan {
  assertJsonData(value, 'Turn plan');
  let canonical: unknown;
  try { canonical = JSON.parse(JSON.stringify(value)); }
  catch (error) { throw new SessionSyncError('INVALID_PLAN', 'Turn plan could not be copied safely.', { cause: error }); }
  if (!Value.Check(SessionTurnPlanSchema, canonical)) {
    throw new SessionSyncError('INVALID_PLAN', 'Turn plan does not match Session Sync contract v1.');
  }
  const plan = canonical as SessionTurnPlan;
  const ids = new Set<string>();
  for (const action of plan.actions) {
    if (ids.has(action.id)) throw new SessionSyncError('INVALID_PLAN', 'Action IDs must be unique within a turn.');
    ids.add(action.id);
    assertJsonData(action.payload, `Action ${action.id} payload`);
  }
  return plan;
}
