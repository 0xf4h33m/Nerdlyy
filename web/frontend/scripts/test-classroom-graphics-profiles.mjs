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
const roomCss = readFileSync(new URL('../src/features/room/ImmersiveRoom.module.css', import.meta.url), 'utf8');
const boardSource = readFileSync(new URL('../src/features/room/TeachingBoardCanvas.tsx', import.meta.url), 'utf8');
const classroomSettingsSource = readFileSync(new URL('../src/features/room/settings/ClassroomSettingsPage.tsx', import.meta.url), 'utf8');
const preferenceSource = readFileSync(new URL('../src/lib/userPreferences.ts', import.meta.url), 'utf8');
const classroomPreferenceSource = readFileSync(new URL('../src/features/room/classroomPreferences.ts', import.meta.url), 'utf8');
const teacherAnimationSource = readFileSync(new URL('../src/features/room/teacherAnimationController.ts', import.meta.url), 'utf8');
const teacherBuildSource = readFileSync(new URL('../scripts/prepare-teacher-v2-web.mjs', import.meta.url), 'utf8');
const liveVoiceSource = readFileSync(new URL('../src/features/classroom/voice/ClassroomLiveVoice.ts', import.meta.url), 'utf8');
const futureRoomEntry = readFileSync(new URL('../public/rooms/future-learning-studio/index.html', import.meta.url), 'utf8');
const futureRoomRuntime = readFileSync(new URL('../public/rooms/future-learning-studio/app.js', import.meta.url), 'utf8');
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
    && modelViewerSource.includes('onViewerUnavailableRef.current?.();'),
  'A failed or slow Teacher download does not hide the already-rendered room',
);
assert.ok(
  modelViewerSource.includes('material.pbrMetallicRoughness.setRoughnessFactor(0.88)')
    && modelViewerSource.includes('material.setEmissiveFactor([0, 0, 0])'),
  'The teaching board uses matte, non-emissive material settings',
);
assert.ok(modelViewerSource.includes('window.fetch = trackedFetch'), 'Classroom model fetches are measured from the actual response stream');
assert.ok(modelViewerSource.includes("response.headers.get('content-length')"), 'The progress meter uses the server-reported asset size');
assert.ok(modelViewerSource.includes('CLASSROOM_ASSET_TOTAL_BYTES')
  && modelViewerSource.includes('registration.expectedTotal')
  && modelViewerSource.includes('const CLASSROOM_MODEL_TOTALS'),
  'Compressed room and Teacher responses fall back to exact build-generated decoded asset sizes');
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
assert.ok(modelViewerSource.includes('onRoomReady?: () => void') && modelViewerSource.includes('onRoomReadyRef.current?.()'),
  'The room-ready callback fires as soon as the room GLB is visible, before Teacher finishes');
assert.match(roomSource, /cameraControls(?:\s|$)/, 'Native drag and scroll camera controls are enabled');
assert.ok(!roomSource.includes('target="_blank"')
  && roomSource.includes('classroomSettingsOverlay')
  && roomSource.includes('<ClassroomSettingsPage embedded'),
  'Classroom settings open as an in-place overlay without unmounting the live Teacher/board session');
assert.ok(classroomPreferenceSource.includes("read('nerdlyy-classroom-sharp-camera') === 'true'")
  && roomSource.includes('getClassroomSharpCameraPreference, () => false'),
  'Adaptive render scale is the default and full-resolution rendering is an explicit opt-in');
assert.ok(liveVoiceSource.includes('if (this.#state === state) return')
  && liveVoiceSource.includes('createScriptProcessor(1024, 1, 1)'),
  'Repeated live-voice packets do not retrigger the same Teacher state and audio callbacks are less frequent');
assert.ok(roomSource.includes('speakingMotionStarted')
  && roomSource.includes('if (!speakingMotionStarted)'),
  'Browser speech chunks do not restart Teacher speaking gestures at every sentence boundary');
assert.ok(modelViewerSource.includes('onViewerReadyRef.current')
  && modelViewerSource.includes('onRoomReadyRef.current')
  && !/\n\s*onViewerReady,\n\s*onRoomReady,\n\s*onViewerUnavailable,/.test(modelViewerSource),
  'Callback identity changes do not tear down and reload both 3D models during a room switch');
assert.ok(teacherAnimationSource.includes('currentBody && candidates.body.includes(currentBody.name)')
  && teacherAnimationSource.includes('faceStillMatches')
  && teacherAnimationSource.includes('Never leave the previous role\'s expression running'),
  'Teacher role changes are idempotent and do not leave a stale face expression after a gesture');
