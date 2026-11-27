# Nerdlyy Project Roadmap

This roadmap follows the milestone order in the Nerdlyy project handoff. Existing work is preserved; this page records status and sequencing and does not authorize rebuilding completed components.

## Milestones

| # | Milestone | Status | Notes |
|---:|---|---|---|
| 1 | Foundation: asset library, Teacher character, and Teaching Room | Existing foundation | The asset library, Blender sources, and runtime exports are present in the project. Their implementation is not part of the current Brain milestone. |
| 2 | AI Brain | Library milestone complete | `ai-system/brain/` is an embeddable TypeScript package with direct in-process invocation. Node.js 24.21.0 checks, 51 deterministic tests, build, consumer import, and package dry-run passed. There is no Nerdlyy backend in the inspected workspace, so production host integration remains unverified. See [`ai-system/brain/docs/BRAIN_COMPLETION_AUDIT.md`](../ai-system/brain/docs/BRAIN_COMPLETION_AUDIT.md). |
| 3 | Text Interaction | Complete at independent package boundary | `@nerdlyy/text` passed typecheck, lint, 14 tests, build/example, and package dry-run on Node.js 24.21.0. External consumer and browser transport verification remains for later stages. |
| 4 | Voice Engine | Complete at independent engine boundary | `@nerdlyy/voice` passed Node checks, 17 tests, build/example/performance/package checks, and Chromium fake-audio capture/VAD/playback smoke; live upstream provider and physical device testing remain. |
| 5 | Visual Rendering Engine | Complete at independent package boundary | `@nerdlyy/renderer` passed Node checks, 12 tests, build/example/performance/package gates, and Chromium WebGL plus SVG-fallback smoke. |
| 6 | Digital Board Engine | Complete at independent package boundary | `@nerdlyy/board` passed Node checks, 9 tests, build/example/package gates, and Chromium DOM/MathML/update/security/resource smoke. |
| 7 | Teacher Animation Engine | Complete at independent package boundary | `@nerdlyy/teacher-animation` passed Node checks, 8 tests, build/example/performance/package checks and Chromium verification against the actual animated GLB. |
| 8 | Session Synchronization Engine | Complete at independent package boundary | `@nerdlyy/session-sync` passed typecheck, lint, 9 tests, build/example, 1,000-turn performance check, and package dry-run. Live component integration remains for Stage 3. |
| 9 | Teaching Room Controller | Complete at independent package boundary | `@nerdlyy/room-controller` passed typecheck, lint, 6 tests, build/example, performance/package gates, and actual room GLB browser smoke. The export has no punctual lights; the adapter reports this and accepts host-supplied lights. |
| 10 | Learning Engine | In progress — next engine | Track assessed outcomes, mastery, misconceptions, difficulty, revision, and learning plans through contracts shared with Brain. |
| 11 | Universal reusable AI system | Planned after all engines | Package independent engines and verify optional composition only after milestones 1–10 are complete. |
| 12 | Complete Nerdlyy integration and final testing | Planned | Integrate engines with existing components, then verify performance, security, reliability, accessibility, and usability on target hardware and runtimes. |

## Development order

Continue with milestone 10, the Learning Engine. All eight runtime packages after Brain now pass their independent gates. Build Learning independently, then proceed to reusable composition only after all nine engines pass their gates.

The Brain package is complete at its library boundary, but a production Nerdlyy backend, durable repository adapter, and real-provider evaluation do not exist in the inspected workspace. Verify these at the application integration milestone when the host backend is available; do not represent the Brain as already integrated with a production host.

## Verification requirements

- Test each engine independently with deterministic inputs and failure cases.
- Validate schema versions and capability compatibility between components.
- Exercise end-to-end ordering, cancellation, timeout, and partial failure in a deterministic integration fixture.
- Measure browser performance for the documented Intel HD 620-class integrated graphics target and provide lower-quality or 2D fallbacks where needed.
- Test host persistence, authorization, provider outages, recovery, resource limits, and real voice/model workflows during integration.
- Report results from the actual executed checks; passing component tests do not establish full-platform readiness.
