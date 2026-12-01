import { mkdir, readFile, writeFile } from 'node:fs/promises';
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
import { meshopt, prune, simplify } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(projectRoot, '../../assets/3d/characters/teacher/all/teacher.glb');
const outputPath = resolve(projectRoot, 'public/generated/teacher-room.glb');
const efficientOutputPath = resolve(projectRoot, 'public/generated/teacher-room-efficient.glb');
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
function stripRedundantAnimationChannels(document) {
  let removedChannels = 0;

  for (const animation of document.getRoot().listAnimations()) {
    for (const channel of [...animation.listChannels()]) {
      const targetNode = channel.getTargetNode();
      const targetPath = channel.getTargetPath();
      const sampler = channel.getSampler();
      const interpolation = sampler.getInterpolation();

      // Cubic-spline tracks include tangents and need a separate proof. Leave them
      // untouched. For LINEAR/STEP, remove only channels whose every key is exactly
      // the node's existing base TRS value (within float serialization tolerance).
      if (!targetNode || interpolation === 'CUBICSPLINE') continue;

      const baseValue = targetPath === 'translation'
        ? targetNode.getTranslation()
        : targetPath === 'rotation'
          ? targetNode.getRotation()
          : targetPath === 'scale'
            ? targetNode.getScale()
            : null;
      if (!baseValue) continue;

      const input = sampler.getInput();
      const output = sampler.getOutput();
      const outputValues = output?.getArray();
      const elementSize = baseValue.length;
      const keyCount = input?.getCount() ?? 0;
      if (!outputValues || keyCount === 0 || outputValues.length !== keyCount * elementSize) continue;

      let matchesBasePose = true;
      for (let key = 0; key < keyCount && matchesBasePose; key += 1) {
        for (let component = 0; component < elementSize; component += 1) {
          if (Math.abs(Number(outputValues[key * elementSize + component]) - baseValue[component]) > 1e-5) {
            matchesBasePose = false;
            break;
          }
        }
      }

      if (matchesBasePose) {
        animation.removeChannel(channel);
        removedChannels += 1;
      }
    }

    const referencedSamplers = new Set(animation.listChannels().map((channel) => channel.getSampler()));
    for (const sampler of animation.listSamplers()) {
      if (!referencedSamplers.has(sampler)) animation.removeSampler(sampler);
    }
  }

  return removedChannels;
}

function trimEfficientIdleAnimations(document) {
  const retainedBones = new Set([
    'NOVA_pelvis',
    'NOVA_spine',
    'NOVA_chest',
    'NOVA_neck',
    'NOVA_head',
    'NOVA_upper_arm_L',
    'NOVA_forearm_L',
    'NOVA_CTRL_L_Wrist',
    'NOVA_hand_L',
    'NOVA_upper_arm_R',
    'NOVA_forearm_R',
    'NOVA_CTRL_R_Wrist',
    'NOVA_hand_R',
  ]);
  let removedIdleChannels = 0;

  const lightweightIdleNames = new Set([
    'NOVA_Idle_Loop',
    'NOVA_Idle_Loop_HandDynamics',
    'NOVA_Human_Idle_Attentive_Ready',
    'NOVA_Human_Idle_Breathing_Sway_Loop',
    'NOVA_Human_Idle_Thoughtful_Posture_Shift',
    'NOVA_Human_Idle_Weight_Shift_Left_Right',
  ]);
  for (const animation of document.getRoot().listAnimations()) {
    if (!lightweightIdleNames.has(animation.getName())) continue;
    for (const channel of [...animation.listChannels()]) {
      const targetName = channel.getTargetNode()?.getName();
      if (!targetName || !retainedBones.has(targetName)) {
        animation.removeChannel(channel);
        removedIdleChannels += 1;
      }
    }
    const referencedSamplers = new Set(animation.listChannels().map((channel) => channel.getSampler()));
    for (const sampler of animation.listSamplers()) {
      if (!referencedSamplers.has(sampler)) animation.removeSampler(sampler);
    }
  }

  return removedIdleChannels;
}

const compressionOptions = {
  encoder: MeshoptEncoder,
  level: 'high',
  // Use one scene-wide quantization volume so all meshes retain an identical
  // inverse-bind matrix set and can share a single 60-joint runtime skin.
  quantizationVolume: 'scene',
  quantizePosition: 16,
  quantizeNormal: 16,
  quantizeTexcoord: 16,
  quantizeColor: 16,
  quantizeWeight: 16,
  quantizeGeneric: 16,
};

function parseGlbJson(binary, label) {
  // NodeIO.writeBinary() returns Uint8Array, while fs.readFile() returns Buffer.
  const data = Buffer.isBuffer(binary) ? binary : Buffer.from(binary);
  if (data.toString('ascii', 0, 4) !== 'glTF' || data.readUInt32LE(4) !== 2) {
    throw new Error(label + ' is not a binary glTF 2.0 file.');
  }
  const jsonLength = data.readUInt32LE(12);
  if (data.readUInt32LE(16) !== 0x4e4f534a) {
    throw new Error(label + ' is missing its glTF JSON chunk.');
  }
  return JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
}

