# Project Structure Audit

**Audit date:** 2026-11-23  
**Audited project root:** /home/kali/Nerdlyy  
**Method:** read-only filesystem inventory; manifest and GLB inspection; Blender background inspection; source/reference scan; and component-local verification. No assets were regenerated, moved, or deleted.

## Executive finding

The project remains a collection of independently useful component work, not a single application repository. The AI-system organization task moved the existing Brain package into `ai-system/brain/`, preserving its embedded Git repository and uncommitted work. Text, Voice, Renderer, and Shared locations are responsibility documentation only; no engines or shared contracts were fabricated.

The project root still has no Git repository or production backend. `ai-system/brain/` remains an independent Git repository, not a root monorepo. The move was explicitly requested and did not flatten or replace Git history. Assets, Teacher, Teaching Room, and room-lab remain in their original locations.

## Top-level inventory

| Path | Purpose and current status |
|---|---|
| assets/ | Canonical asset library (about 148 MB). Includes the manifest, audit reports, integration guide, reusable 2D/3D/audio/motion assets, and Teacher/room source and runtime artifacts. |
| ai-system/ | AI-system organization root with the independent `brain/` package, docs-only Text/Voice/Renderer boundaries, and workspace documentation. |
| ai-system/brain/ | Standalone Git repository for @nerdlyy/brain (about 101 MB including dependencies and dist). TypeScript source, tests, examples, docs, and package metadata are present. |
| dev/room-lab/ | Private Vite/React/Three development prototype (about 298 MB including dependencies, build output, and test artifacts). It is not the production web app. |
| .playwright-mcp/ | Historical browser-debug captures. Treat as transient diagnostic evidence, not application source. |
| opencode.json | Local MCP/development-tool configuration; not product runtime configuration. |
| session.sh | Helper that opens a historical external development session; not application source. |

No root-level README or docs/ directory existed at audit start. This audit and the linked project documents establish the first root-level index.

## Source-code and documentation locations

