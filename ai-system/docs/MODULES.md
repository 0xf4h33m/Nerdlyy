# AI System Modules

| Module | Status | Owns | Does not own |
|---|---|---|---|
| [Brain](../brain/README.md) | Implemented library; 0.5.0, response v3 | Intent/context, learner evidence, teaching strategy, deterministic decisions, provider orchestration, prompts, safety, validated structured response and provisional provider text streaming. | HTTP server, authentication, host database, browser rendering, device audio, or separate service deployment. |
| [Text](../text/README.md) | Documentation only | Future text input normalization and response/streaming adapters. | Educational reasoning, teaching strategy, generation, or website UI. |
| [Voice](../voice/README.md) | Documentation only | Future STT/TTS, audio streaming, voice activity, interruption, and audio adapters. | Teaching decisions, host identity/database, or browser permissions. |
| [Renderer](../renderer/README.md) | Documentation only | Future diagrams, graphs, simulations, illustrations, procedural 3D, playback, and cleanup. | Brain reasoning, arbitrary generated-code execution, Teaching Room asset ownership, or Digital Board lesson state. |
| [Shared](../shared/README.md) | No shared definitions | Future stable contracts consumed by multiple real modules. | Brain-only schemas or speculative common utilities. |

The Digital Board, Teacher Animation, Session Synchronization, Teaching Room Controller, and Learning Engine remain separate roadmap milestones, not submodules silently folded into Renderer or Brain.
