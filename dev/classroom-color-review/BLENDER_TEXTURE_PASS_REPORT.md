# Nerdlyy classroom — Blender procedural texture pass

Date: 2026-12-04
Repository: `/home/kali/Nerdlyy`
Blender version: 5.2.3 LTS

## Working file

New, separately versioned editable scene:

`assets/3d/room/room_working_2026-12-04_texture-pass.blend`

This file was created from the prior `room_working_2026-12-04.blend`. The original `assets/3d/room/room.blend` and the earlier working copy were not overwritten.

Open it in Blender with:

```bash
cd ~/Nerdlyy
blender assets/3d/room/room_working_2026-12-04_texture-pass.blend
```

## What was added in Blender

The new scene keeps the original architecture, camera set, board, Nerdlyy logo, Teacher and geometry. The work is limited to the existing shader graphs, world environment and light energies.

### Procedural surface detail

Existing normal-map image chains were preserved and layered with procedural micro-bump, roughness variation and restrained albedo variation on 13 existing materials:

- `MAT_WALL_WHITE`, `MAT_WALL_WARM`, `MAT_WALL_SOFTGREY`: fine mineral/plaster grain.
- `MAT_CEILING`: fine powder-coated surface.
- `MAT_FLOOR_PORCELAIN`, `MAT_FLOOR_STAGE`: porcelain micrograin and satin stage grain.
- `MAT_ALU_BRUSHED`: directional brushed-metal striation and roughness variation.
- `MAT_NAVY`: subtle acoustic-fabric texture.
- `MAT_ROOM_PLANT_ICE`, `MAT_ROOM_PLANT_AQUA`: separate foliage greens with noise and directional leaf-grain/vein response plus a restrained leaf sheen.
- `MAT_ROOM_PLANT_POT`: terracotta pigment variation and matte clay relief.
- `MAT_BOARD_SCREEN`: extremely fine anti-glare coating.
- `MAT_PEARL`: satin pearl microtexture.

The plant foliage materials remain separate: `MAT_ROOM_PLANT_ICE` uses `#438D56`, `MAT_ROOM_PLANT_AQUA` uses `#286D56`, and the pot uses `#BD8865`. The wall, floor and board stay in the neutral Nerdlyy classroom palette.

### Advanced lighting / Blender world

The working scene now uses the custom 1024×512 neutral softbox HDR environment:

`web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr`

The HDR is packed into the `.blend` so the lighting image is available when the working file is moved. World strength is set to `0.17`.

The scene retains its original ten authored lights. I initially tested four extra studio area lights, but the render became too uniformly bright, so those four were removed. The original ten were instead rebalanced to create a clearer board/ceiling key, softer fill, Teacher key/rim and a restrained wall wash. No new light objects remain in the saved scene.

The saved Blender render configuration is EEVEE with ray tracing, AgX and Medium High Contrast, 64 samples at 1280×720. The final QA render was made at 1280×720 and 48 samples to keep the render within the desktop's available memory.

## Visual evidence

All files are saved in `dev/classroom-color-review/`:

- `blender-after-texture-final.png` — final 1280×720 Blender hero render.
- `blender-after-texture-hero-preview.png` — 960×540 preview.
- `blender-plant-macro-detail.png` — temporary QA camera focused on leaves and terracotta pot; the QA camera is not saved into the working scene.
- `blender-wall-texture-detail.png` — close wall/plaster texture inspection.
- `blender-floor-texture-detail.png` — floor surface inspection.
- `blender-texture-pass-before-after.jpg` — matched 960×540 before/after comparison from the same hero camera and sample count.
- `blender-material-detail-contact.jpg` — plant and wall material-detail contact sheet.
- `blender-geometry-integrity.json` — source-to-working-copy geometry verification.
- `blender-before-texture-matched.png` — matching render from the previous working file.

## Verification

The Blender integrity verifier compares each mesh object's local vertex coordinates, polygon index data and transforms/dimensions between `assets/3d/room/room.blend` and the new texture-pass file.

Result: **PASS**

- Mesh objects: 137 → 137.
- Missing mesh objects: 0.
- Added mesh objects: 0.
- Meshes with changed vertex/polygon hashes: 0.
- Objects with changed transforms/dimensions: 0.
- Procedural texture materials: 13.
- Original area-light rig retained: 10 lights.
- Custom neutral softbox HDR: packed in the working `.blend`.
- Scene properties: `nerdlyy_geometry_changed = false`; `nerdlyy_glb_exported = false`.

Blender render tests completed:

- Hero preview: 960×540, 24 samples.
- Plant/Teacher detail: 640×360, 16 samples.
- Wall/floor macro material previews: 720×480, 16 samples.
- Final hero render: 1280×720, 48 samples.

## Scope / important distinction

This is a native Blender material/world/light refinement. The procedural shader nodes and the four-area-light test were not exported to glTF. The final Blender working file contains the refinements; the live website GLBs remain unchanged. The custom HDR is already used by the classroom renderer from the previous color-lighting pass, but the new Blender procedural textures will only appear in the website after a separately approved GLB export/rebuild step.

No geometry was changed. No GLB was exported, replaced, optimized or rebuilt. No deployment, Git commit or push was performed. The original `.blend` files and unrelated user changes were preserved.
