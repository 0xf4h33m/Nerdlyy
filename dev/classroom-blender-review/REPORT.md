# Nerdlyy classroom continuation report — 2026-12-04

## Scope and safety

Continued the existing classroom implementation in `/home/kali/Nerdlyy`. The initial Git working tree was already dirty in several unrelated areas; those changes were left in place. No branch reset, checkout, commit, push, deployment, GLB export, GLB rebuild, or GLB replacement was performed.

The source classroom scene was `assets/3d/room/room.blend`, opened in Blender 5.2.3. The original file was not saved over. Its SHA-256 remained:

`785d0680485ad24bc8b5afce789e78c96abf09dce4411a082100a6fd33484310`

## 1. Teacher animation root cause

The Teacher's extra-model/mixer routing was not the cause. `ModelViewer` uses the room as model index `0` and the Teacher `<extra-model>` as model index `1`. The controller's `TEACHER_MODEL_INDEX = 1` is correct. `ModelViewer.tsx` already waits for the loaded viewer before creating the controller and calling the greeting.

The concrete failure path was in the Minimal graphics preset: `ambientIdleAnimation: false`. When a one-shot greeting or teaching gesture finished, `returnLaneToIdle('body')` deliberately refused to append the breathing idle clip. The body therefore remained at the last pose. The facial idle return path also did not consistently share the reduced-motion gate. This was a preset/idle-return policy issue, not a missing animation library or a wrong mixer index.

The fix keeps low-cost breathing idle on all five existing quality tiers. Only an explicit reduced-motion preference suppresses ambient body and facial idle. Reduced-motion does not remove intentional listening, thinking, speaking, explaining, pointing, greeting, or board-writing gestures. Existing low-frequency ambient gesture scheduling remains throttled: Minimal 28 seconds, Efficient 23 seconds, and other tiers 17 seconds between idle-only secondary gestures.

## 2. Animation clips and classroom wiring

The V2 Teacher GLB has 197 named clips. Verified clips include:

| State | Verified clip(s) |
|---|---|
| Idle body / face | `NOVA_Human_Idle_Breathing_Sway_Loop`; `NOVA_Human_Idle_Breathing_Sway_Loop_Face` |
| Greeting body / face | `NOVA_Teacher_Human_Warm_Greeting_Wave`; `NOVA_Teacher_Human_Warm_Greeting_Wave_Face` |
| Listening body / face | `NOVA_Teacher_Human_Listen_Attentive_Loop`; `NOVA_Teacher_Human_Listen_Attentive_Loop_Face` |
| Thinking body / face | `NOVA_Thinking`; `NOVA_Thinking_Face` |
| Speaking | `NOVA_Teacher_Human_Explain_Conversational_Loop` and its face clip |
| Explaining | `NOVA_Teacher_Human_Emphasize_Key_Point` and its face clip |
| Pointing | `NOVA_Teacher_Human_Point_Board_Upper_Right` and its face clip |
| Board writing | `NOVA_Teacher_Human_Write_Board_Phrase` and its face clip |
| Positive reaction | `NOVA_Teacher_Human_Encourage_And_Nod` and its face clip |
| Ambient gesture | `NOVA_Teacher_Listening_Thinking_Listen_And_Nod`; `NOVA_Teacher_Board_Work_Step_Back_And_Review` |

All clip playback continues to use the existing controller, independent body/face lanes, model index `1`, and existing crossfade behaviour. One-shot lanes return independently to idle. There is no per-frame procedural rig update or new controller.

Classroom event connections added:

- The first non-empty streamed answer delta starts a single board-writing gesture.
- A text-mode completed answer containing board visuals starts a pointing gesture.
- A prepared fallback answer uses the board-writing gesture.
- Existing greeting, thinking, listening, speaking, explaining, idle and return-to-idle paths remain intact.

`playHappy()` remains available in the existing controller but is not automatically fired for arbitrary AI answers. The classroom response contract inspected in `ImmersiveRoom.tsx` exposes answer text and presentation visuals, but no explicit graded/correctness signal. A correct-answer trigger should only be wired when a verified assessment event reaches this classroom.

## 3. Changed frontend files

- `web/frontend/src/features/room/classroomPerformance.ts` — Minimal keeps breathing idle; explicit reduced-motion preference gates ambient idle; preset description updated.
- `web/frontend/src/features/room/teacherAnimationController.ts` — facial idle return is subject to the same ambient/reduced-motion gate; changing profile to reduced motion clears already-running idle body/face clips.
- `web/frontend/src/features/room/ImmersiveRoom.tsx` — board-writing begins at the first streamed text delta; text-mode board visuals trigger pointing; fallback content uses board-writing.

`ModelViewer.tsx` was not changed because source loading, viewer readiness, extra-model indexing and the model-viewer API semantics checked out. `classroomPreferences.ts` was not changed; its stored preference keys remain compatible.

The repository already had other modifications, including in `ImmersiveRoom.tsx`. The incremental `ImmersiveRoom.tsx` delta is also preserved separately at `dev/classroom-blender-review/prechange/ImmersiveRoom.tsx` for reference. This report does not claim ownership of unrelated pre-existing changes.

## 4. Blender scene inspection and saved working copy

Opened the actual approved editable scene `assets/3d/room/room.blend` in Blender 5.2.3 and inspected its hierarchy, camera set, materials, board, logo, lighting, robot placement and viewport. The room already had its architectural layout, logo and robot arrangement in place, so no speculative geometry or layout changes were made.

Saved the enhanced scene as:

`assets/3d/room/room_working_2026-12-04.blend`

The existing source remains unchanged. The working file has the approved classroom HDR image packed into the Blender world, so the saved scene does not depend on the original external HDR path to retain that environment image.