assert.match(roomSource, /id: 'front',[^\n]+phi: 85, zoom: 100, fov: '55deg'/, 'The Front camera preset opens at a closer, room-filling distance while retaining the Teacher and board');
assert.ok(roomSource.includes('touchAction="none"') && modelViewerSource.includes('viewerElement.touchAction = settings.touchAction'),
  'The full-screen classroom allows two-axis touch dragging without changing other viewers');
assert.ok(roomSource.includes('interpolationDecay={cameraSmoothness}')
  && roomSource.includes('orbitSensitivity={cameraSensitivity}')
  && roomSource.includes('zoomSensitivity={cameraSensitivity * 0.93}')
  && roomSource.includes('panSensitivity={0}')
  && roomSource.includes('cameraGestureActiveRef.current = true')
  && roomSource.includes('onPointerCancel={() => { cameraGestureActiveRef.current = false; }}'),
  'Classroom camera damping remains user-configurable while panning is disabled and POV snapshots occur after a gesture');
assert.ok(roomSource.includes('minCameraOrbit="-18deg 70deg 5.2m"')
  && roomSource.includes("maxCameraOrbit={isFutureLearningStudio ? '18deg 96deg 23m' : '18deg 96deg 15.5m'}")
  && roomSource.includes('maxFieldOfView="62deg"')
  && roomSource.includes("selection: 'custom'"),
  'Manual rotation remains available within the safe classroom camera limits');
assert.ok(modelViewerSource.includes('interpolationDecay?: number')
  && modelViewerSource.includes('viewerElement.interpolationDecay = settings.interpolationDecay'),
  'ModelViewer forwards native smooth-camera preferences without reloading assets');
assert.ok(modelViewerSource.includes('keepCameraSharp?: boolean')
  && modelViewerSource.includes('const minimumRenderScale = keepCameraSharp ? 1 : performanceProfile.minimumRenderScale')
  && modelViewerSource.includes('cameraSettingsRef.current.keepCameraSharp')
  && modelViewerSource.includes("viewerElement.dataset.cameraResolution = cameraSettingsRef.current.keepCameraSharp ? 'full' : 'adaptive'")
  && !modelViewerSource.includes('cameraSharpnessTimer'),
  'Sharp-camera mode holds full resolution for the entire viewer session, not only during a drag');
assert.ok(roomSource.includes('styles.povStack')
  && !roomSource.includes('Free POV')
  && !roomSource.includes("selection: 'free'")
  && (roomSource.match(/id: '(?:front|wide|close|left|right)'/g) ?? []).length === 5,
  'The classroom exposes exactly five quick camera angles and no Free POV control');
assert.ok(preferenceSource.includes("['front', 'wide', 'close', 'left', 'right']"),
  'Saved default POV choices are limited to the five supported angles');
assert.ok(boardSource.includes('item.name.startsWith(`${BOARD_MATERIAL}__BAKED_`)')
  && boardSource.includes("viewer.dataset.boardTexture = 'attached'"),
  'The teaching canvas attaches to the baked physical board material and reports readiness');
assert.ok(boardSource.includes("midnight: { top: '#17263A'")
  && boardSource.includes("black: { top: '#0B0E14'")
  && boardSource.includes("slate: { top: '#263445'"),
  'The physical board has selectable dark canvas themes');
assert.ok(classroomSettingsSource.includes('setClassroomBoardThemePreference')
  && classroomSettingsSource.includes('setClassroomSharpCameraPreference')
  && classroomSettingsSource.includes('setClassroomCameraSmoothnessPreference')
  && classroomSettingsSource.includes('setClassroomCameraSensitivityPreference'),
  'Classroom settings expose board appearance, sharp camera motion, smoothing and sensitivity');
assert.ok(classroomSettingsSource.includes('getClassroomRoomPreference')
  && classroomSettingsSource.includes('setClassroomRoomPreference')
  && classroomSettingsSource.includes('value="future-learning-studio"')
  && classroomSettingsSource.includes('Original Nerdlyy classroom'),
  'Classroom settings let learners switch between the original and Future Learning Studio');
assert.ok(classroomPreferenceSource.includes("'classic' | 'future-learning-studio'")
  && classroomPreferenceSource.includes("'nerdlyy-classroom-room'"),
  'Room selection is persisted locally and defaults to the original classroom');
assert.ok(roomSource.includes('iframe')
  && roomSource.includes('/rooms/future-learning-studio/index.html?embed=1')
  && roomSource.includes('hidePrimaryModel={isFutureLearningStudio}')
  && modelViewerSource.includes('setPrimaryModelVisible(viewerElement, !hidePrimaryModelRef.current)'),
  'The alternate room replaces only the original room mesh while preserving the same extra Teacher model');
