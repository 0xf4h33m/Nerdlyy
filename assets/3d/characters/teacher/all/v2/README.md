# Teacher V2

The classroom uses one V2 Teacher model across all graphics tiers. The editable source is `teacher_v2.blend`; the optimized runtime is:

- `teacher_v2.glb` — the byte-identical mirror of `web/frontend/public/generated/teacher-room-v2.glb`.
- Runtime size: 8,090,752 bytes (7.716 MiB), below the enforced 8 MiB budget.

## Verified runtime

- 197 unique animation clips and 9,811 animation channels.
- 71 meshes, 78 primitives and 233,230 triangles.
- One shared skin with 60 joints.
- All 71 skinned nodes retain their rig associations.
- All 13 WebP textures are preserved.
- All six shoe parts (left/right ankle gaskets, soles and uppers) have joint and weight attributes.
- The right ankle gasket is weighted only to `NOVA_foot_R` and `NOVA_shin_R`.

The runtime keeps its existing optimized geometry, WebP textures and animation data. The foot repair replaces only the faulty right ankle-gasket mesh and appends its rig-weighted geometry, leaving the rest of the model and its 197 clips intact.

## Root cause and repair

The Blender master contains both the production `Scene` and a low-end preview scene. The old runtime's right ankle gasket had been emitted without `JOINTS_0` / `WEIGHTS_0`, so the ankle ring did not follow the right foot and shin. The repaired export selects the production scene and verifies the 60-joint skeleton. The patcher replaces the old right gasket mesh in the existing compressed GLB, rather than rebuilding or recompressing the complete character.

## Rebuild and verification

Run from the repository root:

```bash
BLENDER_BIN=/path/to/blender assets/3d/characters/teacher/all/v2/build-runtime.sh
```

The script exports the two ankle gaskets against the production rig, applies the verified mesh repair, updates the public runtime and editable asset mirror, regenerates the download-size manifest, and runs the runtime validator plus the classroom graphics-profile regression suite.

The runtime validator checks the actual decoded bone weights, all six shoe meshes, animation count, skeleton, texture format, byte budget and byte-identical asset mirror. The graphics-profile suite contains 97 checks across the five quality tiers.

Validation report: `teacher_v2-build-report.json`
Animation duplicate audit: `teacher_v2-animation-dedupe-audit.json`

## Deployment status

The local source and runtime assets are repaired and validated. No production deployment or GitHub push has been performed. The main production `teacher.blend` and `teacher.glb` assets remain unchanged.
