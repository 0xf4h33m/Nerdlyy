# Integration Boundaries

## Host backend

The host owns HTTP routes, authentication, authorization, verified `Principal` construction, database/repository implementation, transactions, rate limits, provider secret storage, deployment, cancellation lifecycle, and orchestration of optional modules. It calls Brain directly in-process and dispatches capability requests only after validation and authorization.

The current Nerdlyy workspace has no production backend, so there is no live route or durable Brain adapter to wire here. Brain's backend example is a seam only; it is not a completed Nerdlyy integration.

## Brain

Brain owns educational intent and context, reasoning plan, learner evidence selection, strategy, deterministic policy, model routing, prompt composition, safe structured output, and semantic requests. It does not need Text, Voice, or Renderer installed. The host remains responsible for cross-process concurrency and durable persistence guarantees.

## Text and Voice

Text and Voice communicate with Brain through the host boundary, not by implementing Brain policy. Text has no website UI responsibility. Voice adapters may communicate with a backend or provider through host-authorized interfaces; browser device access stays with the frontend and secrets stay server-side.

## Renderer and future visual engines

Renderer is an execution module for validated visual specifications. It must not import live Brain internals or treat model text as executable code. Digital Board, Teacher Animation, Session Synchronization, Teaching Room Controller, and Learning Engine remain distinct modules in the project roadmap.

## Shared contracts

Keep Brain's v1 input, v2 response, capability, and event types in Brain while they are Brain-owned. Promote a contract into `shared/` only when multiple implemented modules consume the same stable data. State versioning, validation, errors, cancellation, ordering, and compatibility guarantees at that time. Avoid circular imports; use host-owned adapters to connect modules.
