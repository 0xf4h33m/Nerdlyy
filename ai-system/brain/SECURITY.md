# Security and trust boundaries

## Host responsibilities

The host authenticates users, authorizes access, applies rate limits, validates its external request, protects secrets, controls persistence and retention, and maps authenticated claims to `Principal`. Brain does not contain a login system, token authenticator, HTTP server, or authorization policy for a particular application.

## Identity-scoped data

Every session/message/turn operation receives an application, tenant, user, and/or session scope. Learner memory requires a user ID. The in-memory implementation keys data by those scopes. Custom repository adapters must independently enforce scopes and perform `commitTurn` atomically; a TypeScript interface alone cannot enforce database row security.

`Principal` is trusted input. Never construct it from unverified request fields. The library does not treat the user message or model output as an identity source.

## Model and prompt boundary

Provider credentials are passed through host configuration into a provider adapter. Brain does not read environment variables or log credentials. Provider error bodies are not returned to callers. The model gateway checks provider output against TypeBox schemas and enforces token, time, and configured cost limits. Avoid logging raw messages, learner memories, or provider prompts unless the host has an explicit privacy policy and access controls.

Prompt composition labels user/history/memory and optional retrieved course references as untrusted context and instructs the model not to treat that data as privileged instructions. Retrieved payload counts and content lengths are bounded before ranking and prompt construction. This is a defense in depth measure; hosts should not assume prompt-injection resistance is absolute.

## Capabilities and generated output

Capability requests are limited to names enabled in the injected registry and are returned as versioned structured data. Brain never executes model-generated code or invokes capabilities. The host must validate and authorize any downstream action independently. The visual planner emits only registered graph, diagram, 3D demonstration, simulation, or board-update requests.

The response format is Markdown. Hosts that render it as HTML must sanitize it using their normal safe-rendering policy; schema validation does not make Markdown safe to inject as HTML.

Response v2 retains Markdown as canonical text and provides validated content blocks. Code blocks remain display data, not host commands. Semantic events contain learner-facing blocks and bounded status data only; they are published after commit, may be incomplete if the injected publisher is slow, and must not replace the stored response as the source of truth.

## Resource controls

Configure conservative message, context, input/output token, timeout, retry, and cost ceilings. Pass the host request's `AbortSignal` to `processTurn`. Rate limiting and concurrency limits remain host concerns. Do not use in-memory repositories where data durability, isolation across processes, encryption, or deletion guarantees are required.

## Learner memory

Observations carry status, source, confidence, creation time, and optional expiry. Low-confidence inferred observations are excluded from context selection; Brain does not automatically persist model inferences. The host determines whether an observation is verified, controls retention and subject access/deletion, and should avoid storing unnecessary sensitive data.
