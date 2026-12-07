import { Value } from 'typebox/value';
import { Type } from 'typebox';
import {
  BrainResponseSchema,
  ModelAnswerSchema,
  ResponseBlockSchema,
  type BrainResponse,
  type DecisionTrace,
  type ModelAnswer,
  type ResponseBlock,
} from '../../contracts/index.js';
import type { IntentKind, TeachingStrategyId } from '../../contracts/index.js';
import { BrainError } from '../../domain/errors.js';

export function parseModelAnswer(text: string): ModelAnswer {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new BrainError('INVALID_MODEL_OUTPUT', 'The model returned an invalid structured response.', false, { cause: error });
  }
  if (!Value.Check(ModelAnswerSchema, parsed)) {
    throw new BrainError('INVALID_MODEL_OUTPUT', 'The model response did not match the required schema.');
  }
  const answer = parsed as ModelAnswer;
  if (!answer.text.trim() || answer.text.length > 24_000) {
    throw new BrainError('INVALID_MODEL_OUTPUT', 'The model response was empty or exceeded the output limit.');
  }
  return answer;
}

function tableCells(line: string): string[] {
  const trimmed = line.trim().replace(/^\||\|$/g, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableDivider(line: string): boolean {
  const cells = tableCells(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function blockStart(line: string, next?: string): boolean {
  const trimmed = line.trim();
  return /^#{1,6}\s+\S/.test(trimmed)
    || /^\x60{3}/.test(trimmed)
    || trimmed === '$$'
    || /^\s*(?:[-*+]\s+|\d+\.\s+)\S/.test(line)
    || (line.includes('|') && next !== undefined && isTableDivider(next));
}

/**
 * Converts a constrained Markdown subset into renderer-independent blocks.
 * It does not interpret HTML, execute code, or expose raw model instructions.
 * Unrecognized Markdown remains a paragraph, preserving canonical text.
 */
export function toResponseBlocks(text: string): ResponseBlock[] {
  const lines = text.trim().split(/\r?\n/);
  const blocks: ResponseBlock[] = [];
  let paragraph: string[] = [];
  const flushParagraph = (): void => {
    const value = paragraph.join('\n').trim();
    if (!value) return;
    // No dotAll: with the `s` flag `.+` swallowed whole multi-line paragraphs
    // and re-typed any of them merely ending in `?` as one giant question block.
    // Only a single-line question (or "Question: …?") becomes a question block.
    const question = value.match(/^(?:question\s*:\s*)?(.+\?)$/i);
    blocks.push(question
      ? { type: 'question', text: question[1]?.trim() || value }
      : { type: 'paragraph', text: value });
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const next = lines[index + 1];
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      continue;
    }
    const heading = trimmed.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push({ type: 'heading', level: heading[1]?.length ?? 1, text: heading[2]?.trim() || 'Untitled' });
      continue;
    }
    if (/^\x60{3}/.test(trimmed)) {
      flushParagraph();
      const language = trimmed.slice(3).trim();
      const code: string[] = [];
      let closed = false;
      for (index += 1; index < lines.length; index += 1) {
        const candidate = lines[index] ?? '';
        if (candidate.trim() === '\x60\x60\x60') {
          closed = true;
          break;
        }
        code.push(candidate);
      }
      const value = code.join('\n').trim();
      if (closed && value) {
        blocks.push({
          type: 'code',
          code: value,
          ...(language ? { language: language.slice(0, 80) } : {}),
        });
      } else {
        paragraph = ['\x60\x60\x60' + language, ...code];
      }
      continue;
    }
    if (trimmed === '$$') {
      flushParagraph();
      const expression: string[] = [];
      let closed = false;
      for (index += 1; index < lines.length; index += 1) {
        const candidate = lines[index] ?? '';
        if (candidate.trim() === '$$') {
          closed = true;
          break;
        }
        expression.push(candidate);
      }
      const value = expression.join('\n').trim();
      if (closed && value) blocks.push({ type: 'math', expression: value, display: true });
      else paragraph = ['$$', ...expression];
      continue;
    }
    const standaloneInlineMath = trimmed.match(/^\$([^$\n]+)\$$/);
    if (standaloneInlineMath) {
      flushParagraph();
      blocks.push({ type: 'math', expression: standaloneInlineMath[1]?.trim() || '', display: false });
      continue;
    }
    if (line.includes('|') && next !== undefined && isTableDivider(next)) {
      flushParagraph();
      const columns = tableCells(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length) {
        const candidate = lines[index] ?? '';
        if (!candidate.includes('|') || !candidate.trim()) {
          index -= 1;
          break;
        }
        const row = tableCells(candidate);
        if (row.length !== columns.length) {
          index -= 1;
          break;
        }
        rows.push(row);
        index += 1;
      }
      blocks.push({ type: 'table', columns, rows });
      continue;
    }
    const list = line.match(/^\s*(?:([-*+])|(\d+)\.)\s+(.+)$/);
    if (list) {
      flushParagraph();
      const ordered = Boolean(list[2]);
      const items = [list[3]?.trim() || ''];
      while (index + 1 < lines.length) {
        const candidate = lines[index + 1] ?? '';
        const nextItem = candidate.match(/^\s*(?:([-*+])|(\d+)\.)\s+(.+)$/);
        if (!nextItem || Boolean(nextItem[2]) !== ordered) break;
        items.push(nextItem[3]?.trim() || '');
        index += 1;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }
    if (paragraph.length > 0 && blockStart(line, next)) flushParagraph();
    paragraph.push(line);
  }
  flushParagraph();
  const candidate: ResponseBlock[] = blocks.length > 0 ? blocks : [{ type: 'paragraph', text: text.trim() }];
  if (Value.Check(Type.Array(ResponseBlockSchema, { minItems: 1, maxItems: 200 }), candidate as unknown)) {
    return candidate as ResponseBlock[];
  }
  // One oversized/malformed block used to fail the whole array check and flatten
  // the entire answer into a plain paragraph; >200 blocks failed outright. Keep
  // the valid blocks (in order, up to the contract cap) and only fall back to a
  // single paragraph when nothing survives — a good answer is never discarded.
  const sanitized = (candidate as unknown[])
    .filter((block: unknown) => Value.Check(ResponseBlockSchema, block))
    .slice(0, 200) as ResponseBlock[];
  if (sanitized.length > 0
    && Value.Check(Type.Array(ResponseBlockSchema, { minItems: 1, maxItems: 200 }), sanitized)) {
    return sanitized;
  }
  return [{ type: 'paragraph', text: text.trim().slice(0, 24_000) }];
}

export function buildBrainResponse(input: {
  requestId: string;
  turnId: string;
  sessionId: string;
  text: string;
  intent: IntentKind;
  strategy: TeachingStrategyId;
  confidence: number;
  capabilities: BrainResponse['capabilities'];
  behaviours: BrainResponse['behaviours'];
  summary: string | null;
  visuals?: BrainResponse['response']['presentation']['visuals'];
  nextAction: BrainResponse['nextAction'];
  decisionTrace: DecisionTrace;
  usage?: BrainResponse['usage'];
  completionState?: BrainResponse['completion']['state'];
}): BrainResponse {
  const blocks = toResponseBlocks(input.text);
  const validBlockIds = new Set(blocks.map((_block, index) => `brain-${index + 1}`));
  const visuals = (input.visuals ?? []).map((visual) => ({
    ...visual,
    relatedBlockIds: visual.relatedBlockIds.filter((blockId) => validBlockIds.has(blockId)),
  }));
  const response: BrainResponse = {
    version: '3',
    requestId: input.requestId,
    turnId: input.turnId,
    sessionId: input.sessionId,
    response: { text: input.text.trim(), format: 'markdown', blocks, presentation: { version: '1', visuals } },
    teaching: { intent: input.intent, strategy: input.strategy, confidence: input.confidence },
    capabilities: input.capabilities,
    behaviours: input.behaviours,
    contextUpdate: { summary: input.summary },
    ...(input.usage ? { usage: input.usage } : {}),
    decisionTrace: input.decisionTrace,
    nextAction: input.nextAction,
    completion: { state: input.completionState ?? 'complete' },
  };
  if (!Value.Check(BrainResponseSchema, response)) {
    throw new BrainError('INVALID_MODEL_OUTPUT', 'The assembled response failed contract validation.');
  }
  return response;
}
