import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = resolve(root, 'shared/contracts/visual-contract.ts');
const targets = [
  'brain/src/contracts/visual-contract.ts',
  'renderer/src/visual-contract.ts',
  'board/src/visual-contract.ts',
];
for (const target of targets) {
  const destination = resolve(root, target);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}
console.log('Synchronized visual protocol v1 into Brain, Renderer, and Board packages.');
