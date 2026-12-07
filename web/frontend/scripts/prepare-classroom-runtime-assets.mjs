import { readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const generated = resolve(frontendRoot, 'public/generated');
const roomPath = resolve(generated, 'room-v3.glb');
const teacherPath = resolve(generated, 'teacher-room-v2.glb');

const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

function readGlbJson(binary, label) {
  const buffer = Buffer.from(binary);
  if (buffer.toString('ascii', 0, 4) !== 'glTF' || buffer.readUInt32LE(4) !== 2) {
    throw new Error(label + ' is not a valid binary glTF 2.0 file.');
  }
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const length = buffer.readUInt32LE(offset);
    const type = buffer.readUInt32LE(offset + 4);
    offset += 8;
    if (offset + length > buffer.length) throw new Error(label + ' has a truncated GLB chunk.');
    if (type === 0x4e4f534a) {
      return JSON.parse(buffer.toString('utf8', offset, offset + length).trim());
    }
    offset += length;
  }
  throw new Error(label + ' is missing its JSON chunk.');
}

function patchGlbJson(binary, label, mutate) {
  const source = Buffer.from(binary);
  const json = readGlbJson(source, label);
  mutate(json);
  const chunks = [];
  let offset = 12;
  while (offset + 8 <= source.length) {
    const length = source.readUInt32LE(offset);
    const type = source.readUInt32LE(offset + 4);
    offset += 8;
    const data = source.subarray(offset, offset + length);
    offset += length;
    chunks.push({ type, data });
  }
  const jsonBytes = Buffer.from(JSON.stringify(json), 'utf8');
  const paddedJson = Buffer.concat([jsonBytes, Buffer.alloc((4 - jsonBytes.length % 4) % 4, 0x20)]);
  const parts = [];
  for (const chunk of chunks) {
    const data = chunk.type === 0x4e4f534a ? paddedJson : chunk.data;
    const header = Buffer.alloc(8);
    header.writeUInt32LE(data.length, 0);
    header.writeUInt32LE(chunk.type, 4);
    parts.push(header, data);
  }
  const header = Buffer.alloc(12);
  header.write('glTF', 0, 'ascii');
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(12 + parts.reduce((sum, part) => sum + part.length, 0), 8);
  return Buffer.concat([header, ...parts]);
}

function setNaturalBoardLighting(binary) {
  const before = readGlbJson(binary, 'Room GLB');
  const lights = before.extensions?.KHR_lights_punctual?.lights ?? [];
  const names = new Set(lights.map((light) => light.name));
  for (const required of ['WEB_BOARD_WASH', 'WEB_CEILING_KEY']) {
    if (!names.has(required)) throw new Error('Room GLB is missing its authored light: ' + required);
  }
  return patchGlbJson(binary, 'Room GLB', (gltf) => {
    const punctualLights = gltf.extensions?.KHR_lights_punctual?.lights ?? [];
    for (const light of punctualLights) {
      if (light.name === 'WEB_BOARD_WASH' || light.name === 'WEB_CEILING_KEY') {
        light.intensity = 0;
      }
    }
    const boardMaterials = (gltf.materials ?? []).filter((material) =>
      material.name === 'MAT_BOARD_SCREEN' || material.name?.startsWith('MAT_BOARD_SCREEN__BAKED_'),
    );
    if (!boardMaterials.length) throw new Error('Room GLB is missing its board-screen material.');
    for (const material of boardMaterials) material.emissiveFactor = [0, 0, 0];
  });
}

