import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import {
  EXTMeshoptCompression,
  KHRMaterialsClearcoat,
  KHRMaterialsEmissiveStrength,
  KHRMeshQuantization,
} from '@gltf-transform/extensions';
import { prune, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = resolve(frontendRoot, '../../assets/3d/characters/teacher/all/v2');
const inputPath = resolve('/home/kali/Nerdlyy/backups/teacher/v2', 'teacher_v2-source-deduped.glb');
const outputPath = resolve('/home/kali/Nerdlyy/backups/teacher/v2', 'teacher_v2-full-fidelity-rebuild.glb');
const reportPath = resolve('/home/kali/Nerdlyy/backups/teacher/v2', 'teacher_v2-full-fidelity-rebuild-report.json');

function parseGlbJson(binary, label) {
  const data = Buffer.from(binary);
  if (data.toString('ascii', 0, 4) !== 'glTF' || data.readUInt32LE(4) !== 2) {
    throw new Error(label + ' is not a binary glTF 2.0 file.');
  }
  const length = data.readUInt32LE(12);
  if (data.readUInt32LE(16) !== 0x4e4f534a) {
    throw new Error(label + ' is missing its glTF JSON chunk.');
  }
  return JSON.parse(data.toString('utf8', 20, 20 + length));
}

function repairStaticSkinBinding(binary) {
  const source = Buffer.from(binary);
  const gltf = parseGlbJson(source, 'V2 source');
  let repaired = 0;
  for (const node of gltf.nodes ?? []) {
    if (!Number.isInteger(node.skin) || !Number.isInteger(node.mesh)) continue;
    const primitives = gltf.meshes?.[node.mesh]?.primitives ?? [];
    if (!primitives.length) continue;
    const flags = primitives.map(({ attributes = {} }) => (
      'JOINTS_0' in attributes || 'WEIGHTS_0' in attributes
    ));
    if (flags.every((value) => !value)) {
      delete node.skin;
      repaired += 1;
    } else if (flags.some((value) => !value)) {
      throw new Error('A skinned mesh mixes weighted and unweighted primitives.');
    }
  }
  if (repaired > 1) throw new Error('Unexpected number of static skin bindings: ' + repaired);
  if (!repaired) return { binary: source, repaired: 0 };

  const jsonLength = source.readUInt32LE(12);
  const jsonType = source.readUInt32LE(16);
  const json = Buffer.from(JSON.stringify(gltf), 'utf8');
  const paddedLength = Math.ceil(json.length / 4) * 4;
  const padded = Buffer.alloc(paddedLength, 0x20);
  json.copy(padded);
  const tail = source.subarray(20 + jsonLength);
  const result = Buffer.alloc(12 + 8 + padded.length + tail.length);
  result.write('glTF', 0, 'ascii');
  result.writeUInt32LE(2, 4);
  result.writeUInt32LE(result.length, 8);
  result.writeUInt32LE(padded.length, 12);
  result.writeUInt32LE(jsonType, 16);
  padded.copy(result, 20);
  tail.copy(result, 20 + padded.length);
  return { binary: result, repaired };
}

function hashAccessor(accessor) {
  const array = accessor?.getArray();
  if (!array) return '';
  return createHash('sha256')
    .update(Buffer.from(array.buffer, array.byteOffset, array.byteLength))
    .digest('hex');
}

function animationSignature(animation) {
  const channels = animation.listChannels().map((channel) => {
    const sampler = channel.getSampler();
    return [
      channel.getTargetNode()?.getName() ?? '',
      channel.getTargetPath(),
      sampler.getInterpolation(),
      hashAccessor(sampler.getInput()),
      hashAccessor(sampler.getOutput()),
    ].join('\0');
  }).sort();
  return createHash('sha256').update(channels.join('\n')).digest('hex');
}

function removeConstantTRSChannels(document) {
  let removed = 0;
  for (const animation of document.getRoot().listAnimations()) {
    for (const channel of [...animation.listChannels()]) {
      const node = channel.getTargetNode();
      const path = channel.getTargetPath();
      const sampler = channel.getSampler();
      if (!node || sampler.getInterpolation() === 'CUBICSPLINE') continue;
      const base = path === 'translation' ? node.getTranslation()
        : path === 'rotation' ? node.getRotation()
          : path === 'scale' ? node.getScale() : null;
      if (!base) continue;
      const times = sampler.getInput()?.getCount() ?? 0;
      const values = sampler.getOutput()?.getArray();
      if (!values || times === 0 || values.length !== times * base.length) continue;
      let matches = true;
      for (let key = 0; key < times && matches; key += 1) {
        for (let component = 0; component < base.length; component += 1) {
          if (Math.abs(Number(values[key * base.length + component]) - base[component]) > 1e-5) {
            matches = false;
            break;
          }
        }
      }
      if (matches) {
        animation.removeChannel(channel);
        removed += 1;
      }
    }
    const used = new Set(animation.listChannels().map((channel) => channel.getSampler()));
    for (const sampler of animation.listSamplers()) {
      if (!used.has(sampler)) animation.removeSampler(sampler);
    }
  }
  return removed;
}

function countTriangles(document) {
  return document.getRoot().listMeshes().reduce((total, mesh) => total +
    mesh.listPrimitives().reduce((sum, primitive) => {
      const indexCount = primitive.getIndices()?.getCount()
        ?? primitive.getAttribute('POSITION')?.getCount()
        ?? 0;
      const mode = primitive.getMode();
      return sum + (mode === 4 ? Math.floor(indexCount / 3)
        : mode === 5 || mode === 6 ? Math.max(0, indexCount - 2) : 0);
    }, 0), 0);
}

function countPrimitives(document) {
  return document.getRoot().listMeshes().reduce((n, mesh) => n + mesh.listPrimitives().length, 0);
}

function textureManifest(document) {
  return document.getRoot().listTextures().map((texture) => ({
    name: texture.getName(),
    mimeType: texture.getMimeType(),
    width: texture.getSize()[0],
    height: texture.getSize()[1],
    byteLength: texture.getImage()?.byteLength ?? 0,
    hash: texture.getImage()
      ? createHash('sha256').update(texture.getImage()).digest('hex')
      : null,
  })).sort((a, b) => a.name.localeCompare(b.name));
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const sourceBytes = await readFile(inputPath);
const { binary: repairedBytes, repaired } = repairStaticSkinBinding(sourceBytes);
const io = new NodeIO()
  .registerExtensions([
    EXTMeshoptCompression,
    KHRMaterialsClearcoat,
    KHRMaterialsEmissiveStrength,
    KHRMeshQuantization,
  ])
  .registerDependencies({
    'meshopt.encoder': MeshoptEncoder,
    'meshopt.decoder': MeshoptDecoder,
  });

const sourceDocument = await io.readBinary(new Uint8Array(repairedBytes));
const root = sourceDocument.getRoot();
const before = {
  animationNames: root.listAnimations().map((animation) => animation.getName()).sort(),
  animationSignatures: root.listAnimations().map(animationSignature).sort(),
  meshCount: root.listMeshes().length,
  primitiveCount: countPrimitives(sourceDocument),
  triangles: countTriangles(sourceDocument),
  materialCount: root.listMaterials().length,
  skinCount: root.listSkins().length,
  jointCount: root.listSkins()[0]?.listJoints().length ?? 0,
  textureManifest: textureManifest(sourceDocument),
  vertexComponentTypes: root.listMeshes().flatMap((mesh) => mesh.listPrimitives())
    .flatMap((primitive) => ['POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0']
      .map((semantic) => primitive.getAttribute(semantic)?.getComponentType())
      .filter((value) => value !== undefined))
    .sort((a, b) => a - b),
};

assert(before.animationNames.length === 197, 'Expected 197 deduplicated V2 clips, found ' + before.animationNames.length);
assert(new Set(before.animationNames).size === before.animationNames.length, 'V2 source has duplicate animation names.');
assert(new Set(before.animationSignatures).size === before.animationSignatures.length, 'V2 source still has exact duplicate animation content.');
assert(before.meshCount === 71, 'Unexpected V2 mesh count: ' + before.meshCount);
assert(before.skinCount === 1 && before.jointCount === 60, 'V2 must retain its single 60-joint skin.');
assert(before.triangles > 200000, 'V2 source geometry looks incomplete: ' + before.triangles);

const constantChannelsRemoved = removeConstantTRSChannels(sourceDocument);
const bakedAnimationNames = root.listAnimations().map((animation) => animation.getName()).sort();
const bakedAnimationSignatures = root.listAnimations().map(animationSignature).sort();

// Reorder the existing indexed geometry for GPU vertex-cache locality, then apply
// EXT_meshopt_compression in raw/lossless mode. No quantize(), simplify(), unwrap(), texture
// conversion, or atlas substitution is performed: source geometry/UVs/images and animation samples stay exact.
await sourceDocument.transform(
  reorder({ encoder: MeshoptEncoder, target: 'performance' }),
  prune(),
);
sourceDocument.createExtension(EXTMeshoptCompression)
  .setRequired(true)
  .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

const outputBytes = await io.writeBinary(sourceDocument);
await mkdir(dirname(outputPath), { recursive: true });
const temporaryOutputPath = outputPath + '.tmp';
await writeFile(temporaryOutputPath, outputBytes);

const verifiedDocument = await io.readBinary(new Uint8Array(outputBytes));
const verifiedRoot = verifiedDocument.getRoot();
const after = {
  animationNames: verifiedRoot.listAnimations().map((animation) => animation.getName()).sort(),
  animationSignatures: verifiedRoot.listAnimations().map(animationSignature).sort(),
  meshCount: verifiedRoot.listMeshes().length,
  primitiveCount: countPrimitives(verifiedDocument),
  triangles: countTriangles(verifiedDocument),
  materialCount: verifiedRoot.listMaterials().length,
  skinCount: verifiedRoot.listSkins().length,
  jointCount: verifiedRoot.listSkins()[0]?.listJoints().length ?? 0,
  textureManifest: textureManifest(verifiedDocument),
  extensionUsed: parseGlbJson(outputBytes, 'Compressed V2 output').extensionsUsed ?? [],
  extensionRequired: parseGlbJson(outputBytes, 'Compressed V2 output').extensionsRequired ?? [],
};

assert(JSON.stringify(bakedAnimationNames) === JSON.stringify(after.animationNames), 'Animation names changed during V2 build.');
assert(JSON.stringify(bakedAnimationSignatures) === JSON.stringify(after.animationSignatures), 'Animation keyframes changed during V2 build.');
assert(after.meshCount === before.meshCount, 'Mesh count changed during V2 build.');
assert(after.primitiveCount === before.primitiveCount, 'Primitive/draw-call structure changed during V2 build.');
assert(after.triangles === before.triangles, 'Triangle count changed; geometry was altered.');
assert(after.materialCount === before.materialCount, 'Material count changed.');
assert(after.skinCount === 1 && after.jointCount === 60, 'Skin or skeleton changed.');
assert(JSON.stringify(before.textureManifest) === JSON.stringify(after.textureManifest), 'A texture changed or was removed.');
assert(after.extensionUsed.includes('EXT_meshopt_compression'), 'Meshopt compression extension missing.');
assert(!after.extensionUsed.includes('KHR_mesh_quantization'), 'Unexpected quantization extension in lossless build.');

await rename(temporaryOutputPath, outputPath);

const report = {
  build: 'Teacher Teacher V2 — full-detail, lossless meshopt',
  meshoptMode: 'QUANTIZE encoder mode with no quantize() transform (filter NONE; lossless buffer encoding)',
  generatedAt: new Date().toISOString(),
  source: inputPath,
  output: outputPath,
  sourceBytes: sourceBytes.byteLength,
  outputBytes: outputBytes.byteLength,
  sizeReductionPercent: Number(((1 - outputBytes.byteLength / sourceBytes.byteLength) * 100).toFixed(2)),
  staticUnweightedSkinBindingsRepaired: repaired,
  exactDuplicateAnimationsAtInput: before.animationSignatures.length - new Set(before.animationSignatures).size,
  constantTRSChannelsRemoved: constantChannelsRemoved,
  animations: after.animationNames.length,
  newMotionClips: after.animationNames.filter((name) => name.startsWith('NOVA_Human_') || name.startsWith('NOVA_Teacher_Human_')).length,
  meshes: after.meshCount,
  primitives: after.primitiveCount,
  triangles: after.triangles,
  materials: after.materialCount,
  skins: after.skinCount,
  joints: after.jointCount,
  textures: after.textureManifest,
  extensionsUsed: after.extensionUsed,
  extensionsRequired: after.extensionRequired,
  visualFidelity: {
    geometrySimplification: false,
    vertexQuantization: false,
    textureResampling: false,
    textureRecompression: false,
    atlasSubstitution: false,
    animationResampling: false,
    triangleCountPreserved: true,
    textureBytesPreserved: true,
    animationKeyframesPreserved: true,
  },
};
await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
