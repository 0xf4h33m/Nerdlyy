# Nerdlyy Teacher Animation Engine

`@nerdlyy/teacher-animation` maps versioned semantic intents and Brain behavior intents to clips from the existing Teacher animated GLB. Its optional `./three` export clones the supplied GLTF hierarchy, drives body and face tracks with Three.js crossfades, supports interruption and one-shot completion, and exposes validated expression/viseme control.

```ts
import { createTeacherThreeActor } from '@nerdlyy/teacher-animation/three';

const teacher = createTeacherThreeActor(gltf.scene, gltf.animations);
scene.add(teacher.object);
teacher.controller.playBrainBehaviour({ kind: 'explain', intensity: 0.8 }, 'turn-42-explain');
teacher.controller.startSpeaking('voice-start', 'definition');
teacher.controller.setVisemePose({ version: '1', weights: [{ viseme: 'aa', weight: 0.8 }] });
// Call from the host's existing render loop; this package does not create another RAF loop.
teacher.controller.update(deltaSeconds);
```

The source Blender project and GLB remain at `assets/3d/characters/teacher/all/teacher.blend` and `assets/3d/characters/teacher/all/nova_character_full_animated.glb`. The engine never loads an asset path or changes Teacher's design. The host owns GLTF loading and rendering. See [Teacher clip and rig audit](docs/TEACHER_CLIPS.md).

The `three` peer is optional for consumers that only need intent validation and clip-plan mapping. Run `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run example`, `npm run perf`, and `npm run pack:check` in this directory.
