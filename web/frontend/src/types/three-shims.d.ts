declare module 'three' {
  export const SRGBColorSpace: string;
  export const ACESFilmicToneMapping: number;
  export const PCFSoftShadowMap: number;
  export const LoopRepeat: number;
  export const LoopOnce: number;
  export const LinearFilter: number;
  export const DoubleSide: number;
  export const FrontSide: number;

  export class Color {
    constructor(color?: string | number);
    set(value: string | number): this;
    clone(): Color;
  }

  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
    copy(v: Vector3): this;
    lerp(v: Vector3, alpha: number): this;
    distanceTo(v: Vector3): number;
    clamp(min: Vector3, max: Vector3): this;
  }

  export class Box3 {
    min: Vector3;
    max: Vector3;
    isEmpty(): boolean;
    setFromObject(object: Object3D): this;
    getCenter(target: Vector3): Vector3;
    getSize(target: Vector3): Vector3;
  }

  export class Object3D {
    name: string;
    visible: boolean;
    position: Vector3;
    rotation: { x: number; y: number; z: number };
    scale: Vector3;
    parent: Object3D | null;
    children: Object3D[];
    traverse(callback: (object: Object3D) => void): void;
    getObjectByName(name: string): Object3D | undefined;
    updateMatrixWorld(force?: boolean): void;
    add(...objects: Object3D[]): this;
    remove(...objects: Object3D[]): this;
  }

  export class Group extends Object3D {}

  export class Scene extends Object3D {
    background: Color | Texture | null;
    environment: Texture | null;
    environmentIntensity: number;
  }

  export class PerspectiveCamera extends Object3D {
    fov: number;
    aspect: number;
    near: number;
    far: number;
    constructor(fov?: number, aspect?: number, near?: number, far?: number);
    lookAt(x: number, y: number, z: number): void;
    updateProjectionMatrix(): void;
  }

  export class Texture {
    colorSpace: string;
    anisotropy: number;
    minFilter: number;
    magFilter: number;
    needsUpdate: boolean;
    dispose(): void;
  }

  export class CanvasTexture extends Texture {
    constructor(canvas: HTMLCanvasElement);
  }

  export class Material {
    name: string;
    transparent: boolean;
    opacity: number;
    side: number;
    color?: Color;
    emissive?: Color;
    emissiveIntensity?: number;
    roughness?: number;
    metalness?: number;
    envMapIntensity?: number;
    map?: Texture | null;
    toneMapped: boolean;
    clone(): Material;
    dispose(): void;
  }

  export class MeshBasicMaterial extends Material {
    constructor(params?: Record<string, unknown>);
  }

  export class MeshStandardMaterial extends Material {
    constructor(params?: Record<string, unknown>);
  }

  export class BufferGeometry {
    dispose(): void;
  }

  export class PlaneGeometry extends BufferGeometry {
    constructor(width?: number, height?: number);
  }

  export class RingGeometry extends BufferGeometry {
    constructor(innerRadius?: number, outerRadius?: number, thetaSegments?: number);
  }

  export class CylinderGeometry extends BufferGeometry {
    constructor(
      radiusTop?: number,
      radiusBottom?: number,
      height?: number,
      radialSegments?: number,
      heightSegments?: number,
      openEnded?: boolean,
    );
  }

  export class Mesh extends Object3D {
    isMesh: boolean;
    geometry: BufferGeometry;
    material: Material | Material[];
    castShadow: boolean;
    receiveShadow: boolean;
    constructor(geometry?: BufferGeometry, material?: Material | Material[]);
  }

  export class Light extends Object3D {
    isLight: boolean;
    intensity: number;
    color: Color;
  }

  export class AmbientLight extends Light {
    constructor(color?: string | number, intensity?: number);
  }

  export class HemisphereLight extends Light {
    constructor(skyColor?: string | number, groundColor?: string | number, intensity?: number);
  }

  export class DirectionalLight extends Light {
    castShadow: boolean;
    shadow: {
      mapSize: { width: number; height: number };
      bias: number;
      camera: { near: number; far: number; left: number; right: number; top: number; bottom: number };
    };
    target: Object3D;
    constructor(color?: string | number, intensity?: number);
  }

  export class PointLight extends Light {
    distance: number;
    decay: number;
    constructor(color?: string | number, intensity?: number, distance?: number, decay?: number);
  }

  export class SpotLight extends Light {
    angle: number;
    penumbra: number;
    distance: number;
    decay: number;
    target: Object3D;
    constructor(
      color?: string | number,
      intensity?: number,
      distance?: number,
      angle?: number,
      penumbra?: number,
      decay?: number,
    );
  }

  export class AnimationClip {
    name: string;
    duration: number;
  }

  export class AnimationAction {
    enabled: boolean;
    clampWhenFinished: boolean;
    reset(): this;
    setEffectiveWeight(weight: number): this;
    setEffectiveTimeScale(scale: number): this;
    setLoop(mode: number, repetitions: number): this;
    fadeIn(duration: number): this;
    fadeOut(duration: number): this;
    crossFadeFrom(previous: AnimationAction, duration: number, warp: boolean): this;
    play(): this;
    stop(): this;
    isRunning(): boolean;
  }

  export class AnimationMixer {
    constructor(root: Object3D);
    clipAction(clip: AnimationClip, root?: Object3D): AnimationAction;
    stopAllAction(): this;
    update(deltaSeconds: number): this;
    addEventListener(type: string, listener: (event: { action: AnimationAction }) => void): void;
    removeEventListener(type: string, listener: (event: { action: AnimationAction }) => void): void;
  }

  export class WebGLRenderTarget {
    texture: Texture;
    dispose(): void;
  }

  export class PMREMGenerator {
    constructor(renderer: WebGLRenderer);
    fromScene(scene: Object3D, sigma?: number): WebGLRenderTarget;
    dispose(): void;
  }

  export class WebGLRenderer {
    domElement: HTMLCanvasElement;
    outputColorSpace: string;
    toneMapping: number;
    toneMappingExposure: number;
    shadowMap: { enabled: boolean; type: number };
    capabilities: { getMaxAnisotropy(): number };
    constructor(params?: Record<string, unknown>);
    setPixelRatio(value: number): void;
    setSize(width: number, height: number, updateStyle?: boolean): void;
    render(scene: Scene, camera: PerspectiveCamera): void;
    dispose(): void;
  }
}

