# Teacher technical audit — Phase 1

Audit date: 2026-11-22  
Historical audit target: `nova_character_final.blend` (superseded and removed after the production fixes). Current source: `teacher.blend`. Counts below describe the earlier audit snapshot.  
Blender: 5.2.3 LTS


## Current production-copy snapshot

- One `NOVA_Rig` with 60 bones (48 deforming); 73 renderable hero meshes, all UV-complete.
- 143 actions: all 132 audited original names plus one courteous-bow variant and ten facial-speaking variants.
- 63,882 base triangles; 232,310 evaluated triangles with the current modifiers.
- The 166 skinned meshes retain normalized weights. No animated GLB has been built.

## Verified specifications

| Area | Current state |
|---|---|
| Armatures | 1 (`NOVA_Rig`) |
| Bones | 60 total: 48 deforming, 12 hand/wrist controls; 32 connected |
| Constraints and drivers | 30 Copy Rotation constraints on the hand/finger controls; 24 drivers reading 18 custom hand/wrist properties; no IK, joint-limit constraints, or object constraints |
| Renderable character meshes | 73; all have an armature modifier |
| Scene meshes | 167, including the 73 character parts, two hidden LOD sets, the hidden head dome, and the stage floor |
| Base geometry | 30,503 polygons; 63,882 triangles across the 73 renderable character meshes |
| Evaluated geometry | 113,579 polygons; 229,902 triangles with current bevel modifiers evaluated |
| LOD geometry | LOD1: 46 meshes / 23,370 triangles; LOD2: 46 meshes / 9,967 triangles. Both collections are hidden and have no runtime switching setup. |
| Actions | 132 total: 120 `NOVA_Teacher_` clips and 12 original actions |
| Animation data | 24 fps; 24,864 F-curves and 234,071 keyframe points; all inspected keys use Bezier interpolation. 126 clips span 96 frames (4 seconds), 4 span 72 frames (3 seconds), 1 spans 120 frames (5 seconds), and 1 spans 60 frames (2.5 seconds). |
| Face | 26 shape keys on an 86-vertex face mesh: Basis plus 25 expression, viseme, blink, and eye-shape controls. Each of the 132 actions has 25 facial shape-key curves. |
| Skin weights | 166 armature-skinned meshes across the scene; 0 unweighted vertices, invalid group names, or non-normalized weighted vertices. 54,133 vertices use one influence and 128 use two. |
| Materials and images | 10 used Principled materials; 16 image datablocks, 14 packed. Color and roughness maps are 256×256, shared detail normal is 1024×1024, and the chest symbol is 1254×1254. The separate baked package contains 2K maps; the main editable file has no 4K maps. |
| UVs | 51 of 73 renderable meshes have a UV layer. 22 textured meshes do not, including the shoe uppers, soles, ankle gaskets, ear details, finger gaskets, and hip rings. This is the clearest glTF material-compatibility defect. Existing UVs extend outside 0–1, but the image nodes use REPEAT sampling, so that tiling is valid. |
| Surface quality | 30,499 of 30,503 source polygons are smooth shaded; 53 bevel and 55 weighted-normal modifiers are present. Seven open-edge meshes are decal/graphic/ring shells rather than broken body shells. No exact duplicate vertices were found in the renderable meshes. |
| Scene preview | EEVEE, 900×1200, 96 render samples, Standard view transform, Medium High Contrast look, exposure −0.55. This is a render setup, not a separate low-end runtime preset. |

## What is already working

- The model has a complete articulated skeleton, separate finger phalanges, hand-control sliders, and a facial shape-key system.
- All 132 actions are present. The existing `rig_animation_check.txt` records 660 valid pose samples and 560 valid representative deformed-mesh samples, with no missing teacher deform poses. That report predates the two new ankle-gasket meshes; the current audit separately rechecked all current skin weights.
- All action and facial animation data is stored in the editable blend. The baked GLB under `baked/` is a static atlas snapshot, not the animated character delivery.
- The body and major armor parts already have nondestructive bevel and weighted-normal modifiers. They should be retained in the editable master and baked into an export copy where needed.
- The two hidden LOD sets already provide useful lower geometry budgets and should be retained rather than merged into the hero mesh.
- The shoe work already present in the current file gives the uppers a flatter seat, a layered sole with matte rubber and orange trim, and ankle gaskets centered on the shin. The gaskets now blend weights from shin to foot so they can follow ankle flex.

## Defects and limits found

