import { Type, type Static } from 'typebox';

const coordinate = Type.Number({ minimum: -10_000, maximum: 10_000 });
const positive = Type.Number({ exclusiveMinimum: 0, maximum: 10_000 });
const color = Type.String({ pattern: '^#[0-9A-Fa-f]{6}$' });
const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });

export const Point2Schema = Type.Object({ x: coordinate, y: coordinate }, { additionalProperties: false });
export const Point3Schema = Type.Object({ x: coordinate, y: coordinate, z: coordinate }, { additionalProperties: false });

const DiagramElementSchema = Type.Union([
  Type.Object({ type: Type.Literal('line'), from: Point2Schema, to: Point2Schema, color, width: Type.Number({ minimum: 0.5, maximum: 16 }), arrowEnd: Type.Optional(Type.Boolean()) }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('circle'), center: Point2Schema, radius: positive, fill: color, stroke: Type.Optional(color), strokeWidth: Type.Optional(Type.Number({ minimum: 0.5, maximum: 16 })) }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('rectangle'), x: coordinate, y: coordinate, width: positive, height: positive, fill: color, stroke: Type.Optional(color), strokeWidth: Type.Optional(Type.Number({ minimum: 0.5, maximum: 16 })) }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('polygon'), points: Type.Array(Point2Schema, { minItems: 3, maxItems: 64 }), fill: color, stroke: Type.Optional(color), strokeWidth: Type.Optional(Type.Number({ minimum: 0.5, maximum: 16 })) }, { additionalProperties: false }),
  Type.Object({ type: Type.Literal('text'), point: Point2Schema, text: Type.String({ minLength: 1, maxLength: 240 }), color, size: Type.Number({ minimum: 8, maximum: 72 }), anchor: Type.Optional(Type.Union([Type.Literal('start'), Type.Literal('middle'), Type.Literal('end')])) }, { additionalProperties: false }),
]);

const Base2DSchema = {
  version: Type.Literal('1'),
  width: Type.Integer({ minimum: 160, maximum: 2048 }),
  height: Type.Integer({ minimum: 120, maximum: 2048 }),
  title: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
  background: Type.Optional(color),
};

export const MathInstructionSchema = Type.Union([
  Type.Object({ op: Type.Literal('x') }, { additionalProperties: false }),
  Type.Object({ op: Type.Literal('constant'), value: Type.Number({ minimum: -1_000_000, maximum: 1_000_000 }) }, { additionalProperties: false }),
  Type.Object({ op: Type.Union([
    Type.Literal('add'), Type.Literal('sub'), Type.Literal('mul'), Type.Literal('div'), Type.Literal('pow'),
    Type.Literal('min'), Type.Literal('max'), Type.Literal('sin'), Type.Literal('cos'), Type.Literal('tan'),
    Type.Literal('sqrt'), Type.Literal('abs'),
  ]) }, { additionalProperties: false }),
]);

const RangeSchema = Type.Object({ min: coordinate, max: coordinate }, { additionalProperties: false });

const CameraSchema = Type.Object({
  position: Point3Schema,
  target: Point3Schema,
  fov: Type.Number({ minimum: 15, maximum: 100 }),
}, { additionalProperties: false });

const TransformProperties = {
  position: Point3Schema,
  rotation: Type.Optional(Type.Object({ x: Type.Number({ minimum: -6.3, maximum: 6.3 }), y: Type.Number({ minimum: -6.3, maximum: 6.3 }), z: Type.Number({ minimum: -6.3, maximum: 6.3 }) }, { additionalProperties: false })),
  scale: Type.Optional(Type.Object({ x: Type.Number({ minimum: 0.001, maximum: 100 }), y: Type.Number({ minimum: 0.001, maximum: 100 }), z: Type.Number({ minimum: 0.001, maximum: 100 }) }, { additionalProperties: false })),
  motion: Type.Optional(Type.Union([
    Type.Object({ kind: Type.Literal('rotate'), axis: Type.Union([Type.Literal('x'), Type.Literal('y'), Type.Literal('z')]), radiansPerSecond: Type.Number({ minimum: -6.3, maximum: 6.3 }) }, { additionalProperties: false }),
    Type.Object({ kind: Type.Literal('pulse'), amplitude: Type.Number({ minimum: 0.01, maximum: 0.5 }), period: Type.Number({ minimum: 0.1, maximum: 60 }) }, { additionalProperties: false }),
    Type.Object({ kind: Type.Literal('orbit'), axis: Type.Union([Type.Literal('x'), Type.Literal('y'), Type.Literal('z')]), radius: Type.Number({ minimum: 0.01, maximum: 100 }), period: Type.Number({ minimum: 0.1, maximum: 60 }), phase: Type.Optional(Type.Number({ minimum: -6.3, maximum: 6.3 })) }, { additionalProperties: false }),
  ])),
};