| Area | Location | Notes |
|---|---|---|
| Brain source | ai-system/brain/src/ | Application logic, typed contracts, ports, model adapters, and test helpers. |
| Brain tests | ai-system/brain/tests/ | Unit, application, provider, storage, public-API, and integration-style tests. |
| Brain docs/examples | ai-system/brain/*.md, ai-system/brain/docs/, ai-system/brain/examples/ | Authoritative package-specific usage and architecture documentation. |
| AI module boundaries | ai-system/{text,voice,renderer}/README.md and ai-system/docs/ | Planned responsibility documentation; no functional engine source. |
| Room-lab source | dev/room-lab/src/ | React UI, React Three Fiber scene, HTML board overlay, and procedural projectile demo. |
| Room-lab tests | dev/room-lab/tests/ | Playwright deterministic scene test. |
| Asset docs | assets/ASSET_*.md | Asset taxonomy, licence, pipeline, audit, and consumption guidance. |
| Asset generation tools | assets/source/ | Preserved procedural sources, metadata fragments, and validators. Not normal application runtime code. |

## Asset library verification

assets/ASSET_MANIFEST.json uses schema nerdlyy.asset-manifest/1.0 and contains 1,100 approved, unique IDs:

| Category | Records |
|---|---:|
| icons | 250 |
| educational | 150 |
| motion | 150 |
| illustrations | 100 |
| animations | 100 |
| audio | 100 |
| visual effects | 100 |
| backgrounds | 75 |
| models3d | 75 |

The current validator checked 1,207 asset files. It reported zero missing manifest paths, duplicate IDs, signature failures, parse failures, audio failures, SVG coverage failures, GLB failures, and palette failures. Its overall result is currently FAIL only because it classifies the intentionally preserved documentation file models3d/source/README.md as an orphan. This is a validator-policy defect, not evidence of a missing or duplicate asset. Do not delete that README to force a green result.

The manifest is the library lookup contract. Product code should resolve assets by stable ID or taxonomy, preferably through a build-time typed index, rather than hardcoding library paths.

## Teacher source and runtime inventory

Canonical Teacher location: assets/3d/characters/teacher/all/

| Artifact | Verified structure |
|---|---|
| teacher.blend | Editable Blender 5.2.3 LTS source; 60-bone NOVA_Rig; 153 actions; one 26-key shape-key block; 170 mesh datablocks; current master source. |
| nova_character_full_animated.glb | glTF 2.0 runtime delivery; 71 meshes; 10 materials; 14 images; one 60-joint skin; 164 clips (143 skeletal/body clips and 21 morph-target face clips). |
| baked/nova_character_baked_atlas.glb | Separate static atlas snapshot; not the animated delivery. |
| textures/ and baked/ | Editable/source textures and a separate baked 2K package. |
| animation_tools/ | Blender export and NLA transition support scripts; nova_export_full_glb.py contains absolute local paths and is not portable as-is. |

The current Blender source and GLB are real, usable artifacts. The existing nova_technical_audit.md is historical and internally stale: it records earlier action totals and says an animated GLB had not been built, while the current runtime GLB exists. Preserve that audit as history; update it only through a new dated audit, not by rewriting its historical claims.

## Teaching-room source and runtime inventory

Canonical room location: assets/3d/room/

| Artifact | Verified structure |
|---|---|
| room.blend | Editable Blender source with 132 meshes, nine lights, 26 room materials, nine cameras, board collections, table collections, Teacher instance data, and stage architecture. |
| nerdlly_teaching_room_v2.glb | glTF 2.0 runtime export with 58 nodes/meshes, 26 materials, 10 textures, and four images. |
| textures/ | Room logo and floor/wall material maps. |
| renders_v2/ | Rendered QA/reference images, not runtime inputs. |

The room GLB preserves named board and table parts, including BOARD_SCREEN_SURFACE and HOLO_TABLE_* nodes. It does not export Blender lights as KHR_lights_punctual, collision-bound extras, or a node named HOLOGRAM_TABLE. Dynamic lesson content must therefore be rendered by browser-side board and hologram engines, not baked into the room.

## Confirmed broken or mismatched references

| Severity | Finding | Evidence | Safe next action |
|---|---|---|---|
| Resolved 2026-11-23 | Room-lab public symlink had targeted nonexistent assets/3d/room/Nerdlyy_Teaching_Room.glb. | It was retargeted to ../../../../assets/3d/room/nerdlly_teaching_room_v2.glb; npm run build now passes. | Keep the symlink; validate it in the room-lab asset-contract test. |
| High | Room-lab code expects HOLOGRAM_TABLE and CAMERA_COLLISION_BOUNDS, absent from the room GLB. | GLB node inspection found HOLO_TABLE_* nodes but neither requested name. | Define a versioned room-runtime manifest or adapt the controller to known exported node groups; do not rename Blender source objects blindly. |
| High | Room-lab material presets target MAT_HALL_* and MAT_NERDLLY_CORAL names absent from the current room GLB. | All expected material names were absent; the GLB has MAT_ALU_*, MAT_TABLE_*, MAT_BOARD_*, and similar names. | Replace name guessing with an explicit material-role contract and test the mapping. |
| Medium | Room-lab attempts per-light runtime controls, while current room GLB contains no punctual-light extension. | Blender source has nine lights; GLB uses no KHR_lights_punctual extension. | Decide whether runtime owns lights or the room export must carry a supported light/anchor contract. |
| Medium | The current Playwright lab test fails its renderer-memory assertion. | After the symlink fix, npm run test:e2e still reports expected geometries > 0, received 0. | Make the memory assertion deterministic or assert a valid measured render resource; then run the full test so its later checks execute. |
| Medium | Room-lab production output has one large JavaScript chunk. | npm run build emits a 1.24 MB minified / 342 KB gzip chunk and Vite's over-500 KB warning. | Code-split only after component boundaries are stable; profile startup and interaction on the Intel HD 620-class target. |
| Medium | Asset validator does not exempt its own source README. | Only orphan is models3d/source/README.md. | Correct the validator allowlist/policy in a separate, narrowly tested asset-tooling change. |

The lab is useful evidence of intended integration, but its current failed health test and runtime-contract drift mean it is not verification that the room controller works.

## Generated, temporary, and unclear-purpose material

| Path or pattern | Classification | Handling |
|---|---|---|
| ai-system/brain/node_modules/, dev/room-lab/node_modules/ | Installed dependencies | Ignore in source review; never version as project artifacts. |
| ai-system/brain/dist/, dev/room-lab/dist/ | Generated build output | Rebuild from source; do not use as editable source. |
| dev/room-lab/test-results/ | Generated test output; currently contains a failed trace/video/screenshot context | Retain while diagnosing; clean only through the owning test workflow. |
| .playwright-mcp/ | Historical diagnostic capture | Preserve until its retention policy is agreed; do not ship. |
| nova_export_full_glb.py.bak | Historical script backup | Keep pending source-control/retention decision; do not execute as canonical exporter. |
| Download-directory Teacher .blend files | Out-of-project candidates | Not treated as canonical because their relationship to the current assets has not been verified. |

## Duplicates and preservation

No duplicate manifest IDs or missing manifest paths were found. This audit does not claim global byte-level deduplication beyond the asset library's own validation. The static atlas GLB, editable Blender files, generated 75-model library, and runtime exports serve different purposes and must not be deduplicated by deletion.

## Organization decision and current boundaries

The original discovery audit recommended staged organization and retaining `brain/` at root until a path change was explicitly approved. The later AI-system task explicitly approved moving the Brain repository into `ai-system/brain/`; that relocation is complete. This does not change the other boundaries below:

    root/
      apps/web/                 future production browser app
      ai-system/                AI system workspace
        brain/                  existing independent package with history preserved
        text/ voice/ renderer/  documented boundaries; implementations not started
        shared/                 no cross-engine contracts yet
      engines/                  future independently testable execution engines
      shared/contracts/         versioned cross-engine contracts
      assets/                   current canonical asset library, in place
      docs/                     root-level architecture and program documentation
      dev/room-lab/             prototype, clearly development-only

In particular:

1. Keep assets/ and its Blender/GLB source/export layout where it is.
2. Keep ai-system/brain/ as its own embedded Git repository; do not flatten it into a new root monorepo.
3. Keep Text, Voice, and Renderer as documentation-only boundaries until their roadmap milestones; do not claim implementations.
4. Add shared/contracts only with the first actual cross-component contract; avoid a speculative common-types dumping ground.
5. Keep dev/room-lab/ separate from a future production application until its asset contract is repaired and it has a clear promotion path.

## Completion criteria for the initial discovery and follow-up organization

- Root documentation added without moving or regenerating assets: complete.
- Asset, Teacher, room, Brain, tests, and configuration located: complete.
- Actual broken references and documentation drift identified: complete; the verified room-lab symlink is repaired and its build is green.
- AI-system organization: complete by explicit user request; Brain history and in-progress work were preserved during relocation.
- Root monorepo conversion: still deferred; the project root remains outside Git.
