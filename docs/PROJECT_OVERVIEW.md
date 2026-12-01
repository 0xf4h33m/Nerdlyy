# Project Overview

## Product purpose

Nerdlyy is a browser-based learning platform built around Teacher, its robotic teacher. The Next.js application in `web/frontend/` provides account access, subject learning areas, the classroom, IDE, Arena, profiles, and administration. Teacher teaches through structured conversation, board content, visual explanations, and demonstrations in the 3D teaching room. A successful local production build verifies the application bundle; it does not by itself verify every live provider, account, or multiplayer workflow.

## Verified implementation map

    Browser application: web/frontend/ (Next.js App Router)
      ├─ subject learning, classroom, IDE, Arena, profiles, administration
      └─ browser-safe UI and Supabase session client

    Server-side application boundary: web/frontend/app/api/
      ├─ authenticated routes and Supabase data access
      └─ imports @nerdlyy/brain in-process where required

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

## Remaining verification gaps

The web application and Supabase integration exist in `web/frontend/`; this documentation does not claim that every production workflow has been end-to-end tested. Live model-provider behavior, physical microphone/browser combinations, complete voice-to-board teaching, authenticated multiplayer, and all admin operations still require targeted verification. The Learning Engine package has a non-durable memory adapter; application persistence is handled separately by the host database. The existing room lab remains a development prototype, not the production application.

## Core integration rule

The Brain decides; independently testable engines execute allowed capabilities; the browser renders the experience; the host backend owns trusted infrastructure. A model response must never become arbitrary frontend JavaScript.

## Current constraints

- The target hardware includes Intel HD 620-class integrated graphics and 12 GB RAM. Use scalable quality tiers, on-demand mounting, instancing, material reuse, and 2D fallbacks.
- The room GLB does not currently carry all controller metadata expected by the room lab. See [the structure audit](../PROJECT_STRUCTURE_AUDIT.md).
- The Brain must remain backend-only: do not import it into a browser bundle or expose model credentials.

## Documentation ownership

Use Brain-local documentation for Brain API details, assets/ documentation for asset consumption, and root docs/ for cross-component decisions. When an implementation changes a contract, update its contract test and the owning component document in the same change.
