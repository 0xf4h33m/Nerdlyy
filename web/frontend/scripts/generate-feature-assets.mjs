import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(frontendRoot, '../..');
const assetsRoot = path.join(repoRoot, 'assets');
const manifest = JSON.parse(readFileSync(path.join(assetsRoot, 'ASSET_MANIFEST.json'), 'utf8'));
const records = new Map(manifest.assets.map((asset) => [asset.id, asset]));

const selections = {
  home: {
    paperDots: 'background-paper-dots',
    assistantChat: 'illustration-assistant-chat',
    assistantExplaining: 'illustration-assistant-explaining',
    assistantStepByStep: 'illustration-assistant-step-by-step',
  },
  python: {
    mistSurface: 'background-mist-surface',
    graphPaper: 'background-graph-paper-fine',
    workedExample: 'illustration-worked-example',
    variableBox: 'edu-prog-variable-box',
    arrayIndex: 'edu-prog-array-index',
    conditionalFlow: 'edu-fc-if-else',
    loopFlow: 'edu-fc-for-loop',
  },
  labs: {
    codeBraces: 'background-code-braces',
    practiceQuestion: 'illustration-practice-question',
    passFailFlow: 'edu-fc-if-else',
    successCheck: 'nerdlyy-anim-bouncing-check-svg',
  },
  studio: {
    codeBraces: 'background-code-braces',
    blinkingCursor: 'nerdlyy-anim-blinking-cursor-svg',
  },
  arena: {
    dualToneSurface: 'background-dual-tone-soft',
    groupProject: 'illustration-group-project',
  },
  room: {
    navyRadial: 'background-navy-radial',
    activityWave: 'nerdlyy-anim-css-pulse-bars-wave-svg',
  },
};

const outputDir = path.join(frontendRoot, 'src/assets/generated/feature-assets');
mkdirSync(outputDir, { recursive: true });

for (const [feature, names] of Object.entries(selections)) {
  const imports = [];
  const exports = [];

  for (const [name, assetId] of Object.entries(names)) {
    const asset = records.get(assetId);
    if (!asset) throw new Error(`Unknown asset ID: ${assetId}`);
    if (asset.status !== 'approved') throw new Error(`Asset is not approved: ${assetId}`);
    const absolutePath = path.join(assetsRoot, asset.path);
    if (!existsSync(absolutePath)) throw new Error(`Missing asset file for ${assetId}: ${absolutePath}`);

    const importName = `asset${imports.length}`;
    let relativePath = path.relative(outputDir, absolutePath).split(path.sep).join('/');
    if (!relativePath.startsWith('.')) relativePath = `./${relativePath}`;
    imports.push(`import ${importName} from '${relativePath}';`);
    exports.push(`  ${name}: ${importName}.src,`);
  }

  const source = [
    '// Generated from assets/ASSET_MANIFEST.json. Do not edit by hand.',
    ...imports,
    '',
    `export const ${feature}FeatureAssets = {`,
    ...exports,
    '} as const;',
    '',
  ].join('\n');
  writeFileSync(path.join(outputDir, `${feature}Assets.generated.ts`), source);
}

console.log(`Generated ${Object.keys(selections).length} route asset bundles from ${manifest.assets.length} manifest records.`);
