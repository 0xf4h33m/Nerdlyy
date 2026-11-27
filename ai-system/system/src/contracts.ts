import { Type, type Static, type TSchema } from 'typebox';

export const SYSTEM_VERSION = '1.0.0' as const;

export const EngineIdSchema = Type.Union([
  Type.Literal('brain'), Type.Literal('text'), Type.Literal('voice'), Type.Literal('renderer'),
  Type.Literal('board'), Type.Literal('teacher-animation'), Type.Literal('session-sync'),
  Type.Literal('room-controller'), Type.Literal('learning'),
]);
export const SystemRuntimeSchema = Type.Union([Type.Literal('server'), Type.Literal('browser')]);
export const EngineRuntimeSchema = Type.Union([Type.Literal('server'), Type.Literal('browser'), Type.Literal('shared')]);

const id = Type.String({ minLength: 1, maxLength: 128, pattern: '^[A-Za-z0-9._:-]+$' });
const capabilityName = Type.String({ minLength: 1, maxLength: 128, pattern: '^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$' });
const packageName = Type.String({ minLength: 1, maxLength: 128, pattern: '^@nerdlyy/[a-z0-9-]+$' });
const semver = Type.String({ pattern: '^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)(?:-[0-9A-Za-z.-]+)?$' });

export const SystemEventSchema = Type.Union([
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('system.started'), runtime: SystemRuntimeSchema, engineIds: Type.Array(EngineIdSchema, { maxItems: 9 }) }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('system.stopped'), runtime: SystemRuntimeSchema }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('engine.started'), engineId: EngineIdSchema, packageName, packageVersion: semver }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('engine.stopped'), engineId: EngineIdSchema, packageName }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('capability.started'), requestId: id, capability: capabilityName, engineId: EngineIdSchema }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('capability.completed'), requestId: id, capability: capabilityName, engineId: EngineIdSchema }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), systemId: id, atMs: Type.Number({ minimum: 0 }), type: Type.Literal('capability.failed'), requestId: id, capability: capabilityName, engineId: EngineIdSchema, code: Type.Union([Type.Literal('REQUEST_CANCELLED'), Type.Literal('TIMEOUT'), Type.Literal('ENGINE_FAILED'), Type.Literal('INVALID_OUTPUT')]) }, { additionalProperties: false }),
]);

export type EngineId = Static<typeof EngineIdSchema>;
export type SystemRuntime = Static<typeof SystemRuntimeSchema>;
export type EngineRuntime = Static<typeof EngineRuntimeSchema>;
export type SystemEvent = Static<typeof SystemEventSchema>;
export type JsonData = null | boolean | number | string | readonly JsonData[] | { readonly [key: string]: JsonData };

export interface CapabilityContext {
  readonly systemId: string;
  readonly requestId: string;
  readonly signal: AbortSignal;
  readonly runtime: SystemRuntime;
}

export interface CapabilityBinding {
  readonly name: string;
  readonly inputSchema: TSchema;
  readonly outputSchema: TSchema;
  execute(input: unknown, context: CapabilityContext): unknown | Promise<unknown>;
}

export interface EngineModule {
  readonly id: EngineId;
  readonly packageName: string;
  readonly packageVersion: string;
  readonly runtime: EngineRuntime;
  readonly dependencies?: readonly EngineId[];
  readonly capabilities: readonly CapabilityBinding[];
  start?(signal: AbortSignal): void | Promise<void>;
  stop?(): void | Promise<void>;
}

export interface SystemSnapshot {
  readonly version: typeof SYSTEM_VERSION;
  readonly systemId: string;
  readonly runtime: SystemRuntime;
  readonly state: 'idle' | 'starting' | 'started' | 'stopping' | 'stopped' | 'failed';
  readonly engines: readonly { readonly id: EngineId; readonly packageName: string; readonly packageVersion: string; readonly state: 'registered' | 'started' | 'stopped' }[];
  readonly capabilities: readonly string[];
  readonly activeRequests: number;
}

export const ENGINE_PACKAGE_MANIFEST: Readonly<Record<EngineId, { readonly packageName: string; readonly defaultRuntime: EngineRuntime }>> = Object.freeze({
  brain: { packageName: '@nerdlyy/brain', defaultRuntime: 'server' },
  text: { packageName: '@nerdlyy/text', defaultRuntime: 'shared' },
  voice: { packageName: '@nerdlyy/voice', defaultRuntime: 'shared' },
  renderer: { packageName: '@nerdlyy/renderer', defaultRuntime: 'browser' },
  board: { packageName: '@nerdlyy/board', defaultRuntime: 'browser' },
  'teacher-animation': { packageName: '@nerdlyy/teacher-animation', defaultRuntime: 'browser' },
  'session-sync': { packageName: '@nerdlyy/session-sync', defaultRuntime: 'shared' },
  'room-controller': { packageName: '@nerdlyy/room-controller', defaultRuntime: 'browser' },
  learning: { packageName: '@nerdlyy/learning', defaultRuntime: 'server' },
});
