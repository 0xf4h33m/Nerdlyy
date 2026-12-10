export type ClassroomQualityTier = 'cinematic' | 'high' | 'balanced' | 'efficient' | 'minimal';

export type TeacherFaceRole = 'idle' | 'greeting' | 'listening' | 'thinking' | 'speaking' | 'explaining' | 'pointing' | 'asking' | 'demonstrating' | 'emphasizing' | 'summarizing' | 'happy';

export type ClassroomHardwareSignals = {
  logicalCores: number | null;
  deviceMemoryGb: number | null;
  devicePixelRatio: number;
  viewportPixels: number;
  webgl2: boolean;
  acceleratedWebgl: boolean;
  renderer: string | null;
  maxTextureSize: number | null;
  maxRenderbufferSize: number | null;
  vertexUniformVectors: number | null;
  fragmentUniformVectors: number | null;
  offscreenCanvas: boolean;
  imageBitmap: boolean;
  jsHeapLimitMb: number | null;
  saveData: boolean;
  effectiveConnectionType: string | null;
  connectionRttMs: number | null;
  prefersReducedMotion: boolean;
};

export type ClassroomPerformanceProfile = {
  tier: ClassroomQualityTier;
  score: number;
  minimumRenderScale: number;
  shadowIntensity: number;
  shadowSoftness: number;
  useHdrEnvironment: boolean;
  faceAnimationRoles: readonly TeacherFaceRole[];
  ambientIdleAnimation: boolean;
  boardRevealGraphemesPerSecond: number;
  boardPublishIntervalMs: number;
  boardLayoutIntervalMs: number;
  prefersReducedMotion: boolean;
  networkConstrained: boolean;
  signals: ClassroomHardwareSignals;
};

export type ClassroomHardwareAssessment = {
  score: number;
  tier: ClassroomQualityTier;
  signals: ClassroomHardwareSignals;
};

const TIER_ORDER: readonly ClassroomQualityTier[] = [
  'cinematic',
  'high',
  'balanced',
  'efficient',
  'minimal',
];


const ALL_FACE_ROLES: readonly TeacherFaceRole[] = [
  'idle',
  'greeting',
  'listening',
  'thinking',
  'speaking',
  'explaining',
  'pointing',
  'asking',
  'demonstrating',
  'emphasizing',
  'summarizing',
  'happy',
];

export type ClassroomGraphicsPreset = {
  name: string;
  summary: string;
  detail: string;
  /** Lowest adaptive render scale model-viewer may select under sustained GPU pressure. */
  minimumRenderScale: number;
  shadowIntensity: number;
  shadowSoftness: number;
  useHdrEnvironment: boolean;
  faceAnimationRoles: readonly TeacherFaceRole[];
  ambientIdleAnimation: boolean;
  boardRevealGraphemesPerSecond: number;
  boardPublishIntervalMs: number;
  boardLayoutIntervalMs: number;
};

/**
 * Single source of truth for all five visual/performance profiles.
 * Every tier uses the same approved room and Teacher GLBs. Higher tiers use
 * the authored HDR studio environment; Efficient and Minimal use the built-in
 * neutral environment. These values tune render scale, optional shadows, and
 * nonessential animation/board scheduling without changing the colour pipeline.
 */
