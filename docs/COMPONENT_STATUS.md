# Component Status

**Status date:** 2026-11-24
**Terms:** Available means an inspected artifact exists. Verified means a relevant current check passed. Planned means no implementation was found. It does not mean incomplete work is valueless.

| Component | Status | Evidence | Gaps / required next verification |
|---|---|---|---|
| Asset library | Available; conditionally verified | 1,100 approved manifest records; 1,207 files inspected by current validator | Validator policy falsely reports models3d/source/README.md as an orphan. Resolve as a focused tooling change, not asset deletion. |
| Teacher source | Available | teacher.blend: 60-bone rig, 153 actions, 26 shape keys | Source/runtime action relationship needs a new dated export audit; historical technical audit is stale. |
| Teacher runtime GLB | Available; animation adapter verified | 71 meshes, one 60-joint skin, 164 clips; actual GLB loaded and semantic playback, morph targets, interruption, and cleanup exercised in Chromium | Production room rendering and live Voice timing remain unverified. |
| Teaching-room source | Available | room.blend: 132 meshes, nine lights, board/table/stage collections | Need an explicit export/runtime-controller metadata contract. |
| Teaching-room GLB | Available | 58 meshes/nodes, 26 materials, named board/table pieces | No exported punctual lights, collision metadata, or HOLOGRAM_TABLE root. Controller contract is currently incomplete. |
| Brain library | Library milestone complete; production host integration unverified | `ai-system/brain/`, package 0.5.0; Node.js 24.21.0 typecheck, lint, 57 tests, build, and installed consumer pass. Gemini/OpenAI SSE and eligible Groq JSON-object streaming emit provisional text/reset events; BrainResponse v3 visuals remain schema-validated. | No backend or live provider credentials are available; host transport has not been connected to incremental Voice/Board presentation. Live visual quality remains unverified; a host must supply durable scoped adapters and run live-provider/educational-quality evaluations. See `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Text subsystem | Complete at the independent utility-package boundary | `ai-system/text/` passed typecheck, lint, 15 tests, build, deterministic example, package dry-run, and the separate consumer that exercised BrainResponse v3 adaptation and live provisional delta consumption/reset. | Production browser transport and live-provider behavior remain unverified; see `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Voice engine | Complete at its independent boundary | `ai-system/voice/` passed Node typecheck, lint, 17 tests, build/example/performance/package checks, and Chromium fake-audio capture/VAD/playback smoke | Live provider credentials and physical microphone/browser matrix remain unverified; see `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Generic Renderer | Complete at independent package boundary | `ai-system/renderer/` passed Node typecheck/lint, 12 tests, build/example, 1.52 s bounded performance check, package dry-run, and Chromium 156 / SwiftShader WebGL plus SVG-fallback smoke | No physical GPU/browser matrix or Brain/application workflow; see `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Shared contracts | Visual protocol v1 established | `ai-system/shared/contracts/visual-contract.ts` is the canonical schema source synchronized into Brain, Renderer, and Board packages. | No other cross-engine contracts have been promoted. |
| Production browser app | Not found | No root application package or production web source found | Establish only after execution-engine contracts are defined. |
| Digital Board engine | Complete at independent package boundary | `ai-system/board/` passed Node typecheck/lint, 9 tests, build/example/package gates and Chromium DOM, MathML, update, security, and lifecycle smoke | No direct Renderer mount, live model response, or production app workflow; see `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Teacher Animation engine | Complete at independent Three.js package boundary | `ai-system/teacher-animation/` passed Node typecheck/lint, 8 tests, build/example/performance/package checks, and Chromium testing against the actual GLB | No room-app rendering integration or live Voice timing; see `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Session Synchronization engine | Complete at independent package boundary | `ai-system/session-sync/` passed typecheck, lint, 9 tests, build/example, 1,000-turn perf check (under 0.5 s), and package dry-run. The separate consumer coordinated six engine adapters and verified partial visual failure. | Production runtime adapters and host transport remain; see `ai-system/docs/ENGINE_COMPLETION_STATUS.md`. |
| Teaching Room Controller | Complete at independent package boundary | `ai-system/room-controller/` passed typecheck, lint, 6 tests, build/example, 10,000-update perf check (1.14 s), package dry-run, and Chromium loading/control smoke against the actual room GLB | The GLB has zero punctual lights; no production quality host, app, or live Board/Renderer integration was tested. |
| Room-lab Teacher demo | Prototype | Room lab selects named GLB clips and uses local crossfades | It remains a demo; standalone Teacher engine behavior is documented above. |
| Room controller | Prototype-only and mismatched | Room-lab production build passes after the room GLB symlink correction, with one 1.24 MB minified JS chunk | Repair GLB mapping and its renderer-memory test, define room roles/capabilities, code-split deliberately, and validate low-end graphics paths. |
| Learning engine | Complete at independent package boundary | ai-system/learning passed typecheck, lint, 7 tests, build/example/package gates, 2,000 assessments in 406 ms, and Brain observation-bridge validation | Memory repository is non-durable; host persistence, real assessment events, and learning-quality evaluation remain. |
| Reusable AI system | Complete as optional composition package | ai-system/system passed typecheck, lint, 10 tests, example, package dry-run, and external consumer import/composition for all nine engines | Composition is adapter-injected; no production application or network transport exists. |

## Brain contract boundary

The Brain consumes a host-authorized principal, version-1 turn request, scoped session ID, learner message/content parts, optional educational references, preferences/locale, repositories, provider configuration, and an allowlisted capability registry. It returns schema-validated BrainResponse version 3: canonical Markdown, structured content blocks, teaching intent/strategy, bounded capability requests, semantic behaviour intents, proposed context update, usage summary, decision trace, next action, completion state, and a versioned visual presentation from model output. Brain and engine status are tracked in [`ai-system/docs/ENGINE_COMPLETION_STATUS.md`](../ai-system/docs/ENGINE_COMPLETION_STATUS.md); the package audit is in [`ai-system/brain/docs/BRAIN_COMPLETION_AUDIT.md`](../ai-system/brain/docs/BRAIN_COMPLETION_AUDIT.md).

Capability request payloads are intentionally bounded primitive data. Each future executor must define stricter schemas per named capability and reject unsupported versions, missing fields, or unsafe content.

## Teacher integration status

Use the animated GLB as the browser runtime delivery and teacher.blend as the editable source. The static baked atlas GLB is not an animation replacement. `ai-system/teacher-animation/` now contains a curated semantic registry, blend/interrupt behavior, expression and viseme controls, and was verified against the actual GLB in Chromium. Live Voice timestamp integration and production room rendering remain future integration work.

## Teaching-room integration status

Use BOARD_SCREEN_SURFACE as the spatial anchor for a board overlay. The runtime GLB exports six `HOLO_TABLE_*` parts rather than a single `HOLOGRAM_TABLE` node. `ai-system/room-controller/` targets the actual node names and controls emissive fixtures; the export contains no punctual lights, so the host must supply a light rig for direct-light intensity/color control.

## Confidence limits

Passing Brain tests validate its current library boundary; they do not validate a future database, auth, provider, voice, or graphics integration. The room-lab production build now passes, but its current Playwright test fails before its later demo/error-request assertions execute. No document in this project should claim end-to-end teaching-platform readiness.
