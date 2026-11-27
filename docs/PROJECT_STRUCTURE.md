# Project Structure

This is the current directory index after the explicitly requested AI-system relocation. The root remains an organizational workspace rather than a monorepo.

    /home/kali/Nerdlyy/
    ├── assets/                       Canonical reusable library and 3D deliverables
    │   ├── ASSET_MANIFEST.json        Stable asset catalogue
    │   ├── ASSET_*.md                 Audit, taxonomy, licence, pipeline, and usage docs
    │   ├── 3d/
    │   │   ├── characters/teacher/all/   Teacher Blender source, GLBs, textures, QA, tooling
    │   │   └── room/                  Teaching-room Blender source, GLB, textures, QA
    │   ├── models3d/                  75 reusable educational GLBs and generator source
    │   ├── educational/, icons/, illustrations/, backgrounds/
    │   ├── audio/, animations/, motion/, vfx/
    │   ├── previews/                  Developer gallery/contact sheets
    │   └── source/                    Asset generator and validation tooling
    ├── ai-system/                     AI module workspace; no root package/workspace manager
    │   ├── brain/                     Existing standalone @nerdlyy/brain Git repository
    │   │   ├── src/                   Library source
    │   │   ├── tests/                 Vitest suite
    │   │   ├── examples/              Consumer/host-boundary examples
    │   │   ├── docs/                  Package-specific audit and ADRs
    │   │   └── dist/                  Generated package output
    │   ├── text/                      Independent text interaction package
    │   ├── voice/                     Independent browser/server voice package
    │   ├── renderer/                  Independent SVG/Canvas/Three renderer
    │   ├── board/                     Independent browser teaching-board package
    │   ├── teacher-animation/            Semantic controller for existing Teacher GLB
    │   ├── session-sync/              Bounded coordinator and replay contracts
    │   ├── room-controller/           Controls for existing room GLB
    │   ├── shared/                    No shared types yet; Brain schemas stay package-local
    │   ├── docs/                      Cross-module architecture and flow
    │   ├── tests/                     Workspace test guidance
    │   └── examples/                  Workspace example guidance
    ├── dev/
    │   └── room-lab/                  Development-only React/Three prototype
    │       ├── src/
    │       ├── public/assets/          Symlinks to canonical GLBs; never copied assets
    │       ├── tests/
    │       └── test-results/          Generated Playwright artifacts
    ├── docs/                          Cross-project planning and architecture documents
    ├── PROJECT_AI_SYSTEM_ORGANIZATION_AUDIT.md  Relocation and boundary audit
    ├── PROJECT_STRUCTURE_AUDIT.md     Evidence-based filesystem audit
    ├── README.md                      Root index
    ├── .playwright-mcp/               Historical browser-debug material
    ├── opencode.json                  Local development-tool configuration
    └── session.sh                     Historical helper script

## Source-of-truth rules

| Need | Canonical place | Do not use instead |
|---|---|---|
| Reusable product asset | assets/ plus ASSET_MANIFEST.json | A copied app-public asset folder |
| Teacher editable master | assets/3d/characters/teacher/all/teacher.blend | A GLB or unverified file outside this project |
| Teacher runtime character | assets/3d/characters/teacher/all/nova_character_full_animated.glb | baked/nova_character_baked_atlas.glb |
| Teaching-room editable master | assets/3d/room/room.blend | GLB or render reference |
| Teaching-room runtime export | assets/3d/room/nerdlly_teaching_room_v2.glb | A copied room GLB in an application folder |
| Brain implementation and package history | ai-system/brain/ | A duplicate package outside the AI system |
| Cross-engine contract | ai-system/shared/ only after at least two real consumers need it | Copying Brain-specific contracts or implicit engine imports |
| Production UI | Future apps/web/ | dev/room-lab/ |

## Generated and editable files

Editable source includes TypeScript in the ai-system packages and dev/room-lab/src, Blender files, asset generator source, documentation, and manifests. Generated material includes package-local node_modules and dist/ directories, room-lab/dist, preview/contact-sheet output, and Playwright test results.

Never edit a GLB to add dynamic lesson text. Change its Blender source only for demonstrated environment/character requirements, export through the owned asset pipeline, and validate the runtime artifact.

## Planned additions

Brain and eight execution engines have independent package boundaries. ai-system/system provides optional runtime-specific composition, verified in a separate consumer; a production app remains future work. Keep Brain independently buildable; do not introduce a root monorepo or make Brain depend on incomplete modules. Create apps/web only when a production browser application is actually started.
