# Teacher Rig and Clip Audit

## Source evidence

- Editable source: `assets/3d/characters/teacher/all/teacher.blend` (4,736,374 bytes).
- Runtime character: `assets/3d/characters/teacher/all/nova_character_full_animated.glb` (37,575,512 bytes; SHA-256 `774323d218c8363bbab0eb62875d6ac31aa28d04e27acf7339d716802a194e55`).
- Separate baked atlas export: `assets/3d/characters/teacher/all/baked/nova_character_baked_atlas.glb`; the animation engine does not use it.
- The animated GLB contains 133 nodes, one 60-joint skin, 71 meshes, and 164 named animations.
- The `NOVA_face_graphics` GLTF node loads as a Group containing two SkinnedMesh primitives. Each exposes the same 25 named morph targets; clip animation tracks are generated for both primitives.

## Curated semantic map

The engine uses names checked against the GLB animation catalog. Idle, listening, thinking, and speaking use looping clips. Explain, emphasize, ask, celebrate, greet, point, demonstrate, and summarize use one-shot clips and return to idle when their body clip finishes. Ten speaking styles pair an exported body loop with its matching facial clip. Nine point targets map to the exported upper/middle/lower left, center, and right board-pointing clips.

`TEACHER_CLIP_SEMANTICS`, `TEACHER_SPEECH_STYLE_CLIPS`, and `TEACHER_POINT_CLIPS` are the machine-readable registry. A missing optional semantic clip emits `teacher.animation.capability-unavailable` and falls back to idle. Missing idle or face-rig requirements fail construction with a typed incompatibility error.

The exact morph target names in the runtime export are `Expr_Neutral`, `Expr_Happy`, `Expr_Confident`, `Expr_Curious`, `Expr_Thinking`, `Expr_Confused`, `Expr_Surprised`, `Expr_Listening`, `Expr_Speaking`, `Viseme_REST`, `Viseme_AA`, `Viseme_EE`, `Viseme_IH`, `Viseme_OH`, `Viseme_OO`, `Viseme_FV`, `Viseme_MBP`, `Viseme_TH`, `Viseme_L`, `Blink_L`, `Blink_R`, `Eye_L_Squint`, `Eye_R_Squint`, `Eye_L_Wide`, and `Eye_R_Wide`.

## Runtime boundary and limits

The host loads the GLB and owns the render loop. The engine clones the skinned hierarchy so mixer and morph weights do not mutate the source scene; geometry/material resources remain shared and caller-owned. `update(deltaSeconds)` clamps a stalled frame to 50 ms. The host supplies audio-timed viseme poses; live speech-to-viseme generation, voice timing, React/room integration, and browser/GPU matrix testing are not included. Chromium 156 was smoke-tested with the actual GLB; no live Voice session or physical microphone was used.
