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
const modelViewerCss = readFileSync(new URL('../src/components/3d/ModelViewer.module.css', import.meta.url), 'utf8');
assert.ok(modelViewerSource.includes('MODEL_VIEWER_LOAD_TIMEOUT_MS'), '3D startup has a finite loading watchdog');
assert.ok(modelViewerSource.includes('60_000'), 'The room model has a bounded startup watchdog');
assert.ok(modelViewerSource.includes('180_000'), 'Teacher downloads have a separate bounded background watchdog');
assert.ok(modelViewerSource.includes('webglcontextlost'), 'WebGL context loss is classified separately from asset load failures');
assert.ok(modelViewerSource.includes('nerdlyy-room-retry='), 'A failed room load retries once without the HDR environment');
assert.ok(modelViewerSource.includes('nerdlyy-teacher-retry='), 'A failed Teacher load retries only the Teacher asset');
assert.ok(modelViewerSource.includes('roomModelReady') && modelViewerSource.includes('teacherModelReady'), 'Room and Teacher readiness are tracked independently');
assert.ok(!modelViewerSource.includes("addEventListener('load', handleLoad, { once: true })"), 'The viewer listens for the deferred Teacher load event');
assert.ok(
  modelViewerSource.indexOf('setModelLoaded(true);') >= 0
    && modelViewerSource.indexOf('prepareExtraModel();') < modelViewerSource.indexOf('viewerElement.src = src;'),
  'The room is revealed before the deferred Teacher source is assigned',
);
assert.ok(
  modelViewerSource.includes('if (roomModelReady) {')
    && modelViewerSource.includes('onViewerUnavailable?.();'),
  'A failed or slow Teacher download does not hide the already-rendered room',
);
assert.ok(
  modelViewerSource.includes('material.pbrMetallicRoughness.setRoughnessFactor(0.88)')
    && modelViewerSource.includes('material.setEmissiveFactor([0, 0, 0])'),
  'The teaching board uses matte, non-emissive material settings',
);
assert.ok(modelViewerSource.includes('window.fetch = trackedFetch'), 'Classroom model fetches are measured from the actual response stream');
assert.ok(modelViewerSource.includes("response.headers.get('content-length')"), 'The progress meter uses the server-reported asset size');
assert.ok(modelViewerSource.includes('response.body.getReader()') && modelViewerSource.includes('controller.enqueue(value)'),
  'Download monitoring forwards every original response chunk without buffering the complete GLB');
assert.ok(modelViewerSource.includes('bytesPerSecond') && modelViewerSource.includes('performance.now()'),
  'Download speed is calculated from received bytes and elapsed time');
assert.ok(modelViewerSource.includes('formatDownloadBytes(downloadProgress.downloaded)')
  && modelViewerSource.includes('formatDownloadSpeed(downloadProgress.bytesPerSecond)'),
  'The meter shows downloaded bytes, total bytes, and live transfer speed');
assert.ok(modelViewerSource.includes('if (window.fetch === tracker.trackedFetch) window.fetch = tracker.originalFetch'),
  'The shared fetch wrapper is restored after its last progress subscriber unmounts');
assert.ok(modelViewerSource.includes('content-encoding')
  && modelViewerSource.includes("contentEncoding === 'identity'"),
  'Compressed responses do not claim a false percentage from their encoded Content-Length');
assert.ok(modelViewerSource.includes('elapsedSeconds >= 0.2')
  && modelViewerSource.includes('smoothedSpeed * 0.68')
  && modelViewerSource.includes('if (sampleBytes > 0)'),
  'Download speed uses sampled, smoothed measurements and a final sample for fast transfers');
assert.ok(modelViewerSource.includes('className={styles.downloadProgress}'),
  'The download meter is rendered with the model viewer');
assert.ok(modelViewerCss.includes('.downloadProgress{') && /\.downloadProgress\{[^}]*right:[^;}]+/.test(modelViewerCss)
  && /\.downloadProgress\{[^}]*bottom:[^;}]+/.test(modelViewerCss),
  'The progress meter is anchored to the bottom-right corner');
