# NOVA Teacher V2

The active V2 delivery contains only the editable Blender master and the latest optimized browser GLB.

- `teacher_v2.blend` — editable V2 master.
- `teacher_v2.glb` — latest browser-optimized animated GLB (9.71 MB).

## Verified build

- 197 unique animation clips.
- 71 meshes, 78 primitives, 233,230 triangles.
- 10 materials, one shared skin, 60 joints.
- Used texture images preserved byte-for-byte.
- 19,384 constant base-pose TRS channels removed.
- 25 exact duplicate clips removed.
- 33 additional unique clips vs the previous classroom GLB.

The browser GLB is about 76.69% smaller than the merged 41.67 MB V2 source. High-quality Meshopt filters and 16-bit geometry attributes are used. No triangle simplification, texture resizing, texture recompression, or animation resampling was performed. Measured animation errors: maximum rotation deviation 0.826 degrees, translation component error below 0.00042 model units, scale error below 0.00010, and morph-weight error zero. Keyframe timestamps/counts are unchanged.

## Build and archive

Validation report: `teacher_v2-build-report.json`
Exact animation duplicate audit: `teacher_v2-animation-dedupe-audit.json`

The committed V2 Blender master, optimized GLB, and validation reports form a release snapshot. Intermediate source GLBs and workstation-only rebuild helpers are intentionally not part of this repository snapshot.

The live classroom has not been switched to V2 or deployed. Production `teacher.blend` and `teacher.glb` remain unchanged.