function countTriangles(gltf) {
  const accessors = gltf.accessors ?? [];
  let triangles = 0;
  for (const mesh of gltf.meshes ?? []) {
    for (const primitive of mesh.primitives ?? []) {
      const mode = primitive.mode ?? 4;
      if (mode !== 4 && mode !== 5 && mode !== 6) continue;
      const accessorIndex = Number.isInteger(primitive.indices)
        ? primitive.indices
        : primitive.attributes?.POSITION;
      const accessor = accessors[accessorIndex];
      if (!accessor || !Number.isInteger(accessor.count)) {
        throw new Error('A runtime mesh primitive has no valid position/index accessor.');
      }
      triangles += mode === 4 ? Math.floor(accessor.count / 3) : Math.max(0, accessor.count - 2);
    }
  }
  return triangles;
}

function primitiveCount(gltf) {
  return (gltf.meshes ?? []).reduce((total, mesh) => total + (mesh.primitives?.length ?? 0), 0);
}

function validateRuntimeGlb(binary, label, expected, triangleRange) {
  const gltf = parseGlbJson(binary, label);
  const skins = gltf.skins ?? [];
  const skinnedNodes = (gltf.nodes ?? []).filter((node) => Number.isInteger(node.skin));
  const animationNames = (gltf.animations ?? []).map((animation, index) =>
    String(animation.name ?? `unnamed-${index}`),
  ).sort();

  if (skins.length !== 1) {
    throw new Error(`${label} must use one shared skin; found ${skins.length}.`);
  }
  if (skinnedNodes.length !== expected.skinnedNodeCount || skinnedNodes.some((node) => node.skin !== 0)) {
    throw new Error(`${label} changed the skinned-node assignments; expected ${expected.skinnedNodeCount} nodes on skin 0.`);
  }
  if ((skins[0].joints ?? []).length !== expected.jointCount) {
    throw new Error(`${label} changed the teacher skeleton joint count.`);
  }
  if (JSON.stringify(animationNames) !== JSON.stringify(expected.animationNames)) {
    throw new Error(`${label} lost or renamed one or more source animation clips.`);
  }
  if ((gltf.meshes ?? []).length !== expected.meshCount || primitiveCount(gltf) !== expected.primitiveCount) {
    throw new Error(`${label} changed the source mesh/primitive structure.`);
  }

  const triangles = countTriangles(gltf);
  const ratio = triangles / expected.sourceTriangles;
  if (triangleRange === 'full' && triangles !== expected.sourceTriangles) {
    throw new Error(`${label} changed full-quality geometry (${triangles} vs ${expected.sourceTriangles} triangles).`);
  }
  if (triangleRange === 'efficient' && (ratio < 0.70 || ratio > 0.86)) {
    throw new Error(`${label} geometry ratio ${(ratio * 100).toFixed(1)}% is outside the safe 70–86% band.`);
  }

  return { clipCount: animationNames.length, skinnedNodeCount: skinnedNodes.length, triangles };
}

function accessorValues(accessor) {
  const array = accessor?.getArray();
  return array ? Array.from(array, (value) => Number(value)) : null;
}

function animationContentSignature(animation) {
  const channels = animation.listChannels().map((channel) => {
    const sampler = channel.getSampler();
    return {
      target: channel.getTargetNode()?.getName() ?? '',
      path: channel.getTargetPath(),
      interpolation: sampler.getInterpolation(),
      times: accessorValues(sampler.getInput()),
      values: accessorValues(sampler.getOutput()),
    };
  });
  channels.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  return createHash('sha256').update(JSON.stringify(channels)).digest('hex');
}

function preferredAnimation(group) {
  const newMotions = group.filter((animation) =>
    animation.getName().startsWith('NOVA_Human_') || animation.getName().startsWith('NOVA_Teacher_Human_'));
  if (newMotions.length > 1) {
    throw new Error('Two new Teacher motion clips contain identical animation data: ' +
      newMotions.map((animation) => animation.getName()).join(', '));
  }
  if (newMotions.length === 1) return newMotions[0];

  const names = group.map((animation) => animation.getName());
  const preferredNames = [
    ...names.filter((name) => name.endsWith('_V2_Facial')),
    'NOVA_Face_Teacher_Definition',
    'NOVA_Idle_Loop_HandDynamics_Face',
    'NOVA_Point_Right_Face',
  ];
  for (const name of preferredNames) {
    const match = group.find((animation) => animation.getName() === name);
    if (match) return match;
  }
  return [...group].sort((a, b) => a.getName().localeCompare(b.getName()))[0];
}

function deduplicateExactAnimationClips(document) {
  const groups = new Map();
  for (const animation of document.getRoot().listAnimations()) {
    const signature = animationContentSignature(animation);
    const group = groups.get(signature) ?? [];
    group.push(animation);
    groups.set(signature, group);
  }

  const removedNames = [];
  const duplicateGroups = [];
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const canonical = preferredAnimation(group);
    const duplicates = group.filter((animation) => animation !== canonical);
    duplicateGroups.push({
      kept: canonical.getName(),
      removed: duplicates.map((animation) => animation.getName()),
      removedChannels: duplicates.reduce((sum, animation) => sum + animation.listChannels().length, 0),
    });
    for (const animation of duplicates) {
      removedNames.push(animation.getName());
      animation.dispose();
    }
  }
  return { groups: duplicateGroups, removedNames, removedCount: removedNames.length };
}

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;

