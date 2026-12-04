# Nerdlyy classroom — foliage and advanced lighting refinement

Date: 2026-12-04
Repository: `/home/kali/Nerdlyy`

## What was refined

The previous pass removed the warm HDR / multiply-screen overlay wash, but the next visible inspection showed that the foliage materials themselves were too pale. The two existing plant meshes each have 324 vertices and 300 polygons; they were not missing textures or just flat cards. Their authored material assignment was the actual problem:

- `MAT_ROOM_PLANT_ICE`: pale grey-green `(0.27, 0.40, 0.27)`
- `MAT_ROOM_PLANT_AQUA`: muted grey-green `(0.18, 0.31, 0.20)`
- `MAT_ROOM_PLANT_POT`: pale cream `(0.78, 0.74, 0.66)`

The existing leaf geometry was kept. The left and right plant groups now use separate natural green values and the pots use matte terracotta:

| Existing material | Final runtime sRGB value | Surface |
|---|---|---|
| `MAT_ROOM_PLANT_ICE` | `#438D56` | Roughness 0.72, metallic 0 |
| `MAT_ROOM_PLANT_AQUA` | `#286D56` | Roughness 0.70, metallic 0 |
| `MAT_ROOM_PLANT_POT` | `#BD8865` | Roughness 0.82, metallic 0.015 |

## Advanced lighting environment

Created a new 1024×512 linear-light Radiance HDR environment:

`web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr`

File size: 676,477 bytes (about 661 KiB).

The HDR contains a neutral ambient base, broad overhead softbox key, cool side fill, warm side fill, cool/warm rim bounce and a soft camera-side fill strip. It has been generated and reopened in Blender to validate the HDR file. It is a lighting environment map, not a rendered picture of a room.

The classroom uses the same HDR on all five tiers. The color/exposure pipeline is:

- `environmentImage`: `/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr`
- Exposure: `0.80`
- Tone mapping: ACES
- Standard model-viewer / Three.js glTF color-texture and sRGB output path retained (no manual double gamma conversion)
- No full-screen screen/multiply shade or glow overlays

The app keeps the new environment behind the existing model-viewer readiness gate: the room model and named material corrections are ready, and the environment-change event has completed, before the scene is revealed. The existing fallback timer still switches to model-viewer's neutral environment if the custom HDR cannot load.

## Material refinement beyond foliage

Nineteen existing room materials now receive small, one-time runtime PBR corrections during the classroom model load. No additional materials, textures, lights or geometry are created:

- Nerdlyy blue: `#8DB5F4` on the existing blue wall panel, LED strip and table ring.
- Nerdlyy orange: `#FF6B50` on existing orange architectural and table-ring accents.
- Foliage: two different natural greens as above, with warm terracotta pots.
- Walls, pearl panels and ceiling: slightly cooler/deeper neutral values to create separation while remaining light.
- Floor: cool neutral `#C2CBD4`, roughness 0.45.
- Board: clean light neutral `#E9EDF3`, roughness 0.52.
- Aluminium: metallic 0.32 / roughness 0.42.
- Ceiling emissive strength limited to 1.9.

The digital board stays bright and the architecture identity/layout is unchanged.

## Five quality levels

All five presets share the same HDR environment, exposure, tone mapping and material correction. Only render budget and ground shadow vary:

| Tier | Minimum render scale | Ground shadow | Shadow softness |
|---|---:|---:|---:|
| Cinematic | 1.00 | 0.36 | 0.72 |
| High | 0.79 | 0.29 | 0.72 |
| Balanced | 0.62 | 0.21 | 0.72 |
| Efficient | 0.50 | 0.07 | 0.72 |
| Minimal | 0.31 | 0.00 | 0.72 |

No real-time point/directional lights, post-processing, geometry, heavy dependencies, or animation changes were added.

## Files modified by this refinement

Frontend source:

- `web/frontend/src/components/3d/ModelViewer.tsx`
- `web/frontend/src/features/room/ImmersiveRoom.tsx`
- `web/frontend/src/features/room/classroomPerformance.ts`

New lighting asset:

- `web/frontend/public/nerdlyy/studio/nerdlyy-neutral-studio-1k.hdr`

The stylesheet remains on the preceding pass's change that removed the two fake screen-space lighting overlays. User changes elsewhere in the repository were left untouched.

## Visual evidence

All evidence is in `dev/classroom-color-review/`:

- `refined-classroom-front.jpg` — closer Front view with the updated plants and lighting.
- `plant-lighting-before-after.jpg` — original washed-out render next to the new plant/lighting pass, same camera framing.
- `refined-quality-theme-contact.jpg` — five light-theme tiers plus Balanced and Minimal dark-theme views.
- `refined-cinematic-light.png`, `refined-high-light.png`, `refined-balanced-light.png`, `refined-efficient-light.png`, `refined-minimal-light.png` — individual tier screenshots.
- `refined-balanced-dark.png`, `refined-minimal-dark.png` — dark-theme checks.
- `refined-plant-quality-matrix.json` — browser result for each tier/theme.
- `plant-lighting-contact.jpg` — exposure/environment experiment contact sheet.
- `neutral-studio-hdri-preview.jpg` — preview of the generated lighting map.

The browser matrix loaded the actual `room-v3.glb` and `teacher-room-v2.glb` through the installed model-viewer runtime. All seven cases (five light-tier cases and two dark-theme cases) reported:

- Both models loaded; no model-viewer load/error event.
- Environment-change event completed for the custom HDR.
- 197 Teacher animation clips remained available.
- All 19 named material corrections succeeded.
- The exposure, ACES tone mapping, environment URL and per-tier shadow settings matched the values above.

The test run still emits the already-known non-fatal `Mesh is missing primitive index association` model-viewer console diagnostic for some room GLB meshes. It does not become a model-viewer load/error event; the GLBs render and the animation library is present.

## Verification / limitations

- Focused TypeScript check covering `ModelViewer.tsx`, `classroomPerformance.ts`, and the added `classroomColorCorrection` prop contract: PASS (`final-focused-typecheck.log`, exit 0).
- ESLint on `ModelViewer.tsx`, `ImmersiveRoom.tsx`, and `classroomPerformance.ts`: PASS (`final-eslint.log`, exit 0).
- PostCSS stylesheet parse and no-overlay selector check: PASS (`final-css-validation.log`, exit 0).
- `git diff --check` on changed classroom files: PASS.
- Runtime browser matrix: PASS, 7/7 tier/theme cases, 19/19 materials per case, 197 Teacher clips per case.

A complete production `next build` was not completed during this constrained session; the earlier direct webpack build was stopped under memory pressure. The package's `prebuild` hook was not run because it can regenerate/optimize GLB assets, contrary to the no-GLB-change requirement. No numeric FPS claim was made; the browser test used a deterministic software WebGL path for screenshot consistency. The host has Intel HD Graphics 620 hardware, but this pass did not produce a stable hardware FPS benchmark.

## Asset integrity

The original room GLB and Teacher GLB were not rewritten. The original editable room `.blend` was not rewritten. Only the new, separately named HDR lighting resource was added. No GLB export, rebuild, replacement, deployment, commit or push was performed.
