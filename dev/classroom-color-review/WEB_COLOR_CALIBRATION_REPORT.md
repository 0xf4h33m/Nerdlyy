# Nerdlyy classroom — website color / lighting calibration

Date: 2026-12-04
Repository: `/home/kali/Nerdlyy`

## Root cause

The Blender working scene and the website do not use the same lighting transport:

1. Blender uses the neutral softbox HDR as a world environment at **0.17 strength**, together with the scene's ten authored area/spot lights.
2. The production website renders `room-v3.glb` through model-viewer. That GLB has **no `KHR_lights_punctual` extension**, so the Blender area lights are not present in the website renderer. The website was sampling the same HDR at model-viewer's default environment intensity (full strength).
3. The room GLB also contains broad emissive contributions on ceiling/board/LED materials. With the full-strength environment, these pale surfaces received too much combined illumination and the room converged toward a light grey/white appearance.
4. The GLB's original architectural albedos are intentionally pale; the website needed a calibrated IBL and more separation in the existing runtime materials. The issue was not a CSS filter: the room CSS no longer has the old multiply/screen `lightingShade` / `lightingGlow` layers, and the active model-viewer element has transparent background, opacity 1 and no CSS filter.

The Blender procedural texture nodes discussed in `BLENDER_TEXTURE_PASS_REPORT.md` are saved in the native `.blend`; they are not part of the production GLB. They do not transfer automatically to the website.

## Actual web correction

A web-specific 1024×512 Radiance HDR was made by scaling the linear-light radiance values of the neutral softbox HDR to **52%**. This compensates for the web GLB's lack of Blender direct lights while retaining some of the softbox directionality and color response.

Selected web asset:

`web/frontend/public/nerdlyy/studio/nerdlyy-web-ibl-52.hdr`

The website classroom now uses:

- Environment: `/nerdlyy/studio/nerdlyy-web-ibl-52.hdr`
- Exposure: `0.80`
- Tone mapping: ACES
- The same environment/exposure/color treatment on all five quality tiers; tier-specific render scale and shadow budgets remain separate.

The original unscaled studio HDR remains available for the Blender scene. Unused HDR calibration variants were removed after comparison; only the selected web-specific 52% HDR and the original neutral studio HDR were kept from this calibration pass.

## Runtime material corrections

The existing named GLB materials are updated once after model load. In addition to the existing brand-blue/coral and green-foliage corrections, the website now applies deeper neutral architecture values and lower broad emissive output:

| Existing material | Website runtime value / change |
|---|---|
| `MAT_WALL_WHITE` | `#CBD6E2`, roughness 0.64 |
| `MAT_WALL_WARM` | `#BDAF9E`, roughness 0.68 |
| `MAT_WALL_SOFTGREY` | `#A5B3C2`, roughness 0.60 |
| `MAT_CEILING` | `#C8D2DE`, roughness 0.72; broad emissive factor reduced to `#151B22` |
| `MAT_FLOOR_PORCELAIN` | `#B7C3D0`, roughness 0.48, metallic 0 |
| `MAT_FLOOR_STAGE` | `#ADB9C7`, roughness 0.54, metallic 0.04 |
| `MAT_PEARL` | `#CFD9E4`, roughness 0.52 |
| `MAT_BOARD_SCREEN` | `#E3EAF2`, roughness 0.55, restrained emissive factor `#323A45` |
| `MAT_CEILING_LED` | emissive strength lowered from 1.9 runtime override to 0.85 |
| `MAT_TEAL_LED` | brand blue, emissive strength 0.55 |
| `MAT_ROOM_RGB_STRIP` | brand blue, emissive strength 0.65 |
| `MAT_ROOM_PLANT_ICE` | `#438D56`, roughness 0.72 |
| `MAT_ROOM_PLANT_AQUA` | `#286D56`, roughness 0.70 |
| `MAT_ROOM_PLANT_POT` | `#BD8865`, roughness 0.82, metallic 0.015 |

