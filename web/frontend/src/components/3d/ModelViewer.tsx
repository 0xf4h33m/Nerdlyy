'use client';

import { createElement, useEffect, useRef, useState } from 'react';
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
  maxFieldOfView?: string;
  autoRotate?: boolean;
  extraModel?: { src: string; offset: string; orientation: string; scale: string };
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
  maxFieldOfView: string;
  jumpCameraToGoal: () => void;
};

type ExtraModelElement = HTMLElement & {
  src: string;
  offset: string;
  orientation: string;
  scale: string;
};

export function ModelViewer({ src, poster, alt, className, cameraOrbit, cameraTarget, cameraControls = true, fieldOfView, minCameraOrbit, maxFieldOfView, autoRotate = false, extraModel, posterFit = 'cover' }: ModelViewerProps) {
  const host = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<HTMLElement>(null);
  const extraRef = useRef<HTMLElement>(null);
  const [loaderFailed, setLoaderFailed] = useState(false);
  const [modelLoaded, setModelLoaded] = useState(false);
  const extraSrc = extraModel?.src;
  const extraOffset = extraModel?.offset;
  const extraOrientation = extraModel?.orientation;
  const extraScale = extraModel?.scale;

  useEffect(() => {
    const element = host.current;
    const viewerElement = viewerRef.current as ViewerElement | null;
    if (!element || !viewerElement) return;
    let cancelled = false;
    let handleLoad: (() => void) | undefined;
    let handleError: (() => void) | undefined;
    const loadViewer = async () => {
      try {
        await import('@google/model-viewer');
        if (cancelled) return;
        const setCamera = () => {
          if (minCameraOrbit) viewerElement.minCameraOrbit = minCameraOrbit;
          if (maxFieldOfView) viewerElement.maxFieldOfView = maxFieldOfView;
          if (cameraOrbit) viewerElement.cameraOrbit = cameraOrbit;
          if (cameraTarget) viewerElement.cameraTarget = cameraTarget;
          if (fieldOfView) viewerElement.fieldOfView = fieldOfView;
          viewerElement.jumpCameraToGoal();
        };
        handleLoad = () => {
          if (cancelled) return;
          setCamera();
          setModelLoaded(true);
        };
        handleError = () => { if (!cancelled) setLoaderFailed(true); };
        viewerElement.addEventListener('load', handleLoad, { once: true });
        viewerElement.addEventListener('error', handleError);
        if (extraSrc && extraRef.current) {
          const extraElement = extraRef.current as ExtraModelElement;
          extraElement.offset = extraOffset ?? '';
          extraElement.orientation = extraOrientation ?? '';
          extraElement.scale = extraScale ?? '';
          extraElement.src = extraSrc;
        }
        viewerElement.alt = alt;
        viewerElement.poster = poster;
        viewerElement.loading = 'lazy';
        viewerElement.reveal = 'auto';
        viewerElement.cameraControls = cameraControls;
        viewerElement.touchAction = 'pan-y';
        viewerElement.interactionPrompt = 'none';
        viewerElement.shadowIntensity = 0.7;
        viewerElement.environmentImage = 'neutral';
        viewerElement.autoRotate = autoRotate;
        if (autoRotate) viewerElement.rotationPerSecond = '8deg';
        if (minCameraOrbit) viewerElement.minCameraOrbit = minCameraOrbit;
        if (maxFieldOfView) viewerElement.maxFieldOfView = maxFieldOfView;
        if (cameraOrbit) viewerElement.cameraOrbit = cameraOrbit;
        if (cameraTarget) viewerElement.cameraTarget = cameraTarget;
        if (fieldOfView) viewerElement.fieldOfView = fieldOfView;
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
    };
  }, [alt, autoRotate, cameraControls, cameraOrbit, cameraTarget, extraOffset, extraOrientation, extraScale, extraSrc, fieldOfView, maxFieldOfView, minCameraOrbit, poster, src]);

  const extra = extraSrc ? createElement('extra-model', { ref: extraRef }) : null;
  const viewer = createElement('model-viewer', { ref: viewerRef, className: `${styles.viewer} ${modelLoaded ? styles.visible : ''}` }, extra);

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