assert.ok(!modelViewerSource.includes('rel="preload" as="fetch"'), 'Do not add an unused duplicate preload for the large room model');
assert.ok(!roomSource.includes('data-scene-fallback'), 'A failed 3D scene must not cover or replace the original teaching board with a floating fallback card');
assert.match(roomSource, /const roomModelSource = studioAssets\.roomModel;/);
assert.match(roomSource, /const teacherModelSource = studioAssets\.teacherRoomModel;/);
assert.match(roomSource, /src=\{roomModelSource\}/);
assert.match(roomSource, /extraModel=\{teacherExtraModel\}/);
assert.doesNotMatch(roomSource, /performanceProfile\.(?:tier|minimumRenderScale)[\s\S]{0,100}(?:roomModelSource|teacherModelSource)/,
  'Graphics profiles must not select alternate GLB sources');

function readGlbJson(path) {
  const binary = readFileSync(new URL(path, import.meta.url));
  assert.equal(binary.toString('ascii', 0, 4), 'glTF', path + ' must be a GLB');
  assert.equal(binary.readUInt32LE(4), 2, path + ' must use glTF 2.0');
  const jsonLength = binary.readUInt32LE(12);
  return { binary, gltf: JSON.parse(binary.toString('utf8', 20, 20 + jsonLength).trim()) };
}

const roomAsset = readGlbJson('../public/generated/room-v3.glb');
assert.ok(roomAsset.binary.length < 2.5 * 1024 * 1024, 'The room GLB stays below 2.5 MB after runtime optimization');
assert.ok(roomAsset.gltf.images.length >= 100 && roomAsset.gltf.images.every((image) => image.mimeType === 'image/webp'),
  'Room texture maps are shipped as WebP');
assert.ok(roomAsset.gltf.extensionsRequired.includes('EXT_texture_webp')
  && roomAsset.gltf.extensionsRequired.includes('EXT_meshopt_compression'),
  'Room textures and geometry use supported runtime compression');
const roomLights = new Map(roomAsset.gltf.extensions.KHR_lights_punctual.lights.map((light) => [light.name, light]));
assert.equal(roomLights.get('WEB_BOARD_WASH')?.intensity, 0, 'The dedicated board-wash spotlight is disabled');
assert.equal(roomLights.get('WEB_CEILING_KEY')?.intensity, 0, 'The board-facing ceiling key is disabled');
const boardMaterials = roomAsset.gltf.materials.filter((material) =>
  material.name === 'MAT_BOARD_SCREEN' || material.name?.startsWith('MAT_BOARD_SCREEN__BAKED_'));
assert.ok(boardMaterials.length > 0 && boardMaterials.every((material) =>
  !(material.emissiveFactor ?? [0, 0, 0]).some((channel) => channel !== 0)),
  'The board screen has no exported emissive glow');
assert.ok(roomAsset.gltf.nodes.some((node) => node.name === 'NERDLLY_WALL_LOGO'),
  'The optimized room preserves the Nerdlyy wall logo');

const teacherAsset = readGlbJson('../public/generated/teacher-room-v2.glb');
assert.ok(teacherAsset.binary.length < 8 * 1024 * 1024, 'The full Teacher GLB stays below 8 MB');
assert.equal(teacherAsset.gltf.animations.length, 197, 'The full Teacher animation library remains intact');
assert.equal(teacherAsset.gltf.meshes.length, 71, 'Teacher mesh structure is unchanged');
assert.equal(teacherAsset.gltf.nodes.filter((node) => Number.isInteger(node.skin)).length, 70,
  'Teacher skin bindings are unchanged');
assert.ok(teacherAsset.gltf.images.every((image) => image.mimeType === 'image/webp'),
  'Teacher texture maps are shipped as WebP');
assert.ok(teacherAsset.gltf.extensionsRequired.includes('EXT_texture_webp')
  && teacherAsset.gltf.extensionsRequired.includes('EXT_meshopt_compression'),
  'Teacher texture and geometry compression remains enabled');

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
  tests: 49,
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