Brand blue `#8DB5F4` and coral `#FF6B50` remain restricted to the existing appropriate accent surfaces. No global saturation filter or CSS color filter was added.

## Files modified in the website correction

- `web/frontend/src/components/3d/ModelViewer.tsx`
- `web/frontend/src/features/room/ImmersiveRoom.tsx`

The earlier color/lighting pass had already modified:

- `web/frontend/src/features/room/ImmersiveRoom.module.css` (removal of screen-space lighting shade/glow overlays)
- `web/frontend/src/features/room/classroomPerformance.ts` (shared environment and five graphics preset behavior)

## Actual React route verification

The Next.js app was started locally with the direct Next CLI (without the `predev` asset-generation hook) on `http://127.0.0.1:3002`. The real `/room` React route compiled and returned **HTTP 200**. A headless Chromium browser loaded the room through the actual React component, not a standalone model-viewer-only harness.

Evidence:

- `dev/classroom-color-review/actual-web-room-wide-final.png` — real React classroom route, Wide camera, after dismissing the optional privacy panel.
- `dev/classroom-color-review/actual-web-room-wide-final.json` — route settings, loaded model, responses and error summary.
- `dev/classroom-color-review/actual-web-room-final.png` — earlier actual route capture before dismissing the privacy panel.
- `dev/classroom-color-review/actual-web-room-final.json` — actual component's material factors and render settings.
- `dev/classroom-color-review/web-tonemap-comparison-contact.jpg` — web HDR scale and ACES/AgX calibration.
- `dev/classroom-color-review/web-deeper-neutral-material-contact.jpg` — comparison of the previous pale architectural materials versus deeper neutral runtime values.
- `dev/classroom-color-review/web-palette-comparison.json` — material calibration results.

Observed actual route settings:

- room model loaded: `true`
- environment image: `/nerdlyy/studio/nerdlyy-web-ibl-52.hdr`
- exposure: `0.8`
- tone mapping: `aces`
- active test-device profile: `efficient` (the headless environment selected this tier)
- available Teacher animation clips: `197`
- room GLB, Teacher GLB and web HDR HTTP responses: all `200`
- JavaScript exceptions: none
- failed requests: none
- non-fatal model-viewer mesh primitive-association console warning remains on the existing room GLB.

The screenshot is a local headless Chromium render using SwiftShader. It verifies the actual Next route, asset URLs, runtime material values and colors under the web renderer; it is not a physical Intel HD 620 FPS benchmark. The host machine has Intel HD Graphics 620, but this pass did not claim an FPS improvement.

## Checks

- Focused TypeScript check for the renderer/material API and quality preset contract: **PASS** (`final-web-typecheck.log`, exit 0).
- ESLint on changed TypeScript files: **PASS** (`final-web-eslint.log`, exit 0).
- CSS audit confirms no old `.lightingShade` / `.lightingGlow` full-screen overlay selectors remain: **PASS**.
- `git diff --check` on the classroom changes: **PASS**.
- Actual Next `/room` route and assets: **PASS**, HTTP 200; no JS errors / failed requests.

Full-project typecheck remains blocked by the pre-existing syntax error in `web/frontend/app/api/paths/[pathId]/assessment/route.ts` (outside these changes). A full production build was not run. No deployment was performed.

## Scope / remaining limitation

- `room-v3.glb` and `teacher-room-v2.glb` have not been modified or exported.
- Original `assets/3d/room/room.blend` and the separate texture-pass working copy remain unchanged during web calibration.
- The richer procedural plaster/floor/leaf shader layers from the Blender working scene are still **not baked into the website GLB**. The website correction here addresses web-side illumination and base/emissive material treatment. Getting those fine Blender textures into the browser requires a separate, reviewed texture bake / glTF export and a new GLB; that export was not done because the prior task explicitly prohibited changing the GLBs.
- No geometry, camera layout, Teacher animation, logo or interactions were changed. No deployment, commit or push was performed.
