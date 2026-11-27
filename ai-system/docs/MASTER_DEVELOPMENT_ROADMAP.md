# Master Development Roadmap

All nine engine gates and the optional reusable composition consumer gate are complete. Stage 3 now verifies the data path across existing public contracts; production-host work depends on a real host.

## Existing foundation

The asset library, Teacher Blender/GLB resources, and Teaching Room Blender/GLB are existing project components. They remain outside `ai-system/` and must not be rebuilt or regenerated.

## Stage 1 — Complete the engines

| Order | Engine | Status | Completion gate |
|---:|---|---|---|
| 1 | Brain | Complete as a reusable library | Existing typed in-process package verified on Node.js 24.21.0; host integration limitations are recorded in `ENGINE_COMPLETION_STATUS.md`. |
| 2 | Text Interaction | Complete | `@nerdlyy/text` 0.1.0 passed Node.js 24.21.0 typecheck, lint, 14 tests, build/example, and package dry-run. Limits are recorded in `ENGINE_COMPLETION_STATUS.md`. |
| 3 | Voice | Complete | `@nerdlyy/voice` passed Node.js typecheck, lint, 17 tests, build/example, performance check, package dry-run, and Chromium fake-audio capture/VAD/streamed-playback smoke. No live upstream provider or physical device was used. |
| 4 | Visual Rendering | Complete | `@nerdlyy/renderer` passed Node typecheck/lint, 12 tests, build/example, bounded performance, and package dry-run; Chromium 156 / SwiftShader verified WebGL animation and SVG fallback. Runtime limits are in `ENGINE_COMPLETION_STATUS.md`. |
| 5 | Digital Board | Complete | `@nerdlyy/board` passed Node typecheck/lint, 9 tests, build/example, package dry-run, and Chromium DOM/MathML/security/stream/update/resource checks. Renderer and live provider integration remains deferred. |
| 6 | Teacher Animation | Complete | `@nerdlyy/teacher-animation` passed Node typecheck/lint, 8 tests, build/example/performance/package gates; Chromium 156 verified the actual GLB's mapped clips, face morphs, semantic playback, visemes, interruption, and cleanup. Limits are in `ENGINE_COMPLETION_STATUS.md`. |
| 7 | Session Synchronization | Complete | `@nerdlyy/session-sync` passed typecheck, lint, 9 tests, build/example, performance, and package dry-run; live adapters remain for Stage 3. |
| 8 | Teaching Room Controller | Complete | `@nerdlyy/room-controller` passed typecheck, lint, 6 tests, build/example, performance/package gates, and Chromium verification against the actual room GLB. Its absent punctual lights are reported rather than assumed. |
| 9 | Learning Engine | Complete | @nerdlyy/learning passed typecheck, lint, 7 tests, build/example/package gates, performance check, and Brain bridge consumer validation. |

Stage 1 contracts should be versioned and minimal. Keep engines independent, avoid circular imports, and keep browser APIs out of backend packages. The host owns application auth, storage, lifecycle, and module selection. Existing assets are consumed by reference.

## Stage 2 — Universal reusable AI system — complete

@nerdlyy/ai-system is an optional composition package. Its independent gates passed, and a separately installed consumer imported all nine engines, composed server/browser subsets, and ran Brain, Text, Session Sync, and Learning bridge calls. The pack list contains only runtime output and the basic example.

- Package each engine independently with focused exports and optional dependencies.
- Establish and validate genuinely shared contracts without moving engine-specific domain logic.
- Add explicit configuration/adapters and an optional `@nerdlyy/ai-system` composition package that delegates to engines and contains no duplicate business logic.
- Verify individual imports, partial combinations, full composition, and a separate consumer.
- Preserve backend/browser runtime separation and do not require unrelated engines.

## Stage 3 — End-to-end teaching pipeline — in progress

There is no production host or provider credential in this workspace. Continue with deterministic provider fixtures and the actual public APIs: external-model output → Brain validation → Text/Voice/Renderer/Board adapters, plus cancellation and independent partial failure. Treat live-provider and host verification as pending until those resources exist. Existing assets, Teacher, and Teaching Room remain intact.

Current per-engine evidence and limitations live only in [`ENGINE_COMPLETION_STATUS.md`](ENGINE_COMPLETION_STATUS.md).
