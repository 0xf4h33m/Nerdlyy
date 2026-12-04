# Nerdlyy classroom color / visual-clarity correction — 2026-12-04

## Outcome

The existing classroom now uses one consistent, neutral studio environment and a lower ACES exposure. The two full-screen CSS blend layers that were altering the finished 3D image have been removed. Existing blue/orange brand surfaces are corrected through the model-viewer material API at scene load, without writing into either GLB.

The result retains the same room, board, logo, Teacher model, cameras, geometry, interactions and five quality tiers. The scene remains bright; the corrected wide render shows the left blue panels, navy acoustic wall, coral board/rear accents, Teacher stage ring and hologram table with clearer separation.

## 1. Root cause

The washed-out appearance was caused by a combination of lighting, exposure and screen-space compositing rather than a broken sRGB texture pipeline:

1. **Warm environment and inconsistent tiers.** Cinematic, High and Balanced used `spruit-sunrise-1k.hdr`, a warm sunrise environment. Efficient and Minimal used model-viewer's built-in `neutral` environment. The same albedo therefore looked warmer in three presets and cooler in two.
2. **Exposure.** The classroom passed `exposure={1.3}` with ACES tone mapping. The board, warm-white walls and porcelain floor were pushed toward cream/white and lost surface separation.
3. **Fake screen-space lighting.** `ImmersiveRoom` placed `.lightingShade` and `.lightingGlow` over the 3D canvas at z-index 3. They used `mix-blend-mode: multiply` and `mix-blend-mode: screen`, respectively. The screen blend included large white/warm gradients, so the completed render was recoloured after Three.js had already drawn it. Their opacity also changed between Efficient and Minimal, and their backgrounds changed in the light theme.

The GLB material/texture path did **not** require a global sRGB override. The existing model-viewer/GLTF pipeline already applies the normal glTF color-texture handling and sRGB output path. I retained that path and did not add manual conversions or a second output-color-space transform. No custom post-processing or fog pipeline was present in the classroom call that needed changing.

## 2. Files modified

- `web/frontend/src/components/3d/ModelViewer.tsx`
- `web/frontend/src/features/room/ImmersiveRoom.tsx`
- `web/frontend/src/features/room/ImmersiveRoom.module.css`
- `web/frontend/src/features/room/classroomPerformance.ts`

Backups of each file as it existed immediately before this color pass are in `dev/classroom-color-review/prechange/`. They include any earlier user work already present in those files; no unrelated content was restored or reset.

## 3. Renderer / color management changes

The immersive classroom now passes:

- `environmentImage="neutral"`
- `exposure={0.95}` (previously `1.3`)
- `toneMapping="aces"` (retained)

I did not override `outputColorSpace`, set texture `colorSpace` by hand, or perform a manual gamma conversion. Brand hex factors are passed through model-viewer's PBR material API, which follows its existing color-management path.

## 4. Material corrections

`ModelViewer` has an optional `classroomColorCorrection` prop, defaulting to `false`. It is enabled only for the immersive classroom. On the existing room model's `load` event, the component resolves the named materials, awaits `ensureLoaded()`, applies the correction once, and only then reveals the viewer. Missing/unsupported optional materials are caught individually so they cannot block room loading. No animation-frame work or new material/texture is created.

| Existing material | Correction |
|---|---|
| `MAT_ROOM_PANEL_BLUE` | Base `#8DB5F4`; metallic `0.04`; roughness `0.58` |
| `MAT_BLUE_LED` | Base/emission `#8DB5F4`; metallic `0`; roughness `0.36`; emission strength `0.82` |
| `MAT_TABLE_RING_BLUE` | Base/emission `#8DB5F4`; metallic `0.08`; roughness `0.45`; emission strength `0.82` |
| `MAT_ORANGE_ACCENT` | Base/emission `#FF6B50`; emission strength `0.88` |
| `MAT_ORANGE` | Base `#FF6B50`; metallic `0.05`; roughness `0.44` |
| `MAT_TABLE_RING_ORANGE` | Base/emission `#FF6B50`; metallic `0.05`; roughness `0.46`; emission strength `0.76` |
| `MAT_TABLE_EMISSION` | Emission `#8DB5F4`; strength `0.82` |
| `MAT_CEILING_LED` | Emission strength reduced from the original `2.8` to `1.9` |
| `MAT_ALU_BRUSHED` | Metallic `0.32`; roughness `0.42` |
| `MAT_FLOOR_PORCELAIN` | Roughness `0.40` |

The wall, board and floor base materials otherwise retain their authored neutral identity. The Teacher GLB's textured materials were not recoloured.

## 5. Lighting and quality tiers

- Removed the `.lightingShade` and `.lightingGlow` DOM elements and all their base, tier-specific and light-theme CSS rules. No fake screen-space multiply/screen passes remain.
- The immersive room no longer uses the warm sunrise HDR; it uses the built-in neutral studio environment in every tier.
- No real lights, geometry, baked maps, board placement, logo, camera, rig or Teacher position were changed.
- All five existing tier IDs and settings remain. Their minimum render scales and shadow budgets still differ; their environment, exposure, tone mapping and base material corrections are identical.