1. **UV coverage (resolved in Phase 2 production copy):** The audited source had 22 textured meshes without UV coordinates. The production copy now has UVs on all 73 renderable meshes.
2. **Modifier/export handling:** Applying the glTF exporter's global “Apply Modifiers” option would prevent the face shape keys from exporting. Bake non-armature bevel and normal modifiers only on the export copy, while leaving the face mesh's shape keys intact.
3. **Blending:** The armature originally had no NLA transition setup. The face ShapeKeys ID has 10 legacy NLA tracks, all muted with zero influence. Phase 4 adds a separate Blender NLA helper and demo; portable runtime crossfades still need engine-specific code because glTF clips do not carry Blender constraints, drivers, or control sliders.
4. **Rig capabilities:** FK is appropriate for the current in-place teacher gestures. There are no IK or joint limits, and no dedicated gaze-direction controls. Foot locking would be needed before adding locomotion or planted-step clips.
5. **Animation quality:** The action library is broad and the existing curves use Bezier keys, but interpolation alone does not prove natural motion. Phase 3 sampled six clips and added one separate bow variant; the full library still needs broader visual approval. The library has no locomotion, so planted-step and foot-lock checks do not apply to its current in-place cues.
6. **Texture detail:** Most color and roughness maps are only 256². The 1K detail normal and 2K baked package are available, but close-up texture detail is limited. Do not upscale flat maps blindly; use a shared 2K runtime atlas and reserve 4K for details that visibly benefit.
7. **LOD use:** LOD1 and LOD2 are stored but hidden, with no runtime selection. They have UVs and skin weights, but a direct render review found their proportions and blank head display belong to an older Teacher design; do not switch to them for the current hero.
8. **Runtime target:** No target engine or avatar runtime was specified. Engine-specific crossfade code and runtime validation should wait until that target is known; the Blender master and GLB clips can remain platform-neutral.

## Production plan

1. Keep the current editable master unchanged from this point onward. Work in `nova_character_production.blend`, seeded from the current audited state.
2. Phase 2: finish the ankle/foot fit on the production copy; add UV layers to the 22 UV-less textured meshes; preserve all existing vertex groups and all 132 action names.
3. Phase 3: review a representative set of welcome, pointing, explaining, listening, counting, and closure clips in motion; refine only demonstrated timing or contact issues. Add improved variants under new names rather than replacing originals.
4. Phase 4: create a reusable Blender transition setup for idle/action and face/body layers. Keep engine-specific runtime crossfades deferred until the target platform is chosen.
5. Phase 5: improve the PBR set selectively. Reuse the 2K atlas where its UVs match; add/pack ORM data and use larger maps only for areas where close-up review shows a measurable benefit. Keep the project within the stated 11 GB RAM / integrated-graphics budget.
6. Phase 6: preserve modular meshes and the current LOD geometry. Use the 73-part hero mesh, 46-part LOD1, and 46-part LOD2 as separate quality levels; do not merge articulated parts for draw-call savings without a measured need.
7. Phase 7: only after the visual, UV, rig, and animation checks pass, build the animated GLB with all 132 named actions and facial morph animation. Bake constraints/drivers into sampled clips, bake bevel modifiers per mesh, and retain facial shape keys. No animated GLB was built in this audit phase.

## Source-preservation note

The main `nova_character_final.blend` had already been modified for the shoe request before this audit brief arrived. No exact pre-change copy of the 132-action/60-bone project was found. The available older candidate has only 12 actions, and the older polished file has 10 actions and 48 bones, so neither is a valid replacement. The current main file will be left unchanged from here; the separate production copy is the recoverable working file for subsequent phases.

## Phase 2 progress — production copy

Saved `nova_character_production_phase1.blend` and `nova_character_production_phase2.blend` as recovery checkpoints. Completed UV, ankle, and shoe-shell work in `nova_character_production.blend`; the source master remains untouched from the point noted above.

- UV coverage improved from 51/73 to 73/73 renderable meshes. Smart unwraps were added to the 22 textured parts without UVs. The shoe upper/sole unwrap uses a continuous layout with the seam under the foot and at the heel; the review render shows no prominent side seam.
- The ankle gaskets remain centered on the ankle opening and blend between the shin and foot groups. Their 256 vertices per side remain weighted and normalized.
- The shoe uppers had no edge-softening modifier and showed a small flat toe cap in the render. A level-1 Catmull–Clark modifier on each upper softens the toe silhouette. The outsole bevels remain unchanged. A bevel test was rejected because it made the cap more visible.
- Updated review render: `preview/nova_production_shoes_polished.png`; detail crop: `preview/nova_shoes_polished_detail.png`.
- Rechecked the production copy: 132 actions, 60 bones, 26 face shape keys, 166 skinned meshes, 0 unweighted vertices, 0 invalid groups, 0 non-normalized weights, and all 73 renderable meshes have UVs. Base geometry remains 63,882 triangles; evaluated geometry with current modifiers is now 232,310 triangles (up from 229,902, +2,408 / about 1.05%).
- Saved a completed recovery checkpoint as `nova_character_production_phase2_complete.blend`. No GLB has been built.

## Phase 3 motion scan — read-only

A full F-curve scan of all 132 actions sampled 1,825,056 integer-frame rotation values. All 234,071 keys are Bezier with AUTO_CLAMPED handles; no non-finite curves were found. The highest one-frame Euler component change was 0.192 radians (about 11 degrees) on `NOVA_Thinking`, right forearm, frames 21–22. This is a fast gesture peak to inspect visually, not by itself proof of a pop.

The loop actions checked (`NOVA_Idle_Loop`, `NOVA_Idle_Loop_HandDynamics`, `NOVA_Speaking_Loop`, and all 10 teacher speaking loops) close at matching start/end channel values. Sampled teacher pelvis drift is small (about 7–10 mm). The current library contains in-place teaching gestures, not locomotion clips. Foot-contact quality across every pose still needs a visual pass before new walking or planted-step actions are added.

