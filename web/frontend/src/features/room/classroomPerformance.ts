export type ClassroomQualityTier = 'cinematic' | 'high' | 'balanced' | 'efficient' | 'minimal';

export type TeacherFaceRole = 'idle' | 'greeting' | 'listening' | 'thinking' | 'speaking' | 'explaining' | 'pointing' | 'happy';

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


const PERFORMANCE_STORAGE_KEY = 'nerdlyy.classroom-performance.v1';
const PERFORMANCE_PREFERENCE_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

type StoredPerformancePreference = {
  version: 1;
  fingerprint: string;
  tier: ClassroomQualityTier;
  savedAt: number;
};

function hardwareFingerprint(assessment: ClassroomHardwareAssessment): string {
  const signals = assessment.signals;
  return [
    signals.logicalCores ?? 'unknown',
    signals.deviceMemoryGb ?? 'unknown',
    signals.renderer ?? 'renderer-hidden',
    signals.webgl2 ? 'webgl2' : 'webgl1',
    signals.acceleratedWebgl ? 'accelerated' : 'software',
  ].join('|');
}

export function getRememberedClassroomTier(
  assessment: ClassroomHardwareAssessment,
): ClassroomQualityTier {
  if (typeof window === 'undefined') return assessment.tier;
  try {
    const raw = window.localStorage.getItem(PERFORMANCE_STORAGE_KEY);
    if (!raw) return assessment.tier;
    const saved = JSON.parse(raw) as Partial<StoredPerformancePreference>;
    if (
      saved.version !== 1
      || saved.fingerprint !== hardwareFingerprint(assessment)
      || typeof saved.savedAt !== 'number'
      || Date.now() - saved.savedAt > PERFORMANCE_PREFERENCE_MAX_AGE_MS
      || Date.now() < saved.savedAt
      || !TIER_ORDER.includes(saved.tier as ClassroomQualityTier)
    ) {
      window.localStorage.removeItem(PERFORMANCE_STORAGE_KEY);
      return assessment.tier;
    }

    const rememberedTier = saved.tier as ClassroomQualityTier;
    return tierIndex(rememberedTier) > tierIndex(assessment.tier)
      ? rememberedTier
      : assessment.tier;
  } catch {
    return assessment.tier;
  }
}

export function rememberClassroomTier(
  assessment: ClassroomHardwareAssessment,
  tier: ClassroomQualityTier,
): void {
  if (typeof window === 'undefined') return;
  try {
    if (tier === assessment.tier) {
      window.localStorage.removeItem(PERFORMANCE_STORAGE_KEY);
      return;
    }
    const preference: StoredPerformancePreference = {
      version: 1,
      fingerprint: hardwareFingerprint(assessment),
      tier,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(PERFORMANCE_STORAGE_KEY, JSON.stringify(preference));
  } catch {
    // Private browsing/storage restrictions must never prevent the classroom from loading.
  }
}

const ALL_FACE_ROLES: readonly TeacherFaceRole[] = [
  'idle',
  'greeting',
  'listening',
  'thinking',
  'speaking',
  'explaining',
  'pointing',
  'happy',
];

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
  let gl: WebGL2RenderingContext | WebGLRenderingContext | null = null;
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

      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info') as
        (WebGLDebugRendererInfoLike | null);
      if (debugInfo) {
        renderer = String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '');
        if (!renderer.trim()) renderer = null;
      }
    }
  } catch {
    // WebGL probing is best-effort. The classroom can still fall back to safe defaults.
  } finally {
    try {
      const loseContext = gl?.getExtension('WEBGL_lose_context') as { loseContext?: () => void } | null;
      loseContext?.loseContext?.();
    } catch {
      // The temporary capability-probe context is allowed to be reclaimed by the browser.
    }
  }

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

type WebGLDebugRendererInfoLike = {
  UNMASKED_RENDERER_WEBGL: number;
};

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

  const settings: Record<ClassroomQualityTier, Omit<ClassroomPerformanceProfile, 'tier' | 'score' | 'prefersReducedMotion' | 'networkConstrained' | 'signals'>> = {
    cinematic: {
      minimumRenderScale: 0.79,
      shadowIntensity: 1,
      shadowSoftness: 0.05,
      useHdrEnvironment: true,
      faceAnimationRoles: ALL_FACE_ROLES,
      ambientIdleAnimation: true,
      boardRevealGraphemesPerSecond: 620,
      boardPublishIntervalMs: 32,
      boardLayoutIntervalMs: 180,
    },
    high: {
      minimumRenderScale: 0.62,
      shadowIntensity: 1,
      shadowSoftness: 0.32,
      useHdrEnvironment: true,
      faceAnimationRoles: ALL_FACE_ROLES,
      ambientIdleAnimation: true,
      boardRevealGraphemesPerSecond: 580,
      boardPublishIntervalMs: 32,
      boardLayoutIntervalMs: 210,
    },
    balanced: {
      minimumRenderScale: 0.5,
      shadowIntensity: 0.62,
      shadowSoftness: 0.74,
      useHdrEnvironment: true,
      // Three of eight face-expression roles (37.5%); all core body gestures remain.
      faceAnimationRoles: ['greeting', 'speaking', 'happy'],
      ambientIdleAnimation: true,
      boardRevealGraphemesPerSecond: 500,
      boardPublishIntervalMs: 40,
      boardLayoutIntervalMs: 250,
    },
    efficient: {
      minimumRenderScale: 0.4,
      shadowIntensity: 0,
      shadowSoftness: 1,
      useHdrEnvironment: false,
      faceAnimationRoles: ['greeting', 'speaking'],
      ambientIdleAnimation: true,
      boardRevealGraphemesPerSecond: 430,
      boardPublishIntervalMs: 50,
      boardLayoutIntervalMs: 320,
    },
    minimal: {
      minimumRenderScale: 0.25,
      shadowIntensity: 0,
      shadowSoftness: 1,
      useHdrEnvironment: false,
      faceAnimationRoles: ['speaking'],
      ambientIdleAnimation: true,
      boardRevealGraphemesPerSecond: 360,
      boardPublishIntervalMs: 66,
      boardLayoutIntervalMs: 420,
    },
  };

  const selected = settings[tier];
  return {
    ...selected,
    tier,
    score: assessment.score,
    prefersReducedMotion: reducedMotion,
    networkConstrained,
    signals: assessment.signals,
    useHdrEnvironment: selected.useHdrEnvironment && !networkConstrained,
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
