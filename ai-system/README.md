# Nerdlyy AI System

This directory groups independently maintained AI-related modules. It is an organizational boundary, not a deployable application or monorepo workspace. The project root has no package manager configuration; Brain remains independently buildable and usable without the independent modules and the optional composition package.

## Modules

| Directory | Status | Responsibility |
|---|---|---|
| [`brain/`](brain/README.md) | Implemented library, package milestone complete | Educational intent, context, reasoning, strategy, decisions, model orchestration, and structured response. |
| [`text/`](text/README.md) | Independent package complete | Validated text input, BrainResponse v2/v3 adaptation, bounded structured documents, stream events, and cancellation. |
| [`voice/`](voice/README.md) | Independent package complete | Browser capture/playback/VAD, server provider bridge, streaming contracts, cancellation, and session lifecycle. |
| [`renderer/`](renderer/README.md) | Independent package complete | Validated SVG/Canvas, graphs, diagrams, simulations, instanced procedural 3D, deterministic motion, and WebGL-to-SVG fallback. Chromium/SwiftShader only; see the completion record for limits. |
| [`board/`](board/README.md) | Independent package complete | Browser lesson steps, text/math/table/code presentation, incremental updates, and visual mount adapters; live integration is deferred. |
| [`teacher-animation/`](teacher-animation/README.md) | Independent package complete | Semantic playback, Brain behavior mapping, existing body/face clips, morph expressions, visemes, and cleanup. |
| [`session-sync/`](session-sync/README.md) | Independent package complete | Bounded turn sequencing, cancellation/timeouts, stale-event rejection, partial failures, and deterministic replay. |
| [`room-controller/`](room-controller/README.md) | Independent package complete | Versioned settings for existing room nodes, LED emissions, board/hologram presentation, and host quality/light hooks. Actual GLB runtime names verified in Chromium. |
| learning/ | Independent package complete | Assessment outcomes, mastery estimates, misconceptions, revision scheduling, plans, and Brain observation bridge. Durable host storage remains external. |
| system/ | Optional composition package complete | Runtime-specific composition from injected public APIs; tested with all nine packages in an external consumer. It owns no engine logic or transport. |
| [`shared/`](shared/README.md) | No shared contracts yet | Home for contracts only when multiple real modules need the same stable interface. |

## Development

Brain's commands run from its own package directory:

```sh
cd ai-system/brain
npm run typecheck
npm run lint
npm test
npm run build
npm run test:consumer
npm run pack:check
```

There is no root workspace install/build command. Do not make Brain depend on a planned module or move Brain-specific schemas into `shared/`.

## Architecture

The host backend controls authentication, authorization, HTTP routes, persistence, lifecycle, and which capability executes. Brain decides what educational response or capability should happen. Text and Voice handle interaction adapters; Renderer executes approved visual specifications. The consuming frontend owns visible UI and browser interaction. These are responsibility boundaries, not automatic runtime imports.

The established asset library, Teacher source/exports, Teaching Room source/exports, and `dev/room-lab/` stay outside this directory. The room-lab's fixed browser demo is not the generic Renderer.

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md), [`docs/MODULES.md`](docs/MODULES.md), [`docs/DATA_FLOW.md`](docs/DATA_FLOW.md), [`docs/INTEGRATION_BOUNDARIES.md`](docs/INTEGRATION_BOUNDARIES.md), [`docs/ENGINE_COMPLETION_STATUS.md`](docs/ENGINE_COMPLETION_STATUS.md), and [`docs/MASTER_DEVELOPMENT_ROADMAP.md`](docs/MASTER_DEVELOPMENT_ROADMAP.md).
