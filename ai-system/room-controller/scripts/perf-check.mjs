import { performance } from 'node:perf_hooks';
import { TeachingRoomController, getRoomPreset } from '../dist/index.js';

const report = {
  version: '1', roomNodeCount: 58, meshCount: 58, punctualLightCount: 0,
  emissiveMaterialCount: 3, boardAnchorAvailable: true,
  hologramPartsAvailable: true, graphicsQualityHostAvailable: true,
};
const controller = new TeachingRoomController({ apply: () => report });
const first = getRoomPreset('studio');
const second = getRoomPreset('cool');
const start = performance.now();
for (let index = 0; index < 10_000; index += 1) controller.setPreferences(index % 2 ? first : second);
const elapsedMs = performance.now() - start;
if (controller.snapshot.revision !== 10_000 || elapsedMs > 5_000) throw new Error(`Room Controller perf check failed: ${elapsedMs.toFixed(1)}ms`);
console.log(JSON.stringify({ updates: 10_000, elapsedMs: Number(elapsedMs.toFixed(1)) }));
controller.dispose();
