# Nerdlyy NOVA Animation Engine

`@nerdlyy/nova-animation` maps versioned semantic intents and Brain behavior intents to clips from the existing NOVA animated GLB. Its optional `./three` export clones the supplied GLTF hierarchy, drives body and face tracks with Three.js crossfades, supports interruption and one-shot completion, and exposes validated expression/viseme control.

```ts
import { createNovaThreeActor } from '@nerdlyy/nova-animation/three';

const nova = createNovaThreeActor(gltf.scene, gltf.animations);
scene.add(nova.object);
nova.controller.playBrainBehaviour({ kind: 'explain', intensity: 0.8 }, 'turn-42-explain');
nova.controller.startSpeaking('voice-start', 'definition');
nova.controller.setVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.8 }] });
// Call from the host's existing render loop; this package does not create another RAF loop.
nova.controller.update(deltaSeconds);
```

The source Blender project and GLB remain at `assets/3d/characters/nova/all/teacher.blend` and `assets/3d/characters/nova/all/nova_character_full_animated.glb`. The engine never loads an asset path or changes NOVA's design. The host owns GLTF loading and rendering. See [NOVA clip and rig audit](docs/NOVA_CLIPS.md).

The `three` peer is optional for consumers that only need intent validation and clip-plan mapping. Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run example`, `npm run perf`, and `npm run pack:check` in this directory.