assert.ok(roomSource.includes('onCameraChange={syncFutureRoomCamera}')
  && roomSource.includes('setCameraState(position, state.target, state.fieldOfView)')
  && roomSource.includes('api.appendLiveBoardText')
  && roomSource.includes('bridge?.clearLiveBoardText()')
  && roomSource.includes('api.setCameraState(position, target, fieldOfView)')
  && roomSource.includes('cameraOrbit.trim().split(/\\s+/u)')
  && roomSource.includes('setFutureRoomFrameVersion((version) => version + 1)')
  && roomSource.includes('futureRoomFrameVersion, streamText, answer')
  && futureRoomRuntime.includes('setCameraState: setCameraState')
  && futureRoomRuntime.includes('appendLiveBoardText: appendLiveBoardText')
  && futureRoomRuntime.includes('controls.enablePan = false')
  && futureRoomRuntime.includes('controls.minDistance = 5.2')
  && futureRoomRuntime.includes('const distance = THREE.MathUtils.clamp(offset.length(), controls.minDistance, controls.maxDistance)'),
  'The second room shares camera, zoom and Teacher lesson-board updates, including direct programmatic zoom and iframe reloads');
assert.ok(teacherAnimationSource.includes('let activeOneShotPair')
  && teacherAnimationSource.includes('if (bodyStillRunning || faceStillRunning) return;')
  && teacherAnimationSource.includes('4_200')
  && teacherAnimationSource.includes('8_500'),
  'Paired Teacher gestures finish together before idle resumes, and ambient motion remains visible on lower graphics tiers');
assert.ok(roomSource.includes('degradedByProvider')
  && roomSource.includes("decisionTrace?.selectedAction === 'safe-fallback'")
  && roomSource.includes('updateQuestion(prompt)')
  && roomSource.includes('setError('),
  'Provider-degraded Brain responses stay off the board and keep the learner prompt retryable');
assert.ok(modelViewerSource.includes('total ??= downloaded'),
  'Completed compressed model downloads report the exact received-byte total');
assert.ok(roomSource.includes('aria-label="Classroom zoom"')
  && roomSource.includes('futureRoomRadiusFromZoom(cameraZoom)'),
  'The restored zoom slider adjusts the alternate room through the same camera state');
assert.ok(futureRoomEntry.includes('embedded-room')
  && futureRoomEntry.includes('app.js')
  && futureRoomRuntime.includes('requestAnimationFrame'),
  'Future Learning Studio ships as a self-contained embedded scene with the standalone controls hidden');
assert.ok(roomSource.includes('cameraHintVisible') && roomSource.includes('2_800')
  && roomSource.includes('onPointerDown={handleCameraInteraction}'),
  'The entry gesture hint auto-hides after 2.8 seconds and dismisses on interaction');
assert.ok(modelViewerCss.includes(':global(html[data-theme=\'dark\']) .downloadProgress')
  && modelViewerCss.includes('--download-surface') && roomCss.includes(':global(html[data-theme=\'dark\']) .room .studioLoader'),
  'The download meter and classroom loader follow the active light/dark theme');
assert.ok(roomCss.includes('.cameraHintVisible') && roomCss.includes('@media (prefers-reduced-motion: reduce)'),
  'The gesture hint has an entrance/exit animation and reduced-motion support');
