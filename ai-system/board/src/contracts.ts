import { Type, type Static } from 'typebox';

const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });
const color = Type.String({ pattern: '^#[0-9A-Fa-f]{6}$' });
const shortText = Type.String({ minLength: 1, maxLength: 4_000 });

const BoardBlockSchema = Type.Union([
  Type.Object({ id, type: Type.Literal('heading'), level: Type.Integer({ minimum: 1, maximum: 6 }), text: shortText }, { additionalProperties: false }),
  Type.Object({ id, type: Type.Literal('paragraph'), text: Type.String({ minLength: 1, maxLength: 24_000 }) }, { additionalProperties: false }),
  Type.Object({ id, type: Type.Literal('math'), expression: Type.String({ minLength: 1, maxLength: 10_000 }), display: Type.Boolean() }, { additionalProperties: false }),
  Type.Object({ id, type: Type.Literal('list'), ordered: Type.Boolean(), items: Type.Array(shortText, { minItems: 1, maxItems: 100 }) }, { additionalProperties: false }),
  Type.Object({
    id, type: Type.Literal('table'), columns: Type.Array(shortText, { minItems: 1, maxItems: 20 }),
    rows: Type.Array(Type.Array(Type.String({ maxLength: 4_000 }), { maxItems: 20 }), { maxItems: 200 }),
  }, { additionalProperties: false }),
  Type.Object({ id, type: Type.Literal('code'), code: Type.String({ minLength: 1, maxLength: 24_000 }), language: Type.Optional(Type.String({ minLength: 1, maxLength: 80 })) }, { additionalProperties: false }),
  Type.Object({ id, type: Type.Literal('question'), text: shortText }, { additionalProperties: false }),
  Type.Object({
    id, type: Type.Literal('visual'), renderer: Type.Literal('nerdlyy-renderer-v1'),
    alt: Type.String({ minLength: 1, maxLength: 500 }), scene: Type.Unknown(),
  }, { additionalProperties: false }),
]);

const BoardStepSchema = Type.Object({
  id, title: Type.Optional(Type.String({ minLength: 1, maxLength: 240 })),
  layout: Type.Optional(Type.Union([Type.Literal('stack'), Type.Literal('split'), Type.Literal('visual-focus')])),
  // Brain v3 allows 200 text blocks plus up to 4 presentation visuals in one step.
  blocks: Type.Array(BoardBlockSchema, { maxItems: 204 }),
}, { additionalProperties: false });

const BoardThemeSchema = Type.Object({
  background: Type.Optional(color), foreground: Type.Optional(color), accent: Type.Optional(color),
  fontScale: Type.Optional(Type.Number({ minimum: 0.8, maximum: 1.5 })),
  density: Type.Optional(Type.Union([Type.Literal('comfortable'), Type.Literal('compact')])),
}, { additionalProperties: false });

export const BoardPresentationSchema = Type.Object({
  version: Type.Literal('1'), id, title: Type.String({ minLength: 1, maxLength: 240 }),
  subtitle: Type.Optional(Type.String({ maxLength: 500 })),
  revealMode: Type.Optional(Type.Union([Type.Literal('all'), Type.Literal('incremental')])),
  theme: Type.Optional(BoardThemeSchema),
  steps: Type.Array(BoardStepSchema, { minItems: 1, maxItems: 100 }),
}, { additionalProperties: false });

export const BoardOperationSchema = Type.Union([
  Type.Object({ type: Type.Literal('next-step') }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('previous-step') }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('go-to-step'), index: Type.Integer({ minimum: 0, maximum: 99 }) }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('reveal-next') }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('reveal-all') }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('highlight'), blockId: id }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('clear-highlight') }, { additionalProperties: false }),
]);

export type BoardBlock = Static<typeof BoardBlockSchema>;
export type BoardStep = Static<typeof BoardStepSchema>;
export type BoardLayout = NonNullable<BoardStep['layout']>;
export type BoardTheme = Static<typeof BoardThemeSchema>;
export type BoardPresentation = Static<typeof BoardPresentationSchema>;
export type BoardVisualBlock = Extract<BoardBlock, { type: 'visual' }>;

export type BoardOperation =
  | { readonly type: 'next-step' }
  | { readonly type: 'previous-step' }
  | { readonly type: 'go-to-step'; readonly index: number }
  | { readonly type: 'reveal-next' }
  | { readonly type: 'reveal-all' }
  | { readonly type: 'highlight'; readonly blockId: string }
  | { readonly type: 'clear-highlight' };