export const CLASSROOM_GRAPHICS_PRESETS: Record<ClassroomQualityTier, ClassroomGraphicsPreset> = {
  cinematic: {
    name: 'Cinematic',
    summary: 'Maximum visual fidelity',
    detail: 'Native-resolution rendering, the custom neutral softbox studio environment and the strongest soft contact shadow. Automatic downscaling is disabled.',
    minimumRenderScale: 1,
    shadowIntensity: 0.36,
    shadowSoftness: 0.72,
    useHdrEnvironment: true,
    faceAnimationRoles: ALL_FACE_ROLES,
    ambientIdleAnimation: true,
    boardRevealGraphemesPerSecond: 230,
    boardPublishIntervalMs: 32,
    boardLayoutIntervalMs: 180,
  },
  high: {
    name: 'High',
    summary: 'High-quality visuals',
    detail: 'Uses the same neutral softbox studio lighting and a clear contact shadow; allows one adaptive resolution step under sustained GPU pressure.',
    minimumRenderScale: 0.79,
    shadowIntensity: 0.29,
    shadowSoftness: 0.72,
    useHdrEnvironment: true,
    faceAnimationRoles: ALL_FACE_ROLES,
    ambientIdleAnimation: true,
    boardRevealGraphemesPerSecond: 215,
    boardPublishIntervalMs: 36,
    boardLayoutIntervalMs: 210,
  },
  balanced: {
    name: 'Balanced',
    summary: 'Recommended balance',
    detail: 'Uses the same neutral softbox studio lighting and a balanced contact shadow while allowing adaptive rendering down to 62%.',
    minimumRenderScale: 0.62,
    shadowIntensity: 0.21,
    shadowSoftness: 0.72,
    useHdrEnvironment: true,
    faceAnimationRoles: ALL_FACE_ROLES,
    ambientIdleAnimation: true,
    boardRevealGraphemesPerSecond: 195,
    boardPublishIntervalMs: 44,
    boardLayoutIntervalMs: 260,
  },
  efficient: {
    name: 'Efficient',
    summary: 'Lightweight for integrated graphics',
    detail: 'Uses the neutral studio environment, a restrained contact shadow and a 50% adaptive render floor. All Teacher expressions remain available.',
    minimumRenderScale: 0.5,
    shadowIntensity: 0.07,
    shadowSoftness: 0.72,
    useHdrEnvironment: false,
    faceAnimationRoles: ALL_FACE_ROLES,
    ambientIdleAnimation: true,
    boardRevealGraphemesPerSecond: 170,
    boardPublishIntervalMs: 56,
    boardLayoutIntervalMs: 360,
  },
  minimal: {
    name: 'Minimal',
    summary: 'Lowest rendering workload',
    detail: 'Uses the neutral studio environment, a very subtle grounding shadow and a 31% adaptive render floor. Teacher keeps a slower ambient gesture cycle; explicit reduced-motion preferences can disable ambient movement.',
    minimumRenderScale: 0.31,
    shadowIntensity: 0,
    shadowSoftness: 0.72,
    useHdrEnvironment: false,
    faceAnimationRoles: ALL_FACE_ROLES,
    ambientIdleAnimation: true,
    boardRevealGraphemesPerSecond: 145,
    boardPublishIntervalMs: 72,
    boardLayoutIntervalMs: 480,
  },
};

type NavigatorWithOptionalSignals = Navigator & {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
    rtt?: number;
  };
};

type PerformanceWithOptionalMemory = Performance & {
  memory?: {
    jsHeapSizeLimit?: number;
  };
};

function finiteOrNull(value: number | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

function inspectWebGl(): Pick<
  ClassroomHardwareSignals,
  'webgl2' | 'acceleratedWebgl' | 'renderer' | 'maxTextureSize' |
  'maxRenderbufferSize' | 'vertexUniformVectors' | 'fragmentUniformVectors'
> {
  const canvas = document.createElement('canvas');
  let gl: WebGL2RenderingContext | WebGLRenderingContext | null;
  let webgl2 = false;
  let acceleratedWebgl = false;
  let renderer: string | null = null;
  let maxTextureSize: number | null = null;
  let maxRenderbufferSize: number | null = null;
  let vertexUniformVectors: number | null = null;
  let fragmentUniformVectors: number | null = null;

  try {
    gl = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: true,
      powerPreference: 'high-performance',
    }) as WebGL2RenderingContext | null;
    webgl2 = Boolean(gl);
    acceleratedWebgl = Boolean(gl);

    if (!gl) {
      gl = canvas.getContext('webgl', {
        failIfMajorPerformanceCaveat: true,
        powerPreference: 'high-performance',
      }) as WebGLRenderingContext | null;
      acceleratedWebgl = Boolean(gl);
    }

    if (gl) {
      maxTextureSize = finiteOrNull(gl.getParameter(gl.MAX_TEXTURE_SIZE) as number);
      maxRenderbufferSize = finiteOrNull(gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number);
      vertexUniformVectors = finiteOrNull(gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS) as number);
      fragmentUniformVectors = finiteOrNull(gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) as number);

      // Use the standard WebGL RENDERER enum. The unmasked debug extension
      // is deprecated in Firefox and is not required for a safe quality estimate.
      renderer = String(gl.getParameter(gl.RENDERER) ?? '');
      if (!renderer.trim()) renderer = null;
    }
  } catch {
    // WebGL probing is best-effort. The classroom can still fall back to safe defaults.
  }

  // The canvas and context are local to this one-time probe. Let the browser
  // reclaim them naturally instead of explicitly losing a context (which emits
  // a misleading WebGL context-lost warning during normal classroom startup).

  return {
    webgl2,
    acceleratedWebgl,
    renderer,
    maxTextureSize,
    maxRenderbufferSize,
    vertexUniformVectors,
    fragmentUniformVectors,
  };
}

