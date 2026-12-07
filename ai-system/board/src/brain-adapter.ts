import { Value } from 'typebox/value';
import { VisualSceneSchema } from './visual-contract.js';
import type { BoardBlock, BoardLayout, BoardPresentation } from './contracts.js';
import { BoardError } from './errors.js';
import { assertBoardJsonData, validateBoardPresentation } from './validation.js';

export interface BrainBoardOptions {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly layout?: BoardLayout;
}

/** Maps BrainResponse v2/v3 structured blocks into a single replaceable board step. */
export function presentationFromBrainResponse(value: unknown, options: BrainBoardOptions): BoardPresentation {
  assertBoardJsonData(value);
  if (!isRecord(value) || (value.version !== '2' && value.version !== '3')) throw new BoardError('UNSUPPORTED_VERSION', 'Board adapter supports BrainResponse versions 2 and 3.');
  if (!isRecord(value.response) || !Array.isArray(value.response.blocks)) throw new BoardError('INVALID_PRESENTATION', 'Brain response is missing structured response blocks.');
  const blocks: BoardBlock[] = value.response.blocks.map((candidate: unknown, index: number) => {
    if (!isRecord(candidate) || typeof candidate.type !== 'string') throw new BoardError('INVALID_PRESENTATION', 'Brain response contains a malformed content block.');
    const id = `brain-${index + 1}`;
    switch (candidate.type) {
      case 'heading': return { id, type: 'heading', level: candidate.level as number, text: candidate.text as string };
      case 'paragraph': return { id, type: 'paragraph', text: candidate.text as string };
      case 'math': return { id, type: 'math', expression: candidate.expression as string, display: candidate.display as boolean };
      case 'list': return { id, type: 'list', ordered: candidate.ordered as boolean, items: candidate.items as string[] };
      case 'table': {
        // Missing columns/rows used to throw a raw TypeError from the cast below
        // instead of the adapter's own INVALID_PRESENTATION error.
        if (!Array.isArray(candidate.columns) || !Array.isArray(candidate.rows)) {
          throw new BoardError('INVALID_PRESENTATION', 'Brain response table block is missing columns or rows.');
        }
        const columns = candidate.columns as string[];
        const rows = (candidate.rows as string[][]).map((row) => [...row, ...Array(Math.max(0, columns.length - row.length)).fill('')]);
        return { id, type: 'table', columns, rows };
      }
      case 'code': return { id, type: 'code', code: candidate.code as string, ...(typeof candidate.language === 'string' ? { language: candidate.language } : {}) };
      case 'question': return { id, type: 'question', text: candidate.text as string };
      default: throw new BoardError('INVALID_PRESENTATION', `Unsupported Brain content block type: ${candidate.type}.`);
    }
  });
  if (value.version === '3') {
    const envelope = value.response as Record<string, unknown>;
    const visualPresentation = envelope.presentation;
    if (!isRecord(visualPresentation) || visualPresentation.version !== '1' || !Array.isArray(visualPresentation.visuals)) {
      throw new BoardError('INVALID_PRESENTATION', 'Brain response visual presentation is invalid.');
    }
    for (const [index, visual] of visualPresentation.visuals.entries()) {
      if (!isRecord(visual) || typeof visual.id !== 'string' || typeof visual.altText !== 'string' || !Value.Check(VisualSceneSchema, visual.scene)) {
        throw new BoardError('INVALID_PRESENTATION', 'Brain response contains an invalid visual scene.');
      }
      blocks.push({ id: 'brain-visual-' + String(index + 1), type: 'visual', renderer: 'nerdlyy-renderer-v1', alt: visual.altText, scene: visual.scene });
    }
  }
  const presentation: BoardPresentation = {
    version: '1', id: options.id, title: options.title,
    ...(options.subtitle === undefined ? {} : { subtitle: options.subtitle }),
    revealMode: 'all', steps: [{ id: 'brain-response', ...(options.layout === undefined ? {} : { layout: options.layout }), blocks }],
  };
  return validateBoardPresentation(presentation);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
