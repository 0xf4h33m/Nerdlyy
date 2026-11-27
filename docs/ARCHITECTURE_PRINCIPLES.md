# Architecture Principles

These principles apply to all future Nerdlyy engines and integration work.

## 1. Trust and execution boundaries

- The browser renders and captures user interaction; it does not receive provider secrets or execute model-supplied code.
- The host backend owns routes, identity, authorization, deployment, rate limiting, durable storage, and transaction boundaries.
- The Brain runs in the host backend process as a library. It does not become a separate service merely to simplify a local integration.
- Engines execute bounded, versioned instructions. The Brain may request a capability; it cannot emit arbitrary JavaScript, shader code, database queries, or DOM mutations.

## 2. Component ownership

| Component | Owns | Does not own |
|---|---|---|
| Brain | Intent, context, learner-memory logic, strategy, decisions, prompt/model orchestration, semantic capability and behaviour planning | HTTP, auth, database deployment, graphics rendering, audio playback |
| Visual engine | Declarative diagrams, graphs, simulations, 3D demonstration interpretation and rendering | Teaching policy or direct model calls |
| Board engine | Structured lesson slides, equations, diagrams, presentation transitions, interaction state | Static Blender textures or provider orchestration |
| Teacher animation engine | Semantic clip mapping, idle/speech/gesture/face state, blending, viseme execution | Intent classification or voice synthesis |
| Voice engine | Audio capture, STT/TTS, streaming, interruption, audio timing | Teaching strategy |
| Synchronization engine | Event sequencing, cancellation, timing, acknowledgements, stale-event suppression | Domain teaching decisions |
| Room controller | Room anchors, materials/lights/presets, graphics-quality preferences | Lesson-content generation |
| Learning engine | Mastery, misconceptions, assessment outcomes, practice scheduling | Model orchestration or raw visual rendering |

## 3. Contracts before implementation

Each engine must publish:

1. Versioned typed input/output schemas.
2. Explicit capability registry and rejection behavior.
3. Error, timeout, cancellation, and partial-failure semantics.
4. Component tests and contract fixtures runnable without the entire application.
5. Performance budgets and quality fallbacks appropriate to integrated graphics.
6. Ownership of state and idempotency/sequence behavior.

Cross-component communication should use data contracts, not imports of another engine's internal implementation. Shared contracts belong in a dedicated boundary only once there is a real common contract.

## 4. Rendering and asset rules

- Keep editable Blender sources separate from runtime GLB exports.
- Keep dynamic board and hologram lessons out of static room textures.
- Resolve reusable assets through the manifest and stable IDs; do not duplicate the library into application folders.
- Prefer declarative scene specifications, predefined primitives, reusable assets, and safe procedural geometry.
- Render only what is needed; use 2D fallback, LOD/quality presets, lazy loading, instancing, material reuse, and on-demand frame rendering.
- Treat every named room/teacher character node and material used by runtime code as a contract verified at export time.

## 5. Synchronization rules

Every externally observable lesson event needs a session ID, monotonically increasing sequence ID, capability version, lifecycle state, and cancellation behavior. The synchronizer must reject stale events, stop or replace conflicting actions, and wait for executor acknowledgements where ordering matters. Text, TTS, Teacher animation, board updates, and demonstrations must all be interruptible.

## 6. Reliability and privacy

Malformed data, unavailable providers, cancellation, missing assets, unsupported capabilities, resource limits, and concurrent requests are normal conditions. Fail safely with visible, recoverable states; do not silently invent unsupported visuals or actions. Scope learner data to the verified host identity, minimize retained content, and make durable-memory changes traceable.

## 7. Documentation and change discipline

Inspect before changing. Preserve source artifacts. Make one material architectural change at a time. Any export, contract, or capability change must update its tests and its owning documentation. Historical audit reports are retained as history; new evidence belongs in a new dated audit or status entry.
