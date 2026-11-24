import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { buildThreeObjects } from '../src/three/three-renderer.js';

const scene = {
  version: '1', kind: 'three', width: 640, height: 420,
  camera: { position: { x: 4, y: 3, z: 6 }, target: { x: 0, y: 0, z: 0 }, fov: 45 },
  objects: [
    { id: 'a', shape: 'sphere', radius: 0.5, color: '#ff785d', position: { x: 0, y: 0, z: 0 } },
    { id: 'b', shape: 'sphere', radius: 0.5, color: '#ff785d', position: { x: 1, y: 0, z: 0 } },
    { id: 'c', shape: 'box', size: { x: 1, y: 1, z: 1 }, color: '#3366cc', position: { x: 0, y: 1, z: 0 } },
  ],
} as const;

describe('procedural 3D mesh construction', () => {
  it('groups repeated shapes into instanced meshes and disposes owned GPU resources', () => {
    const result = buildThreeObjects(scene);
    expect(result.group.children).toHaveLength(2);
    const spheres = result.group.children.find((child) => child instanceof THREE.InstancedMesh);
    expect(spheres).toBeInstanceOf(THREE.InstancedMesh);
    expect((spheres as THREE.InstancedMesh).count).toBe(2);
    const disposeGeometry = vi.fn();
    const disposeMaterial = vi.fn();
    result.ownedGeometries.forEach((geometry) => geometry.addEventListener('dispose', disposeGeometry));
    result.ownedMaterials.forEach((material) => material.addEventListener('dispose', disposeMaterial));
    result.dispose();
    expect(disposeGeometry).toHaveBeenCalledTimes(2);
    expect(disposeMaterial).toHaveBeenCalledTimes(2);
  });

  it('resolves only registered asset IDs and keeps the original reusable asset untouched', () => {
    const assetRoot = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    assetRoot.add(mesh);
    const assetScene = {
      ...scene,
      objects: [{ id: 'approved-asset', shape: 'asset', assetId: 'library:demo-model', position: { x: 0, y: 0, z: 0 } }],
    };
    const built = buildThreeObjects(assetScene, (assetId) => assetId === 'library:demo-model' ? assetRoot : undefined);
    expect(built.group.children[0]).not.toBe(assetRoot);
    expect(assetRoot.parent).toBeNull();
    built.dispose();
    expect(() => buildThreeObjects(assetScene)).toThrow(/not registered/u);
    mesh.geometry.dispose(); mesh.material.dispose();
  });

  it('applies deterministic declarative motion at a supplied simulation time', () => {
    const animated = {
      ...scene,
      objects: [{ ...scene.objects[0], motion: { kind: 'pulse', amplitude: 0.2, period: 2 } }],
    };
    const result = buildThreeObjects(animated);
    const mesh = result.group.children[0] as THREE.InstancedMesh;
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    result.update(0.5);
    mesh.getMatrixAt(0, matrix);
    matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
    expect(scale.x).toBeCloseTo(1.2);
    expect(() => result.update(Number.POSITIVE_INFINITY)).toThrow();
    result.dispose();
  });
});
