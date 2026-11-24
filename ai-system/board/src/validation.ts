import { Value } from 'typebox/value';
import { BoardPresentationSchema, type BoardPresentation } from './contracts.js';
import { BoardError } from './errors.js';

export function validateBoardPresentation(value: unknown): BoardPresentation {
  assertBoardJsonData(value);
  if (!Value.Check(BoardPresentationSchema, value)) throw new BoardError('INVALID_PRESENTATION', 'Board presentation does not match contract v1.');
  const presentation = value as BoardPresentation;
  let blockCount = 0;
  const ids = new Set<string>();
  const stepIds = new Set<string>();
  for (const step of presentation.steps) {
    if (stepIds.has(step.id)) throw new BoardError('INVALID_PRESENTATION', 'Board step IDs must be unique.');
    stepIds.add(step.id);
    for (const block of step.blocks) {
      blockCount += 1;
      if (blockCount > 400) throw new BoardError('INVALID_PRESENTATION', 'Board presentation exceeds 400 content blocks.');
      if (ids.has(block.id)) throw new BoardError('INVALID_PRESENTATION', 'Board block IDs must be unique across a presentation.');
      ids.add(block.id);
      if (block.type === 'table' && block.rows.some((row) => row.length > block.columns.length)) {
        throw new BoardError('INVALID_PRESENTATION', 'Board table rows cannot contain more cells than there are columns.');
      }
    }
  }
  return presentation;
}

export function assertBoardJsonData(value: unknown): void {
  let nodes = 0;
  let characters = 0;
  const ancestors = new WeakSet<object>();
  const visit = (current: unknown, depth: number): void => {
    nodes += 1;
    if (depth > 20 || nodes > 50_000) throw new BoardError('INVALID_PRESENTATION', 'Board data exceeds structural limits.');
    if (current === null || typeof current === 'boolean') return;
    if (typeof current === 'string') {
      characters += current.length;
      if (current.length > 24_000 || characters > 500_000) throw new BoardError('INVALID_PRESENTATION', 'Board text exceeds size limits.');
      return;
    }
    if (typeof current === 'number' && Number.isFinite(current)) return;
    if (typeof current !== 'object') throw new BoardError('INVALID_PRESENTATION', 'Board content must use JSON values only.');
    if (ancestors.has(current)) throw new BoardError('INVALID_PRESENTATION', 'Board content cannot contain cycles.');
    ancestors.add(current);
    try {
      if (Object.getOwnPropertySymbols(current).length) throw new BoardError('INVALID_PRESENTATION', 'Board content cannot contain symbol keys.');
      if (Array.isArray(current)) {
        if (current.length > 50_000) throw new BoardError('INVALID_PRESENTATION', 'Board arrays exceed size limits.');
        const ownKeys = Object.getOwnPropertyNames(current);
        if (ownKeys.length !== current.length + 1) throw new BoardError('INVALID_PRESENTATION', 'Board arrays cannot have holes or extra properties.');
        for (let index = 0; index < current.length; index += 1) {
          const descriptor = Object.getOwnPropertyDescriptor(current, String(index));
          if (!descriptor || !('value' in descriptor)) throw new BoardError('INVALID_PRESENTATION', 'Board arrays cannot contain accessors.');
          visit(descriptor.value, depth + 1);
        }
      } else {
        const prototype = Object.getPrototypeOf(current);
        if (prototype !== Object.prototype && prototype !== null) throw new BoardError('INVALID_PRESENTATION', 'Board objects must be plain JSON objects.');
        for (const key of Object.keys(current)) {
          characters += key.length;
          const descriptor = Object.getOwnPropertyDescriptor(current, key);
          if (!descriptor || !('value' in descriptor)) throw new BoardError('INVALID_PRESENTATION', 'Board objects cannot contain accessors.');
          visit(descriptor.value, depth + 1);
        }
      }
    } finally {
      ancestors.delete(current);
    }
  };
  visit(value, 0);
}

export function copyPresentation(presentation: BoardPresentation): BoardPresentation {
  return deepFreeze(JSON.parse(JSON.stringify(presentation)) as BoardPresentation);
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}