function validateRoom(binary, sourceImageCount) {
  const gltf = readGlbJson(binary, 'Optimized room GLB');
  const images = gltf.images ?? [];
  const required = gltf.extensionsRequired ?? [];
  const lights = gltf.extensions?.KHR_lights_punctual?.lights ?? [];
  const byName = new Map(lights.map((light) => [light.name, light]));
  const boardMaterials = (gltf.materials ?? []).filter((material) =>
    material.name === 'MAT_BOARD_SCREEN' || material.name?.startsWith('MAT_BOARD_SCREEN__BAKED_'),
  );
  if (!images.length || images.some((image) => image.mimeType !== 'image/webp')) {
    throw new Error('Optimized room textures are not all WebP.');
  }
  if (images.length > sourceImageCount) throw new Error('Room optimization unexpectedly increased the image count.');
  if (!required.includes('EXT_texture_webp') || !required.includes('EXT_meshopt_compression')) {
    throw new Error('Room GLB is missing required WebP or Meshopt compression extensions.');
  }
  if (byName.get('WEB_BOARD_WASH')?.intensity !== 0 || byName.get('WEB_CEILING_KEY')?.intensity !== 0) {
    throw new Error('Board-directed spotlights are still active.');
  }
  if (!boardMaterials.length || boardMaterials.some((material) =>
    (material.emissiveFactor ?? [0, 0, 0]).some((channel) => channel !== 0),
  )) throw new Error('Board emissive lighting was not removed.');
  if ((gltf.nodes ?? []).length < 50 || (gltf.meshes ?? []).length < 50) {
    throw new Error('Room optimization removed too much scene structure.');
  }
  if (!(gltf.materials ?? []).some((material) => material.name?.includes('NERDLLY_WALL_LOGO'))) {
    // The wall logo is a node in the room asset, not necessarily a material name.
    if (!(gltf.nodes ?? []).some((node) => node.name === 'NERDLLY_WALL_LOGO')) {
      throw new Error('The Nerdlyy wall logo was lost during optimization.');
    }
  }
  return { images: images.length, meshes: gltf.meshes.length, nodes: gltf.nodes.length, boardMaterials: boardMaterials.length };
}

function validateTeacher(binary, expected) {
  const gltf = readGlbJson(binary, 'Optimized Teacher GLB');
  const names = (gltf.animations ?? []).map((animation, index) => String(animation.name ?? 'unnamed-' + index)).sort();
  const required = gltf.extensionsRequired ?? [];
  if ((gltf.scenes ?? []).length !== 1 || gltf.scene !== 0) {
    throw new Error('Teacher runtime must contain only the normalized default rig scene.');
  }
  if (names.length !== expected.animationNames.length || names.some((name, index) => name !== expected.animationNames[index])) {
    throw new Error('Teacher animation library changed during texture optimization.');
  }
  if ((gltf.nodes ?? []).filter((node) => Number.isInteger(node.skin)).length !== expected.skinnedNodes) {
    throw new Error('Teacher skinned-node count changed during texture optimization.');
  }
  if ((gltf.meshes ?? []).length !== expected.meshCount) {
    throw new Error('Teacher mesh count changed during texture optimization.');
  }
  if (!required.includes('EXT_meshopt_compression') || !required.includes('EXT_texture_webp')) {
    throw new Error('Teacher GLB is missing required Meshopt or WebP extensions.');
  }
  if (!(gltf.images ?? []).length || (gltf.images ?? []).some((image) => image.mimeType !== 'image/webp')) {
    throw new Error('Teacher textures are not all WebP.');
  }
  return { animations: names.length, meshes: gltf.meshes.length, skinnedNodes: expected.skinnedNodes, images: gltf.images.length };
}