| Tier | Minimum render scale | Ground shadow | Environment / exposure |
|---|---:|---:|---|
| Cinematic | 1.00 | 0.28 | Neutral / 0.95 |
| High | 0.79 | 0.22 | Neutral / 0.95 |
| Balanced | 0.62 | 0.12 | Neutral / 0.95 |
| Efficient | 0.50 | 0 | Neutral / 0.95 |
| Minimal | 0.31 | 0 | Neutral / 0.95 |

No extra real-time light, geometry, texture, dependency, full-screen shader or post-processing effect was added.

## 6. Visual verification

The test harness loaded the actual production `room-v3.glb` and `teacher-room-v2.glb` files through the installed `@google/model-viewer` runtime, with the same extra-model offset and scale used by the classroom. It did not substitute a generated classroom image.

Evidence is saved in `dev/classroom-color-review/`:

- `before-after-color-fix.jpg` — original washed-out render versus corrected light-theme render at the same front camera.
- `final-balanced-wide.png` — wider corrected render showing board, walls, blue panel, navy slats, Teacher stage and hologram table together.
- `final-quality-theme-contact.jpg` — Cinematic, High, Balanced, Efficient and Minimal (light), plus Balanced and Minimal (dark), and the wider Balanced render.
- `final-quality-matrix.json` — per-case load, material and renderer settings.
- `hd620-live-browser-window.png` — visible Chromium render of the actual room and Teacher GLBs on the local desktop.

All seven tier/theme matrix cases loaded successfully, exposed the same 197 animation clips, and applied all 10 named material corrections. The test observed no `model-viewer` `error` events. The machine reports an Intel HD Graphics 620 (Kaby Lake GT2) and Mesa Intel OpenGL 4.6; the visible desktop render was inspected there. Chromium's separate GPU-process diagnostics were not reliable enough to claim a numeric hardware FPS result.

The headless repeatable matrix used SwiftShader for screenshots. The additional visible Chromium pass was run without the SwiftShader flags. The full React `/room` route was also attempted locally, but its Next development compilation was too resource-intensive to reach the model-ready state within the browser wait window. The actual room and Teacher GLBs themselves were rendered and inspected through the same model-viewer package.

## 7. Tests and build status

- Focused TypeScript check for `ModelViewer.tsx`, the five performance presets and the new `classroomColorCorrection` prop contract: **PASS** (`focused-typecheck.log`, exit 0).
- ESLint on the three changed TypeScript files: **PASS** (`final-eslint.log`, exit 0).
- PostCSS parse of `ImmersiveRoom.module.css`: **PASS**.
- CSS selector audit confirming no `.lightingShade` / `.lightingGlow` overlays remain: **PASS**.
- `git diff --check` on the four modified files: **PASS**.
- Real GLB browser matrix: **PASS**, 7 cases, 197 clips in each, all material corrections applied.

The repository-wide `tsc --noEmit` is currently **blocked by an existing syntax error** in the already-modified `web/frontend/app/api/paths/[pathId]/assessment/route.ts` (line 60, followed by cascading parser errors). This route is outside this task and was not edited. A direct Next build was started without running the package `prebuild` hook, but was stopped after roughly 73 seconds when the build worker reached about 1.5 GB on the constrained desktop; it did not complete, so there is no production-build pass to claim.

I intentionally did **not** run `npm run build`: the package's `prebuild` hook calls `prepare-build-assets.mjs`, which may optimize/rebuild Teacher runtime GLB output and regenerate asset bundles. That conflicts with the explicit no-GLB-rebuild requirement.

## 8. Performance impact and remaining issues

- Removing two full-screen blend overlays removes two screen-space compositing layers over the 3D canvas.
- Replacing the warm HDR with the built-in neutral environment in the top three tiers removes the large HDR asset from the immersive classroom path and makes environment lighting consistent across tiers.
- Material adjustments happen once during scene load, before the viewer is revealed; they do not run per frame.
- Existing shadow/resolution budgets remain as before. No numeric FPS claim is made because a repeatable hardware frame-time benchmark was not completed.
- The room GLB still triggers repeated non-fatal `Mesh is missing primitive index association` console messages from model-viewer's scene-graph/material-variant bookkeeping. The model renders, its 197 clips are available, and model-viewer emits no load/error events. The GLB was deliberately left unchanged.
- The full `/room` React hydration/build could not be completed within the available desktop memory budget; the actual production models were verified independently in the visible model-viewer browser harness.

## Integrity / scope confirmation

SHA-256 values after the work:

- `web/frontend/public/generated/room-v3.glb`: `0a02ca8e4941b33b0ed9a6b37907c87d5fcaaca4e6b478bb1c1ab7908eabfa9d`
- `web/frontend/public/generated/teacher-room-v2.glb`: `a882a58499f9a1b11c4f1d784b45ea4b728f611c53b989ea703e452a45130f5c`
- `web/frontend/public/nerdlyy/studio/spruit-sunrise-1k.hdr`: `38199a31e945906f6778431e989256a92d9d78b0cfc0f902accad9f5244bf50f`
- `assets/3d/room/room.blend`: `785d0680485ad24bc8b5afce789e78c96abf09dce4411a082100a6fd33484310`

The original runtime GLBs, HDR file and Blender source remain unchanged. No GLB was exported, rebuilt, optimized or replaced. No deployment, Git commit or push was performed. Unrelated user changes were left untouched.