export function detectClassroomHardware(): ClassroomHardwareAssessment {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      score: 58,
      tier: 'balanced',
      signals: {
        logicalCores: null,
        deviceMemoryGb: null,
        devicePixelRatio: 1,
        viewportPixels: 0,
        webgl2: false,
        acceleratedWebgl: false,
        renderer: null,
        maxTextureSize: null,
        maxRenderbufferSize: null,
        vertexUniformVectors: null,
        fragmentUniformVectors: null,
        offscreenCanvas: false,
        imageBitmap: false,
        jsHeapLimitMb: null,
        saveData: false,
        effectiveConnectionType: null,
        connectionRttMs: null,
        prefersReducedMotion: false,
      },
    };
  }

  const nav = navigator as NavigatorWithOptionalSignals;
  const performanceWithMemory = performance as PerformanceWithOptionalMemory;
  const webgl = inspectWebGl();
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const viewportPixels = Math.max(1, window.innerWidth * window.innerHeight * dpr * dpr);
  const connectionType = nav.connection?.effectiveType ?? null;
  const connectionRttMs = finiteOrNull(nav.connection?.rtt);
  const jsHeapLimitMb = finiteOrNull(performanceWithMemory.memory?.jsHeapSizeLimit)
    ? (performanceWithMemory.memory!.jsHeapSizeLimit! / (1024 * 1024))
    : null;

  const signals: ClassroomHardwareSignals = {
    logicalCores: finiteOrNull(nav.hardwareConcurrency),
    deviceMemoryGb: finiteOrNull(nav.deviceMemory),
    devicePixelRatio: dpr,
    viewportPixels,
    ...webgl,
    offscreenCanvas: typeof OffscreenCanvas !== 'undefined',
    imageBitmap: typeof createImageBitmap === 'function',
    jsHeapLimitMb,
    saveData: Boolean(nav.connection?.saveData),
    effectiveConnectionType: connectionType,
    connectionRttMs,
    prefersReducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  };

  // Score multiple independent hardware and workload indicators. Network quality is
  // tracked separately because it affects asset loading, not the GPU's frame rate.
  let score = 62;
  const cores = signals.logicalCores;
  if (cores !== null) {
    if (cores <= 2) score -= 24;
    else if (cores <= 4) score -= 12;
    else if (cores >= 12) score += 9;
    else if (cores >= 8) score += 5;
  } else {
    score -= 2;
  }

  const memory = signals.deviceMemoryGb;
  if (memory !== null) {
    if (memory <= 2) score -= 20;
    else if (memory <= 4) score -= 10;
    else if (memory >= 16) score += 10;
    else if (memory >= 8) score += 7;
  } else {
    score -= 3;
  }

  if (!signals.webgl2) score -= 16;
  else score += 6;
  if (!signals.acceleratedWebgl) score -= 35;

  const gpu = (signals.renderer ?? '').toLowerCase();
  if (/swiftshader|llvmpipe|softpipe|software rasterizer|basic render driver/u.test(gpu)) {
    score -= 55;
  } else if (/geforce rtx|geforce gtx 1[6-9]|radeon rx [5-9][0-9]{3}|apple m[2-9]|arc a[357][0-9]{2}/u.test(gpu)) {
    score += 20;
  } else if (/intel.*hd graphics (?:[4-6][0-9]{2}|[4-6]\b)|mali-4|adreno 3[0-9]{2}|powervr/u.test(gpu)) {
    // Older Intel HD and entry-level mobile GPUs are a real-time 3D constraint,
    // even when WebGL2 and large texture limits are exposed by the driver.
    score -= 25;
  } else if (/intel.*uhd graphics|iris|radeon vega|adreno 6[0-9]{2}|mali-g7/u.test(gpu)) {
    score -= 7;
  }

  if (dpr >= 3) score -= 8;
  else if (dpr >= 2) score -= 3;

  if (viewportPixels >= 8_000_000) score -= 14;
  else if (viewportPixels >= 4_000_000) score -= 8;
  else if (viewportPixels >= 2_500_000) score -= 3;

  if (signals.maxTextureSize !== null) {
    if (signals.maxTextureSize <= 2048) score -= 9;
    else if (signals.maxTextureSize <= 4096) score -= 3;
    else if (signals.maxTextureSize >= 8192) score += 4;
  }

  if (signals.maxRenderbufferSize !== null && signals.maxRenderbufferSize <= 2048) score -= 5;
  if (signals.vertexUniformVectors !== null && signals.vertexUniformVectors < 256) score -= 3;
  if (signals.fragmentUniformVectors !== null && signals.fragmentUniformVectors < 128) score -= 3;
  if (!signals.offscreenCanvas) score -= 2;
  if (!signals.imageBitmap) score -= 1;
  if (signals.jsHeapLimitMb !== null) {
    if (signals.jsHeapLimitMb < 512) score -= 10;
    else if (signals.jsHeapLimitMb < 1024) score -= 4;
    else if (signals.jsHeapLimitMb >= 4096) score += 3;
  }

  score = Math.max(0, Math.min(120, score));
  return { score, tier: tierForScore(score), signals };
}

