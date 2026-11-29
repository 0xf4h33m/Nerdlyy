import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const functionsRoot = join(repositoryRoot, '.vercel/output/functions');
let changedManifests = 0;
let removedReferences = 0;

function isLocalEnvPath(value) {
  return typeof value === 'string'
    && value.split(/[\\/]/u).some((segment) => /^\.env(?:\.|$)/u.test(segment));
}

async function visit(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const filePath = join(directory, entry.name);
    if (entry.isDirectory()) {
      await visit(filePath);
      continue;
    }
    if (entry.name !== '.vc-config.json') continue;

    const config = JSON.parse(await readFile(filePath, 'utf8'));
    const filePathMap = config.filePathMap;
    if (!filePathMap || typeof filePathMap !== 'object' || Array.isArray(filePathMap)) continue;

    let changed = false;
    for (const [sourcePath, targetPath] of Object.entries(filePathMap)) {
      if (!isLocalEnvPath(sourcePath) && !isLocalEnvPath(targetPath)) continue;
      delete filePathMap[sourcePath];
      removedReferences += 1;
      changed = true;
    }
    if (changed) {
      await writeFile(filePath, `${JSON.stringify(config, null, 2)}\n`);
      changedManifests += 1;
    }
  }
}

await visit(functionsRoot);
console.log(`Removed local environment file references from ${changedManifests} deployment manifests.`);
console.log(`Sanitized ${removedReferences} references; local environment file contents were not read or uploaded.`);
