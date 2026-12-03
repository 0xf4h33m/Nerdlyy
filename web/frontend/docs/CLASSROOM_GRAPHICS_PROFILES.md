# Nerdlyy Classroom Graphics Profiles

## Architecture: one classroom, one scene, five render budgets

The production classroom remains the existing `<model-viewer>` scene. It loads the same approved room asset from `studioAssets.roomModel` (`/generated/room-v3.glb`) and the same Teacher asset from `studioAssets.teacherRoomModel` (`/generated/teacher-room-v2.glb`) at every quality level. Teacher remains an `extra-model` in that same model-viewer element. The camera, board hotspot, model transforms, room geometry, materials, branding, controls and interaction tree are not selected or rebuilt by quality level.

The five presets live in one shared `CLASSROOM_GRAPHICS_PRESETS` table in `src/features/room/classroomPerformance.ts`. That table drives the existing settings cards and the existing `ClassroomPerformanceProfile` passed into the existing `ModelViewer` and board/Teacher controllers.

## Profile comparison

| Profile | Adaptive render floor | HDR environment | Contact shadow intensity | Teacher expressions | Decorative idle | Board publish / layout |
|---|---:|---|---:|---|---|---|
| Cinematic | 100% | HDR | 0.28 | Full | On | 32 / 180 ms |
| High | 79% | HDR | 0.22 | Full | On | 32 / 210 ms |
| Balanced | 62% | HDR | 0.12 | Full | On | 40 / 250 ms |
| Efficient | 50% | Neutral | 0 | Full | On | 50 / 320 ms |
| Minimal | 31% | Neutral | 0 | Full | Off | 66 / 420 ms |

The render floor is the lowest step the existing model-viewer adaptive renderer is allowed to use after sustained frame pressure. It is not a fixed-resolution multiplier on every frame: model-viewer uses its own frame-time controller and can render above the floor. Cinematic's floor of 1.0 prevents automatic render-scale reductions. All tiers use the same browser DPR/antialiasing context; the current model-viewer API does not expose a safe per-profile antialiasing toggle after context creation, and recreating that context would reload or interrupt the active scene.

HDR and neutral environment choices both use the same room/Teacher models and their authored material definitions. Efficient and Minimal replace the environment reflection source with model-viewer's built-in neutral environment and turn off its optional ground/contact shadow. The shadow kernel softness is kept constant across tiers so profile switching does not reallocate shadow resources; only intensity is varied. No new lights, post-processing composer, second renderer, AO pass, GLB variant, or per-tier texture/model is introduced. AO and additional reflection/post-processing were not added because the current model-viewer integration does not expose those passes as a safe runtime switch without introducing another rendering pipeline.

All eight Teacher expression roles remain enabled for every tier, and the full V2 animation GLB remains loaded for every tier. Minimal stops nonessential ambient idle movement only. Speaking, teaching gestures and the live voice/text interactions remain active. Board reveal/publish/layout intervals are profile-aware; the board remains present and updates in all profiles.

## Automatic detection and persistence

Automatic reuses the existing multi-signal hardware assessment (cores, device memory, WebGL capabilities, renderer string, texture/renderbuffer caps, DPR/viewport workload, optional JS heap signals and reduced-motion preference). It does not choose based on user-agent alone. The existing in-session monitor warms up before sampling, uses sustained windows and hysteresis, and only steps down in Automatic mode. Manual selection is never silently changed by the adaptive monitor.

The Classroom Settings shortcut opens the settings route in a new tab so the lesson tab and its WebGL scene remain mounted. The settings page and mounted classroom subscribe to the existing user-preference event/storage channel. A setting change is persisted under `nerdlyy-classroom-quality` and immediately updates the already-mounted `ModelViewer` profile props in the lesson tab. The running room publishes its actual active tier under `nerdlyy-classroom-active-quality` (including automatic downshifts), and clears that session marker when the classroom unmounts. The settings page shows the active session tier when a classroom is open, or the chosen next-session profile otherwise. The scene/GLB URLs are not keyed by profile, so switching quality does not remount the viewer or reinitialize the WebGL context.

## Verification

- TypeScript: `tsc --noEmit -p tsconfig.json` passed after implementation.
- Targeted ESLint: the changed TypeScript/TSX files passed with no warnings after the hook dependency fix.
- The pure profile test (`scripts/test-classroom-graphics-profiles.mjs`) checks the five distinct render floors, HDR/shadow changes, complete Teacher expression availability, idle-motion policy, board timing, reduced-motion behavior and ensures network hints do not unexpectedly change GPU quality.
- The source keeps one room URL and one Teacher URL outside the profile table; the table contains no model, geometry, camera or board selectors.
- A full Next production build and full-repository lint were launched separately; see the final task report for their results.

## Existing GLB workload baseline

A read-only glTF chunk inspection of the checked-in runtime assets measured:

| Asset | File size | Nodes | Meshes | Primitive records | Materials | Textures | Indexed triangles |
|---|---:|---:|---:|---:|---:|---:|---:|
| \`room-v3.glb\` | 3.12 MB | 63 | 63 | 70 | 28 | 8 | 56,990 |
| \`teacher-room-v2.glb\` | 9.71 MB | 133 | 71 | 78 | 10 | 13 | 233,230 |

Teacher V2 contains 197 animation clips. The pair has 148 glTF primitive records and 290,220 indexed triangles before view-dependent visibility and extra render passes. Primitive count is a source-asset estimate, not a measured renderer draw-call count. These fixed costs are the reason the five presets tune the existing renderer budget rather than deleting meshes or clips.

## Limits and device performance

This configuration changes actual supported model-viewer renderer controls but does not change room geometry complexity, GLB texture payloads or the authored material graph. Those model/texture costs are identical in all tiers. A future asset-LOD or KTX2/Basis texture pipeline would require a separate approved asset optimization task and must preserve the same room identity and placement. This change does not switch to alternate GLBs.

No measured 3D frame-rate benchmark on the Intel i5-7300U / HD 620 reference laptop is claimed here unless a real classroom session is measured on that hardware. The values in the profile table are configuration values, not FPS promises. The hardware scorer recognizes older Intel HD GPUs and selects a conservative starting tier; actual in-session behavior is governed by the existing frame-pressure monitor.
