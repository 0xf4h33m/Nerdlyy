'use client';

import { createElement, useEffect, useRef, useState, type ReactNode } from 'react';
import styles from './ModelViewer.module.css';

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
  posterFit?: 'contain' | 'cover';
};

type ViewerElement = HTMLElement & {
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
  autoRotate: boolean;
  rotationPerSecond: string;
  cameraOrbit: string;
  cameraTarget: string;
  fieldOfView: string;
  minCameraOrbit: string;
  maxCameraOrbit: string;
  maxFieldOfView: string;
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

export function ModelViewer({ src, poster, alt, className, cameraOrbit, cameraTarget, cameraControls = true, fieldOfView, minCameraOrbit, maxCameraOrbit, maxFieldOfView, loading = 'lazy', autoRotate = false, extraModel, hotspot, posterFit = 'cover' }: ModelViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLElement>(null);
  const extraRef = useRef<HTMLElement>(null);
  const [loaderFailed, setLoaderFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const extraSrc = extraModel?.src;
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
    const loadViewer = async () => {
      try {
        const modelViewerModule = await import('@google/model-viewer');
        if (cancelled) return;
        // This pinned model-viewer build bundles MeshoptDecoder internally;
        // its static location setting opts the loader into EXT_meshopt_compression.
        modelViewerModule.ModelViewerElement.meshoptDecoderLocation = '/generated/meshopt-decoder.js';
        const setExtraModel = () => {
          if (!extraSrc || !extraRef.current) return;
          const extraElement = extraRef.current as ExtraModelElement;
          const theta = viewerElement.getCameraOrbit().theta * 180 / Math.PI;
          extraElement.offset = extraOffset ?? '';
          extraElement.scale = extraScale ?? '';
          extraElement.orientation = getFacingOrientation(theta, extraOrientation);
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
          setModelLoaded(true);
          setExtraModel();
        };
        handleError = () => { if (!cancelled) setLoaderFailed(true); };
        viewerElement.addEventListener('load', handleLoad, { once: true });
        viewerElement.addEventListener('error', handleError);
        viewerElement.addEventListener('camera-change', handleCameraChange);
        viewerElement.alt = alt;
        viewerElement.poster = poster;
        viewerElement.loading = loading;
        viewerElement.reveal = 'auto';
        viewerElement.cameraControls = cameraControls;
        viewerElement.touchAction = 'pan-y';
        viewerElement.interactionPrompt = 'none';
        viewerElement.shadowIntensity = 0.7;
        viewerElement.environmentImage = 'neutral';
        viewerElement.autoRotate = autoRotate;
        if (autoRotate) viewerElement.rotationPerSecond = '8deg';
        viewerElement.src = src;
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
    };
  }, [alt, autoRotate, cameraControls, extraOffset, extraOrientation, extraScale, extraSrc, loading, poster, src]);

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

  // Custom elements are attached imperatively; the refs are only read inside effects.
  // eslint-disable-next-line react-hooks/refs
  const extra = extraSrc ? createElement('extra-model', { ref: extraRef }) : null;
  // eslint-disable-next-line react-hooks/refs
  const viewer = createElement('model-viewer', { ref: viewerRef, className: `${styles.viewer} ${modelLoaded ? styles.visible : ''}` }, extra, hotspot);

  return (
    <div
      ref={host}
      className={`${styles.container} ${modelLoaded ? styles.loaded : ''} ${className ?? ''}`}
    >
      <img className={`${styles.poster} ${posterFit === 'contain' ? styles.contain : ''}`} src={poster} alt="" aria-hidden="true" />
      {viewer}
      {loaderFailed && <span className={styles.fallback} role="status">The 3D view could not load; showing its preview.</span>}
    </div>
  );
}

function getFacingOrientation(cameraThetaDegrees: number, baseOrientation?: string): string {
  const yaw = baseOrientation?.trim().split(/\s+/u)[2] ?? '0deg';
  const parsedYaw = Number.parseFloat(yaw);
  const baseYawDegrees = Number.isFinite(parsedYaw)
    ? yaw.endsWith('rad') ? parsedYaw * 180 / Math.PI : parsedYaw
    : 0;
  return `0deg 0deg ${(cameraThetaDegrees + baseYawDegrees).toFixed(2)}deg`;
}
