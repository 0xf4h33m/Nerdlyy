import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtimePath = resolve(frontendRoot, 'public/generated/teacher-room-v2.glb');
const mirrorPath = resolve(frontendRoot, '../../assets/3d/characters/teacher/all/v2/teacher_v2.glb');
const manifestPath = resolve(frontendRoot, 'src/assets/generated/classroomAssetSizes.generated.ts');
const MAX_RUNTIME_BYTES = 8 * 1024 * 1024;

const requiredShoeNodes = [
  'NOVA_minimal_shoe_ankle_gasket_L',
  'NOVA_minimal_shoe_ankle_gasket_R',
  'NOVA_minimal_shoe_sole_L',
  'NOVA_minimal_shoe_sole_R',
  'NOVA_minimal_shoe_upper_L',
  'NOVA_minimal_shoe_upper_R',
];

function readGlbJson(binary) {
  assert.equal(binary.toString('ascii', 0, 4), 'glTF', 'Teacher asset must be a GLB');
  assert.equal(binary.readUInt32LE(4), 2, 'Teacher asset must use glTF 2.0');
  const jsonLength = binary.readUInt32LE(12);
  assert.equal(binary.readUInt32LE(16), 0x4e4f534a, 'Teacher GLB must start with its JSON chunk');
  return JSON.parse(binary.toString('utf8', 20, 20 + jsonLength).trim());
}

function collectActiveNodeIndices(gltf) {
  const scenes = gltf.scenes ?? [];
  const activeIndex = gltf.scene ?? 0;
  assert.equal(scenes.length, 1,
    'Only the production Teacher scene is shipped; the low-end preview scene must be excluded');
  assert.equal(activeIndex, 0, 'The production Teacher rig must be the default scene');

  // Historical exporter repair: removing inactive preview scenes normalizes
  // removedInactiveScenes and gltf.scenes = [activeScene]. The earlier Blender
  // export included a one-node preview scene. Three.js GLTFLoader reduces one shared association Map
  // across scenes, so duplicate-scene mesh associations could
  // overwrite the right ankle gasket's skinned production association.
  const active = new Set();
  const visit = (index) => {
    if (active.has(index)) return;
    const node = gltf.nodes?.[index];
    assert.ok(node, 'The active Teacher scene references a missing node');
    active.add(index);
    for (const child of node.children ?? []) visit(child);
  };
  for (const root of scenes[activeIndex]?.nodes ?? []) visit(root);
  return active;
}

await MeshoptDecoder.ready;
const runtimeBytes = await readFile(runtimePath);
const runtimeSize = runtimeBytes.byteLength;
assert.ok(runtimeSize < MAX_RUNTIME_BYTES,
  'The full Teacher GLB must remain below the 8 MiB delivery budget');
const gltf = readGlbJson(runtimeBytes);
assert.equal(gltf.animations?.length, 197, 'The full Teacher animation library remains intact');
assert.equal(gltf.meshes?.length, 71, 'The original 71-mesh Teacher structure remains intact');
assert.ok((gltf.images ?? []).length === 13
  && gltf.images.every((image) => image.mimeType === 'image/webp'),
  'All 13 Teacher texture maps must remain WebP');
assert.ok((gltf.extensionsRequired ?? []).includes('EXT_texture_webp')
  && (gltf.extensionsRequired ?? []).includes('EXT_meshopt_compression'),
  'Teacher textures and geometry must retain their compressed runtime extensions');

const activeNodeIndices = collectActiveNodeIndices(gltf);
const activeNodes = [...activeNodeIndices].map((index) => gltf.nodes[index]);
const sceneMeshIndices = new Set(activeNodes
  .map((node) => node.mesh)
  .filter((meshIndex) => Number.isInteger(meshIndex)));
assert.equal(sceneMeshIndices.size, 71, 'The retained scene includes every Teacher mesh and its associations');

const skinNodes = activeNodes.filter((node) => Number.isInteger(node.skin));
assert.equal(skinNodes.length, 71,
  'All 71 renderable Teacher meshes, including both ankle gaskets, are attached to the rig');

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const document = await io.readBinary(new Uint8Array(runtimeBytes));
const root = document.getRoot();
assert.equal(root.listAnimations().length, 197);
assert.equal(root.listMeshes().length, 71);
assert.equal(root.listSkins().length, 1);
assert.equal(root.listSkins()[0]?.listJoints().length, 60);

const primitiveCount = root.listMeshes().reduce(
  (count, mesh) => count + mesh.listPrimitives().length,
  0,
);
assert.equal(primitiveCount, 78, 'Teacher draw-call/primitive count must remain unchanged');

const rightBoneNames = new Set(['NOVA_foot_R', 'NOVA_shin_R']);
for (const name of requiredShoeNodes) {
  const matches = activeNodes.filter((node) => node.name === name && Number.isInteger(node.mesh));
  assert.equal(matches.length, 1, name + ' must exist exactly once in the active Teacher scene');
  const nodeJson = matches[0];
  assert.equal(nodeJson.skin, 0, name + ' must be attached to the Teacher skin');
  const node = root.listNodes().find((candidate) => candidate.getName() === name);
  assert.ok(node?.getSkin() && node.getMesh(), name + ' must load with a real skin and mesh');
  const mesh = node.getMesh();
  const primitives = mesh.listPrimitives();
  assert.ok(primitives.length > 0, name + ' must contain renderable primitives');

  for (const [index, primitive] of primitives.entries()) {
    const joints = primitive.getAttribute('JOINTS_0');
    const weights = primitive.getAttribute('WEIGHTS_0');
    assert.ok(joints && weights, name + ' primitive ' + index + ' must include skin attributes');

    if (name === 'NOVA_minimal_shoe_ankle_gasket_R') {
      const jointNames = node.getSkin().listJoints().map((joint) => joint.getName());
      const jointValues = joints.getArray();
      const weightValues = weights.getArray();
      const usedBones = new Set();
      for (let item = 0; item < jointValues.length; item += 1) {
        if (weightValues[item] <= 1e-5) continue;
        const boneName = jointNames[jointValues[item]];
        assert.ok(boneName, 'Right ankle skin references a valid joint index');
        usedBones.add(boneName);
      }
      assert.ok(usedBones.size > 0, 'Right ankle mesh must have non-zero skin weights');
      for (const boneName of usedBones) {
        assert.ok(rightBoneNames.has(boneName),
          'Right ankle must be weighted only to right shin/foot bones; got ' + boneName);
      }
    }
  }
}

const mirrorBytes = await readFile(mirrorPath);
assert.ok(runtimeBytes.equals(mirrorBytes),
  'Editable Teacher GLB mirror and public classroom runtime must be byte-identical');

const manifest = await readFile(manifestPath, 'utf8');
assert.ok(manifest.includes('teacher: ' + runtimeSize + ','),
  'Generated classroom download manifest must match the exact Teacher GLB byte length');

console.log(JSON.stringify({
  status: 'passed',
  runtimeBytes: runtimeSize,
  runtimeMiB: Number((runtimeSize / (1024 * 1024)).toFixed(3)),
  meshes: root.listMeshes().length,
  primitives: primitiveCount,
  skins: root.listSkins().length,
  joints: root.listSkins()[0].listJoints().length,
  animations: root.listAnimations().length,
  requiredShoeMeshes: requiredShoeNodes.length,
  rightAnkleBones: [...rightBoneNames],
  webpTextures: gltf.images.length,
  mirrorIdentical: true,
}, null, 2));
