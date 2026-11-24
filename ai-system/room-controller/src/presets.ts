import type { RoomPreferences, RoomPreset } from './contracts.js';

const roomPresets: Readonly<Record<RoomPreset, RoomPreferences>> = Object.freeze({
  studio: Object.freeze({
    version: '1', preset: 'studio', accentColor: '#E86C4A',
    lighting: Object.freeze({ enabled: true, intensity: 1, color: '#FFF9F0' }),
    effectsEnabled: true, board: 'ready',
    hologram: Object.freeze({ enabled: false, intensity: 0.55 }), graphicsQuality: 'balanced',
  }),
  cool: Object.freeze({
    version: '1', preset: 'cool', accentColor: '#58BBD1',
    lighting: Object.freeze({ enabled: true, intensity: 0.9, color: '#E1F4FF' }),
    effectsEnabled: true, board: 'presenting',
    hologram: Object.freeze({ enabled: false, intensity: 0.55 }), graphicsQuality: 'balanced',
  }),
  warm: Object.freeze({
    version: '1', preset: 'warm', accentColor: '#E88A55',
    lighting: Object.freeze({ enabled: true, intensity: 0.85, color: '#FFF0DC' }),
    effectsEnabled: true, board: 'ready',
    hologram: Object.freeze({ enabled: true, intensity: 0.7 }), graphicsQuality: 'low',
  }),
});

export function getRoomPreset(name: RoomPreset): RoomPreferences {
  const value = roomPresets[name];
  return structuredClone(value);
}