async function optimizeRoom() {
  const source = await readFile(roomPath);
  const currentJson = readGlbJson(source, 'Room GLB');
  const currentImages = currentJson.images ?? [];
  const currentLights = currentJson.extensions?.KHR_lights_punctual?.lights ?? [];
  const currentBoardMaterials = (currentJson.materials ?? []).filter((material) =>
    material.name === 'MAT_BOARD_SCREEN' || material.name?.startsWith('MAT_BOARD_SCREEN__BAKED_'),
  );
  const roomIsOptimized = currentImages.length > 0
    && currentImages.every((image) => image.mimeType === 'image/webp')
    && currentJson.extensionsRequired?.includes('EXT_texture_webp')
    && currentJson.extensionsRequired?.includes('EXT_meshopt_compression')
    && currentLights.find((light) => light.name === 'WEB_BOARD_WASH')?.intensity === 0
    && currentLights.find((light) => light.name === 'WEB_CEILING_KEY')?.intensity === 0
    && currentBoardMaterials.length > 0
    && currentBoardMaterials.every((material) => !(material.emissiveFactor ?? [0, 0, 0]).some((value) => value !== 0));

  if (roomIsOptimized) {
    await io.readBinary(source);
    const check = validateRoom(source, currentImages.length);
    console.log('[CLASSROOM_ASSETS] Room already optimized: ' + (source.length / 1024 / 1024).toFixed(2) + ' MB; ' + check.images + ' WebP images; board spotlights disabled.');
    return;
  }

  const patched = setNaturalBoardLighting(source);
  await MeshoptEncoder.ready;
  const document = await io.readBinary(patched);
  const originalImageCount = currentImages.length;
  await document.transform(
    dedup(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 84, effort: 5 }),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );

  const optimized = Buffer.from(await io.writeBinary(document));
  const check = validateRoom(optimized, originalImageCount);
  await io.readBinary(optimized);
  const temporaryPath = roomPath + '.optimizing';
  await writeFile(temporaryPath, optimized);
  await rename(temporaryPath, roomPath);
  console.log(
    '[CLASSROOM_ASSETS] Room: ' + (source.length / 1024 / 1024).toFixed(2) + ' MB -> ' +
    (optimized.length / 1024 / 1024).toFixed(2) + ' MB (' +
    (100 * (1 - optimized.length / source.length)).toFixed(1) + '% smaller); ' +
    check.images + ' WebP images; ' + check.meshes + ' meshes; board-directed lights and board emissive disabled.',
  );
}

async function optimizeTeacher() {
  const source = await readFile(teacherPath);
  const sourceJson = readGlbJson(source, 'Teacher GLB');
  const animationNames = (sourceJson.animations ?? []).map((animation, index) =>
    String(animation.name ?? 'unnamed-' + index),
  ).sort();
  const expected = {
    animationNames,
    meshCount: (sourceJson.meshes ?? []).length,
    skinnedNodes: (sourceJson.nodes ?? []).filter((node) => Number.isInteger(node.skin)).length,
  };
  const images = sourceJson.images ?? [];
  const optimizedAlready = images.length > 0
    && images.every((image) => image.mimeType === 'image/webp')
    && sourceJson.extensionsRequired?.includes('EXT_texture_webp')
    && sourceJson.extensionsRequired?.includes('EXT_meshopt_compression');

  if (optimizedAlready) {
    const check = validateTeacher(source, expected);
    await io.readBinary(source);
    console.log('[CLASSROOM_ASSETS] Teacher already optimized: ' + (source.length / 1024 / 1024).toFixed(2) + ' MB; ' +
      check.animations + ' animations retained.');
    return;
  }

  await MeshoptEncoder.ready;
  const document = await io.readBinary(source);
  await document.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 86, effort: 5 }),
  );
  const optimized = Buffer.from(await io.writeBinary(document));
  const check = validateTeacher(optimized, expected);
  await io.readBinary(optimized);
  const temporaryPath = teacherPath + '.optimizing';
  await writeFile(temporaryPath, optimized);
  await rename(temporaryPath, teacherPath);
  console.log(
    '[CLASSROOM_ASSETS] Teacher: ' + (source.length / 1024 / 1024).toFixed(2) + ' MB -> ' +
    (optimized.length / 1024 / 1024).toFixed(2) + ' MB (' +
    (100 * (1 - optimized.length / source.length)).toFixed(1) + '% smaller); ' +
    check.animations + ' animations, ' + check.skinnedNodes + ' skinned nodes retained.',
  );
}

await optimizeRoom();
await optimizeTeacher();
