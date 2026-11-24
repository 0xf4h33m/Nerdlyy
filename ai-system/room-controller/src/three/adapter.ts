import * as THREE from 'three';
import { Value } from 'typebox/value';
import { RoomPreferencesSchema, type GraphicsQuality, type RoomCapabilities, type RoomPreferences, type RoomRuntimeAdapter } from '../contracts.js';

export interface ThreeRoomAdapterOptions {
  readonly lights?: readonly THREE.Light[];
  readonly onQualityChange?: (quality: GraphicsQuality) => void;
  readonly onBoardPresentation?: (state: RoomPreferences['board']) => void;
}

interface MaterialBase {
  readonly color?: THREE.Color;
  readonly emissive?: THREE.Color;
  readonly emissiveIntensity: number;
}

type RuntimeMaterial = THREE.Material & {
  color?: THREE.Color;
  emissive?: THREE.Color;
  emissiveIntensity: number;
};

interface LightBase {
  readonly intensity: number;
  readonly visible: boolean;
  readonly color?: THREE.Color;
}

const emissiveMaterialNames = new Set(['MAT_CEILING_LED', 'MAT_TEAL_LED', 'MAT_BLUE_LED', 'MAT_BOARD_HALO']);
const accentMaterialNames = new Set(['MAT_ORANGE_ACCENT', 'MAT_ORANGE', 'MAT_TABLE_RING_ORANGE']);
const hologramPrefixes = ['HOLO_TABLE_'];

/** Applies bounded preferences to the loaded room scene. It never creates or replaces room geometry. */
export class ThreeRoomRuntimeAdapter implements RoomRuntimeAdapter {
  readonly #lights: readonly THREE.Light[];
  readonly #onQualityChange?: (quality: GraphicsQuality) => void;
  readonly #onBoardPresentation?: (state: RoomPreferences['board']) => void;
  readonly #originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  readonly #ownedMaterials = new Set<THREE.Material>();
  readonly #materials = new Map<string, THREE.Material[]>();
  readonly #materialBase = new Map<THREE.Material, MaterialBase>();
  readonly #nodeBaseVisibility = new Map<THREE.Object3D, boolean>();
  readonly #lightBase = new Map<THREE.Light, LightBase>();
  readonly #roomNodes: THREE.Object3D[] = [];
  readonly #boardSurface: THREE.Object3D | undefined;
  readonly #boardGlow: THREE.Object3D | undefined;
  readonly #hologramParts: THREE.Object3D[] = [];
  #disposed = false;