const ThreePrimitiveSchema = Type.Union([
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('box'), size: Type.Object({ x: positive, y: positive, z: positive }, { additionalProperties: false }), color }, { additionalProperties: false }),
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('sphere'), radius: positive, detail: Type.Optional(Type.Integer({ minimum: 6, maximum: 32 })), color }, { additionalProperties: false }),
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('cylinder'), radiusTop: Type.Number({ minimum: 0, maximum: 1000 }), radiusBottom: Type.Number({ exclusiveMinimum: 0, maximum: 1000 }), height: positive, detail: Type.Optional(Type.Integer({ minimum: 6, maximum: 32 })), color }, { additionalProperties: false }),
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('cone'), radius: positive, height: positive, detail: Type.Optional(Type.Integer({ minimum: 6, maximum: 32 })), color }, { additionalProperties: false }),
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('torus'), radius: positive, tube: Type.Number({ exclusiveMinimum: 0, maximum: 1000 }), detail: Type.Optional(Type.Integer({ minimum: 6, maximum: 32 })), color }, { additionalProperties: false }),
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('plane'), width: positive, height: positive, color }, { additionalProperties: false }),
  Type.Object({ ...TransformProperties, id, shape: Type.Literal('asset'), assetId: Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' }) }, { additionalProperties: false }),
]);

export const VisualSceneSchema = Type.Union([
  Type.Object({
    ...Base2DSchema,
    kind: Type.Literal('image'),
    assetId: id,
    fit: Type.Optional(Type.Union([Type.Literal('contain'), Type.Literal('cover')])),
  }, { additionalProperties: false }),
  Type.Object({ ...Base2DSchema, kind: Type.Literal('diagram'), elements: Type.Array(DiagramElementSchema, { maxItems: 500 }) }, { additionalProperties: false }),
  Type.Object({
    ...Base2DSchema, kind: Type.Literal('graph'), xRange: RangeSchema, yRange: RangeSchema,
    axes: Type.Optional(Type.Boolean()), grid: Type.Optional(Type.Boolean()),
    series: Type.Array(Type.Object({ id, label: Type.Optional(Type.String({ maxLength: 80 })), color, width: Type.Number({ minimum: 0.5, maximum: 12 }), samples: Type.Integer({ minimum: 2, maximum: 2_000 }), expression: Type.Array(MathInstructionSchema, { minItems: 1, maxItems: 64 }) }, { additionalProperties: false }), { minItems: 1, maxItems: 12 }),
  }, { additionalProperties: false }),
  Type.Object({
    ...Base2DSchema, kind: Type.Literal('simulation'), xRange: RangeSchema, yRange: RangeSchema,
    gravity: Point2Schema, duration: Type.Number({ exclusiveMinimum: 0, maximum: 60 }),
    timeStep: Type.Number({ minimum: 0.01, maximum: 0.25 }), groundY: Type.Optional(coordinate),
    restitution: Type.Optional(Type.Number({ minimum: 0, maximum: 1 })),
    bodies: Type.Array(Type.Object({ id, position: Point2Schema, velocity: Point2Schema, radius: Type.Number({ exclusiveMinimum: 0, maximum: 100 }), color }, { additionalProperties: false }), { minItems: 1, maxItems: 32 }),
  }, { additionalProperties: false }),
  Type.Object({
    version: Type.Literal('1'), kind: Type.Literal('three'), width: Type.Integer({ minimum: 160, maximum: 2048 }),
    height: Type.Integer({ minimum: 120, maximum: 2048 }), title: Type.Optional(Type.String({ minLength: 1, maxLength: 160 })),
    background: Type.Optional(color), camera: CameraSchema,
    objects: Type.Array(ThreePrimitiveSchema, { maxItems: 200 }),
  }, { additionalProperties: false }),
]);


const contractId = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });
export const VISUAL_PROTOCOL_VERSION = '1' as const;

/** LLM-authored, validated instruction for the existing safe renderer. */
export const LessonVisualSchema = Type.Object({
  id: contractId,
  purpose: Type.String({ minLength: 1, maxLength: 500 }),
  altText: Type.String({ minLength: 1, maxLength: 500 }),
  relatedBlockIds: Type.Array(contractId, { maxItems: 20 }),
  scene: VisualSceneSchema,
}, { additionalProperties: false });

/** Stable versioned visual subset carried inside BrainResponse. */
export const VisualPresentationSchema = Type.Object({
  version: Type.Literal(VISUAL_PROTOCOL_VERSION),
  visuals: Type.Array(LessonVisualSchema, { maxItems: 4 }),
}, { additionalProperties: false });

export type LessonVisual = Static<typeof LessonVisualSchema>;
export type VisualPresentation = Static<typeof VisualPresentationSchema>;

export type Point2 = Static<typeof Point2Schema>;
export type Point3 = Static<typeof Point3Schema>;
export type DiagramElement = Static<typeof DiagramElementSchema>;
export type MathInstruction = Static<typeof MathInstructionSchema>;
export type VisualScene = Static<typeof VisualSceneSchema>;
export type ImageScene = Extract<VisualScene, { kind: 'image' }>;
export type DiagramScene = Extract<VisualScene, { kind: 'diagram' }>;
export type GraphScene = Extract<VisualScene, { kind: 'graph' }>;
export type SimulationScene = Extract<VisualScene, { kind: 'simulation' }>;
export type ThreeScene = Extract<VisualScene, { kind: 'three' }>;
export type ThreeMotion = NonNullable<ThreeScene['objects'][number]['motion']>;
