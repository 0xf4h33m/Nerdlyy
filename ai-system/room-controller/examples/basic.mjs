import { TeachingRoomController } from '../dist/index.js';

const room = new TeachingRoomController({
  apply: (preferences) => {
    console.log(`Apply ${preferences.preset} preset; board=${preferences.board}, hologram=${preferences.hologram.enabled}`);
    return {
      version: '1', roomNodeCount: 0, meshCount: 0, punctualLightCount: 0,
      emissiveMaterialCount: 0, boardAnchorAvailable: false,
      hologramPartsAvailable: false, graphicsQualityHostAvailable: false,
    };
  },
});
room.subscribe((event) => console.log(event.sequence, event.type, event.revision));
console.log(room.setPreset('warm'));
room.dispose();
