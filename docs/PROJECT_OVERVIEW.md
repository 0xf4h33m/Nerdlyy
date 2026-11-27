# Project Overview

## Product purpose

Nerdlyy aims to be a browser-based AI teaching environment. Teacher, the robotic teacher, teaches through structured conversation, board content, visual explanations, and demonstrations inside a futuristic teaching room. The intended experience is broader than a chat interface, but the production application that joins those capabilities does not yet exist in this workspace.

## Verified implementation map

    Browser application (not yet established)
      ├─ text / voice / renderer / board / Teacher engines (independently packaged)
      └─ uses session-sync adapters (not yet wired to a production app)

    Host backend (not yet established)
      └─ imports @nerdlyy/brain in-process

    @nerdlyy/brain (existing independent package)
      └─ emits validated text, teaching intent/strategy,
         capability requests, semantic behaviours, and decisions

    @nerdlyy/session-sync (independent coordinator package)
      └─ sequences data-only engine commands, cancellation, and outcomes

    Existing asset layer
      ├─ manifest-driven reusable asset library
      ├─ Teacher Blender source and animated GLB
      └─ teaching-room Blender source and GLB

## What is already available

### Asset library

The assets/ directory is the canonical, manifest-driven library. It has 1,100 approved records across UI icons, educational figures, backgrounds, illustrations, audio, motion, animation, VFX, and 3D teaching models. Use the asset manifest and its stable IDs as the selection contract. The library should be served or indexed once; do not copy it into each future engine.

### Teacher

Teacher is established as a custom robot character. The editable master is teacher.blend and the runtime delivery is nova_character_full_animated.glb. The GLB has a 60-joint skin and 164 named clips: 143 body/skeleton clips and 21 morph-target face clips. The independent `ai-system/teacher-animation/` package maps semantic behavior onto these clips and was exercised in Chromium with the actual GLB. Production room and live Voice synchronization remain unverified.

### Teaching room

The existing white/futuristic teaching room is delivered as room.blend and nerdlly_teaching_room_v2.glb. The GLB provides room geometry, board surface, stage, and hologram-table parts. It is an environment asset, not a lesson renderer: board and hologram content should be composited/generated at runtime.

### Brain

ai-system/brain/ is an independently versioned TypeScript library, not a service. A host backend supplies authenticated principals, repository ports, configuration, providers, capability registry, logger, clock, and events. Brain owns intent/context/memory/strategy/decision and provider orchestration. Package version 0.5.0 validates turn-input v1 and BrainResponse v3, and can publish provisional streamed text events before the validated final response. Text, Voice, Renderer, Board, Teacher Animation, Session Sync, Room Controller, Learning, and the optional AI-system composer have independent package gates. A separate consumer smoke composes all nine engines using injected public APIs; no production host workflow exists yet. See the [AI-system architecture](../ai-system/docs/ARCHITECTURE.md) and [engine status](../ai-system/docs/ENGINE_COMPLETION_STATUS.md).

## Not yet established

There is no verified production web app, backend host, durable database adapter, or authentication boundary. The Learning Engine is implemented as an independent package, but its memory adapter is non-durable and no application assessment pipeline exists. Session Sync, Room Controller, and Learning have independent package implementations; the optional composition was exercised by a separate consumer, but no production application exists; no real-provider, voice, or end-to-end teaching workflow has been verified. The existing room lab is a development prototype, not a production application.

## Core integration rule

The Brain decides; independently testable engines execute allowed capabilities; the browser renders the experience; the host backend owns trusted infrastructure. A model response must never become arbitrary frontend JavaScript.

## Current constraints

- The target hardware includes Intel HD 620-class integrated graphics and 12 GB RAM. Use scalable quality tiers, on-demand mounting, instancing, material reuse, and 2D fallbacks.
- The room GLB does not currently carry all controller metadata expected by the room lab. See [the structure audit](../PROJECT_STRUCTURE_AUDIT.md).
- The Brain must remain backend-only: do not import it into a browser bundle or expose model credentials.

## Documentation ownership

Use Brain-local documentation for Brain API details, assets/ documentation for asset consumption, and root docs/ for cross-component decisions. When an implementation changes a contract, update its contract test and the owning component document in the same change.
