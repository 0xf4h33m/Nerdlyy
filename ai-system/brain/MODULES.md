# Modules

| Area | Responsibility |
|---|---|
| `contracts` | TypeBox v1 turn input, analysis, decision-trace, model-answer, response v2, content-block, and capability schemas. |
| `domain` | Brain errors, trusted-principal shape, and identity/session scopes. |
| `ports` | Model, routing, persistence, educational retrieval, capability, clock, event, and logging contracts. |
| `application/create-brain-application` | Session lifecycle, turn coordination, cancellation, persistence, fallbacks, and diagnostics. |
| `application/model-gateway` | Provider routing, token/cost budget, deadline, retries, failover, JSON and schema validation. |
| `application/modules/intent` | Candidate intent classification and ambiguity signals. |
| `application/modules/reasoning-plan` | Selects fast, balanced, or deep pipeline and model-call budget. |
| `application/modules/context` | Bounded relevance/recency ranking, optional retrieved evidence, and context token trimming. |
| `application/modules/memory` | Learner observation trust, expiry/relevance selection, and conservative level inference. |
| `application/modules/strategy` | Intent-, profile-, and learner-aware teaching strategy. |
| `application/modules/decision` | Deterministic action policy and explainable public decision factors. |
| `application/modules/prompt-composer` | Layered teaching prompt with untrusted context boundaries. |
| `application/modules/capability-planner` | Capability requests constrained by the host registry. |
| `application/modules/behaviour-planner` | Semantic avatar/agent intents without a Teacher asset dependency. |
| `application/modules/safety` | Model answer parsing, constrained Markdown-to-block conversion, and complete response validation. |
| `adapters/model` | Mock, Gemini, OpenAI-compatible, and configurable provider router. |
| `adapters/storage/memory` | Ephemeral scoped repository implementation and no-op host utilities. |
| `adapters/capabilities` | Static allowlist implementation. |
| `testing` | Factory fixture for tests using in-memory repositories and deterministic mock provider. |

## Public entry points

- `@nerdlyy/brain`: factory, contracts, ports, domain types, standard adapters and `Brain` interface.
- `@nerdlyy/brain/contracts`: response and request schemas/types.
- `@nerdlyy/brain/providers`: providers, router and provider factory.
- `@nerdlyy/brain/adapters/memory`: in-memory repositories.
- `@nerdlyy/brain/testing`: test fixture.

The root package does not export transport/server or network-client modules because those are not part of the library architecture.
