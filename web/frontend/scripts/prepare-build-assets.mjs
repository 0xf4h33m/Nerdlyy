import { existsSync } from 'node:fs';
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
  execFileSync(process.execPath, ['scripts/prepare-teacher-room.mjs'], {
    cwd: frontendRoot,
    stdio: 'inherit',
  });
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