// Deduplicate only identical animation content before producing either runtime
// tier. Every newly generated Human motion has priority over legacy aliases.
const deduplicatedDocument = await io.readBinary(repairedOutput);
const duplicateAudit = deduplicateExactAnimationClips(deduplicatedDocument);
await deduplicatedDocument.transform(prune());
const deduplicatedSource = await io.writeBinary(deduplicatedDocument);
const runtimeSourceJson = parseGlbJson(deduplicatedSource, 'Deduplicated Teacher source GLB');
if (new Set(runtimeSourceJson.animations.map((animation) => animation.name)).size !== runtimeSourceJson.animations.length) {
  throw new Error('Deduplicated source still contains duplicate animation names.');
}
console.log('[NOVA_DEDUPE] removed ' + duplicateAudit.removedCount + ' exact duplicate clips in ' +
  duplicateAudit.groups.length + ' groups; retained ' + runtimeSourceJson.animations.length + ' unique clips');

 // Full-quality runtime model: remove only provably redundant tracks, retaining
// every source animation clip, animated TRS channel, mesh, material, and source texture.
const optimizedDocument = await io.readBinary(deduplicatedSource);
const removedFullChannels = stripRedundantAnimationChannels(optimizedDocument);
await optimizedDocument.transform(prune(), meshopt(compressionOptions));
const compressed = await io.writeBinary(optimizedDocument);

// Efficient-device LOD is generated independently from the repaired source. It
// keeps the same skeleton, materials, texture maps, and animation library while
// reducing geometric detail only on devices classified as Efficient/Minimal.
const efficientDocument = await io.readBinary(deduplicatedSource);
const removedEfficientChannels = stripRedundantAnimationChannels(efficientDocument);
const removedEfficientIdleChannels = trimEfficientIdleAnimations(efficientDocument);
await efficientDocument.transform(
  simplify({ simplifier: MeshoptSimplifier, ratio: 0.78, error: 0.0012 }),
  prune(),
  meshopt(compressionOptions),
);
const efficientCompressed = await io.writeBinary(efficientDocument);

// Fail closed if an exporter/library update duplicates the skin again, drops
// animation clips, changes the hero mesh structure, or over-simplifies the LOD.
const expectedRuntimeStructure = {
  skinnedNodeCount: (runtimeSourceJson.nodes ?? []).filter((node) => Number.isInteger(node.skin)).length,
  jointCount: runtimeSourceJson.skins?.[0]?.joints?.length ?? 0,
  animationNames: (runtimeSourceJson.animations ?? []).map((animation, index) =>
    String(animation.name ?? `unnamed-${index}`),
  ).sort(),
  meshCount: (runtimeSourceJson.meshes ?? []).length,
  primitiveCount: primitiveCount(runtimeSourceJson),
  sourceTriangles: countTriangles(runtimeSourceJson),
};
const fullValidation = validateRuntimeGlb(compressed, 'Full Teacher runtime GLB', expectedRuntimeStructure, 'full');
const efficientValidation = validateRuntimeGlb(
  efficientCompressed,
  'Efficient Teacher runtime GLB',
  expectedRuntimeStructure,
  'efficient',
);

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(outputPath, compressed);
await writeFile(efficientOutputPath, efficientCompressed);
const decoderModule = await readFile(decoderSourcePath, 'utf8');
const decoderScript = decoderModule.replace(/\nexport \{ MeshoptDecoder \};\s*$/u, '\nself.MeshoptDecoder = MeshoptDecoder;\n');
if (decoderScript === decoderModule) throw new Error('Meshopt decoder output format changed; review the decoder export before publishing.');
await writeFile(decoderOutputPath, decoderScript);
console.log(
  `Prepared Teacher runtime assets from the untouched source: repaired ${repairedNodeCount} invalid static skin binding; ` +
  `removed ${removedFullChannels.toLocaleString()} redundant constant animation channels from the full model and ` +
  `${removedEfficientChannels.toLocaleString()} redundant plus ${removedEfficientIdleChannels.toLocaleString()} low-priority idle channels from the Efficient LOD; ` +
  `full model ${(source.length / 1024 / 1024).toFixed(2)} → ${(compressed.byteLength / 1024 / 1024).toFixed(2)} MB; ` +
  `Efficient LOD ${(efficientCompressed.byteLength / 1024 / 1024).toFixed(2)} MB; validated ${fullValidation.clipCount} clips, ` +
  `${fullValidation.skinnedNodeCount} nodes on one shared skin, ${fullValidation.triangles.toLocaleString()} full / ` +
  `${efficientValidation.triangles.toLocaleString()} Efficient triangles (78% target, error ≤ 0.12%).`,
);
