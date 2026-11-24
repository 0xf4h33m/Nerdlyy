import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(projectRoot, '../../assets/3d/characters/nova/all/teacher.glb');
const outputPath = resolve(projectRoot, 'public/generated/nova-room.glb');
const source = await readFile(sourcePath);

if (source.toString('ascii', 0, 4) !== 'glTF' || source.readUInt32LE(4) !== 2) {
  throw new Error('NOVA source must be a binary glTF 2.0 file.');
}

const jsonLength = source.readUInt32LE(12);
const jsonType = source.readUInt32LE(16);
if (jsonType !== 0x4e4f534a) throw new Error('NOVA source is missing its glTF JSON chunk.');

const document = JSON.parse(source.toString('utf8', 20, 20 + jsonLength));
let repairedNodeCount = 0;

for (const node of document.nodes ?? []) {
  if (typeof node.skin !== 'number' || typeof node.mesh !== 'number') continue;
  const primitives = document.meshes?.[node.mesh]?.primitives ?? [];
  if (!primitives.length) continue;

  const hasSkinAttributes = primitives.map(({ attributes = {} }) => (
    'JOINTS_0' in attributes || 'WEIGHTS_0' in attributes
  ));
  if (hasSkinAttributes.every((hasAttributes) => !hasAttributes)) {
    // This source has one static shoe gasket tagged with the character skin but
    // no joint/weight attributes. Keeping it as a static mesh preserves its
    // original geometry and materials while avoiding a Three.js loader crash.
    delete node.skin;
    repairedNodeCount += 1;
  } else if (hasSkinAttributes.some((hasAttributes) => !hasAttributes)) {
    throw new Error(`NOVA mesh ${node.mesh} mixes skinned and unskinned primitives.`);
  }
}

if (!repairedNodeCount) throw new Error('Expected to find NOVA’s unweighted static mesh.');

const json = Buffer.from(JSON.stringify(document), 'utf8');
const paddedJsonLength = Math.ceil(json.length / 4) * 4;
const jsonChunk = Buffer.alloc(paddedJsonLength, 0x20);
json.copy(jsonChunk);
const binaryChunkOffset = 20 + jsonLength;
const chunksAfterJson = source.subarray(binaryChunkOffset);
const output = Buffer.alloc(12 + 8 + jsonChunk.length + chunksAfterJson.length);
output.write('glTF', 0, 'ascii');
output.writeUInt32LE(2, 4);
output.writeUInt32LE(output.length, 8);
output.writeUInt32LE(jsonChunk.length, 12);
output.writeUInt32LE(jsonType, 16);
jsonChunk.copy(output, 20);
chunksAfterJson.copy(output, 20 + jsonChunk.length);

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, output);
console.log(`Prepared NOVA room model from source; repaired ${repairedNodeCount} invalid static skin binding.`);