export function tierForScore(score: number): ClassroomQualityTier {
  if (score >= 94) return 'cinematic';
  if (score >= 78) return 'high';
  if (score >= 58) return 'balanced';
  if (score >= 38) return 'efficient';
  return 'minimal';
}

export function tierIndex(tier: ClassroomQualityTier): number {
  return TIER_ORDER.indexOf(tier);
}

export function tierAt(index: number): ClassroomQualityTier {
  return TIER_ORDER[Math.max(0, Math.min(TIER_ORDER.length - 1, index))] ?? 'balanced';
}

export function createClassroomPerformanceProfile(
  tier: ClassroomQualityTier,
  assessment: ClassroomHardwareAssessment,
): ClassroomPerformanceProfile {
  const reducedMotion = assessment.signals.prefersReducedMotion;
  const networkConstrained = assessment.signals.saveData
    || assessment.signals.effectiveConnectionType === 'slow-2g'
    || assessment.signals.effectiveConnectionType === '2g'
    || (assessment.signals.connectionRttMs !== null && assessment.signals.connectionRttMs >= 500);

  const selected = CLASSROOM_GRAPHICS_PRESETS[tier];
  return {
    minimumRenderScale: selected.minimumRenderScale,
    shadowIntensity: selected.shadowIntensity,
    shadowSoftness: selected.shadowSoftness,
    useHdrEnvironment: selected.useHdrEnvironment,
    faceAnimationRoles: selected.faceAnimationRoles,
    // Graphics quality must not make the Teacher appear frozen. Only an explicit
    // reduced-motion preference disables ambient idle; Minimal simply schedules it less often.
    ambientIdleAnimation: selected.ambientIdleAnimation && !reducedMotion,
    boardPublishIntervalMs: selected.boardPublishIntervalMs,
    boardLayoutIntervalMs: selected.boardLayoutIntervalMs,
    tier,
    score: assessment.score,
    prefersReducedMotion: reducedMotion,
    networkConstrained,
    signals: assessment.signals,
    boardRevealGraphemesPerSecond: reducedMotion
      ? Number.POSITIVE_INFINITY
      : selected.boardRevealGraphemesPerSecond,
  };
}

export function getInitialClassroomPerformanceProfile(): ClassroomPerformanceProfile {
  const assessment = detectClassroomHardware();
  return createClassroomPerformanceProfile(assessment.tier, assessment);
}

export function adaptClassroomPerformanceProfile(
  currentTier: ClassroomQualityTier,
  assessment: ClassroomHardwareAssessment,
): ClassroomPerformanceProfile {
  return createClassroomPerformanceProfile(currentTier, assessment);
}
