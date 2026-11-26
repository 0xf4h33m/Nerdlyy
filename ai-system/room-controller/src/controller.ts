import { Value } from 'typebox/value';
import { RoomCapabilitiesSchema, RoomEventSchema, RoomPreferencesSchema, type RoomCapabilities, type RoomControllerSnapshot, type RoomEvent, type RoomPreferences, type RoomPreset, type RoomRuntimeAdapter } from './contracts.js';
import { RoomControllerError } from './errors.js';
import { getRoomPreset } from './presets.js';

type WithoutRoomEnvelope<T> = T extends unknown ? Omit<T, 'version' | 'sequence'> : never;
type RoomEventInput = WithoutRoomEnvelope<RoomEvent>;

export class TeachingRoomController {
  readonly #adapter: RoomRuntimeAdapter;
  readonly #listeners = new Set<(event: RoomEvent) => void>();
  #preferences: RoomPreferences;
  #capabilities: RoomCapabilities;
  #revision = 0;
  #sequence = 0;
  #mutating = false;
  #disposed = false;

  constructor(adapter: RoomRuntimeAdapter, initialPreferences: unknown = getRoomPreset('studio')) {
    this.#adapter = adapter;
    const preferences = validatePreferences(initialPreferences);
    let capabilities: RoomCapabilities;
    try { capabilities = adapter.apply(preferences); }
    catch (error) {
      throw new RoomControllerError('APPLY_FAILED', 'Room adapter rejected the initial preferences.', { cause: error });
    }
    this.#capabilities = validateCapabilities(capabilities);
    this.#preferences = preferences;
  }

  get snapshot(): RoomControllerSnapshot {
    return Object.freeze({
      version: '1', revision: this.#revision, disposed: this.#disposed,
      preferences: clonePreferences(this.#preferences), capabilities: this.#capabilities,
    });
  }

  subscribe(listener: (event: RoomEvent) => void): () => void {
    this.#assertActive();
    if (typeof listener !== 'function') throw new TypeError('Room event listener must be a function.');
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  setPreset(name: RoomPreset): RoomControllerSnapshot { return this.setPreferences(getRoomPreset(name)); }

  setPreferences(value: unknown): RoomControllerSnapshot {
    this.#assertActive();
    if (this.#mutating) throw new RoomControllerError('REENTRANT_UPDATE', 'A room preference update is already in progress.');
    const next = validatePreferences(value);
    this.#mutating = true;
    try {
      let capabilities: RoomCapabilities;
      try { capabilities = validateCapabilities(this.#adapter.apply(next)); }
      catch (error) {
        try { this.#capabilities = validateCapabilities(this.#adapter.apply(this.#preferences)); }
        catch (rollbackError) {
          throw new RoomControllerError('ROLLBACK_FAILED', 'Room settings failed and the previous scene state could not be restored.', { cause: rollbackError });
        }
        throw new RoomControllerError('APPLY_FAILED', 'Room adapter rejected the preference update; previous settings were restored.', { cause: error });
      }
      this.#preferences = next;
      this.#capabilities = capabilities;
      this.#revision += 1;
      this.#emit({ type: 'room.preferences.changed', revision: this.#revision, preferences: next });
      return this.snapshot;
    } finally { this.#mutating = false; }
  }

  dispose(): void {
    if (this.#disposed) return;
    if (this.#mutating) throw new RoomControllerError('REENTRANT_UPDATE', 'Cannot dispose while a room preference update is in progress.');
    // Mark disposed first so a failing adapter cannot leave a half-usable controller behind.
    this.#disposed = true;
    try {
      this.#adapter.dispose?.();
      this.#emit({ type: 'room.disposed', revision: this.#revision });
    } catch (error) {
      throw new RoomControllerError('DISPOSE_FAILED', 'Room adapter failed to dispose cleanly.', { cause: error });
    } finally {
      this.#listeners.clear();
    }
  }

  #assertActive(): void {
    if (this.#disposed) throw new RoomControllerError('DISPOSED', 'Room controller has been disposed.');
  }

  #emit(value: RoomEventInput): void {
    const event = { ...value, version: '1' as const, sequence: this.#sequence } as RoomEvent;
    if (!Value.Check(RoomEventSchema, event)) throw new RoomControllerError('APPLY_FAILED', 'Room controller emitted an invalid event.');
    this.#sequence += 1;
    for (const listener of this.#listeners) {
      try { listener(event); } catch { /* A subscriber cannot break room state changes. */ }
    }
  }
}

function validatePreferences(value: unknown): RoomPreferences {
  if (!Value.Check(RoomPreferencesSchema, value)) throw new RoomControllerError('INVALID_PREFERENCES', 'Room preferences do not match contract v1.');
  return clonePreferences(value as RoomPreferences);
}

function validateCapabilities(value: unknown): RoomCapabilities {
  if (!Value.Check(RoomCapabilitiesSchema, value)) throw new RoomControllerError('APPLY_FAILED', 'Room adapter returned an invalid capability report.');
  return Object.freeze({ ...(value as RoomCapabilities) });
}

function clonePreferences(value: RoomPreferences): RoomPreferences {
  return Object.freeze({
    ...value, lighting: Object.freeze({ ...value.lighting }), hologram: Object.freeze({ ...value.hologram }),
  });
}
