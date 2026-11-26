import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { TeachingRoomController, RoomControllerError, getRoomPreset, type RoomCapabilities, type RoomPreferences } from '../src/index.js';
import { ThreeRoomRuntimeAdapter } from '../src/three/adapter.js';

const capabilities: RoomCapabilities = {
  version: '1', roomNodeCount: 0, meshCount: 0, punctualLightCount: 0,
  emissiveMaterialCount: 0, boardAnchorAvailable: false, hologramPartsAvailable: false,
  graphicsQualityHostAvailable: false,
};

describe('TeachingRoomController', () => {
  it('applies versioned preferences and emits ordered immutable snapshots', () => {
    const apply = vi.fn(() => capabilities);
    const controller = new TeachingRoomController({ apply });
    const events: number[] = [];
    controller.subscribe((event) => events.push(event.sequence));
    const next = controller.setPreset('cool');
    expect(next.revision).toBe(1);
    expect(next.preferences.preset).toBe('cool');
    expect(events).toEqual([0]);
    expect(apply).toHaveBeenCalledTimes(2);
    expect(() => { (next.preferences.lighting as { intensity: number }).intensity = 0; }).toThrow();
  });

  it('rejects invalid settings without changing the current configuration', () => {
    const apply = vi.fn(() => capabilities);
    const controller = new TeachingRoomController({ apply });
    expect(() => controller.setPreferences({ ...getRoomPreset('studio'), lighting: { enabled: true, intensity: 7, color: '#ffffff' } })).toThrowError(RoomControllerError);
    expect(controller.snapshot.revision).toBe(0);
    expect(apply).toHaveBeenCalledOnce();
  });

  it('restores previous adapter state when a preference update fails', () => {
    const calls: RoomPreferences['preset'][] = [];
    const adapter = { apply: (prefs: RoomPreferences) => {
      calls.push(prefs.preset);
      if (prefs.preset === 'cool') throw new Error('host rejected update');
      return capabilities;
    } };
    const controller = new TeachingRoomController(adapter);
    expect(() => controller.setPreset('cool')).toThrowError(/previous settings were restored/u);
    expect(controller.snapshot.preferences.preset).toBe('studio');
    expect(calls).toEqual(['studio', 'cool', 'studio']);
  });

  it('disposes once and rejects later updates', () => {
    const dispose = vi.fn();
    const controller = new TeachingRoomController({ apply: () => capabilities, dispose });
    const events: string[] = [];
    controller.subscribe((event) => events.push(event.type));
    controller.dispose();
    controller.dispose();
    expect(dispose).toHaveBeenCalledOnce();
    expect(events).toEqual(['room.disposed']);
    expect(controller.snapshot.disposed).toBe(true);
    expect(() => controller.setPreset('warm')).toThrowError(RoomControllerError);
  });

  it('wraps initial adapter failures and stays disposed when disposal fails', () => {
    expect(() => new TeachingRoomController({ apply: () => { throw new Error('host rejected startup'); } }))
      .toThrowError(expect.objectContaining({ code: 'APPLY_FAILED' }));
    const listener = vi.fn();
    const controller = new TeachingRoomController({
      apply: () => capabilities,
      dispose: () => { throw new Error('host dispose failed'); },
    });
    controller.subscribe(listener);
    expect(() => controller.dispose()).toThrowError(expect.objectContaining({ code: 'DISPOSE_FAILED' }));
    expect(controller.snapshot.disposed).toBe(true);
    expect(() => controller.dispose()).not.toThrow();
    expect(listener).not.toHaveBeenCalled();
    expect(() => controller.setPreset('warm')).toThrowError(RoomControllerError);
  });

  it('controls named nodes and host lights on the existing Three.js scene, then restores resources', () => {
    const root = new THREE.Group();
    const addMesh = (name: string, materialName: string, options: { emissive?: string; intensity?: number } = {}) => {
      const material = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: options.emissive ?? '#000000', emissiveIntensity: options.intensity ?? 0 });
      material.name = materialName;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
      mesh.name = name;
      root.add(mesh);
      return { mesh, sourceMaterial: material };
    };
    const board = addMesh('BOARD_SCREEN_SURFACE', 'MAT_BOARD_SCREEN');
    const boardGlow = addMesh('BOARD_HALO_GLOW', 'MAT_BOARD_HALO', { emissive: '#1680ff', intensity: 1 });
    const holo = addMesh('HOLO_TABLE_SCREEN', 'MAT_TABLE_RING_BLUE', { emissive: '#159fff', intensity: 2 });
    const led = addMesh('CEILING_LIGHT_STRIPS', 'MAT_CEILING_LED', { emissive: '#fff2dd', intensity: 4 });
    const accent = addMesh('BOARD_ACCENT_ORANGE', 'MAT_ORANGE_ACCENT');
    const light = new THREE.PointLight('#ffffff', 2);
    light.name = 'host-ceiling-light';
    const qualityCalls: string[] = [];
    const boardCalls: string[] = [];
    const adapter = new ThreeRoomRuntimeAdapter(root, {
      lights: [light], onQualityChange: (quality) => qualityCalls.push(quality),
      onBoardPresentation: (state) => boardCalls.push(state),
    });
    const controller = new TeachingRoomController(adapter);
    expect(controller.snapshot.capabilities).toMatchObject({ roomNodeCount: 6, meshCount: 5, punctualLightCount: 1, boardAnchorAvailable: true, hologramPartsAvailable: true, graphicsQualityHostAvailable: true });
    const next = controller.setPreset('warm');
    expect(next.preferences.hologram.enabled).toBe(true);
    expect(board.mesh.visible).toBe(true);
    expect(boardGlow.mesh.visible).toBe(false);
    expect(holo.mesh.visible).toBe(true);
    expect(led.mesh.visible).toBe(true);
    expect(light.intensity).toBeCloseTo(2 * 0.85);
    expect(qualityCalls.at(-1)).toBe('low');
    expect(boardCalls.at(-1)).toBe('ready');
    expect((accent.mesh.material as THREE.MeshStandardMaterial).color.getHexString()).toBe('e88a55');
    expect(accent.sourceMaterial.color.getHexString()).toBe('ffffff');
    controller.dispose();
    expect(holo.mesh.visible).toBe(true);
    expect(light.intensity).toBe(2);
    expect(accent.mesh.material).toBe(accent.sourceMaterial);
    adapter.dispose();
    void boardGlow;
    void holo;
    void led;
  });

  it('reports missing room anchors and quality hooks without inventing scene objects', () => {
    const root = new THREE.Group();
    const adapter = new ThreeRoomRuntimeAdapter(root);
    const controller = new TeachingRoomController(adapter);
    expect(controller.snapshot.capabilities).toMatchObject({ roomNodeCount: 1, meshCount: 0, punctualLightCount: 0, emissiveMaterialCount: 0, boardAnchorAvailable: false, hologramPartsAvailable: false, graphicsQualityHostAvailable: false });
    expect(root.children).toHaveLength(0);
    controller.dispose();
  });
});