### Material changes

- Teaching-board screen: roughness `0.84 → 0.34`, metallic `0 → 0.025`, coat weight `0.10`, coat roughness `0.24` for controlled screen reflections.
- Porcelain floor: roughness `0.32 → 0.36`, restrained coat `0.10`, coat roughness `0.30`.
- Presentation stage: roughness `0.34 → 0.40`, restrained coat `0.06`.
- Brushed aluminium: metallic `0.48 → 0.52`, roughness `0.32 → 0.37`.
- Blue architectural panels: roughness `0.48 → 0.54`.
- Painted white / warm / soft-grey walls: roughness increased slightly to `0.62 / 0.62 / 0.57`.
- Existing blue, teal, orange, ceiling and stage LED emission strengths were reduced to avoid over-bright accents.
- Existing image-based normal maps were retained; no authored normal network was replaced.

### Lighting and environment changes

- Reused the existing runtime environment asset `spruit-sunrise-1k.hdr` at world strength `0.12` and packed it into the `.blend`.
- Increased the size of the existing area/softbox lights and moderated their energy to soften hotspots while preserving the white architectural lighting and existing blue/coral accents.
- Enabled EEVEE ray tracing and saved the working scene at 64 render samples for the high-quality Blender preview.
- No new light objects were added; the existing ten lights remain.

### Architecture, branding and Teacher placement

No room geometry, board position, camera object, logo object, Teacher object, mesh data, object transform, rig or layout was changed. This was deliberate: the inspected scene's board, horizontal logo, panel joints, ceiling structure and Teacher floor marker were already aligned, and a speculative rebuild would have introduced unnecessary risk. The work is a material/world-lighting/render-quality pass, not a new architecture model.

## 5. Blender verification

`dev/classroom-blender-review/blender-verification.json` compares the original and working `.blend` files. It checks object names/types/data, object transforms/dimensions, and per-mesh SHA-256 fingerprints derived from local vertex coordinates and polygon index data.

Result: **PASS**

- Objects: `158 → 158`
- Mesh polygons: `48,607 → 48,607`
- Mesh geometry fingerprints changed: `0`
- Object transform/dimension changes: `0`
- Missing objects: `0`
- Added objects: `0`
- Cameras: `9`
- Lights: `10`
- Existing wall/floor normal-map nodes: preserved
- Blender engine: `BLENDER_EEVEE`; ray tracing enabled; 64 samples
- Approved HDR: packed in the working file

## 6. Visual evidence

All images are in `dev/classroom-blender-review/`:

- `before-after-comparison.jpg` — matched before/after contact sheet for full room, board, ceiling, side architecture, Teacher, stage/floor and logo.
- `full-room-before-after.jpg` — wide full-room side-by-side.
- `before-room-wide.png`, `after-room-wide.png` — same wide camera, 1280×720, 64 samples.
- `after-cam-board.png`, `after-cam-ceiling.png`, `after-cam-sidewall.png`, `after-cam-nova.png`, `after-cam-table.png`, `after-cam-logo.png` — detail views.
- `after-blender-ui.png` — Blender desktop with the versioned working copy open in the viewport.
- `teacher-animation-runtime.png` — browser render of the actual room GLB with the Teacher extra-model.

## 7. Tests performed

- TypeScript: `tsc --noEmit` — PASS (`final-static-checks.log`, exit 0).
- ESLint on the three changed frontend files — PASS (exit 0).
- `git diff --check` on changed classroom sources — PASS.
- Controller simulation against the actual GLB animation-name list — PASS. It checks all five existing graphics tiers, Minimal breathing idle, reduced-motion suppression, greeting-to-idle, and listening/thinking/explaining/pointing/happy/board-writing clip selection on model index 1.
- Real Chromium + `@google/model-viewer` test with the actual `room-v3.glb`, `teacher-room-v2.glb` and registered Meshopt decoder — PASS. It observed 197 clips, the greeting's two `finished` events, then both body and face idle clips active on mixer index 1. `model-viewer` dispatched no load/error events.
- Blender source-vs-working-copy geometry/material verification — PASS.
- Before/after Blender renders — completed.

The browser test still logs repeated non-fatal `Mesh is missing primitive index association` diagnostics from the `@google/model-viewer` scene-graph/material-variant inspection for some room meshes. These are console diagnostics, not `model-viewer` load/error events; the models render and the animation test passes. The GLBs were intentionally not edited during this task.

## 8. Remaining issues and handoff

1. The AI classroom response contract does not currently expose a verified correct-answer/graded-event signal, so automatic happy/praise animation is not wired. `playHappy()` is available for a future verified assessment event.
2. The browser's non-fatal primitive-association console diagnostics remain. A future GLB metadata/variant audit may address these, but would require explicit approval to modify/export GLBs.
3. Blender EEVEE world/render settings are saved in the native scene. The live browser classroom still uses the currently deployed/runtime GLBs and its own `model-viewer` renderer; these Blender-only material/light changes will not affect the website until a later, explicitly approved asset conversion/export step.
4. The project currently names its five tiers Minimal, Efficient, Balanced, High and Cinematic (plus Automatic). These existing preference IDs were preserved rather than renamed to Low, Normal, High and Ultra, which could invalidate stored user preferences.
5. No structural geometry refinement was needed after inspecting the existing scene; this pass intentionally concentrates on material and lighting quality.

## Explicit confirmation

**No GLB was exported, rebuilt, optimized or replaced. No deployment or push was performed.** The original `assets/3d/room/room.blend` and the existing runtime GLBs remain unchanged. The only new production-area asset is the separately named Blender working copy `room_working_2026-12-04.blend`.
