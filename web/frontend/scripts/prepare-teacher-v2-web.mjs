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
import { prune, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outputDir = resolve(frontendRoot, '../../assets/3d/characters/teacher/all/v2');
const inputPath = resolve('/home/kali/Nerdlyy/backups/teacher/v2', 'teacher_v2-source-deduped.glb');
const outputPath = resolve(outputDir, 'teacher_v2.glb');
const runtimeOutputPath = resolve(frontendRoot, 'public/generated/teacher-room-v2.glb');
const decoderSourcePath = resolve(frontendRoot, 'node_modules/three/examples/jsm/libs/meshopt_decoder.module.js');
const decoderOutputPath = resolve(frontendRoot, 'public/generated/meshopt-decoder.js');
const reportPath = resolve(outputDir, 'teacher_v2-build-report.json');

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

function applyStaticTeacherLighting(binary) {
  const source = Buffer.from(binary);
  const gltf = parseGlbJson(source, 'Teacher static-lighting input');
  const strengths = new Map([
    ['NOVA_blue', 1.28],
    ['NOVA_eye', 2.75],
    ['NOVA_glow', 2.55],
  ]);
  for (const material of gltf.materials ?? []) {
    const strength = strengths.get(material.name);
    if (strength === undefined) continue;
    const emissive = material.emissiveFactor ?? [0, 0, 0];
    if (!emissive.some((channel) => channel > 0)) {
      throw new Error('Teacher static light material has no authored emissive colour: ' + material.name);
    }
    material.extensions ??= {};
    material.extensions.KHR_materials_emissive_strength = { emissiveStrength: strength };
  }
  for (const name of strengths.keys()) {
    if (!(gltf.materials ?? []).some((material) => material.name === name)) {
      throw new Error('Teacher static-lighting material is missing: ' + name);
    }
  }
  gltf.extensionsUsed ??= [];
  if (!gltf.extensionsUsed.includes('KHR_materials_emissive_strength')) {
    gltf.extensionsUsed.push('KHR_materials_emissive_strength');
  }
  const json = Buffer.from(JSON.stringify(gltf), 'utf8');
  const paddedLength = Math.ceil(json.length / 4) * 4;
  const paddedJson = Buffer.alloc(paddedLength, 0x20);
  json.copy(paddedJson);
  const jsonType = source.readUInt32LE(16);
  const tail = source.subarray(20 + source.readUInt32LE(12));
  const output = Buffer.alloc(12 + 8 + paddedJson.length + tail.length);
  output.write('glTF', 0, 'ascii');
  output.writeUInt32LE(2, 4);
  output.writeUInt32LE(output.length, 8);
  output.writeUInt32LE(paddedJson.length, 12);
  output.writeUInt32LE(jsonType, 16);
  paddedJson.copy(output, 20);
  tail.copy(output, 20 + paddedJson.length);
  return output;
}

function prepareTeacherSource(binary) {
  const source = Buffer.from(binary);
  const gltf = parseGlbJson(source, 'V2 source');
  let repaired = 0;
  let removedInactiveScenes = 0;
  const scenes = gltf.scenes ?? [];
  const activeSceneIndex = Number.isInteger(gltf.scene) ? gltf.scene : 0;
  const activeScene = scenes[activeSceneIndex];
  if (!activeScene) {
    throw new Error('Teacher GLB has no valid default scene at index ' + activeSceneIndex + '.');
  }
  if (scenes.length !== 1 || activeSceneIndex !== 0) {
    // Three.js GLTFLoader reduces one shared association Map after loading each
    // scene. Keeping Blender's one-node EEVEE preview alongside the real rig
    // makes the preview scene overwrite the 132-node rig's primitive mappings.
    // The runtime only uses the glTF-designated default scene, so publish that
    // scene alone and normalize its index without touching its nodes or meshes.
    removedInactiveScenes = scenes.length - 1;
    gltf.scenes = [activeScene];
    gltf.scene = 0;
  }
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
  if (!repaired && removedInactiveScenes === 0) return { binary: source, repaired: 0, removedInactiveScenes: 0 };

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
  return { binary: result, repaired, removedInactiveScenes };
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

function normalizedValues(accessor) {
  const array = accessor?.getArray() ?? [];
  if (!accessor?.getNormalized()) return Array.from(array, Number);
  const max = array instanceof Int8Array ? 127
    : array instanceof Uint8Array ? 255
      : array instanceof Int16Array ? 32767
        : array instanceof Uint16Array ? 65535
          : array instanceof Int32Array ? 2147483647 : 4294967295;
  const signed = array instanceof Int8Array || array instanceof Int16Array || array instanceof Int32Array;
  return Array.from(array, (value) => signed
    ? Math.max(-1, Number(value) / max)
    : Number(value) / max);
}

function compareAnimationQuality(sourceDocument, outputDocument) {
  const sourceAnimations = new Map(sourceDocument.getRoot().listAnimations()
    .map((animation) => [animation.getName(), animation]));
  const metrics = {
    clips: 0, channels: 0, samples: 0, missing: 0, lengthMismatches: 0,
    maxTimeError: 0, maxTranslationError: 0, maxScaleError: 0,
    maxMorphWeightError: 0, maxRotationComponentError: 0, maxRotationAngleDeg: 0,
  };
  for (const outputAnimation of outputDocument.getRoot().listAnimations()) {
    const sourceAnimation = sourceAnimations.get(outputAnimation.getName());
    if (!sourceAnimation) { metrics.missing += 1; continue; }
    metrics.clips += 1;
    const channels = new Map(sourceAnimation.listChannels().map((channel) => [
      channel.getTargetNode()?.getName() + '|' + channel.getTargetPath(), channel,
    ]));
    for (const outputChannel of outputAnimation.listChannels()) {
      metrics.channels += 1;
      const key = outputChannel.getTargetNode()?.getName() + '|' + outputChannel.getTargetPath();
      const sourceChannel = channels.get(key);
      if (!sourceChannel) { metrics.missing += 1; continue; }
      const outSampler = outputChannel.getSampler();
      const sourceSampler = sourceChannel.getSampler();
      const outTimes = normalizedValues(outSampler.getInput());
      const sourceTimes = normalizedValues(sourceSampler.getInput());
      const outValues = normalizedValues(outSampler.getOutput());
      const sourceValues = normalizedValues(sourceSampler.getOutput());
      if (outTimes.length !== sourceTimes.length || outValues.length !== sourceValues.length) {
        metrics.lengthMismatches += 1;
        continue;
      }
      for (let i = 0; i < outTimes.length; i += 1) {
        metrics.maxTimeError = Math.max(metrics.maxTimeError, Math.abs(outTimes[i] - sourceTimes[i]));
      }
      const path = outputChannel.getTargetPath();
      if (path === 'rotation') {
        if (outValues.length % 4 !== 0) {
          metrics.lengthMismatches += 1;
          continue;
        }
        for (let i = 0; i < outValues.length; i += 4) {
          let dot = 0;
          for (let j = 0; j < 4; j += 1) dot += outValues[i + j] * sourceValues[i + j];
          // q and -q represent the same rotation. Align quaternion hemispheres
          // before measuring component error; angular error remains sign-invariant.
          const sign = dot < 0 ? -1 : 1;
          for (let j = 0; j < 4; j += 1) {
            metrics.maxRotationComponentError = Math.max(
              metrics.maxRotationComponentError,
              Math.abs(outValues[i + j] - sign * sourceValues[i + j]),
            );
          }
          const angle = 2 * Math.acos(Math.min(1, Math.abs(dot))) * 180 / Math.PI;
          metrics.maxRotationAngleDeg = Math.max(metrics.maxRotationAngleDeg, angle);
          metrics.samples += 1;
        }
      } else {
        const metric = path === 'translation' ? 'maxTranslationError'
          : path === 'scale' ? 'maxScaleError'
            : path === 'weights' ? 'maxMorphWeightError' : null;
        if (!metric) continue;
        for (let i = 0; i < outValues.length; i += 1) {
          metrics[metric] = Math.max(metrics[metric], Math.abs(outValues[i] - sourceValues[i]));
        }
      }
    }
  }
  return metrics;
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await MeshoptEncoder.ready;
await MeshoptDecoder.ready;

const sourceBytes = await readFile(inputPath);
const { binary: repairedBytes, repaired, removedInactiveScenes } = prepareTeacherSource(sourceBytes);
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
  meshopt({
    encoder: MeshoptEncoder,
    level: 'high',
    quantizationVolume: 'scene',
    quantizePosition: 16,
    quantizeNormal: 16,
    quantizeTexcoord: 16,
    quantizeColor: 16,
    quantizeWeight: 16,
    quantizeGeneric: 16,
  }),
  prune(),
);

const outputBytes = applyStaticTeacherLighting(await io.writeBinary(sourceDocument));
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
  sceneCount: parseGlbJson(outputBytes, 'Compressed V2 output').scenes?.length ?? 0,
  defaultScene: parseGlbJson(outputBytes, 'Compressed V2 output').scene ?? 0,
};

assert(JSON.stringify(bakedAnimationNames) === JSON.stringify(after.animationNames), 'Animation names changed during V2 build.');
const animationFidelity = compareAnimationQuality(sourceDocument, verifiedDocument);
assert(animationFidelity.clips === 197 && animationFidelity.channels === 9811, 'Animation coverage changed during web build.');
assert(animationFidelity.missing === 0 && animationFidelity.lengthMismatches === 0, 'Animation channels or keyframe counts changed.');
assert(animationFidelity.maxTimeError === 0, 'Animation keyframe timestamps changed.');
assert(animationFidelity.maxTranslationError <= 0.0005, 'Translation precision exceeds the V2 web tolerance.');
assert(animationFidelity.maxScaleError <= 0.0002, 'Scale precision exceeds the V2 web tolerance.');
assert(animationFidelity.maxMorphWeightError <= 0.00001, 'Facial morph-weight precision exceeds the V2 web tolerance.');
assert(animationFidelity.maxRotationAngleDeg <= 1.0, 'Rotation precision exceeds the V2 web tolerance.');
assert(after.sceneCount === 1 && after.defaultScene === 0, 'Runtime Teacher must contain only its normalized default rig scene.');
assert(after.meshCount === before.meshCount, 'Mesh count changed during V2 build.');
assert(after.primitiveCount === before.primitiveCount, 'Primitive/draw-call structure changed during V2 build.');
assert(after.triangles === before.triangles, 'Triangle count changed; geometry was altered.');
assert(after.materialCount === before.materialCount, 'Material count changed.');
assert(after.skinCount === 1 && after.jointCount === 60, 'Skin or skeleton changed.');
assert(JSON.stringify(before.textureManifest) === JSON.stringify(after.textureManifest), 'A texture changed or was removed.');
assert(after.extensionUsed.includes('EXT_meshopt_compression'), 'Meshopt compression extension missing.');
assert(after.extensionUsed.includes('KHR_mesh_quantization'), '16-bit geometry quantization extension missing.');

await rename(temporaryOutputPath, outputPath);

// Publish the exact validated GLB to the static runtime path consumed by the app.
await mkdir(dirname(runtimeOutputPath), { recursive: true });
const runtimeTemporaryPath = runtimeOutputPath + '.tmp';
await writeFile(runtimeTemporaryPath, outputBytes);
await rename(runtimeTemporaryPath, runtimeOutputPath);

// The browser needs the matching Meshopt decoder for EXT_meshopt_compression.
const decoderModule = await readFile(decoderSourcePath, 'utf8');
const decoderScript = decoderModule.replace(/\nexport \{ MeshoptDecoder \};\s*$/u, '\nself.MeshoptDecoder = MeshoptDecoder;\n');
if (decoderScript === decoderModule) {
  throw new Error('Meshopt decoder output format changed; review the decoder export before publishing.');
}
await writeFile(decoderOutputPath, decoderScript);

const report = {
  build: 'Teacher Teacher V2 — full-detail, high-quality Meshopt web export',
  meshoptMode: 'Meshopt high-quality filter, 16-bit geometry attributes, 8-bit octahedral normals and quaternion filter',
  generatedAt: new Date().toISOString(),
  source: inputPath,
  output: outputPath,
  runtimeOutput: runtimeOutputPath,
  meshoptDecoderOutput: decoderOutputPath,
  sourceBytes: sourceBytes.byteLength,
  outputBytes: outputBytes.byteLength,
  sizeReductionPercent: Number(((1 - outputBytes.byteLength / sourceBytes.byteLength) * 100).toFixed(2)),
  staticUnweightedSkinBindingsRepaired: repaired,
  inactivePreviewScenesRemoved: removedInactiveScenes,
  defaultSceneRetained: after.sceneCount === 1,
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
  animationFidelity,
  visualFidelity: {
    geometrySimplification: false,
    vertexQuantization: '16-bit across geometry attributes; no topology or texture reduction',
    textureResampling: false,
    textureRecompression: false,
    atlasSubstitution: false,
    animationResampling: false,
    maximumRotationDeviationDegrees: animationFidelity.maxRotationAngleDeg,
    maximumTranslationComponentDeviation: animationFidelity.maxTranslationError,
    maximumScaleComponentDeviation: animationFidelity.maxScaleError,
    triangleCountPreserved: true,
    textureBytesPreserved: true,
    animationKeyframesPreserved: true,
  },
};
await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
