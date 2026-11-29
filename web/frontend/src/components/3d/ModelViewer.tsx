'use client';

import { createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './ModelViewer.module.css';
import type { ClassroomPerformanceProfile } from '../../features/room/classroomPerformance';

type ModelViewerProps = {
  src: string;
  poster: string;
  alt: string;
  className?: string;
  cameraOrbit?: string;
  cameraTarget?: string;
  cameraControls?: boolean;
  fieldOfView?: string;
  minCameraOrbit?: string;
  maxCameraOrbit?: string;
  maxFieldOfView?: string;
  loading?: 'eager' | 'lazy';
  autoRotate?: boolean;
  extraModel?: { src: string; offset: string; scale: string; orientation?: string };
  hotspot?: ReactNode;
  onViewerReady?: (viewer: ModelViewerAnimationHost) => void;
  loadingOverlay?: ReactNode;
  posterFit?: 'contain' | 'cover';
  environmentImage?: string;
  exposure?: number;
  toneMapping?: 'auto' | 'aces' | 'agx' | 'commerce' | 'neutral' | 'reinhard' | 'cineon' | 'linear' | 'none';
  shadowIntensity?: number;
  shadowSoftness?: number;
  performanceProfile?: ClassroomPerformanceProfile;
  roomTheme?: 'light' | 'dark';
  /** Slowly animate one named room emissive material without live lights or frame loops. */
  rgbStrip?: boolean;
};

type RgbStripMaterial = {
  ensureLoaded: () => Promise<void>;
  setEmissiveFactor: (rgb: [number, number, number]) => void;
  setAlphaMode: (mode: 'OPAQUE' | 'MASK' | 'BLEND') => void;
  pbrMetallicRoughness: {
    setBaseColorFactor: (rgba: [number, number, number, number]) => void;
  };
};

type RgbStripModel = {
  getMaterialByName: (name: string) => RgbStripMaterial | null;
};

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
  fieldOfView,
  minCameraOrbit,
  maxCameraOrbit,
  maxFieldOfView,
  loading = 'lazy',
  autoRotate = false,
  extraModel,
  hotspot,
  onViewerReady,
  loadingOverlay,
  posterFit = 'cover',
  environmentImage = 'neutral',
  exposure = 1,
  toneMapping = 'auto',
  shadowIntensity = 0.7,
  shadowSoftness = 0.9,
  performanceProfile: requestedPerformanceProfile,
  roomTheme = 'light',
  rgbStrip = false,
}: ModelViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLElement>(null);
  const modelViewerModuleRef = useRef<ModelViewerModule | null>(null);
  const originalMinimumRenderScaleRef = useRef<number | null>(null);
  const performanceProfile = requestedPerformanceProfile;
  const performanceProfileRef = useRef(performanceProfile);
  const extraRef = useRef<HTMLElement>(null);
  const [loaderFailed, setLoaderFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const extraSrc = extraModel?.src;
  const initialCameraOrbit = useRef(cameraOrbit);
  const extraOffset = extraModel?.offset;
  const extraScale = extraModel?.scale;
  const extraOrientation = extraModel?.orientation;

  useEffect(() => {
    const element = host.current;
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!element || !viewerElement) return;

    let cancelled = false;
    let handleLoad: (() => void) | undefined;
    let handleError: (() => void) | undefined;
    let handleCameraChange: (() => void) | undefined;
    let handleEnvironmentChange: (() => void) | undefined;
    let handleRenderScale: ((event: Event) => void) | undefined;
    let environmentFallbackTimer: number | undefined;
    let rgbStripTimer: number | undefined;
    let rgbStripStarted = false;
    let modelReady = false;
    let environmentReady = true;
    let readyNotified = false;

    const startRgbStripCycle = async () => {
      if (!rgbStrip || rgbStripStarted || cancelled) return;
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

    const revealWhenReady = (viewerElement: ViewerElement) => {
      if (cancelled || readyNotified || !modelReady || !environmentReady) return;
      readyNotified = true;
      if (environmentFallbackTimer !== undefined) {
        window.clearTimeout(environmentFallbackTimer);
        environmentFallbackTimer = undefined;
      }
      setModelLoaded(true);
      onViewerReady?.(viewerElement);
    };

    const loadViewer = async () => {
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
          modelViewerModule.ModelViewerElement.minimumRenderScale = activeProfile.minimumRenderScale;
        }
        const activeEnvironmentImage = activeProfile && !activeProfile.useHdrEnvironment ? 'neutral' : environmentImage;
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
          if (!extraRef.current) return;
          const extraElement = extraRef.current as ExtraModelElement;
          const theta = viewerElement.getCameraOrbit().theta * 180 / Math.PI;
          extraElement.orientation = getFacingOrientation(theta, extraOrientation);
        };

        handleLoad = () => {
          if (cancelled) return;
          void startRgbStripCycle();
          // Wait for both GLBs and the requested HDR environment. Revealing the
          // model with model-viewer's temporary neutral map causes a visible
          // blue/orange colour shift when the custom environment replaces it.
          modelReady = true;
          revealWhenReady(viewerElement);
        };
        handleEnvironmentChange = () => {
          environmentReady = true;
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
        handleError = () => {
          if (!cancelled) setLoaderFailed(true);
        };

        viewerElement.addEventListener('load', handleLoad, { once: true });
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
        viewerElement.cameraControls = cameraControls;
        viewerElement.touchAction = 'pan-y';
        viewerElement.interactionPrompt = 'none';
        viewerElement.shadowIntensity = activeProfile?.shadowIntensity ?? shadowIntensity;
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
        // Set both sources in the same update turn. The room is set first so the
        // parent update sees the extra-model child already configured; model-viewer
        // then fetches the room and Teacher GLBs together as one multi-model scene.
        viewerElement.src = src;
        prepareExtraModel();
      } catch {
        if (!cancelled) setLoaderFailed(true);
      }
    };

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
        if (rgbStripTimer !== undefined) window.clearTimeout(rgbStripTimer);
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
      if (rgbStripTimer !== undefined) window.clearTimeout(rgbStripTimer);
    };
  }, [
    alt,
    autoRotate,
    cameraControls,
    extraOffset,
    extraOrientation,
    extraScale,
    extraSrc,
    environmentImage,
    exposure,
    toneMapping,
    shadowIntensity,
    shadowSoftness,
    loading,
    onViewerReady,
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
    if (!modelLoaded) return;
    const viewerElement = viewerRef.current as ViewerElement | null;
    const model = viewerElement?.model;
    const material = model?.getMaterialByName('MAT_ROOM_BAKED_BEAST');
    const logoBackplate = model?.getMaterialByName('MAT_NERDLLY_LOGO_BACKPLATE');
    if (!material) return;
    let active = true;
    void Promise.all([material.ensureLoaded(), logoBackplate?.ensureLoaded() ?? Promise.resolve()]).then(() => {
      if (!active) return;
      // The same GLB/lightmap is used for both themes. Change only the static-room
      // material's diffuse/emissive factors; logo, board and separate Teacher stay untouched.
      if (roomTheme === 'dark') {
        material.pbrMetallicRoughness.setBaseColorFactor([0.035, 0.045, 0.06, 1]);
        material.setEmissiveFactor([0.035, 0.035, 0.035]);
        logoBackplate?.setAlphaMode('BLEND');
        logoBackplate?.pbrMetallicRoughness.setBaseColorFactor([0.88, 0.90, 0.94, 0.94]);
      } else {
        material.pbrMetallicRoughness.setBaseColorFactor([0.34, 0.38, 0.45, 1]);
        material.setEmissiveFactor([0.08, 0.08, 0.08]);
        logoBackplate?.setAlphaMode('BLEND');
        logoBackplate?.pbrMetallicRoughness.setBaseColorFactor([0.88, 0.90, 0.94, 0]);
      }
    }).catch(() => {
      // Keep the baked GLB's authored light level if the material is unavailable.
    });
    return () => { active = false; };
  }, [modelLoaded, roomTheme]);

  useEffect(() => {
    performanceProfileRef.current = performanceProfile;
    const viewerElement = viewerRef.current as ViewerElement | null;
    const modelViewerModule = modelViewerModuleRef.current;
    if (!viewerElement || !modelViewerModule) return;

    if (!performanceProfile) return;
    modelViewerModule.ModelViewerElement.minimumRenderScale = performanceProfile.minimumRenderScale;
    viewerElement.shadowIntensity = performanceProfile.shadowIntensity;
    viewerElement.shadowSoftness = performanceProfile.shadowSoftness;
    const nextEnvironment = performanceProfile.useHdrEnvironment ? environmentImage : 'neutral';
    if (viewerElement.environmentImage !== nextEnvironment) {
      viewerElement.environmentImage = nextEnvironment;
    }
    viewerElement.dataset.performanceTier = performanceProfile.tier;
  }, [environmentImage, performanceProfile]);

  useEffect(() => {
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!viewerElement) return;

    const applyCamera = (instant: boolean) => {
      if (minCameraOrbit) viewerElement.minCameraOrbit = minCameraOrbit;
      if (maxCameraOrbit) viewerElement.maxCameraOrbit = maxCameraOrbit;
      if (maxFieldOfView) viewerElement.maxFieldOfView = maxFieldOfView;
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

  return (
    <>
      {loading === 'eager' ? (
        <>
          <link rel="preload" as="fetch" href={src} crossOrigin="anonymous" />
        </>
      ) : null}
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

function getFacingOrientation(cameraThetaDegrees: number, baseOrientation?: string): string {
  const yaw = baseOrientation?.trim().split(/\s+/u)[2] ?? '0deg';
  const parsedYaw = Number.parseFloat(yaw);
  const baseYawDegrees = Number.isFinite(parsedYaw)
    ? yaw.endsWith('rad') ? parsedYaw * 180 / Math.PI : parsedYaw
    : 0;
  return `0deg 0deg ${(cameraThetaDegrees + baseYawDegrees).toFixed(2)}deg`;
}
