# AI System Organization Audit

**Date:** 2026-11-23  
**Project root:** `/home/kali/Nerdlyy`  
**Scope:** AI-system organization and relocation of the existing Brain package. No other asset, character, room, or room-lab implementation is in scope.

The “Current state” and “Existing Brain layout” sections record the pre-move inspection requested for this task. The completed relocation and verification are recorded at the end.

## Current state

- `ai-system/` does not yet exist.
- `brain/` is the only AI engine source directory and is an independent Git repository at commit `bb317d8` (`main`). Its working tree has 31 modified/untracked entries from the just-completed Brain milestone. Those changes are intentionally uncommitted and must move with it.
- No active Brain build, test, or install process was present during inspection. Git reports only its main worktree; there are no linked worktrees.
- Brain contains TypeScript source, five Vitest files, package and TypeScript configuration, documentation, examples, build scripts, generated `dist/`, and installed `node_modules/`. The package is independently installable and its consumer uses the relative `file:../..` reference, which remains valid after relocating the whole package directory.
- The root workspace has no Git repository, package manager workspace, root build, or CI configuration. Brain's build, tests, TypeScript alias, and exports are local to its package.
- `dev/room-lab/` contains a deterministic browser-side room prototype, explicitly marked “no AI services”; it is not the AI Renderer or a backend. Its Teacher and room GLB symlinks point into `assets/`, not Brain.
- `assets/` contains AI/voice UI resources and source generators. These are product assets, not AI engines, and remain in place. Teacher sources/exports remain under `assets/3d/characters/teacher/all/`; room sources/exports remain under `assets/3d/room/`.
- No Text or Voice engine source directory or generic Renderer implementation was found. The room prototype's fixed visual demo does not qualify as a reusable Renderer.

## Existing Brain layout and package boundaries

Brain's source is under `brain/src/` (`application`, `contracts`, `domain`, `ports`, and model/storage/system adapters); tests are under `brain/tests/`; docs under `brain/docs/` plus package-root Markdown; examples under `brain/examples/`. `package.json`, `package-lock.json`, `tsconfig.json`, `tsconfig.tests.json`, `eslint.config.js`, `scripts/`, and the embedded `.git/` define its independent build and history.

The package is version `0.3.0`, uses npm, ESM, TypeScript 6, TypeBox, and Vitest. No root workspace configuration is justified: it would add coupling while the other modules do not yet exist. Keep Brain independently buildable and importable.

## Planned target structure

Relocate the complete existing `brain/` directory, including its `.git/` and current modifications, to `ai-system/brain/`. Create the requested `text/`, `voice/`, `renderer/`, `shared/`, `docs/`, `tests/`, and `examples/` organizational directories. Add truthful README/docs for future modules; do not add engine source, tests, packages, or copied Brain contracts. Shared contract subdirectories are organizational homes only until a contract has multiple real consumers.

## References requiring updates

- Root `README.md`: Brain status/location, canonical paths, verification commands, and repository ownership wording.
- `PROJECT_STRUCTURE_AUDIT.md`: current/target path and the now-authorized relocation decision.
- `docs/PROJECT_STRUCTURE.md`, `docs/PROJECT_OVERVIEW.md`, `docs/COMPONENT_STATUS.md`, and `docs/PROJECT_ROADMAP.md`: Brain location/status and link to its audit; preserve the original engine order.
- Add root `ai-system/` README, architecture, module, data-flow, boundary, roadmap, tests, and examples documentation.
- Brain's internal relative imports and `examples/consumer-node/package.json` are package-local; they should not require path edits. Historical audit entries that describe the old path at the time of writing remain historical records.

## Risks and preservation

- Moving the package must keep its embedded `.git/` directory on the same filesystem so its history, branch, and all uncommitted modifications survive intact. The parent remains non-Git; this relocation does not create a monorepo.
- A consumer may have relied on the old path; update all discovered project docs/scripts and verify no live code/config references remain.
- Do not move `assets/`, Teacher, the Teaching Room, `dev/room-lab/`, or any GLB symlink target. Do not copy Brain to make a second package.
- Keep package-local `node_modules/` and `dist/` with Brain for a faithful relocation; they remain ignored/generated state, not new engine implementations.
- Avoid introducing npm workspaces or dependencies from Brain to future modules.

## Verification plan

1. Compare the Git repository identity, branch/HEAD, working-tree status, and representative source/config/test files before and after the move.
2. Confirm exactly one Brain source/package exists at `ai-system/brain/` and its embedded Git history remains usable.
3. Search root docs, scripts, package/config files, and source for stale `brain/` paths; retain only package names/imports and historical audit references where appropriate.
4. Run Brain typecheck, lint, all tests, build, installed-consumer check, and package dry-run from the new package path.
5. Confirm asset manifest, Teacher/room source and exports, and both room-lab symlinks remain at their original paths and resolve.

## Organization result

- Brain was moved intact to `ai-system/brain/`; its `.git/`, branch `main`, HEAD `bb317d8`, and all 31 pre-existing uncommitted entries were preserved.
- Brain typecheck, lint, 51 tests, build, installed consumer check, and package dry-run all passed from the new path on Node.js 24.21.0.
- Root project documentation now points to `ai-system/brain/`. The Brain package's own relative build/test/import paths required no edits.
- Text, Voice, and Renderer have boundary READMEs only. Shared directories are reserved with no duplicated Brain types or fake implementations.
- The original asset manifest and Teacher/room sources/exports remain outside `ai-system/`. The two room-lab symlinks still point to those canonical GLBs.
- The parent remains outside Git and has no root package/workspace configuration. No repository-wide migration or package-manager change was made.