  constructor(root: THREE.Object3D, options: ThreeRoomAdapterOptions = {}) {
    if (!root || typeof root.traverse !== 'function') throw new TypeError('A loaded Three.js room Object3D is required.');
    this.#lights = options.lights ?? [];
    if (options.onQualityChange) this.#onQualityChange = options.onQualityChange;
    if (options.onBoardPresentation) this.#onBoardPresentation = options.onBoardPresentation;

    const materialClones = new Map<THREE.Material, RuntimeMaterial>();
    let boardSurface: THREE.Object3D | undefined;
    let boardGlow: THREE.Object3D | undefined;
    root.traverse((object) => {
      this.#roomNodes.push(object);
      if (/^(BOARD_|HOLO_TABLE_|CEILING_LIGHT_|LEFT_WALL_LED_STRIP$|RIGHT_WALL_LED_STRIP$)/.test(object.name)) this.#nodeBaseVisibility.set(object, object.visible);
      if (object.name === 'BOARD_SCREEN_SURFACE') boardSurface = object;
      if (object.name === 'BOARD_HALO_GLOW') boardGlow = object;
      if (hologramPrefixes.some((prefix) => object.name.startsWith(prefix))) this.#hologramParts.push(object);
      if (!(object instanceof THREE.Mesh)) return;
      const originalMaterial = object.material;
      if (!originalMaterial) return;
      const sourceMaterials = Array.isArray(originalMaterial) ? originalMaterial : [originalMaterial];
      this.#originalMaterials.set(object, originalMaterial);
      const clones = sourceMaterials.map((source) => {
        let material = materialClones.get(source);
        if (!material) {
          material = source.clone() as RuntimeMaterial;
          materialClones.set(source, material);
          this.#ownedMaterials.add(material);
          this.#materialBase.set(material, {
            ...(material.color ? { color: material.color.clone() } : {}),
            ...(material.emissive ? { emissive: material.emissive.clone() } : {}),
            emissiveIntensity: material.emissiveIntensity ?? 0,
          });
          const list = this.#materials.get(material.name) ?? [];
          list.push(material);
          this.#materials.set(material.name, list);
        }
        return material;
      });
      object.material = Array.isArray(originalMaterial) ? clones : clones[0]!;
    });
    this.#boardSurface = boardSurface;
    this.#boardGlow = boardGlow;
    for (const light of this.#lights) this.#lightBase.set(light, {
      intensity: light.intensity, visible: light.visible, ...(light.color ? { color: light.color.clone() } : {}),
    });
  }

  apply(preferences: RoomPreferences): RoomCapabilities {
    this.#assertActive();
    if (!Value.Check(RoomPreferencesSchema, preferences)) throw new TypeError('Room preferences do not match contract v1.');
    this.#restoreMaterialBase();
    const paletteTint = preferences.preset === 'cool' ? '#D8EEF4' : preferences.preset === 'warm' ? '#F2E1D0' : undefined;
    if (paletteTint) for (const name of ['MAT_ALU_BRUSHED', 'MAT_WALL_SOFTGREY']) this.#setMaterialColor(name, paletteTint);
    for (const name of accentMaterialNames) this.#setMaterialColor(name, preferences.accentColor);

    for (const light of this.#lights) {
      const base = this.#lightBase.get(light);
      if (!base) continue;
      light.visible = base.visible && preferences.lighting.enabled;
      light.intensity = preferences.lighting.enabled ? base.intensity * preferences.lighting.intensity : 0;
      if (light.color) light.color.set(preferences.lighting.color);
    }
    for (const [name, materials] of this.#materials) {
      if (!emissiveMaterialNames.has(name)) continue;
      for (const material of materials) {
        const runtime = material as RuntimeMaterial;
        runtime.emissiveIntensity = preferences.lighting.enabled && preferences.effectsEnabled
          ? (this.#materialBase.get(material)?.emissiveIntensity ?? 0) * preferences.lighting.intensity : 0;
      }
    }
    if (this.#boardSurface) this.#boardSurface.visible = (this.#nodeBaseVisibility.get(this.#boardSurface) ?? true) && preferences.board !== 'hidden';
    if (this.#boardGlow) this.#boardGlow.visible = (this.#nodeBaseVisibility.get(this.#boardGlow) ?? true) && preferences.board === 'presenting';
    for (const object of this.#hologramParts) object.visible = (this.#nodeBaseVisibility.get(object) ?? true) && preferences.hologram.enabled;
    for (const [name, materials] of this.#materials) {
      if (!name.startsWith('MAT_TABLE_')) continue;
      for (const material of materials) {
        (material as RuntimeMaterial).emissiveIntensity = preferences.hologram.enabled
          ? (this.#materialBase.get(material)?.emissiveIntensity ?? 0) * preferences.hologram.intensity : 0;
      }
    }
    this.#onBoardPresentation?.(preferences.board);
    this.#onQualityChange?.(preferences.graphicsQuality);

    return Object.freeze({
      version: '1', roomNodeCount: this.#roomNodes.length,
      meshCount: this.#roomNodes.filter((object) => (object as THREE.Mesh).isMesh === true).length,
      punctualLightCount: this.#lights.length,
      emissiveMaterialCount: [...this.#materials].reduce((count, [name, materials]) =>
        count + (emissiveMaterialNames.has(name) || name.startsWith('MAT_TABLE_') ? materials.length : 0), 0),
      boardAnchorAvailable: this.#boardSurface !== undefined,
      hologramPartsAvailable: this.#hologramParts.length > 0,
      graphicsQualityHostAvailable: this.#onQualityChange !== undefined,
    });
  }

  dispose(): void {
    if (this.#disposed) return;
    this.#disposed = true;
    for (const [object, material] of this.#originalMaterials) object.material = material;
    for (const material of this.#ownedMaterials) material.dispose();
    for (const [object, visible] of this.#nodeBaseVisibility) object.visible = visible;
    for (const [light, base] of this.#lightBase) {
      light.intensity = base.intensity;
      light.visible = base.visible;
      if (light.color && base.color) light.color.copy(base.color);
    }
  }

  #setMaterialColor(name: string, hex: string): void {
    for (const material of this.#materials.get(name) ?? []) (material as RuntimeMaterial).color?.set(hex);
  }

  #restoreMaterialBase(): void {
    for (const [material, base] of this.#materialBase) {
      const runtime = material as RuntimeMaterial;
      if (runtime.color && base.color) runtime.color.copy(base.color);
      if (runtime.emissive && base.emissive) runtime.emissive.copy(base.emissive);
      runtime.emissiveIntensity = base.emissiveIntensity;
    }
  }

  #assertActive(): void {
    if (this.#disposed) throw new Error('Three.js room adapter has been disposed.');
  }
}
