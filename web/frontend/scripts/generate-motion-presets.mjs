import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(frontendRoot, '../..');
const manifest = JSON.parse(readFileSync(path.join(repoRoot, 'assets/ASSET_MANIFEST.json'), 'utf8'));
const records = new Map(manifest.assets.map((asset) => [asset.id, asset]));

// Only presets with a concrete UI placement are included in the shipped CSS.
const selected = [
  'nerdlyy-motion-page-fade-up',
  'nerdlyy-motion-dropdown-fade-slide-down',
];
const chunks = [
  '/* Generated from assets/ASSET_MANIFEST.json and assets/motion/presets. Do not edit by hand. */',
];

for (const id of selected) {
  const record = records.get(id);
  if (!record?.path) throw new Error(`Motion preset is missing from the asset manifest: ${id}`);
  const preset = JSON.parse(readFileSync(path.join(repoRoot, 'assets', record.path), 'utf8'));
  if (preset.id !== id || !preset.css?.class_name || !preset.css?.keyframes || !preset.css?.animation) {
    throw new Error(`Motion preset has an unexpected schema: ${id}`);
  }
  chunks.push(`/* ${id}: ${preset.description} */`);
  chunks.push(preset.css.keyframes);
  chunks.push(`.${preset.css.class_name} { animation: ${preset.css.animation} }`);
  if (preset.css.reduced_motion) chunks.push(preset.css.reduced_motion);
}

writeFileSync(path.join(frontendRoot, 'src/styles/motion-presets.css'), `${chunks.join('\n\n')}\n`);
console.log(`[MOTION] Generated ${selected.length} selected presets from the asset manifest.`);
