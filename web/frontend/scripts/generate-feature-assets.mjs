import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(frontendRoot, '../..');
const assetsRoot = path.join(repoRoot, 'assets');
const frontendAssetRoot = path.join(frontendRoot, 'src/assets/repo-assets');
const manifest = JSON.parse(readFileSync(path.join(assetsRoot, 'ASSET_MANIFEST.json'), 'utf8'));
const records = new Map(manifest.assets.map((asset) => [asset.id, asset]));

const selections = {
  site: {
    pageLight: 'background-paper-dots',
    pageDark: 'background-navy-dots',
    heroLight: 'background-soft-blobs',
    heroDark: 'background-navy-arcs',
    featureLight: 'background-dual-tone-soft',
    featureDark: 'background-navy-gradient-surface',
    learningLight: 'background-graph-paper-fine',
    learningDark: 'background-navy-grid',
    mathsLight: 'background-graph-paper',
    physicsLight: 'background-wave-lines',
    developerLight: 'background-code-braces',
    developerDark: 'background-navy-waves',
    accountLight: 'background-warm-corner-glow',
    accountDark: 'background-navy-glow',
    sectionLight: 'background-pale-dots',
    ctaLight: 'background-ring-scatter',
    bannerLight: 'background-layered-curves',
    binaryGrid: 'background-binary-grid',
    plusGrid: 'background-plus-grid-blue',
    navyDeep: 'background-deep-navy-surface',
    profileCalendar: 'icon-calendar',
    profileCloud: 'icon-cloud',
    profileCamera: 'icon-camera',
    profileCheck: 'icon-check-circle',
    profileLogout: 'icon-logout',
    profileTranslate: 'icon-translate',
    profileArrowUpRight: 'icon-arrow-up-right',
    profileClose: 'icon-close',
    profileSparkles: 'icon-sparkles',
  },
  home: {
    paperDots: 'background-paper-dots',
    heroBackdrop: 'background-soft-blobs',
    sectionCurves: 'background-layered-curves',
    ctaBackdrop: 'background-ring-scatter',
    assistantChat: 'illustration-assistant-chat',
    assistantExplaining: 'illustration-assistant-explaining',
    assistantStepByStep: 'illustration-assistant-step-by-step',
  },
  python: {
    mistSurface: 'background-mist-surface',
    codeBraces: 'background-code-braces',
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
    codeReview: 'illustration-assistant-code-review',
  },
  arena: {
    dualToneSurface: 'background-dual-tone-soft',
    darkSurface: 'background-navy-arcs',
    groupProject: 'illustration-group-project',
  },
  room: {
    navyRadial: 'background-navy-radial',
    activityWave: 'nerdlyy-anim-css-pulse-bars-wave-svg',
  },
  motion: {
    routeLoadingRing: 'nerdlyy-anim-pulsing-dot-ring-svg',
    pathEmptyBreathing: 'nerdlyy-anim-breathing-blob-svg',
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
    const relativeAssetPath = asset.path.replace(/^\/?assets\//, '');
    const absolutePath = path.join(frontendAssetRoot, relativeAssetPath);
    if (!existsSync(absolutePath)) {
      const sourcePath = path.join(assetsRoot, relativeAssetPath);
      if (!existsSync(sourcePath)) throw new Error(`Missing canonical asset file for ${assetId}: ${sourcePath}`);
      mkdirSync(path.dirname(absolutePath), { recursive: true });
      copyFileSync(sourcePath, absolutePath);
    }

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
