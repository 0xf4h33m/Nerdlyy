'use client';

import { createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './ModelViewer.module.css';
import { CLASSROOM_ASSET_TOTAL_BYTES } from '../../assets/generated/classroomAssetSizes.generated';
import type { ClassroomPerformanceProfile } from '../../features/room/classroomPerformance';

type ModelViewerProps = {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  cameraOrbit?: string;
  cameraTarget?: string;
  cameraControls?: boolean;
  touchAction?: 'pan-y' | 'none';
  /** Native camera damping; larger values make orbit/zoom settle more gently. */
  interpolationDecay?: number;
  /** Keep full render resolution for the complete viewer session. */
  keepCameraSharp?: boolean;
  orbitSensitivity?: number;
  zoomSensitivity?: number;
  panSensitivity?: number;
  /** Render only the extra model while an alternate room is used as the background. */
  hidePrimaryModel?: boolean;
  fieldOfView?: string;
  minCameraOrbit?: string;
  maxCameraOrbit?: string;
  maxFieldOfView?: string;
  loading?: 'eager' | 'lazy';
  autoRotate?: boolean;
  extraModel?: { src: string; offset: string; scale: string; orientation?: string };
  hotspot?: ReactNode;
  onViewerReady?: (viewer: ModelViewerAnimationHost) => void;
  onCameraChange?: (camera: { orbit: { theta: number; phi: number; radius: number }; target: { x: number; y: number; z: number }; fieldOfView: number }) => void;
  /** Called when the room GLB is ready; the scene stays covered until all required models are ready. */
  onRoomReady?: () => void;
  /** Called when the 3D view errors or exceeds its startup budget. */
  onViewerUnavailable?: () => void;
  loadingOverlay?: ReactNode;
  posterFit?: 'contain' | 'cover';
  environmentImage?: string;
  exposure?: number;
  toneMapping?: 'auto' | 'aces' | 'agx' | 'commerce' | 'neutral' | 'reinhard' | 'cineon' | 'linear' | 'none';
  shadowIntensity?: number;
  shadowSoftness?: number;
  performanceProfile?: ClassroomPerformanceProfile;
  /** Slowly animate one named room emissive material without live lights or frame loops. */
  rgbStrip?: boolean;
  /** Keep authored emissive materials and disable animated RGB lighting; profile shadows remain configurable. */
  staticLighting?: boolean;
  /** Apply small, named material corrections to the existing Nerdlyy classroom GLB. */
  classroomColorCorrection?: boolean;
};

type SceneMaterial = {
  name: string;
  ensureLoaded: () => Promise<void>;
  setEmissiveFactor: (rgb: [number, number, number] | string) => void;
  setEmissiveStrength: (strength: number) => void;
  pbrMetallicRoughness: {
    setBaseColorFactor: (rgba: [number, number, number, number] | string) => void;
    setMetallicFactor: (value: number) => void;
    setRoughnessFactor: (value: number) => void;
  };
};

type RgbStripModel = {
  readonly materials: readonly SceneMaterial[];
  getMaterialByName: (name: string) => SceneMaterial | null;
};

/** Reference medians of the baked sRGB base-colour maps. Multipliers are
 * calculated in linear colour space so the baked texture retains its grain,
 * pigment variation and UV detail while matching the established classroom
 * palette used by the original unbaked GLB. */
const BAKED_CLASSROOM_ALBEDO_REFERENCES: Record<string, string> = {
  MAT_BOARD_SCREEN: '#E6EAF1',
  MAT_ORANGE: '#FF6B50',
  MAT_TEAL_LED: '#C8DDF5',
  MAT_CEILING: '#D0D8E2',
  MAT_FLOOR_PORCELAIN: '#BEC8D3',
  MAT_FLOOR_STAGE: '#CDD3D6',
  MAT_PEARL: '#DBE1E9',
  MAT_ROOM_PLANT_AQUA: '#276C55',
  MAT_ROOM_PLANT_ICE: '#428B55',
  MAT_ROOM_PLANT_POT: '#BA8663',
  MAT_WALL_SOFTGREY: '#B5C0CD',
  MAT_WALL_WARM: '#C6BCAE',
  MAT_WALL_WHITE: '#D8DEE7',
};

function classroomSrgbToLinear(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function classroomHexToLinearRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  return [0, 2, 4].map((offset) => classroomSrgbToLinear(Number.parseInt(value.slice(offset, offset + 2), 16))) as [number, number, number];
}

function isBakedClassroomMaterial(material: SceneMaterial): boolean {
  return material.name.includes('__BAKED_');
}

function setClassroomBaseColor(material: SceneMaterial, sourceName: string, targetHex: string): void {
  if (!isBakedClassroomMaterial(material)) {
    material.pbrMetallicRoughness.setBaseColorFactor(targetHex);
    return;
  }
  const referenceHex = BAKED_CLASSROOM_ALBEDO_REFERENCES[sourceName];
  if (!referenceHex) return;
  const source = classroomHexToLinearRgb(referenceHex);
  const target = classroomHexToLinearRgb(targetHex);
  material.pbrMetallicRoughness.setBaseColorFactor([
    target[0] / Math.max(source[0], 1e-5),
    target[1] / Math.max(source[1], 1e-5),
    target[2] / Math.max(source[2], 1e-5),
    1,
  ]);
}

function setClassroomRoughness(material: SceneMaterial, roughness: number): void {
  // The baked roughness texture already contains the final procedural range.
  // Keep the GLB's unit roughness factor for baked materials.
  if (!isBakedClassroomMaterial(material)) {
    material.pbrMetallicRoughness.setRoughnessFactor(roughness);
  }
}

export type ModelViewerAnimationHost = HTMLElement & {
  readonly availableAnimations: string[];
  readonly appendedAnimations: string[];
  appendAnimation: (name: string, options?: {
    modelIndex?: number;
    repetitions?: number | null;
    weight?: number;
    timeScale?: number;
    fade?: boolean | number;
  }) => void;
  detachAnimation: (name: string, options?: {
    modelIndex?: number;
    fade?: boolean | number;
  }) => void;
};

type ViewerElement = ModelViewerAnimationHost & {
  src: string;
  poster: string;
  alt: string;
  loading: 'auto' | 'lazy' | 'eager';
  reveal: 'auto' | 'manual';
  cameraControls: boolean;
  touchAction: string;
  interpolationDecay: number;
  orbitSensitivity: number;
  zoomSensitivity: number;
  panSensitivity: number;
  interactionPrompt: string;
  shadowIntensity: number;
  environmentImage: string;
  exposure: number;
  toneMapping: 'auto' | 'aces' | 'agx' | 'commerce' | 'neutral' | 'reinhard' | 'cineon' | 'linear' | 'none';
  shadowSoftness: number;
  autoRotate: boolean;
  rotationPerSecond: string;
  cameraOrbit: string;
  cameraTarget: string;
  fieldOfView: string;
  minCameraOrbit: string;
  maxCameraOrbit: string;
  maxFieldOfView: string;
  readonly model?: RgbStripModel;
  readonly loaded: boolean;
  getCameraOrbit: () => { theta: number; phi: number; radius: number };
  getCameraTarget: () => { x: number; y: number; z: number };
  getFieldOfView: () => number;
  jumpCameraToGoal: () => void;
};

type ExtraModelElement = HTMLElement & {
  src: string;
  offset: string;
  orientation: string;
  scale: string;
};

type RenderScaleDetails = {
  reportedDpr: number;
  renderedDpr: number;
  minimumDpr: number;
  pixelWidth: number;
  pixelHeight: number;
  reason: string;
};

type ModelViewerModule = typeof import('@google/model-viewer');

type ClassroomDownloadProgress = {
  asset: 'Room' | 'Teacher';
  downloaded: number;
  total: number | null;
  bytesPerSecond: number;
};

function formatDownloadBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${Math.max(0, Math.round(bytes))} B`;
}

function formatDownloadSpeed(bytesPerSecond: number): string {
  if (bytesPerSecond >= 1024 * 1024) return `${(bytesPerSecond / (1024 * 1024)).toFixed(2)} MB/s`;
  if (bytesPerSecond >= 1024) return `${(bytesPerSecond / 1024).toFixed(0)} KB/s`;
  return `${Math.max(0, Math.round(bytesPerSecond))} B/s`;
}

type ModelDownloadListener = (progress: ClassroomDownloadProgress) => void;

type ModelDownloadRegistration = {
  asset: ClassroomDownloadProgress['asset'];
  expectedTotal: number | null;
  listeners: Set<ModelDownloadListener>;
};

type SharedModelDownloadTracker = {
  originalFetch: typeof window.fetch;
  trackedFetch: typeof window.fetch;
  registrations: Map<string, ModelDownloadRegistration>;
};

let sharedModelDownloadTracker: SharedModelDownloadTracker | null = null;

const CLASSROOM_MODEL_TOTALS: Readonly<Record<string, number>> = {
  '/generated/room-v3.glb': CLASSROOM_ASSET_TOTAL_BYTES.room,
  '/generated/teacher-room-v2.glb': CLASSROOM_ASSET_TOTAL_BYTES.teacher,
};

/**
 * Observe only selected GLB responses. A shared wrapper prevents concurrent
 * ModelViewer instances from wrapping/restoring window.fetch out of order.
 */
function subscribeToModelDownloads(
  assets: Array<{ url: string; asset: ClassroomDownloadProgress['asset'] }>,
  listener: ModelDownloadListener,
): () => void {
  const paths = assets.flatMap(({ url, asset }) => {
    try {
      const path = new URL(url, window.location.href).pathname;
      return [{ path, asset, expectedTotal: CLASSROOM_MODEL_TOTALS[path] ?? null }];
    } catch {
      return [];
    }
  });
  if (paths.length === 0) return () => undefined;

  if (sharedModelDownloadTracker && window.fetch !== sharedModelDownloadTracker.trackedFetch) {
    // Another library replaced fetch while our wrapper was installed. Do not
    // overwrite that library's implementation when this subscription ends.
    sharedModelDownloadTracker = null;
  }

  if (!sharedModelDownloadTracker) {
    const originalFetch = window.fetch;
    const registrations = new Map<string, ModelDownloadRegistration>();
    const getPath = (url: string) => {
      try {
        return new URL(url, window.location.href).pathname;
      } catch {
        return null;
      }
    };

    const trackedFetch: typeof window.fetch = async (input, init) => {
      const requestUrl = typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input.url;
      const requestPath = getPath(requestUrl);
      const registration = requestPath ? registrations.get(requestPath) : undefined;
      const response = await originalFetch.call(window, input, init);
      if (!registration || !response.ok || !response.body) return response;

      const contentEncoding = response.headers.get('content-encoding');
      const contentLength = Number(response.headers.get('content-length'));
      // Fetch exposes decoded bytes for compressed responses, while the header
      // may describe the compressed transfer size. Do not show a false percent.
      const headerTotal = (!contentEncoding || contentEncoding === 'identity')
        && Number.isFinite(contentLength) && contentLength > 0
        ? contentLength
        : null;
      // Browser Fetch reports decoded stream bytes. When the CDN compresses a GLB,
      // Content-Length describes the encoded transfer (or is omitted); use the
      // build-generated byte size of the exact uncompressed model instead.
      let total = headerTotal ?? registration.expectedTotal;
      const reader = response.body.getReader();
      let downloaded = 0;
      let sampleBytes = 0;
      let previousSampleTime = performance.now();
      let smoothedSpeed = 0;

      const publish = (bytesPerSecond = smoothedSpeed) => {
        const progress = { asset: registration.asset, downloaded, total, bytesPerSecond };
        for (const subscriber of registration.listeners) subscriber(progress);
      };
      publish(0);

      const measuredStream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          try {
            const { done, value } = await reader.read();
            if (done) {
              // The drained response gives an exact decoded total even when the
              // edge omits Content-Length for compressed GLB assets.
              total ??= downloaded;
              if (sampleBytes > 0) {
                const elapsedSeconds = Math.max((performance.now() - previousSampleTime) / 1000, 0.001);
                const finalSpeed = sampleBytes / elapsedSeconds;
                smoothedSpeed = smoothedSpeed === 0
                  ? finalSpeed
                  : smoothedSpeed * 0.68 + finalSpeed * 0.32;
              }
              publish();
              controller.close();
              return;
            }

            downloaded += value.byteLength;
            sampleBytes += value.byteLength;
            const now = performance.now();
            const elapsedSeconds = (now - previousSampleTime) / 1000;
            if (elapsedSeconds >= 0.2) {
              const instantSpeed = sampleBytes / elapsedSeconds;
              smoothedSpeed = smoothedSpeed === 0
                ? instantSpeed
                : smoothedSpeed * 0.68 + instantSpeed * 0.32;
              sampleBytes = 0;
              previousSampleTime = now;
            }

            publish();
            controller.enqueue(value);
          } catch (error) {
            controller.error(error);
          }
        },
        cancel(reason) {
          void reader.cancel(reason);
        },
      });

      return new Response(measuredStream, {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
      });
    };

    sharedModelDownloadTracker = { originalFetch, trackedFetch, registrations };
    window.fetch = trackedFetch;
  }

  const tracker = sharedModelDownloadTracker;
  for (const { path, asset, expectedTotal } of paths) {
    let registration = tracker.registrations.get(path);
    if (!registration) {
      registration = { asset, expectedTotal, listeners: new Set() };
      tracker.registrations.set(path, registration);
    } else if (registration.expectedTotal === null && expectedTotal !== null) {
      registration.expectedTotal = expectedTotal;
    }
    registration.listeners.add(listener);
  }

  return () => {
    for (const { path } of paths) {
      const registration = tracker.registrations.get(path);
      registration?.listeners.delete(listener);
      if (registration?.listeners.size === 0) tracker.registrations.delete(path);
    }
    if (tracker.registrations.size === 0) {
      if (window.fetch === tracker.trackedFetch) window.fetch = tracker.originalFetch;
      if (sharedModelDownloadTracker === tracker) sharedModelDownloadTracker = null;
    }
  };
}


const MODEL_VIEWER_LOAD_TIMEOUT_MS = 60_000;
const TEACHER_MODEL_LOAD_TIMEOUT_MS = 180_000;

const RGB_STRIP_STOPS: [number, number, number][] = [
  [0.48, 0.68, 1.0], // Nerdlyy blue
  [0.12, 0.78, 0.92], // cool cyan
  [0.52, 0.34, 0.94], // restrained violet
  [1.0, 0.30, 0.17], // Nerdlyy coral
];

function sampleRgbStripColour(progress: number): [number, number, number] {
  const scaled = ((progress % 1) + 1) % 1 * RGB_STRIP_STOPS.length;
  const index = Math.floor(scaled);
  const blend = scaled - index;
  const eased = blend * blend * (3 - 2 * blend);
  const start = RGB_STRIP_STOPS[index];
  const end = RGB_STRIP_STOPS[(index + 1) % RGB_STRIP_STOPS.length];
  return [
    start[0] + (end[0] - start[0]) * eased,
    start[1] + (end[1] - start[1]) * eased,
    start[2] + (end[2] - start[2]) * eased,
  ];
}

export function ModelViewer({
  src,
  poster,
  alt,
  className,
  cameraOrbit,
  cameraTarget,
  cameraControls = true,
  touchAction = 'pan-y',
  interpolationDecay = 50,
  keepCameraSharp = false,
  orbitSensitivity = 1,
  zoomSensitivity = 1,
  panSensitivity = 1,
  hidePrimaryModel = false,
  fieldOfView,
  minCameraOrbit,
  maxCameraOrbit,
  maxFieldOfView,
  loading = 'lazy',
  autoRotate = false,
  extraModel,
  hotspot,
  onViewerReady,
  onCameraChange,
  onRoomReady,
  onViewerUnavailable,
  loadingOverlay,
  posterFit = 'cover',
  environmentImage = 'neutral',
  exposure = 1,
  toneMapping = 'auto',
  shadowIntensity = 0.7,
  shadowSoftness = 0.9,
  performanceProfile: requestedPerformanceProfile,
  rgbStrip = false,
  staticLighting = false,
  classroomColorCorrection = false,
}: ModelViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLElement>(null);
  const modelViewerModuleRef = useRef<ModelViewerModule | null>(null);
  const originalMinimumRenderScaleRef = useRef<number | null>(null);
  const performanceProfile = requestedPerformanceProfile;
  const performanceProfileRef = useRef(performanceProfile);
  const extraRef = useRef<HTMLElement>(null);
  const cameraSettingsRef = useRef({ cameraControls, touchAction, interpolationDecay, keepCameraSharp, orbitSensitivity, zoomSensitivity, panSensitivity });
  const onCameraChangeRef = useRef(onCameraChange);
  useEffect(() => { onCameraChangeRef.current = onCameraChange; }, [onCameraChange]);
  const onViewerReadyRef = useRef(onViewerReady);
  const onRoomReadyRef = useRef(onRoomReady);
  const onViewerUnavailableRef = useRef(onViewerUnavailable);
  useEffect(() => { onViewerReadyRef.current = onViewerReady; }, [onViewerReady]);
  useEffect(() => { onRoomReadyRef.current = onRoomReady; }, [onRoomReady]);
  useEffect(() => { onViewerUnavailableRef.current = onViewerUnavailable; }, [onViewerUnavailable]);
  const hidePrimaryModelRef = useRef(hidePrimaryModel);
  useEffect(() => { hidePrimaryModelRef.current = hidePrimaryModel; }, [hidePrimaryModel]);
  const [loaderFailed, setLoaderFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<ClassroomDownloadProgress | null>(null);
  const extraSrc = extraModel?.src;
  const initialCameraOrbit = useRef(cameraOrbit);
  const extraOffset = extraModel?.offset;
  const extraScale = extraModel?.scale;
  const extraOrientation = extraModel?.orientation;

  useEffect(() => {
    const settings = { cameraControls, touchAction, interpolationDecay, keepCameraSharp, orbitSensitivity, zoomSensitivity, panSensitivity };
    cameraSettingsRef.current = settings;
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!viewerElement || !modelViewerModuleRef.current) return;
    viewerElement.cameraControls = settings.cameraControls;
    viewerElement.touchAction = settings.touchAction;
    viewerElement.interpolationDecay = settings.interpolationDecay;
    viewerElement.orbitSensitivity = settings.orbitSensitivity;
    viewerElement.zoomSensitivity = settings.zoomSensitivity;
    viewerElement.panSensitivity = settings.panSensitivity;
  }, [cameraControls, touchAction, interpolationDecay, keepCameraSharp, orbitSensitivity, zoomSensitivity, panSensitivity]);

  useEffect(() => {
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!viewerElement || !viewerElement.loaded) return;
    if (setPrimaryModelVisible(viewerElement, !hidePrimaryModel)) return;
    const apply = () => setPrimaryModelVisible(viewerElement, !hidePrimaryModel);
    viewerElement.addEventListener('load', apply);
    return () => viewerElement.removeEventListener('load', apply);
  }, [hidePrimaryModel, modelLoaded]);

  useEffect(() => {
    const element = host.current;
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!element || !viewerElement) return;

    let cancelled = false;
    // Every new source/room session starts behind the branded poster and loader.
    // Do not leave a previously visible scene exposed while the next GLB initializes.
    setModelLoaded(false);
    setLoaderFailed(false);
    setDownloadProgress(null);
    const stopTrackingDownloads = subscribeToModelDownloads([
      { url: src, asset: 'Room' },
      ...(extraSrc ? [{ url: extraSrc, asset: 'Teacher' as const }] : []),
    ], (progress) => {
      if (!cancelled) setDownloadProgress(progress);
    });

    let handleLoad: (() => void) | undefined;
    let handleError: ((event: Event) => void) | undefined;
    let handleCameraChange: ((event: Event) => void) | undefined;
    let handleEnvironmentChange: (() => void) | undefined;
    let handleRenderScale: ((event: Event) => void) | undefined;
    let environmentFallbackTimer: number | undefined;
    let modelLoadFallbackTimer: number | undefined;
    let modelLoadRetryTimer: number | undefined;
    let modelLoadRetryCount = 0;
    let teacherLoadRetryCount = 0;
    let rgbStripTimer: number | undefined;
    let rgbStripStarted = false;
    let roomModelReady = false;
    let teacherModelReady = !extraSrc;
    let extraModelLoadStarted = false;
    let environmentReady = true;
    // The room may finish loading before its baked textures/material wrappers
    // are ready. Do not reveal a pale, uncorrected room and then recolor it later.
    let classroomColorCorrectionReady = !classroomColorCorrection;
    let classroomColorCorrectionPromise: Promise<void> | null = null;
    let readyNotified = false;
    let unavailableNotified = false;

    const startRgbStripCycle = async () => {
      if (staticLighting || !rgbStrip || rgbStripStarted || cancelled) return;
      const material = viewerElement.model?.getMaterialByName('MAT_ROOM_RGB_STRIP');
      if (!material) return;
      rgbStripStarted = true;
      try {
        await material.ensureLoaded();
      } catch {
        rgbStripStarted = false;
        return;
      }
      if (cancelled) return;

      // Reduced-motion users keep the Nerdlyy blue strip. Other users get a
      // slow four-colour cycle. A timeout updates one emissive material only;
      // it does not run a requestAnimationFrame loop or create point lights.
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        material.setEmissiveFactor(RGB_STRIP_STOPS[0]);
        return;
      }
      const cycleStartedAt = performance.now();
      const updateStripColour = () => {
        if (cancelled) return;
        const elapsed = performance.now() - cycleStartedAt;
        material.setEmissiveFactor(sampleRgbStripColour(elapsed / 18_000));
        const tier = performanceProfileRef.current?.tier;
        const cadence = tier === 'minimal' || tier === 'efficient'
          ? 420
          : tier === 'balanced'
            ? 280
            : 200;
        rgbStripTimer = window.setTimeout(updateStripColour, cadence);
      };
      updateStripColour();
    };

    const applyClassroomColorCorrection = async () => {
      if (!classroomColorCorrection || !viewerElement.model) return;
      const model = viewerElement.model;
      const updateMaterial = async (name: string, configure: (material: SceneMaterial) => void) => {
        try {
          // Baked GLB materials are object-scoped (for example,
          // MAT_WALL_WHITE__BAKED_LEFT_WALL_SHELL). Update every matching
          // material, not just the first exact-name match, so palette, LED and
          // roughness corrections continue working after texture baking.
          const matches = model.materials.filter((material) =>
            material.name === name || material.name.startsWith(`${name}__BAKED_`),
          );
          if (matches.length === 0) {
            const material = model.getMaterialByName(name);
            if (material) matches.push(material);
          }
          await Promise.all(matches.map(async (material) => {
            await material.ensureLoaded();
            if (cancelled) return;
            configure(material);
          }));
        } catch {
          // A missing or unsupported optional material must never block the room.
        }
      };

      // Change only existing, named brand surfaces. Values are authored as sRGB
      // hex colours; model-viewer converts them through its normal glTF/Three.js
      // colour-management path. No extra material, texture, light or render pass.
      await Promise.all([
        updateMaterial('MAT_ROOM_PANEL_BLUE', (material) => {
          material.pbrMetallicRoughness.setBaseColorFactor('#8DB5F4');
          material.pbrMetallicRoughness.setMetallicFactor(0.04);
          material.pbrMetallicRoughness.setRoughnessFactor(0.58);
        }),
        updateMaterial('MAT_BLUE_LED', (material) => {
          material.pbrMetallicRoughness.setBaseColorFactor('#8DB5F4');
          material.pbrMetallicRoughness.setMetallicFactor(0);
          material.pbrMetallicRoughness.setRoughnessFactor(0.36);
          material.setEmissiveFactor('#8DB5F4');
          material.setEmissiveStrength(0.82);
        }),
        updateMaterial('MAT_TABLE_RING_BLUE', (material) => {
          material.pbrMetallicRoughness.setBaseColorFactor('#8DB5F4');
          material.pbrMetallicRoughness.setMetallicFactor(0.08);
          material.pbrMetallicRoughness.setRoughnessFactor(0.45);
          material.setEmissiveFactor('#8DB5F4');
          material.setEmissiveStrength(0.82);
        }),
        updateMaterial('MAT_ORANGE_ACCENT', (material) => {
          material.pbrMetallicRoughness.setBaseColorFactor('#FF6B50');
          material.setEmissiveFactor('#FF6B50');
          material.setEmissiveStrength(0.88);
        }),
        updateMaterial('MAT_ORANGE', (material) => {
          setClassroomBaseColor(material, 'MAT_ORANGE', '#FF6B50');
          material.pbrMetallicRoughness.setMetallicFactor(0.05);
          setClassroomRoughness(material, 0.44);
        }),
        updateMaterial('MAT_TABLE_RING_ORANGE', (material) => {
          material.pbrMetallicRoughness.setBaseColorFactor('#FF6B50');
          material.pbrMetallicRoughness.setMetallicFactor(0.05);
          material.pbrMetallicRoughness.setRoughnessFactor(0.46);
          material.setEmissiveFactor('#FF6B50');
          material.setEmissiveStrength(0.76);
        }),
        updateMaterial('MAT_TABLE_EMISSION', (material) => {
          material.setEmissiveFactor('#8DB5F4');
          material.setEmissiveStrength(0.82);
        }),
        updateMaterial('MAT_CEILING_LED', (material) => {
          // Keep the ceiling strip legible without adding a broad white glow.
          material.setEmissiveStrength(0.85);
        }),
        updateMaterial('MAT_TEAL_LED', (material) => {
          setClassroomBaseColor(material, 'MAT_TEAL_LED', '#8DB5F4');
          material.setEmissiveFactor('#8DB5F4');
          material.setEmissiveStrength(0.55);
        }),
        updateMaterial('MAT_ROOM_RGB_STRIP', (material) => {
          material.pbrMetallicRoughness.setBaseColorFactor('#8DB5F4');
          material.setEmissiveFactor('#8DB5F4');
          material.setEmissiveStrength(0.65);
        }),
        updateMaterial('MAT_ALU_BRUSHED', (material) => {
          material.pbrMetallicRoughness.setMetallicFactor(0.32);
          setClassroomRoughness(material, 0.42);
        }),
        updateMaterial('MAT_FLOOR_PORCELAIN', (material) => {
          setClassroomBaseColor(material, 'MAT_FLOOR_PORCELAIN', '#B7C3D0');
          material.pbrMetallicRoughness.setMetallicFactor(0);
          setClassroomRoughness(material, 0.48);
        }),
        updateMaterial('MAT_FLOOR_STAGE', (material) => {
          setClassroomBaseColor(material, 'MAT_FLOOR_STAGE', '#ADB9C7');
          material.pbrMetallicRoughness.setMetallicFactor(0.04);
          setClassroomRoughness(material, 0.54);
        }),
        // Existing foliage meshes were authored with pale, grey-green albedos.
        // Keep their geometry and separate the two plants with natural greens.
        updateMaterial('MAT_ROOM_PLANT_ICE', (material) => {
          setClassroomBaseColor(material, 'MAT_ROOM_PLANT_ICE', '#438D56');
          material.pbrMetallicRoughness.setMetallicFactor(0);
          setClassroomRoughness(material, 0.72);
        }),
        updateMaterial('MAT_ROOM_PLANT_AQUA', (material) => {
          setClassroomBaseColor(material, 'MAT_ROOM_PLANT_AQUA', '#286D56');
          material.pbrMetallicRoughness.setMetallicFactor(0);
          setClassroomRoughness(material, 0.70);
        }),
        updateMaterial('MAT_ROOM_PLANT_POT', (material) => {
          setClassroomBaseColor(material, 'MAT_ROOM_PLANT_POT', '#BD8865');
          material.pbrMetallicRoughness.setMetallicFactor(0.015);
          setClassroomRoughness(material, 0.82);
        }),
        // Slightly deepen architectural neutrals so walls, ceiling and floor
        // separate without making the bright classroom or board look dark.
        updateMaterial('MAT_WALL_WHITE', (material) => {
          setClassroomBaseColor(material, 'MAT_WALL_WHITE', '#CBD6E2');
          setClassroomRoughness(material, 0.64);
        }),
        updateMaterial('MAT_WALL_WARM', (material) => {
          setClassroomBaseColor(material, 'MAT_WALL_WARM', '#BDAF9E');
          setClassroomRoughness(material, 0.68);
        }),
        updateMaterial('MAT_WALL_SOFTGREY', (material) => {
          setClassroomBaseColor(material, 'MAT_WALL_SOFTGREY', '#A5B3C2');
          setClassroomRoughness(material, 0.60);
        }),
        updateMaterial('MAT_PEARL', (material) => {
          setClassroomBaseColor(material, 'MAT_PEARL', '#CFD9E4');
          material.pbrMetallicRoughness.setMetallicFactor(0.045);
          setClassroomRoughness(material, 0.52);
        }),
        updateMaterial('MAT_CEILING', (material) => {
          setClassroomBaseColor(material, 'MAT_CEILING', '#C8D2DE');
          setClassroomRoughness(material, 0.72);
          // The exported GLB has a broad emissive ceiling factor. Reduce it so
          // ceiling albedo and IBL do not add another full-room white fill.
          material.setEmissiveFactor('#151B22');
        }),
        updateMaterial('MAT_BOARD_SCREEN', (material) => {
          setClassroomBaseColor(material, 'MAT_BOARD_SCREEN', '#E3EAF2');
          // Treat the teaching board as a matte display surface. Its visibility
          // comes from the studio HDR and room ambience, never a fake emissive wash.
          material.pbrMetallicRoughness.setRoughnessFactor(0.88);
          material.setEmissiveFactor([0, 0, 0]);
        }),
      ]);
    };

    const markUnavailable = () => {
      if (cancelled || readyNotified) return;
      if (modelLoadFallbackTimer !== undefined) {
        window.clearTimeout(modelLoadFallbackTimer);
        modelLoadFallbackTimer = undefined;
      }
      if (modelLoadRetryTimer !== undefined) {
        window.clearTimeout(modelLoadRetryTimer);
        modelLoadRetryTimer = undefined;
      }

      // A room without its Teacher model is an incomplete classroom. Keep the
      // scene behind the branded preview instead of revealing an empty raw room.
      if (roomModelReady) {
        setModelLoaded(false);
        setLoaderFailed(true);
        setDownloadProgress(null);
        if (!unavailableNotified) {
          unavailableNotified = true;
          onViewerUnavailableRef.current?.();
        }
        return;
      }

      setDownloadProgress(null);
      setLoaderFailed(true);
      if (!unavailableNotified) {
        unavailableNotified = true;
        onViewerUnavailableRef.current?.();
      }
    };

    const revealWhenReady = (viewerElement: ViewerElement) => {
      // Reveal only after the room, Teacher, selected environment, and the
      // room's baked material corrections are ready. This prevents the first
      // visible frame from showing the uncorrected white/grey GLB materials.
      if (
        cancelled || readyNotified || !roomModelReady || !teacherModelReady
        || !environmentReady || !classroomColorCorrectionReady
      ) return;
      readyNotified = true;
      if (modelLoadFallbackTimer !== undefined) {
        window.clearTimeout(modelLoadFallbackTimer);
        modelLoadFallbackTimer = undefined;
      }
      if (modelLoadRetryTimer !== undefined) {
        window.clearTimeout(modelLoadRetryTimer);
        modelLoadRetryTimer = undefined;
      }
      setLoaderFailed(false);
      setModelLoaded(true);
      onViewerReadyRef.current?.(viewerElement);
    };

    const ensureClassroomColorCorrection = (): Promise<void> => {
      if (!classroomColorCorrection || classroomColorCorrectionReady) return Promise.resolve();
      if (!classroomColorCorrectionPromise) {
        classroomColorCorrectionPromise = applyClassroomColorCorrection()
          .catch((error: unknown) => {
            // Keep the classroom usable if an optional material correction fails.
            if (process.env.NODE_ENV === 'development') {
              console.warn('[Nerdlyy Classroom] Material correction did not complete cleanly.', error);
            }
          })
          .finally(() => {
            if (cancelled) return;
            classroomColorCorrectionReady = true;
            revealWhenReady(viewerElement);
          });
      }
      return classroomColorCorrectionPromise;
    };

    const loadViewer = async () => {
      if (modelLoadFallbackTimer === undefined) {
        modelLoadFallbackTimer = window.setTimeout(markUnavailable, MODEL_VIEWER_LOAD_TIMEOUT_MS);
      }
      try {
        const modelViewerModule = await import('@google/model-viewer');
        if (cancelled) return;

        // Configure Meshopt and the device-specific render budget before any GLB source is assigned.
        modelViewerModuleRef.current = modelViewerModule;
        const activeProfile = performanceProfileRef.current;
        modelViewerModule.ModelViewerElement.meshoptDecoderLocation = '/generated/meshopt-decoder.js';
        if (activeProfile) {
          if (originalMinimumRenderScaleRef.current === null) {
            originalMinimumRenderScaleRef.current = modelViewerModule.ModelViewerElement.minimumRenderScale;
          }
          const minimumRenderScale = cameraSettingsRef.current.keepCameraSharp
            ? 1
            : activeProfile.minimumRenderScale;
          modelViewerModule.ModelViewerElement.minimumRenderScale = minimumRenderScale;
          viewerElement.dataset.cameraResolution = cameraSettingsRef.current.keepCameraSharp ? 'full' : 'adaptive';
          viewerElement.dataset.cameraMinimumScale = String(minimumRenderScale);
        }
        const activeEnvironmentImage = activeProfile && !activeProfile.useHdrEnvironment
          ? 'neutral'
          : environmentImage;
        environmentReady = activeEnvironmentImage === 'neutral';

        const prepareExtraModel = () => {
          if (!extraSrc || !extraRef.current) return;
          const extraElement = extraRef.current as ExtraModelElement;
          extraElement.offset = extraOffset ?? '';
          extraElement.scale = extraScale ?? '';
          extraElement.orientation = getFacingOrientation(getOrbitThetaDegrees(initialCameraOrbit.current), extraOrientation);
          extraElement.src = extraSrc;
        };

        handleCameraChange = () => {
          const orbit = viewerElement.getCameraOrbit();
          onCameraChangeRef.current?.({ orbit, target: viewerElement.getCameraTarget(), fieldOfView: viewerElement.getFieldOfView() });
          if (!extraRef.current) return;
          const extraElement = extraRef.current as ExtraModelElement;
          const theta = orbit.theta * 180 / Math.PI;
          extraElement.orientation = getFacingOrientation(theta, extraOrientation);
        };

        handleLoad = () => {
          if (cancelled) return;
          setPrimaryModelVisible(viewerElement, !hidePrimaryModelRef.current);
          const initialOrbit = viewerElement.getCameraOrbit();
          onCameraChangeRef.current?.({ orbit: initialOrbit, target: viewerElement.getCameraTarget(), fieldOfView: viewerElement.getFieldOfView() });
          if (!staticLighting) void startRgbStripCycle();

          if (!roomModelReady) {
            // Stage one: load the room in the background, but keep the branded
            // loader covering it until Teacher and the render environment are
            // also ready. A bare room shell is not a usable classroom state.
            roomModelReady = true;
            setLoaderFailed(false);
            onRoomReadyRef.current?.();
            if (modelLoadFallbackTimer !== undefined) {
              window.clearTimeout(modelLoadFallbackTimer);
              modelLoadFallbackTimer = undefined;
            }

            if (extraSrc) {
              extraModelLoadStarted = true;
              modelLoadFallbackTimer = window.setTimeout(markUnavailable, TEACHER_MODEL_LOAD_TIMEOUT_MS);
              void ensureClassroomColorCorrection();
              prepareExtraModel();
              return;
            }
            teacherModelReady = true;
          } else if (extraModelLoadStarted) {
            // Stage two: model-viewer emits another load event when the deferred
            // extra-model is attached and the Teacher GLB is ready.
            teacherModelReady = true;
            setDownloadProgress(null);
          }

          void ensureClassroomColorCorrection();
          revealWhenReady(viewerElement);
        };
        handleEnvironmentChange = () => {
          environmentReady = true;
          if (environmentFallbackTimer !== undefined) {
            window.clearTimeout(environmentFallbackTimer);
            environmentFallbackTimer = undefined;
          }
          revealWhenReady(viewerElement);
        };
        handleRenderScale = (event: Event) => {
          const detail = (event as CustomEvent<RenderScaleDetails>).detail;
          if (!detail || !Number.isFinite(detail.renderedDpr) || !Number.isFinite(detail.reportedDpr) || detail.reportedDpr <= 0) return;
          const scale = detail.renderedDpr / detail.reportedDpr;
          viewerElement.dataset.renderScale = scale.toFixed(2);
          viewerElement.dataset.gpuPressure = detail.reason === 'GPU throttling' ? 'true' : 'false';
          if (performanceProfileRef.current) viewerElement.dataset.performanceTier = performanceProfileRef.current.tier;
          if (process.env.NODE_ENV === 'development' && detail.reason === 'GPU throttling') {
            console.debug('[Nerdlyy 3D] GPU adaptive render scale', {
              scale: Number(scale.toFixed(2)),
              pixelWidth: detail.pixelWidth,
              pixelHeight: detail.pixelHeight,
              minimumDpr: detail.minimumDpr,
            });
          }
        };
        handleError = (event: Event) => {
          const errorType = (event as CustomEvent<{ type?: string }>).detail?.type;

          // A failed deferred Teacher request must not hide an already-rendered
          // room. Retry only that extra-model URL once, then leave the teaching
          // board and classroom controls usable while reporting Teacher status.
          if (roomModelReady && extraModelLoadStarted && !teacherModelReady && extraSrc) {
            const retrySource = extraSrc;
            if (teacherLoadRetryCount < 1 && extraRef.current) {
              teacherLoadRetryCount += 1;
              modelLoadRetryTimer = window.setTimeout(() => {
                modelLoadRetryTimer = undefined;
                if (cancelled || teacherModelReady) return;
                const extraElement = extraRef.current as ExtraModelElement;
                const retryUrl = `${retrySource}${retrySource.includes('?') ? '&' : '?'}nerdlyy-teacher-retry=${teacherLoadRetryCount}`;
                extraElement.src = retryUrl;
              }, 900);
              return;
            }
            markUnavailable();
            return;
          }

          // A WebGL context loss can happen after both models loaded, so it must
          // still reveal the lightweight poster fallback even after readyNotified.
          if (errorType === 'webglcontextlost') {
            if (modelLoadFallbackTimer !== undefined) {
              window.clearTimeout(modelLoadFallbackTimer);
              modelLoadFallbackTimer = undefined;
            }
            if (modelLoadRetryTimer !== undefined) {
              window.clearTimeout(modelLoadRetryTimer);
              modelLoadRetryTimer = undefined;
            }
            setModelLoaded(false);
            setLoaderFailed(true);
            if (!unavailableNotified) {
              unavailableNotified = true;
              onViewerUnavailableRef.current?.();
            }
            return;
          }

          if (viewerElement.loaded) {
            if (environmentFallbackTimer !== undefined) {
              window.clearTimeout(environmentFallbackTimer);
              environmentFallbackTimer = undefined;
            }
            viewerElement.environmentImage = 'neutral';
            environmentReady = true;
            return;
          }

          // Before the room is ready, model-viewer may fail because of the HDR
          // environment or the room stream. Retry the room once without HDR.
          if (!roomModelReady && modelLoadRetryCount < 1) {
            modelLoadRetryCount += 1;
            if (environmentFallbackTimer !== undefined) {
              window.clearTimeout(environmentFallbackTimer);
              environmentFallbackTimer = undefined;
            }
            viewerElement.environmentImage = 'neutral';
            environmentReady = true;
            modelLoadRetryTimer = window.setTimeout(() => {
              modelLoadRetryTimer = undefined;
              if (cancelled || roomModelReady) return;
              const retryUrl = `${src}${src.includes('?') ? '&' : '?'}nerdlyy-room-retry=${modelLoadRetryCount}`;
              viewerElement.src = retryUrl;
            }, 700);
            return;
          }

          markUnavailable();
        };

        viewerElement.addEventListener('load', handleLoad);
        viewerElement.addEventListener('error', handleError);
        viewerElement.addEventListener('camera-change', handleCameraChange);
        viewerElement.addEventListener('render-scale', handleRenderScale);
        if (activeEnvironmentImage !== 'neutral') {
          viewerElement.addEventListener('environment-change', handleEnvironmentChange);
        }

        viewerElement.alt = alt;
        viewerElement.poster = poster;
        viewerElement.loading = loading;
        viewerElement.reveal = 'auto';
        const cameraSettings = cameraSettingsRef.current;
        viewerElement.cameraControls = cameraSettings.cameraControls;
        viewerElement.touchAction = cameraSettings.touchAction;
        viewerElement.interpolationDecay = cameraSettings.interpolationDecay;
        viewerElement.orbitSensitivity = cameraSettings.orbitSensitivity;
        viewerElement.zoomSensitivity = cameraSettings.zoomSensitivity;
        viewerElement.panSensitivity = cameraSettings.panSensitivity;
        viewerElement.interactionPrompt = 'none';
        viewerElement.shadowIntensity = activeProfile?.shadowIntensity ?? (staticLighting ? 0 : shadowIntensity);
        viewerElement.shadowSoftness = activeProfile?.shadowSoftness ?? shadowSoftness;
        viewerElement.environmentImage = activeEnvironmentImage;
        viewerElement.exposure = exposure;
        viewerElement.toneMapping = toneMapping;
        if (activeEnvironmentImage !== 'neutral') {
          // If the environment map cannot load, fall back to the built-in neutral
          // map rather than leaving the learner on an endless loading screen.
          environmentFallbackTimer = window.setTimeout(() => {
            if (cancelled || environmentReady) return;
            viewerElement.environmentImage = 'neutral';
            environmentReady = true;
            revealWhenReady(viewerElement);
          }, 12_000);
        }
        viewerElement.autoRotate = autoRotate;
        if (autoRotate) viewerElement.rotationPerSecond = '8deg';
        // Load the small room first. The first load event reveals its board and
        // classroom immediately; only then is the larger animated Teacher GLB
        // attached as an extra model and downloaded in the background.
        viewerElement.src = src;
      } catch {
        markUnavailable();
      }
    };

    // A fetch/stream that never emits model-viewer's load or error event must
    // not leave the student behind an endless loading screen. The watchdog is
    // started only after this viewer enters the viewport (including eager loads).

    if (!('IntersectionObserver' in window)) {
      void loadViewer();
      return () => {
        cancelled = true;
        if (handleLoad) viewerElement.removeEventListener('load', handleLoad);
        if (handleError) viewerElement.removeEventListener('error', handleError);
        if (handleCameraChange) viewerElement.removeEventListener('camera-change', handleCameraChange);
        if (handleEnvironmentChange) viewerElement.removeEventListener('environment-change', handleEnvironmentChange);
        if (handleRenderScale) viewerElement.removeEventListener('render-scale', handleRenderScale);
        if (environmentFallbackTimer !== undefined) window.clearTimeout(environmentFallbackTimer);
        if (modelLoadFallbackTimer !== undefined) window.clearTimeout(modelLoadFallbackTimer);
        if (modelLoadRetryTimer !== undefined) window.clearTimeout(modelLoadRetryTimer);
        if (rgbStripTimer !== undefined) window.clearTimeout(rgbStripTimer);
        stopTrackingDownloads();
      };
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        void loadViewer();
      }
    }, { rootMargin: '280px' });
    observer.observe(element);

    return () => {
      cancelled = true;
      observer.disconnect();
      if (handleLoad) viewerElement.removeEventListener('load', handleLoad);
      if (handleError) viewerElement.removeEventListener('error', handleError);
      if (handleCameraChange) viewerElement.removeEventListener('camera-change', handleCameraChange);
      if (handleEnvironmentChange) viewerElement.removeEventListener('environment-change', handleEnvironmentChange);
      if (handleRenderScale) viewerElement.removeEventListener('render-scale', handleRenderScale);
      if (environmentFallbackTimer !== undefined) window.clearTimeout(environmentFallbackTimer);
      if (modelLoadFallbackTimer !== undefined) window.clearTimeout(modelLoadFallbackTimer);
      if (modelLoadRetryTimer !== undefined) window.clearTimeout(modelLoadRetryTimer);
      if (rgbStripTimer !== undefined) window.clearTimeout(rgbStripTimer);
      delete viewerElement.dataset.cameraResolution;
      delete viewerElement.dataset.cameraMinimumScale;
      stopTrackingDownloads();
    };
  }, [
    alt,
    autoRotate,
    extraOffset,
    extraOrientation,
    extraScale,
    extraSrc,
    environmentImage,
    exposure,
    toneMapping,
    shadowIntensity,
    shadowSoftness,
    staticLighting,
    classroomColorCorrection,
    loading,
    poster,
    rgbStrip,
    src,
  ]);

  // model-viewer uses one global renderer singleton. Restore the previous global
  // setting when this component leaves so the classroom profile cannot leak into
  // home-page previews or other 3D viewers visited later.
  useEffect(() => () => {
    const modelViewerModule = modelViewerModuleRef.current;
    const originalMinimumRenderScale = originalMinimumRenderScaleRef.current;
    if (modelViewerModule && originalMinimumRenderScale !== null) {
      modelViewerModule.ModelViewerElement.minimumRenderScale = originalMinimumRenderScale;
      originalMinimumRenderScaleRef.current = null;
    }
  }, []);

  useEffect(() => {
    performanceProfileRef.current = performanceProfile;
    const viewerElement = viewerRef.current as ViewerElement | null;
    const modelViewerModule = modelViewerModuleRef.current;
    if (!viewerElement || !modelViewerModule) return;

    if (!performanceProfile) return;
    // Use the selected quality tier's adaptive render floor by default. Pinning
    // full resolution is an explicit override for devices with enough GPU headroom.
    const minimumRenderScale = keepCameraSharp ? 1 : performanceProfile.minimumRenderScale;
    modelViewerModule.ModelViewerElement.minimumRenderScale = minimumRenderScale;
    viewerElement.dataset.cameraResolution = keepCameraSharp ? 'full' : 'adaptive';
    viewerElement.dataset.cameraMinimumScale = String(minimumRenderScale);
    viewerElement.shadowIntensity = performanceProfile.shadowIntensity;
    if (viewerElement.shadowSoftness !== performanceProfile.shadowSoftness) {
      viewerElement.shadowSoftness = performanceProfile.shadowSoftness;
    }
    const nextEnvironment = performanceProfile.useHdrEnvironment ? environmentImage : 'neutral';
    if (viewerElement.environmentImage !== nextEnvironment) {
      viewerElement.environmentImage = nextEnvironment;
    }
    viewerElement.dataset.performanceTier = performanceProfile.tier;
  }, [environmentImage, performanceProfile, staticLighting, keepCameraSharp]);

  useEffect(() => {
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!viewerElement) return;

    const applyCamera = (instant: boolean) => {
      viewerElement.minCameraOrbit = minCameraOrbit ?? 'auto';
      viewerElement.maxCameraOrbit = maxCameraOrbit ?? 'auto';
      viewerElement.maxFieldOfView = maxFieldOfView ?? 'auto';
      if (cameraOrbit) viewerElement.cameraOrbit = cameraOrbit;
      if (cameraTarget) viewerElement.cameraTarget = cameraTarget;
      if (fieldOfView) viewerElement.fieldOfView = fieldOfView;
      if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        viewerElement.jumpCameraToGoal();
      }
    };

    if (viewerElement.loaded) {
      applyCamera(false);
      return;
    }

    const handleLoad = () => applyCamera(true);
    viewerElement.addEventListener('load', handleLoad);
    return () => viewerElement.removeEventListener('load', handleLoad);
  }, [cameraOrbit, cameraTarget, fieldOfView, maxCameraOrbit, maxFieldOfView, minCameraOrbit]);

  // Custom elements are attached imperatively; React refs are consumed by the custom-element host.
  /* eslint-disable react-hooks/refs */
  const extra = extraSrc ? createElement('extra-model', { ref: extraRef }) : null;
  const viewer = createElement(
    'model-viewer',
    { ref: viewerRef, className: `${styles.viewer} ${modelLoaded ? styles.visible : ''}` },
    extra,
    hotspot,
  );
  /* eslint-enable react-hooks/refs */
  const downloadComplete = Boolean(
    downloadProgress?.total && downloadProgress.downloaded >= downloadProgress.total,
  );

  return (
    <>
      <div
        ref={host}
        className={`${styles.container} ${modelLoaded ? styles.loaded : ''} ${className ?? ''}`}
      >
        <img
          className={`${styles.poster} ${posterFit === 'contain' ? styles.contain : ''}`}
          src={poster}
          alt=""
          aria-hidden="true"
        />
        {viewer}
        {!modelLoaded && !loaderFailed ? loadingOverlay : null}
        {downloadProgress ? (
          <div
            className={styles.downloadProgress}
            role="status"
            aria-live="off"
            aria-label={`${downloadProgress.asset} download: ${downloadComplete ? 'complete; preparing model' : downloadProgress.total
              ? `${Math.min(100, Math.round((downloadProgress.downloaded / downloadProgress.total) * 100))} percent`
              : 'percentage unavailable'}, ${formatDownloadBytes(downloadProgress.downloaded)} of ${downloadProgress.total
                ? formatDownloadBytes(downloadProgress.total)
                : 'unknown total'}, ${downloadComplete ? 'finishing 3D setup' : formatDownloadSpeed(downloadProgress.bytesPerSecond)}`}
          >
            <div className={styles.downloadProgressHeading}>
              <span>{downloadProgress.asset}</span>
              <strong>{downloadComplete ? 'Preparing' : downloadProgress.total
                ? `${Math.min(100, Math.round((downloadProgress.downloaded / downloadProgress.total) * 100))}%`
                : '—%'}</strong>
            </div>
            <div className={styles.downloadProgressDetails}>
              <span>
                {formatDownloadBytes(downloadProgress.downloaded)} / {downloadProgress.total
                  ? formatDownloadBytes(downloadProgress.total)
                  : '—'}
              </span>
              <span>{downloadComplete ? 'Finishing 3D setup' : formatDownloadSpeed(downloadProgress.bytesPerSecond)}</span>
            </div>
            <div className={styles.downloadProgressTrack} aria-hidden="true">
              <span
                className={downloadProgress.total ? undefined : styles.downloadProgressIndeterminate}
                style={{
                  width: downloadProgress.total
                    ? `${Math.min(100, (downloadProgress.downloaded / downloadProgress.total) * 100)}%`
                    : undefined,
                }}
              />
            </div>
          </div>
        ) : null}
        {loaderFailed && (
          <span className={styles.fallback} role="status">
            The 3D view could not load; showing its preview.
          </span>
        )}
      </div>
    </>
  );
}

function getOrbitThetaDegrees(cameraOrbit?: string): number {
  const theta = Number.parseFloat(cameraOrbit?.trim().split(' ')[0] ?? '0');
  return Number.isFinite(theta) ? theta : 0;
}

function setPrimaryModelVisible(viewer: ViewerElement | null, visible: boolean): boolean {
  if (!viewer) return false;
  // model-viewer does not expose per-model visibility on its public facade. The
  // scene symbol owns the primary room at models[0] and extra Teacher at models[1].
  const sceneSymbol = Object.getOwnPropertySymbols(viewer).find((symbol) => String(symbol) === 'Symbol(scene)');
  if (!sceneSymbol) return false;
  const scene = (viewer as unknown as Record<symbol, { models?: Array<{ visible: boolean }>; queueRender?: () => void }>)[sceneSymbol];
  const primaryModel = scene?.models?.[0];
  if (!primaryModel) return false;
  primaryModel.visible = visible;
  scene.queueRender?.();
  return true;
}

function getFacingOrientation(cameraThetaDegrees: number, baseOrientation?: string): string {
  const yaw = baseOrientation?.trim().split(/\s+/u)[2] ?? '0deg';
  const parsedYaw = Number.parseFloat(yaw);
  const baseYawDegrees = Number.isFinite(parsedYaw)
    ? yaw.endsWith('rad') ? parsedYaw * 180 / Math.PI : parsedYaw
    : 0;
  return `0deg 0deg ${(cameraThetaDegrees + baseYawDegrees).toFixed(2)}deg`;
}
