# Reusable composition v1

`AiSystem` is a runtime-specific registry around injected `EngineModule` adapters. Each adapter names the existing `@nerdlyy/*` package/version, runtime, optional engine dependencies, and validated capability bindings. Bindings receive JSON data and an `AbortSignal`; no engine is imported or made mandatory by the composer.

Create a `server` instance for Brain, Learning, and server-capable Text/Voice/Session modules, and a separate `browser` instance for browser Text/Voice, Renderer, Board, Teacher, Room, and Session adapters. A host transport carries versioned messages between runtime instances. Browser-only packages are rejected in server compositions; Brain/Learning are rejected in browser compositions. `shared` modules can be included on either side.

Lifecycle starts in dependency order and stops in reverse order. Failed startup rolls back modules already started. Capability calls validate inputs/outputs and data-only bounds, enforce unique request IDs, timeout, cancellation, and concurrency limits, and publish sequence-numbered versioned events. Errors normalize provider/engine details; host logs may retain private causes.

The composer owns no Brain reasoning, persistence, rendering, audio, board state, animation, room operations, or learning calculations. Each registered handler calls the corresponding engine's public API. Applications own package selection, authentication, authorization, durable storage, model configuration, and cross-runtime transport.
