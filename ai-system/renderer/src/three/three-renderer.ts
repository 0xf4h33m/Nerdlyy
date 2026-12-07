import * as THREE from 'three';
import type { ThreeScene } from '../contracts.js';
import { RendererError } from '../errors.js';
import { renderSceneToSvg } from '../svg.js';
import { validateVisualScene } from '../validation.js';
import type { RenderQuality } from '../browser/canvas-renderer.js';

export type ThreeAssetResolver = (assetId: string) => THREE.Object3D | undefined;

export interface ThreeObjectBuildResult {
  readonly group: THREE.Group;
  readonly ownedGeometries: readonly THREE.BufferGeometry[];
  readonly ownedMaterials: readonly THREE.Material[];
  update(time: number): void;
  dispose(): void;
}

/** Creates only allowlisted procedural meshes and registry-resolved asset clones. */
export function buildThreeObjects(sceneValue: unknown, resolveAsset?: ThreeAssetResolver): ThreeObjectBuildResult {
  const scene = validateThreeScene(sceneValue);
  const buckets = new Map<string, { geometry: THREE.BufferGeometry; material: THREE.Material; objects: Extract<ThreeScene['objects'][number], { shape: Exclude<ThreeScene['objects'][number]['shape'], 'asset'> }>[] }>();
  const group = new THREE.Group();
  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];
  const assetInstances: Array<{ instance: THREE.Object3D; object: Extract<ThreeScene['objects'][number], { shape: 'asset' }> }> = [];
  const instancedMeshes: Array<{ mesh: THREE.InstancedMesh; objects: Exclude<ThreeScene['objects'][number], { shape: 'asset' }>[] }> = [];
  const transform = new THREE.Object3D();

  for (const object of scene.objects) {
    if (object.shape === 'asset') {
      const asset = resolveAsset?.(object.assetId);
      if (!asset) {
        disposeOwned(ownedGeometries, ownedMaterials);
        throw new RendererError('MISSING_ASSET', `3D asset "${object.assetId}" is not registered.`);
      }
      const instance = asset.clone(true);
      applyTransform(instance, object, 0);
      assetInstances.push({ instance, object });
      group.add(instance);
      continue;
    }

    const shapeKey = JSON.stringify(geometryParameters(object));
    const key = `${shapeKey}:${object.color}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      const geometry = createGeometry(object);
      const material = new THREE.MeshStandardMaterial({ color: object.color, roughness: 1, metalness: 0 });
      bucket = { geometry, material, objects: [] };
      buckets.set(key, bucket);
      ownedGeometries.push(geometry);
      ownedMaterials.push(material);
    }
    bucket.objects.push(object as typeof bucket.objects[number]);
  }

  for (const bucket of buckets.values()) {
    const mesh = new THREE.InstancedMesh(bucket.geometry, bucket.material, bucket.objects.length);
    // InstancedMesh keeps its bounding sphere at the shared geometry origin —
    // transformed instances outside that sphere were frustum-culled and whole
    // instance groups vanished at certain camera angles. Instances move every
    // frame, so per-instance culling is not cheap: disable mesh-level culling.
    mesh.frustumCulled = false;
    group.add(mesh);
    instancedMeshes.push({ mesh, objects: bucket.objects });
  }

  const update = (time: number): void => {
    if (!Number.isFinite(time) || Math.abs(time) > 1_000_000) throw new TypeError('3D scene time is outside the supported range.');
    for (const { instance, object } of assetInstances) applyTransform(instance, object, time);
    for (const { mesh, objects } of instancedMeshes) {
      objects.forEach((object, index) => {
        applyTransform(transform, object, time);
        transform.updateMatrix();
        mesh.setMatrixAt(index, transform.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  update(0);

  return {
    group, ownedGeometries, ownedMaterials,
    update,
    dispose: () => disposeOwned(ownedGeometries, ownedMaterials),
  };
}

export interface ThreeRendererOptions {
  readonly quality?: RenderQuality;
  readonly assetResolver?: ThreeAssetResolver;
  readonly maximumPixelRatio?: number;
}

export class ThreeSceneRenderer {
  readonly #canvas: HTMLCanvasElement;
  readonly #spec: ThreeScene;
  readonly #renderer!: THREE.WebGLRenderer;
  readonly #scene!: THREE.Scene;
  readonly #camera!: THREE.PerspectiveCamera;
  readonly #built!: ThreeObjectBuildResult;
  // Tracked CSS size of the canvas. setSize(…, false) never wrote CSS, so the
  // canvas displayed at its buffer size on pages without explicit styling and
  // setQuality() read a clientWidth that grew with every call, compounding the
  // backing store.
  #cssWidth: number;
  #cssHeight: number;
  #quality: RenderQuality;
  #destroyed = false;
  #time = 0;

  constructor(canvas: HTMLCanvasElement, sceneValue: unknown, options: ThreeRendererOptions = {}) {
    const sceneSpec = validateThreeScene(sceneValue);
    this.#canvas = canvas;
    this.#spec = sceneSpec;
    this.#quality = options.quality ?? 'low';
    assertQuality(this.#quality);
    if (options.maximumPixelRatio !== undefined
      && (!Number.isFinite(options.maximumPixelRatio) || options.maximumPixelRatio <= 0 || options.maximumPixelRatio > 1.5)) {
      throw new TypeError('Maximum pixel ratio must be greater than zero and no greater than 1.5.');
    }
    const qualityRatio = this.#quality === 'low' ? 1 : this.#quality === 'balanced' ? 1.25 : 1.5;
    const maximumPixelRatio = Math.min(qualityRatio, options.maximumPixelRatio ?? qualityRatio, 1.5);
    let renderer: THREE.WebGLRenderer | undefined;
    let built: ThreeObjectBuildResult | undefined;
    this.#cssWidth = sceneSpec.width;
    this.#cssHeight = sceneSpec.height;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: this.#quality === 'high',
        alpha: true,
        depth: true,
        stencil: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false,
      });
      this.#renderer = renderer;
      this.#renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, maximumPixelRatio));
      // updateStyle stays on: the CSS box must match the spec dimensions, or
      // the canvas renders oversized/blurry wherever the page does not style it.
      this.#renderer.setSize(sceneSpec.width, sceneSpec.height);
      this.#renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.#renderer.setClearColor(sceneSpec.background ?? '#ffffff', 1);
      this.#scene = new THREE.Scene();
      this.#scene.background = new THREE.Color(sceneSpec.background ?? '#ffffff');
      // The contract allows scene coordinates up to ±10 000; a far plane of
      // 2 000 clipped valid scenes to nothing once the camera pulled back.
      this.#camera = new THREE.PerspectiveCamera(sceneSpec.camera.fov, sceneSpec.width / sceneSpec.height, 0.1, 30_000);
      this.#camera.position.set(sceneSpec.camera.position.x, sceneSpec.camera.position.y, sceneSpec.camera.position.z);
      this.#camera.lookAt(sceneSpec.camera.target.x, sceneSpec.camera.target.y, sceneSpec.camera.target.z);
      this.#scene.add(new THREE.AmbientLight('#ffffff', 1.25));
      const light = new THREE.DirectionalLight('#ffffff', 1.1);
      light.position.set(4, 7, 5);
      this.#scene.add(light);
      built = buildThreeObjects(sceneSpec, options.assetResolver);
      this.#built = built;
      this.#scene.add(this.#built.group);
      this.render();
    } catch (error) {
      try { built?.dispose(); } catch { /* Preserve the initialization failure. */ }
      // Three.js dispose() frees GPU resources but not the WebGL context itself.
      try { renderer?.forceContextLoss?.(); } catch { /* Context may already be lost. */ }
      try { renderer?.dispose(); } catch { /* Renderer may be partially initialized. */ }
      if (error instanceof RendererError) throw error;
      throw new RendererError('WEBGL_UNAVAILABLE', 'WebGL renderer could not be initialized.', { cause: error });
    }
  }

  get canvas(): HTMLCanvasElement { return this.#canvas; }

  render(time = this.#time): void {
    this.#assertActive();
    if (!Number.isFinite(time) || Math.abs(time) > 1_000_000) throw new TypeError('3D render time is outside the supported range.');
    this.#time = time;
    this.#built.update(time);
    try { this.#renderer.render(this.#scene, this.#camera); }
    catch (error) { throw new RendererError('RENDER_FAILED', '3D scene render failed.', { cause: error }); }
  }

  resize(width = this.#spec.width, height = this.#spec.height): void {
    this.#assertActive();
    if (!Number.isInteger(width) || width < 160 || width > 2048 || !Number.isInteger(height) || height < 120 || height > 2048) {
      throw new TypeError('3D render dimensions are outside the allowed range.');
    }
    this.#cssWidth = width;
    this.#cssHeight = height;
    this.#renderer.setSize(width, height);
    this.#camera.aspect = width / height;
    this.#camera.updateProjectionMatrix();
    this.render();
  }

  setQuality(quality: RenderQuality): void {
    this.#assertActive();
    assertQuality(quality);
    this.#quality = quality;
    const ratio = quality === 'low' ? 1 : quality === 'balanced' ? 1.25 : 1.5;
    this.#renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, ratio, 1.5));
    // Size from the tracked CSS size, never clientWidth: the canvas displayed
    // at its buffer size, so clientWidth grew with every quality change and
    // the backing store compounded. Keep the projection in sync with the box.
    this.#renderer.setSize(this.#cssWidth, this.#cssHeight);
    this.#camera.aspect = this.#cssWidth / this.#cssHeight;
    this.#camera.updateProjectionMatrix();
    this.render();
  }

  destroy(): void {
    if (this.#destroyed) return;
    this.#destroyed = true;
    this.#built.dispose();
    this.#renderer.dispose();
    this.#renderer.forceContextLoss();
  }

  #assertActive(): void {
    if (this.#destroyed) throw new RendererError('CANCELLED', '3D renderer has been destroyed.');
  }
}

export interface AdaptiveThreeRenderer {
  readonly mode: 'webgl' | 'svg';
  readonly renderer?: ThreeSceneRenderer;
  destroy(): void;
}

export function createAdaptiveThreeRenderer(
  canvas: HTMLCanvasElement,
  sceneValue: unknown,
  options: ThreeRendererOptions = {},
): AdaptiveThreeRenderer {
  const scene = validateThreeScene(sceneValue);
  try {
    const renderer = new ThreeSceneRenderer(canvas, scene, options);
    return { mode: 'webgl', renderer, destroy: () => renderer.destroy() };
  } catch (error) {
    if (!(error instanceof RendererError) || !['WEBGL_UNAVAILABLE', 'RENDER_FAILED'].includes(error.code)) throw error;
    const document = canvas.ownerDocument;
    const parsed = new DOMParser().parseFromString(renderSceneToSvg(scene), 'image/svg+xml');
    if (parsed.querySelector('parsererror')) throw new RendererError('RENDER_FAILED', '3D fallback SVG could not be constructed.');
    const svg = document.importNode(parsed.documentElement, true);
    canvas.replaceWith(svg);
    return { mode: 'svg', destroy: () => svg.remove() };
  }
}

function validateThreeScene(value: unknown): ThreeScene {
  const scene = validateVisualScene(value);
  if (scene.kind !== 'three') throw new RendererError('INVALID_SCENE', 'WebGL renderer requires a ThreeScene.');
  return scene;
}

function geometryParameters(object: Exclude<ThreeScene['objects'][number], { shape: 'asset' }>): unknown {
  switch (object.shape) {
    case 'box': return { shape: object.shape, size: object.size };
    case 'sphere': return { shape: object.shape, radius: object.radius, detail: object.detail ?? 12 };
    case 'cylinder': return { shape: object.shape, radiusTop: object.radiusTop, radiusBottom: object.radiusBottom, height: object.height, detail: object.detail ?? 12 };
    case 'cone': return { shape: object.shape, radius: object.radius, height: object.height, detail: object.detail ?? 12 };
    case 'torus': return { shape: object.shape, radius: object.radius, tube: object.tube, detail: object.detail ?? 12 };
    case 'plane': return { shape: object.shape, width: object.width, height: object.height };
  }
}

function createGeometry(object: Exclude<ThreeScene['objects'][number], { shape: 'asset' }>): THREE.BufferGeometry {
  switch (object.shape) {
    case 'box': return new THREE.BoxGeometry(object.size.x, object.size.y, object.size.z);
    case 'sphere': return new THREE.SphereGeometry(object.radius, (object.detail ?? 12) * 2, object.detail ?? 12);
    case 'cylinder': return new THREE.CylinderGeometry(object.radiusTop, object.radiusBottom, object.height, object.detail ?? 12, 1);
    case 'cone': return new THREE.ConeGeometry(object.radius, object.height, object.detail ?? 12, 1);
    case 'torus': return new THREE.TorusGeometry(object.radius, object.tube, object.detail ?? 12, (object.detail ?? 12) * 2);
    case 'plane': return new THREE.PlaneGeometry(object.width, object.height);
  }
}

function applyTransform(
  target: THREE.Object3D,
  object: ThreeScene['objects'][number],
  time: number,
): void {
  const position = { ...object.position };
  const rotation = { x: object.rotation?.x ?? 0, y: object.rotation?.y ?? 0, z: object.rotation?.z ?? 0 };
  const scale = { x: object.scale?.x ?? 1, y: object.scale?.y ?? 1, z: object.scale?.z ?? 1 };
  const motion = object.motion;
  if (motion?.kind === 'rotate') rotation[motion.axis] += motion.radiansPerSecond * time;
  if (motion?.kind === 'pulse') {
    const multiplier = 1 + motion.amplitude * Math.sin(2 * Math.PI * time / motion.period);
    scale.x *= multiplier; scale.y *= multiplier; scale.z *= multiplier;
  }
  if (motion?.kind === 'orbit') {
    const angle = 2 * Math.PI * time / motion.period + (motion.phase ?? 0);
    if (motion.axis === 'x') { position.y += motion.radius * Math.cos(angle); position.z += motion.radius * Math.sin(angle); }
    else if (motion.axis === 'y') { position.x += motion.radius * Math.cos(angle); position.z += motion.radius * Math.sin(angle); }
    else { position.x += motion.radius * Math.cos(angle); position.y += motion.radius * Math.sin(angle); }
  }
  target.position.set(position.x, position.y, position.z);
  target.rotation.set(rotation.x, rotation.y, rotation.z);
  target.scale.set(scale.x, scale.y, scale.z);
}

function disposeOwned(geometries: readonly THREE.BufferGeometry[], materials: readonly THREE.Material[]): void {
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

function assertQuality(quality: RenderQuality): void {
  if (!['low', 'balanced', 'high'].includes(quality)) throw new TypeError('Render quality must be low, balanced, or high.');
}