assert.ok(/\.downloadProgress\s*\{[^}]*right:\s*[^;]+/s.test(modelViewerCss)
  && /\.downloadProgress\s*\{[^}]*bottom:\s*[^;]+/s.test(modelViewerCss),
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
const classroomAssetSizeSource = readFileSync(new URL('../src/assets/generated/classroomAssetSizes.generated.ts', import.meta.url), 'utf8');
assert.ok(classroomAssetSizeSource.includes(`room: ${roomAsset.binary.length},`)
  && classroomAssetSizeSource.includes(`teacher: ${teacherAsset.binary.length},`),
  'The generated progress manifest matches the exact room and Teacher GLB byte lengths');
assert.ok(teacherAsset.binary.length < 8 * 1024 * 1024, 'The full Teacher GLB stays below 8 MB');
assert.equal(teacherAsset.gltf.animations.length, 197, 'The full Teacher animation library remains intact');
const referencedTeacherClips = new Set();
const teacherControllerAst = ts.createSourceFile('teacherAnimationController.ts', teacherAnimationSource, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
const collectTeacherClips = (node) => {
  if (ts.isStringLiteral(node) && node.text.startsWith('NOVA_') && !node.text.endsWith('_')) referencedTeacherClips.add(node.text);
  ts.forEachChild(node, collectTeacherClips);
};
collectTeacherClips(teacherControllerAst);
const availableTeacherClips = new Set(teacherAsset.gltf.animations.map((animation) => animation.name));
assert.ok([...referencedTeacherClips].every((name) => availableTeacherClips.has(name)),
  'Every named animation used by the Teacher controller exists in the runtime GLB');
assert.equal(teacherAsset.gltf.scenes.length, 1, 'Only the default Teacher rig scene is shipped; the one-node preview scene is excluded');
assert.equal(teacherAsset.gltf.scene, 0, 'The active Teacher rig is normalized as the only runtime scene');
assert.ok(teacherBuildSource.includes('removedInactiveScenes')
  && teacherBuildSource.includes('gltf.scenes = [activeScene]')
  && teacherBuildSource.includes('Three.js GLTFLoader reduces one shared association Map'),
  'The Teacher build removes inactive preview scenes to preserve Three.js mesh associations');
const teacherSceneNodeIndices = new Set();
const visitTeacherNode = (nodeIndex) => {
  if (teacherSceneNodeIndices.has(nodeIndex)) return;
  teacherSceneNodeIndices.add(nodeIndex);
  for (const childIndex of teacherAsset.gltf.nodes[nodeIndex]?.children ?? []) visitTeacherNode(childIndex);
};
for (const rootNodeIndex of teacherAsset.gltf.scenes[0].nodes) visitTeacherNode(rootNodeIndex);
const teacherSceneMeshes = new Set([...teacherSceneNodeIndices]
  .map((nodeIndex) => teacherAsset.gltf.nodes[nodeIndex]?.mesh)
  .filter((meshIndex) => Number.isInteger(meshIndex)));
assert.equal(teacherSceneMeshes.size, 71, 'The retained scene includes every Teacher mesh and its associations');
assert.equal(teacherAsset.gltf.meshes.length, 71, 'Teacher mesh structure is unchanged');
assert.equal(teacherAsset.gltf.nodes.filter((node) => Number.isInteger(node.skin)).length, 71,
  'All 71 renderable Teacher meshes, including both ankle gaskets, are attached to the rig');
const requiredShoeNodes = [
  'NOVA_minimal_shoe_ankle_gasket_L',
  'NOVA_minimal_shoe_ankle_gasket_R',
  'NOVA_minimal_shoe_sole_L',
  'NOVA_minimal_shoe_sole_R',
  'NOVA_minimal_shoe_upper_L',
  'NOVA_minimal_shoe_upper_R',
];
for (const name of requiredShoeNodes) {
  const matches = [...teacherSceneNodeIndices]
    .map((nodeIndex) => teacherAsset.gltf.nodes[nodeIndex])
    .filter((node) => node?.name === name && Number.isInteger(node.mesh));
  assert.equal(matches.length, 1, name + ' exists exactly once in the active Teacher scene');
  assert.ok(Number.isInteger(matches[0].skin), name + ' is attached to the Teacher skin');
  const primitives = teacherAsset.gltf.meshes[matches[0].mesh]?.primitives ?? [];
  assert.ok(primitives.length > 0 && primitives.every((primitive) => (
    Number.isInteger(primitive.attributes?.JOINTS_0)
    && Number.isInteger(primitive.attributes?.WEIGHTS_0)
  )), name + ' retains complete joint and weight attributes');
}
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
assert.deepEqual(profiles.map((p) => p.shadowIntensity), [0.36, 0.29, 0.21, 0.07, 0]);
assert.ok(profiles.every((p) => p.faceAnimationRoles.length === 8), 'Teacher face and teaching expressions stay available');
assert.ok(profiles.every((p) => p.ambientIdleAnimation), 'Minimal quality keeps the low-frequency Teacher idle animation');
assert.doesNotMatch(source, /WEBGL_debug_renderer_info|WEBGL_lose_context/,
  'Hardware probing must not use the deprecated debug extension or deliberately destroy a WebGL context');
assert.ok(source.includes('gl.getParameter(gl.RENDERER)'),
  'Hardware probing must use the standard RENDERER enum');
assert.deepEqual(profiles.map((p) => p.boardPublishIntervalMs), [32, 36, 44, 56, 72]);
assert.deepEqual(profiles.map((p) => p.boardLayoutIntervalMs), [180, 210, 260, 360, 480]);
assert.ok(boardSource.includes('BOARD_TEXTURE_SCALES')
  && boardSource.includes('target.width !== source.width')
  && boardSource.includes('context.setTransform(textureScale'),
  'The digital board uploads a tier-sized texture instead of forcing 2048x1152 on every device');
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
  checks: 97,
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