At the time of this read-only scan, no new action clips had been created or overwritten. Phase 3 later added a separate V2 bow variant. No GLB has been built.


## Phase 3 — targeted animation review

- The integer-frame scan covered all 132 pre-existing actions (1,825,056 sampled rotation values). The curves remain finite Bezier curves with auto-clamped handles, and the checked idle/speaking loops close at matching channel values.
- Rendered five poses each for six representative clips: welcome wave, upper-right board point, ask follow-up, count to three, definition speaking loop, and end-of-lesson bow. The in-place clips keep both shoes planted in these samples. Review sheet: `preview/nova_motion_review_contact.png`.
- The original `NOVA_Teacher_Lesson_Closure_End_Of_Lesson_Bow` presented with an open hand but had no visible torso bow. Added `NOVA_Teacher_Lesson_Closure_End_Of_Lesson_Bow_V2_Courteous_Bow`: a gently eased torso hinge, head counterbalance, and reduced arm lift. Kept the original clip unchanged. Front view: `preview/nova_bow_variant_review.png`; production camera preview: `preview/nova_courteous_bow_v2.png`.
- The V2 action uses the same rig and facial slots as the source clip. The original 132 action names are preserved; the production copy now has 133 actions. Checkpoint: `nova_character_production_phase3.blend`.
- This is a targeted visual pass, not a frame-by-frame visual approval of every action. The full curve scan covers all old actions; representative rendered samples cover six clips.

## Phase 4 — Blender transition system

- Added `animation_tools/nova_nla_transitions.py`. `build_crossfade()` makes paired NLA tracks for the rig and facial ShapeKeys ID, assigns the matching action slots, and crossfades full-body clips without editing their source curves.
- Verified `NOVA_Idle_Loop_HandDynamics` (two repeats) into `NOVA_Teacher_Welcome_Gentle_Hello_Wave` with a 12-frame crossfade. Pose samples progress continuously through the overlap; visual contact sheet: `preview/nova_idle_to_welcome_crossfade.png`. Open `animation_tools/nova_transition_demo.blend` to inspect the working NLA stack.
- Existing actions are full-body clips with overlapping bone channels, so no upper/lower-body layer masks were added. Runtime crossfades are engine-specific and remain deferred until a target engine is specified. The Blender NLA helper and demo are platform-neutral previews.

## Phases 5–6 — current status

- The editable character uses PBR Principled materials. Main source base-color and roughness images are mostly 256×256, with a 1024×1024 shared detail normal. A separate baked atlas package already has 2K base-color, normal, AO, roughness, metallic, emission, and ORM assets. No maps were blindly upscaled to 4K: the 2K atlas uses the baked package's UV layout and is not a drop-in replacement for the separate production meshes.
- The main studio scene remains Eevee at 900×1200 with 96 render samples. Added `NOVA_EEVEE_LowEnd_Preview`: 720×960, 8 viewport TAA samples, 32 render TAA samples, and Fast GI at quality 0.25 / 8 steps. Preview: `preview/nova_runtime_lowend_preview.png`. This is a Blender preview profile, not an engine runtime preset.
- Rendered and compared both existing LOD sets against the current hero. LOD1 (23,370 triangles) and LOD2 (9,967 triangles) each have 46 skinned, UV-mapped meshes, but both show an older, bulkier character with a blank head screen. They remain hidden and unwired. Comparison: `preview/nova_lod_identity_mismatch.png`. A new LOD should be generated from the current hero only after target budgets and acceptable silhouette loss are agreed.
- Phase 2's shoe subdivision adds 2,408 evaluated triangles (about 1.05%) while base geometry and all actions remain intact. Overall evaluated hero geometry is 232,310 triangles.
- No animated GLB has been built. GLB export and glTF playback validation remain pending by the user's instruction.


## Follow-up — speaking face and shoe fit

- Checked the original `NOVA_Speaking_Loop`: it already animates eight viseme curves and blinks. The ten newer `NOVA_Teacher_Speaking_Loops_*` actions had facial curves but their viseme values were flat.
- Added ten `_V2_Facial` action variants, retiming the original speaking-loop visemes from 72 to 96 frames. Each new variant retains its teacher body's motion and original blink timing; all 132 pre-existing action names remain unchanged. Each variant has eight visibly moving visemes. Review: `preview/nova_speaking_face_v2_contact.png`.
- Lowered both shoe uppers by 4 mm so each upper intersects its foot-weighted sole by 4.5 mm. The ankle gasket still overlaps the upper by about 5.6 mm and is weighted to shin and foot. The shoe upper and sole remain foot-weighted. Close-up: `preview/nova_shoe_connection_fixed_single.png`.
- Current production count: 143 actions (131 teacher actions including 11 variants, plus 12 original actions); base hero geometry remains 63,882 triangles and evaluated hero geometry remains 232,310 triangles. Recovery file: `nova_character_production_face_shoe_update.blend`.
- No GLB export was started.