declare module 'three/examples/jsm/loaders/GLTFLoader.js' {
  import type { AnimationClip, Group } from 'three';

  export interface GLTF {
    scene: Group;
    animations: AnimationClip[];
  }

  export class GLTFLoader {
    setMeshoptDecoder(decoder: unknown): this;
    loadAsync(url: string): Promise<GLTF>;
  }
}

declare module 'three/examples/jsm/controls/OrbitControls.js' {
  import type { PerspectiveCamera, Vector3 } from 'three';

  export class OrbitControls {
    target: Vector3;
    enableDamping: boolean;
    dampingFactor: number;
    enablePan: boolean;
    minDistance: number;
    maxDistance: number;
    minPolarAngle: number;
    maxPolarAngle: number;
    minAzimuthAngle: number;
    maxAzimuthAngle: number;
    rotateSpeed: number;
    zoomSpeed: number;
    constructor(camera: PerspectiveCamera, domElement: HTMLElement);
    update(): boolean;
    dispose(): void;
  }
}

declare module 'three/examples/jsm/environments/RoomEnvironment.js' {
  import type { Scene } from 'three';

  export class RoomEnvironment extends Scene {
    dispose(): void;
  }
}

declare module 'three/examples/jsm/utils/SkeletonUtils.js' {
  import type { Object3D } from 'three';

  export function clone(source: Object3D): Object3D;
}

declare module 'three/examples/jsm/libs/meshopt_decoder.module.js' {
  export const MeshoptDecoder: { ready: Promise<void> };
}
