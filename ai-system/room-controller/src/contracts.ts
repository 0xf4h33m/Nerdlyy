import { Type, type Static } from 'typebox';

const color = Type.String({ pattern: '^#[0-9A-Fa-f]{6}$' });
const preset = Type.Union([Type.Literal('studio'), Type.Literal('cool'), Type.Literal('warm')]);
const quality = Type.Union([Type.Literal('low'), Type.Literal('balanced'), Type.Literal('high')]);

export const RoomPreferencesSchema = Type.Object({
  version: Type.Literal('1'),
  preset,
  accentColor: color,
  lighting: Type.Object({ enabled: Type.Boolean(), intensity: Type.Number({ minimum: 0, maximum: 1.5 }), color }, { additionalProperties: false }),
  effectsEnabled: Type.Boolean(),
  board: Type.Union([Type.Literal('hidden'), Type.Literal('ready'), Type.Literal('presenting')]),
  hologram: Type.Object({ enabled: Type.Boolean(), intensity: Type.Number({ minimum: 0, maximum: 1 }) }, { additionalProperties: false }),
  graphicsQuality: quality,
}, { additionalProperties: false });

export const RoomCapabilitiesSchema = Type.Object({
  version: Type.Literal('1'),
  roomNodeCount: Type.Integer({ minimum: 0, maximum: 10_000 }),
  meshCount: Type.Integer({ minimum: 0, maximum: 10_000 }),
  punctualLightCount: Type.Integer({ minimum: 0, maximum: 1_000 }),
  emissiveMaterialCount: Type.Integer({ minimum: 0, maximum: 10_000 }),
  boardAnchorAvailable: Type.Boolean(),
  hologramPartsAvailable: Type.Boolean(),
  graphicsQualityHostAvailable: Type.Boolean(),
}, { additionalProperties: false });

export const RoomEventSchema = Type.Union([
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), type: Type.Literal('room.preferences.changed'), revision: Type.Integer({ minimum: 1 }), preferences: RoomPreferencesSchema }, { additionalProperties: false }),
  Type.Object({ version: Type.Literal('1'), sequence: Type.Integer({ minimum: 0 }), type: Type.Literal('room.disposed'), revision: Type.Integer({ minimum: 0 }) }, { additionalProperties: false }),
]);

export type RoomPreset = Static<typeof preset>;
export type GraphicsQuality = Static<typeof quality>;
export type RoomPreferences = Static<typeof RoomPreferencesSchema>;
export type RoomCapabilities = Static<typeof RoomCapabilitiesSchema>;
export type RoomEvent = Static<typeof RoomEventSchema>;

export interface RoomRuntimeAdapter {
  /** Apply synchronously and transactionally; throw before commit when the host rejects a setting. */
  apply(preferences: RoomPreferences): RoomCapabilities;
  dispose?(): void;
}

export interface RoomControllerSnapshot {
  readonly version: '1';
  readonly revision: number;
  readonly disposed: boolean;
  readonly preferences: RoomPreferences;
  readonly capabilities: RoomCapabilities;
}
