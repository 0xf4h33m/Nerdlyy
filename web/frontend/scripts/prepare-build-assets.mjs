import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repoRoot = resolve(frontendRoot, '../..');
const teacherSource = resolve(repoRoot, 'assets/3d/characters/teacher/all/teacher.glb');
const assetManifest = resolve(repoRoot, 'assets/ASSET_MANIFEST.json');
const generatedAssets = resolve(frontendRoot, 'src/assets/generated/feature-assets');
const teacherRuntime = resolve(frontendRoot, 'public/generated/teacher-room-v2.glb');
const meshoptDecoder = resolve(frontendRoot, 'public/generated/meshopt-decoder.js');
const useCheckedInAssets = process.env.VERCEL === '1' || !existsSync(teacherSource) || !existsSync(assetManifest);

if (!useCheckedInAssets) {
  const teacherPipeline = resolve(frontendRoot, 'scripts/prepare-teacher-room.mjs');
  const decoderSource = resolve(frontendRoot, 'node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');
  const cacheFile = resolve(frontendRoot, 'node_modules/.cache/nerdlyy-teacher-room-assets.json');
  const teacherOutputs = [
    resolve(frontendRoot, 'public/generated/teacher-room.glb'),
    resolve(frontendRoot, 'public/generated/teacher-room-efficient.glb'),
    resolve(frontendRoot, 'public/generated/meshopt-decoder.js'),
  ];
  const fingerprintFiles = [
    teacherSource,
    teacherPipeline,
    decoderSource,
    resolve(frontendRoot, 'package.json'),
    resolve(frontendRoot, 'package-lock.json'),
  ].filter(existsSync);
  const hashFile = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');
  const fingerprint = createHash('sha256');
  fingerprint.update(process.versions.node).update(String.fromCharCode(0))
    .update(process.platform).update(String.fromCharCode(0)).update(process.arch);
  for (const path of fingerprintFiles) fingerprint.update(path).update(String.fromCharCode(0)).update(readFileSync(path));
  const inputFingerprint = fingerprint.digest('hex');
  const outputHashes = () => Object.fromEntries(teacherOutputs.map((path) => [path, hashFile(path)]));

  let cached = null;
  try { cached = JSON.parse(readFileSync(cacheFile, 'utf8')); } catch { /* Cache miss: rebuild and refresh it. */ }
  const outputsExist = teacherOutputs.every(existsSync);
  const outputsMatch = outputsExist && cached?.outputs
    && teacherOutputs.every((path) => cached.outputs[path] === hashFile(path));
  const teacherAssetsFresh = cached?.version === 1
    && cached.inputFingerprint === inputFingerprint
    && outputsMatch;

  if (!teacherAssetsFresh) {
    execFileSync(process.execPath, ['scripts/prepare-teacher-room.mjs'], {
      cwd: frontendRoot,
      stdio: 'inherit',
    });
    mkdirSync(resolve(frontendRoot, 'node_modules/.cache'), { recursive: true });
    writeFileSync(cacheFile, JSON.stringify({
      version: 1,
      inputFingerprint,
      outputs: outputHashes(),
    }, null, 2) + String.fromCharCode(10));
    console.log('[BUILD_ASSETS] Prepared Teacher runtime assets and refreshed the local cache.');
  } else {
    console.log('[BUILD_ASSETS] Teacher source, optimizer, dependencies and runtime outputs are unchanged; skipped GLB optimization.');
  }

  execFileSync(process.execPath, ['scripts/generate-feature-assets.mjs'], {
    cwd: frontendRoot,
    stdio: 'inherit',
  });
  console.log('[BUILD_ASSETS] Prepared assets from the full local repository.');
} else {
  const requiredFeatureBundles = [
    'arenaAssets.generated.ts',
    'homeAssets.generated.ts',
    'labsAssets.generated.ts',
    'pythonAssets.generated.ts',
    'roomAssets.generated.ts',
    'siteAssets.generated.ts',
    'studioAssets.generated.ts',
  ];
  const missingBundles = requiredFeatureBundles.filter((name) => !existsSync(resolve(generatedAssets, name)));
  if (missingBundles.length) {
    throw new Error(`Vercel build is missing checked-in feature asset bundles: ${missingBundles.join(', ')}`);
  }
  for (const [name, path] of [
    ['Teacher V2 runtime GLB', teacherRuntime],
    ['Meshopt decoder', meshoptDecoder],
  ]) {
    if (!existsSync(path)) throw new Error(`Vercel build is missing ${name}: ${path}`);
  }
  console.log('[BUILD_ASSETS] Using checked-in feature bundles and Teacher V2 runtime assets; repository-root source assets are not part of the Vercel root directory.');
}

// Apply the same deterministic runtime optimization to local and Vercel builds.
// This is idempotent: already-optimized GLBs are validated and left untouched.
execFileSync(process.execPath, ['scripts/prepare-classroom-runtime-assets.mjs'], {
  cwd: frontendRoot,
  stdio: 'inherit',
});
