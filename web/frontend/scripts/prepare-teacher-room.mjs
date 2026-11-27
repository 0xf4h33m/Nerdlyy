import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import {
  EXTMeshoptCompression,
  KHRMaterialsClearcoat,
  KHRMaterialsEmissiveStrength,
  KHRMeshQuantization,
} from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(projectRoot, '../../assets/3d/characters/teacher/all/teacher.glb');
const outputPath = resolve(projectRoot, 'public/generated/teacher-room.glb');
const decoderSourcePath = resolve(projectRoot, 'node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');
const decoderOutputPath = resolve(projectRoot, 'public/generated/meshopt-decoder.js');
const source = await readFile(sourcePath);

if (source.toString('ascii', 0, 4) !== 'glTF' || source.readUInt32LE(4) !== 2) {
  throw new Error('Teacher source must be a binary glTF 2.0 file.');
}

const jsonLength = source.readUInt32LE(12);
const jsonType = source.readUInt32LE(16);
if (jsonType !== 0x4e4f534a) throw new Error('Teacher source is missing its glTF JSON chunk.');

const gltfJson = JSON.parse(source.toString('utf8', 20, 20 + jsonLength));
let repairedNodeCount = 0;

for (const node of gltfJson.nodes ?? []) {
  if (typeof node.skin !== 'number' || typeof node.mesh !== 'number') continue;
  const primitives = gltfJson.meshes?.[node.mesh]?.primitives ?? [];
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
    throw new Error(`Teacher mesh ${node.mesh} mixes skinned and unskinned primitives.`);
  }
}

if (!repairedNodeCount) throw new Error('Expected to find Teacher’s unweighted static mesh.');

const json = Buffer.from(JSON.stringify(gltfJson), 'utf8');
const paddedJsonLength = Math.ceil(json.length / 4) * 4;
const jsonChunk = Buffer.alloc(paddedJsonLength, 0x20);
json.copy(jsonChunk);
const binaryChunkOffset = 20 + jsonLength;
const chunksAfterJson = source.subarray(binaryChunkOffset);
const repairedOutput = Buffer.alloc(12 + 8 + jsonChunk.length + chunksAfterJson.length);
repairedOutput.write('glTF', 0, 'ascii');
repairedOutput.writeUInt32LE(2, 4);
repairedOutput.writeUInt32LE(repairedOutput.length, 8);
repairedOutput.writeUInt32LE(jsonChunk.length, 12);
repairedOutput.writeUInt32LE(jsonType, 16);
jsonChunk.copy(repairedOutput, 20);
chunksAfterJson.copy(repairedOutput, 20 + jsonChunk.length);

const io = new NodeIO().registerExtensions([
  EXTMeshoptCompression,
  KHRMaterialsClearcoat,
  KHRMaterialsEmissiveStrength,
  KHRMeshQuantization,
]).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});
const optimizedDocument = await io.readBinary(repairedOutput);
await MeshoptEncoder.ready;
await optimizedDocument.transform(meshopt({
  encoder: MeshoptEncoder,
  level: 'high',
  quantizePosition: 16,
  quantizeNormal: 16,
  quantizeTexcoord: 16,
  quantizeColor: 16,
  quantizeWeight: 16,
  quantizeGeneric: 16,
}));
const compressed = await io.writeBinary(optimizedDocument);

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, compressed);
const decoderModule = await readFile(decoderSourcePath, 'utf8');
const decoderScript = decoderModule.replace(/\nexport \{ MeshoptDecoder \};\s*$/u, '\nself.MeshoptDecoder = MeshoptDecoder;\n');
if (decoderScript === decoderModule) throw new Error('Meshopt decoder output format changed; review the decoder export before publishing.');
await writeFile(decoderOutputPath, decoderScript);
console.log(`Prepared Teacher room model from original source; repaired ${repairedNodeCount} invalid static skin binding and compressed ${(source.length / 1024 / 1024).toFixed(2)} MB to ${(compressed.byteLength / 1024 / 1024).toFixed(2)} MB.`);
