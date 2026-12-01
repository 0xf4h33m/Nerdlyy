# Nerdlyy

Nerdlyy is an AI-powered learning platform centred on Teacher, a custom robotic teacher. The Next.js application lives in `web/frontend/`, uses Supabase for account and learning data, and integrates the reusable AI system through server-side routes. The workspace also contains the canonical visual assets, Teacher and teaching-room Blender/GLB deliverables, and independently testable AI-system packages.

## Start here

- [Project overview](docs/PROJECT_OVERVIEW.md) explains the verified product components and their intended boundaries.
- [Component status](docs/COMPONENT_STATUS.md) distinguishes ready assets, in-progress work, and absent engines.
- [Structure audit](PROJECT_STRUCTURE_AUDIT.md) records the current filesystem, broken references, and safe organizational recommendations.
- [AI-system organization audit](PROJECT_AI_SYSTEM_ORGANIZATION_AUDIT.md) records the Brain relocation, module status, and path verification.
- [AI-system workspace](ai-system/README.md) indexes the Brain, eight engines, and reusable composition package.
- [Project structure](docs/PROJECT_STRUCTURE.md) is the directory index and ownership guide.
- [Roadmap](docs/PROJECT_ROADMAP.md) gives the dependency-aware development sequence.
- [Architecture principles](docs/ARCHITECTURE_PRINCIPLES.md) defines the non-negotiable integration rules.

## Current verified state

| Area | State | Evidence |
|---|---|---|
| Asset library | Present; 1,100 approved manifest records | assets/ASSET_MANIFEST.json |
| Teacher | Editable Blender master and animated runtime GLB present | assets/3d/characters/teacher/all/ |
| Teaching room | Editable Blender source and room GLB present | assets/3d/room/ |
| Brain | Independent in-process TypeScript library, package milestone complete | ai-system/brain/ |
| Text | Independent package complete | ai-system/text/ passed Node typecheck, lint, 14 tests, build/example, and package dry-run. |
| Voice | Independent package complete | ai-system/voice/ passed Node checks, 17 tests, performance/package gates, and Chromium capture/VAD/playback smoke. |
| Renderer | Independent package complete | ai-system/renderer/ passed Node checks, 12 tests, build/example/performance/package gates, plus Chromium WebGL and SVG-fallback smoke. |
| Digital Board | Independent package complete | `ai-system/board/` passed Node checks, 9 tests, build/example/package gates, and Chromium interaction/security/resource checks. |
| Teacher Animation | Independent package complete | `ai-system/teacher-animation/` passed Node checks, 8 tests, build/example/performance/package gates, plus Chromium playback and viseme checks against the actual animated GLB. |
| Session Synchronization | Independent package complete | `ai-system/session-sync/` passed Node.js 24.21.0 typecheck, lint, 9 tests, build/example, 1,000-turn performance check (396 ms), and package dry-run. It sequences registered adapters, with the separate consumer exercising the Brain/Text/Learning flow. |
| Teaching Room Controller | Independent package complete | `ai-system/room-controller/` passed typecheck, lint, 6 tests, build/example, 10,000-update performance check (1.14 s), package dry-run, and Chromium verification against the actual room GLB. |
| Learning | Independent package complete | `ai-system/learning/` passed typecheck, lint, 7 tests, build/example, package dry-run, and a 2,000-assessment performance check (406 ms). The separate consumer verified its Brain observation bridge. |
| Reusable AI system | Composition package complete | `ai-system/system/` passed typecheck, lint, 10 tests, example, package dry-run, and a separately installed consumer that imported all nine engines and ran server/browser compositions. |
| Stage 3 integration | In progress | A production app/provider credential is not present; deterministic package-level integration proceeds through actual public APIs. |
| Browser application | Present; local production build verified | `web/frontend/` contains the Next.js App Router application, authenticated routes, learning areas, API handlers, and Supabase integration; deployment and complete live-user flows are not verified by this workspace build |
| Room lab | Development prototype; build passes, but its Playwright health test currently fails | dev/room-lab/ |

The 2026-11-23 Brain milestone verification passed typecheck, lint, 51 tests, build, installed-consumer import, and package dry-run on Node.js 24.21.0. No production backend exists in the workspace, so host integration is unverified. The room-lab production build passes after its room GLB symlink was corrected, but its Playwright test still fails its renderer-memory assertion. See the structure audit before using that lab as integration evidence.

## Canonical component locations

- Asset manifest and integration guidance: assets/ASSET_MANIFEST.json and assets/ASSET_INTEGRATION_GUIDE.md
- Teacher editable source: assets/3d/characters/teacher/all/teacher.blend
- Teacher runtime delivery: assets/3d/characters/teacher/all/nova_character_full_animated.glb
- Teaching-room editable source: assets/3d/room/room.blend
- Teaching-room runtime delivery: assets/3d/room/nerdlly_teaching_room_v2.glb
- AI system and independent engine packages: ai-system/ (including ai-system/brain/)
- Development-only React/Three integration lab: dev/room-lab/

These paths are the current source-of-truth locations. Do not copy or move Blender sources, GLBs, or the asset library as part of normal feature work.

## Verification commands

Run commands from their owning component directory:

    cd ai-system/brain && npm run typecheck && npm run lint && npm test
    cd dev/room-lab && npm run build
    cd assets && python3 source/tools/validate_library.py

The asset validator and the room-lab Playwright test currently expose tracked follow-up issues documented in [PROJECT_STRUCTURE_AUDIT.md](PROJECT_STRUCTURE_AUDIT.md). Do not treat historical reports as a substitute for current validation.

## Repository ownership

The project root is versioned. `ai-system/brain/` also retains its embedded Git repository and independent history; do not flatten or replace it as part of ordinary frontend work.
# Nerdlyy
