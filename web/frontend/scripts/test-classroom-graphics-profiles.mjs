import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const source = readFileSync(new URL('../src/features/room/classroomPerformance.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
  },
}).outputText;
const profileModule = await import('data:text/javascript;base64,' + Buffer.from(compiled).toString('base64'));
const {
  CLASSROOM_GRAPHICS_PRESETS,
  createClassroomPerformanceProfile,
} = profileModule;

const roomSource = readFileSync(new URL('../src/features/room/ImmersiveRoom.tsx', import.meta.url), 'utf8');
const modelViewerSource = readFileSync(new URL('../src/components/3d/ModelViewer.tsx', import.meta.url), 'utf8');
assert.ok(modelViewerSource.includes('MODEL_VIEWER_LOAD_TIMEOUT_MS'), '3D startup has a finite loading watchdog');
assert.ok(
  modelViewerSource.indexOf('modelReady = true;') >= 0
    && modelViewerSource.indexOf('void applyClassroomColorCorrection();') > modelViewerSource.indexOf('modelReady = true;'),
  'Optional material corrections must not block revealing the loaded classroom',
);
assert.ok(!modelViewerSource.includes('rel="preload" as="fetch"'), 'Do not add an unused duplicate preload for the large room model');
assert.ok(roomSource.includes('data-scene-fallback'), 'Classroom must show its text-board fallback when 3D fails');
assert.match(roomSource, /const roomModelSource = studioAssets\.roomModel;/);
assert.match(roomSource, /const teacherModelSource = studioAssets\.teacherRoomModel;/);
assert.match(roomSource, /src=\{roomModelSource\}/);
assert.match(roomSource, /extraModel=\{teacherExtraModel\}/);
assert.doesNotMatch(roomSource, /performanceProfile\.(?:tier|minimumRenderScale)[\s\S]{0,100}(?:roomModelSource|teacherModelSource)/,
  'Graphics profiles must not select alternate GLB sources');

const signals = {
  logicalCores: 4,
  deviceMemoryGb: 8,
  devicePixelRatio: 1,
  viewportPixels: 1920 * 1080,
  webgl2: true,
  acceleratedWebgl: true,
  renderer: 'Intel(R) HD Graphics 620',
  maxTextureSize: 8192,
  maxRenderbufferSize: 8192,
  vertexUniformVectors: 1024,
  fragmentUniformVectors: 1024,
  offscreenCanvas: true,
  imageBitmap: true,
  jsHeapLimitMb: 4096,
  saveData: false,
  effectiveConnectionType: '4g',
  connectionRttMs: 30,
  prefersReducedMotion: false,
};
const assessment = { score: 54, tier: 'efficient', signals };
const order = ['cinematic', 'high', 'balanced', 'efficient', 'minimal'];
const profiles = order.map((tier) => createClassroomPerformanceProfile(tier, assessment));
const expectedScales = [1, 0.79, 0.62, 0.5, 0.31];
assert.deepEqual(profiles.map((p) => p.minimumRenderScale), expectedScales);
assert.deepEqual(profiles.map((p) => p.useHdrEnvironment), [true, true, true, false, false]);
assert.deepEqual(profiles.map((p) => p.shadowIntensity), [0.28, 0.22, 0.12, 0, 0]);
assert.ok(profiles.every((p) => p.faceAnimationRoles.length === 8), 'Teacher face and teaching expressions stay available');
assert.ok(profiles.every((p) => p.ambientIdleAnimation), 'Minimal quality keeps the low-frequency Teacher idle animation');
assert.doesNotMatch(source, /WEBGL_debug_renderer_info|WEBGL_lose_context/,
  'Hardware probing must not use the deprecated debug extension or deliberately destroy a WebGL context');
assert.ok(source.includes('gl.getParameter(gl.RENDERER)'),
  'Hardware probing must use the standard RENDERER enum');
assert.deepEqual(profiles.map((p) => p.boardPublishIntervalMs), [32, 32, 40, 50, 66]);
assert.deepEqual(profiles.map((p) => p.boardLayoutIntervalMs), [180, 210, 250, 320, 420]);
assert.equal(CLASSROOM_GRAPHICS_PRESETS.balanced.name, 'Balanced');

const reduced = createClassroomPerformanceProfile('minimal', {
  ...assessment,
  signals: { ...signals, prefersReducedMotion: true },
});
assert.equal(reduced.prefersReducedMotion, true);
assert.equal(reduced.ambientIdleAnimation, false);
assert.equal(reduced.boardRevealGraphemesPerSecond, Number.POSITIVE_INFINITY);
assert.equal(reduced.useHdrEnvironment, false);

const constrainedNetwork = createClassroomPerformanceProfile('cinematic', {
  ...assessment,
  signals: { ...signals, saveData: true, effectiveConnectionType: '2g' },
});
assert.equal(constrainedNetwork.networkConstrained, true);
assert.equal(constrainedNetwork.useHdrEnvironment, true, 'Network hint must not silently downgrade GPU graphics');

console.log(JSON.stringify({
  tests: 25,
  passed: true,
  sameRoomPolicy: 'no GLB/geometry source selection exists in profile table',
  profiles: profiles.map((p) => ({
    tier: p.tier,
    minimumAdaptiveRenderScale: p.minimumRenderScale,
    hdrEnvironment: p.useHdrEnvironment,
    contactShadowIntensity: p.shadowIntensity,
    teacherFaceRoles: p.faceAnimationRoles.length,
    ambientIdleAnimation: p.ambientIdleAnimation,
    boardPublishMs: p.boardPublishIntervalMs,
    boardLayoutMs: p.boardLayoutIntervalMs,
  })),
}, null, 2));
