# Nerdlyy classroom room GLB — baked export

Date: 2026-12-04

## Source and output

- Source texture-pass scene (packed archival source): `backups/room/pre-bake-2026-12-04/source-scenes/room_working_2026-12-04_texture-pass.blend`
- Canonical latest Blender scene: `assets/3d/room/room.blend`
- Baked image set: `assets/3d/room/baked/room-v3-2026-12-04/`
- Production GLB: `web/frontend/public/generated/room-v3.glb`
- Export report: `assets/3d/room/reports/room-v3-export-report.json`
- Bake report: `dev/classroom-color-review/baked-room-glb-build.json`

## Bake and export details

The export contains 63 room meshes and 42 object-scoped baked material slots. Each baked slot has a base-colour texture, a metallic/roughness texture with the baked roughness data, and a tangent-space normal texture: 126 external bake PNGs, embedded into the GLB as 128 embedded image/texture records (127 JPEGs and one transparent PNG for the logo). All 126 baked PBR maps are JPEG at quality 94; the Blender source keeps the packed PNG bakes. Six plant meshes that had no UV map were UV-unwrapped in the export copy; room geometry was not redesigned. Plant leaf colour and terracotta pot colour are retained in their baked maps.

The scene uses AgX Medium Low Contrast. Five glTF-compatible spotlights are exported for the web scene. The editable Blender scene retains its authored Area-light setup. Teacher character geometry and animation are deliberately excluded from the room GLB and continue to load from `web/frontend/public/generated/teacher-room-v2.glb`.

## Five graphics presets

The five existing classroom presets were left unchanged. Their current render floors / contact-shadow intensities are:

| Preset | Minimum render scale | Shadow intensity |
| --- | ---: | ---: |
| Cinematic | 1.00 | 0.36 |
| High | 0.79 | 0.29 |
| Balanced | 0.62 | 0.21 |
| Efficient | 0.50 | 0.07 |
| Minimal | 0.31 | 0.00 |

Each preset uses the same room GLB, baked palette, `/nerdlyy/studio/nerdlyy-web-ibl-52.hdr` environment and 0.8 exposure. Only its existing render budget/shadow settings differ.

## Rebuild commands

Rebake the texture-pass source into the working `.blend` and validation GLB:

```bash
/home/kali/apps/blender-5.2.3-linux-x64/blender --background backups/room/pre-bake-2026-12-04/source-scenes/room_working_2026-12-04_texture-pass.blend --python dev/classroom-color-review/build_baked_room_glb.py
```

Export/validate the production room GLB from the baked working scene:

```bash
/home/kali/apps/blender-5.2.3-linux-x64/blender --background assets/3d/room/room.blend --python assets/3d/room/scripts/export_room_runtime.py
```

The production exporter refuses to export if the baked PBR maps, expected room nodes, or five punctual lights are missing, or if Teacher geometry/animations leak into the room GLB.

## Rollback

The previous production room GLB is preserved at:

`backups/room/pre-bake-2026-12-04/room-v3-before-bake.glb`

Previous SHA-256:

`0a02ca8e4941b33b0ed9a6b37907c87d5fcaaca4e6b478bb1c1ab7908eabfa9d`

Current production SHA-256:

`9c28c375d4bbff8af4728e290aa0d3ad7fd5b032a47138db56a02b5782ebf203`

Production size: 9.39 MiB (62.3% smaller than the previous 24.9 MiB production GLB; 76.6% smaller than the 40.2 MiB PNG bake candidate).

## Verification

- Blender bake/export validation: passed (35 meshes affected, 42 material slots; all three PBR channels per slot).
- Production GLB: 63 meshes, 56 glTF materials, 128 embedded images/textures, 5 `KHR_lights_punctual` spotlights, 0 room animations; Teacher remains separate.
- Browser harness pointed at the production GLB: HTTP 200 for room GLB, Teacher GLB and HDR; all five tiers retained the same corrected palette; 197 Teacher animation clips available; no console errors, page errors or failed requests.
- GLB binary audit: header/chunks, image buffer ranges, texture indices, mesh/accessor indices, finite accessor bounds, 126 PBR map references, five spotlights and Teacher separation all passed.
- `tsc --noEmit`: exit 0.
- ESLint on `src/components/3d/ModelViewer.tsx`: exit 0.
- Runtime material palette handles object-scoped baked aliases: neutral/plant references use measured baked medians; orange and teal accents use baked-albedo multipliers; baked aluminium and other roughness maps retain a factor of 1 rather than being multiplied a second time.

## Single saved Blender project

The current baked scene is saved as the only `.blend` in `assets/3d/room/`: `room.blend`. Earlier working/source `.blend` files and their Blender `.blend1` backups are preserved under `backups/room/pre-bake-2026-12-04/source-scenes/`. The build script uses that archived texture-pass source and writes the canonical `room.blend` with Blender auto-version backups disabled.
