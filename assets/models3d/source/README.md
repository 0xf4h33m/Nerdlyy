# models3d/source — 3D source status

**No `.blend` files are stored here.**

The 75 GLB models in `../glb/` were modelled procedurally and exported through a
Blender (MCP) session; the native `.blend` scene files were **not** saved during
that export. This is recorded as a known gap in `ASSET_AUDIT_REPORT.md`.

The canonical editable source for every model is the procedural generator:

```
../../source/generators/gen_models3d.py     # ~2,000 lines of scene specifications
```

## Regenerating the models (and editable scenes)

```bash
# headless rebuild of all 75 GLBs
blender --background --python ../../source/generators/gen_models3d.py

# or from inside a running Blender with the MCP addon
exec(open("../../source/generators/gen_models3d.py").read())   # then call main()
```

To preserve editable scenes in future runs, call
`bpy.ops.wm.save_as_mainfile(filepath=".../models3d/source/<slug>.blend")`
after each model is built and before exporting the GLB. Storing those files
here is the intended purpose of this directory.

Notes:
- Models use primitives only (no external meshes, no image textures), so the
  Python spec fully determines each scene — no data loss beyond edit history.
- Brand colours come exclusively from `../../source/generators/brand.py`.
