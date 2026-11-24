# Intelligence and decision engine

Brain retains a multi-stage teaching pipeline. A short, low-ambiguity request uses deterministic intent and policy rules followed by one response call. Deep, compound, or ambiguous requests add a bounded structured-analysis call. The second stage is selected by `planReasoning`; it is not used on every turn.

## Turn pipeline

1. Validate the trusted principal, versioned input, active scoped session, turn identifier, message size, content parts, cancellation, and deadline.
2. Load scoped recent messages and learner observations; optionally retrieve bounded course references through the host-supplied educational-context port.
3. Detect intent candidates and ambiguity, then choose fast, balanced, or deep reasoning.
4. Rank session context and eligible learner evidence by query relevance, recency, trust, expiry, and token budget.
5. For ambiguous/complex work, request schema-validated intent analysis: objective, complexity, confidence, ambiguity, clarification need, learner level, and candidate strategies. The analysis prompt expressly forbids hidden reasoning and treats all user/context data as untrusted.
6. Select a teaching strategy based on intent, verified learner evidence, explicit preferences, and host teaching profile.
7. Apply deterministic decision rules and vetoes for interruption, inactive sessions, unresolved ambiguity, missing continuation context, and budget state.
8. Route the response task to configured providers, validate the structured answer, construct allowlisted capability and semantic behaviour intents, build validated renderer-independent response blocks, validate the complete versioned response, and atomically commit the turn through the repository port.

## Intent and clarification

Intent detection currently combines ordered rules with model analysis for hard cases. It distinguishes explanation, simplification, steps, problem solving, questions, examples, revision, quizzes, misconception correction, continuation, visuals, redirection, interruption, and general requests. The rules are bounded heuristics, not a claim of natural-language understanding on their own. Low-confidence analysis does not override a clear heuristic. When required details change the answer, the policy can return one clarification question.

## Context and learner evidence

Conversation history and retrieved course references are ranked with bounded lexical overlap and recency/relevance, then trimmed to the configured context budget. Retrieved text is truncated, labelled as untrusted evidence, and never promoted to a privileged prompt. Observation selection excludes expired, invalid, or low-confidence inferred data; verified observations rank ahead of inferred evidence. The learner-level strategy signal uses explicit knowledge-level/mastery observations. Brain does not infer and persist new learner facts automatically. Hosts decide what is verified, how long it is retained, and how it is deleted.

## Strategy and decisions

The default strategy map adapts to intent, learner level, complexity, and schema-validated analysis candidates. Candidates cannot select a strategy incompatible with the resolved intent; explicit learner preferences and host profile rules have priority. The deterministic decision engine considers session state, ambiguity/analysis confidence, continuation context completeness, budget/provider status, fallback use, learner state, and registered capability availability. It returns a public trace with selected action, confidence, reason codes, factor outcomes, reasoning depth, and executed stages. The trace does not expose chain-of-thought or hidden model reasoning.

The gateway applies configured input/output token limits, timeout, cost accounting, bounded retries, provider failover, and strict TypeBox schema validation. A provider's structured response is data only: it cannot invoke host code. Capability names are emitted only when registered by the host. If a provider is unavailable or the response budget is exhausted, the orchestrator produces a safe user-facing fallback where possible.

## Model choice and cost

`ConfiguredModelRouter` ranks configured routes. Fast work favors latency and cost efficiency; deep analysis favors quality. Routes can specify supported task types, a maximum output size, and an availability callback. OpenAI-compatible, Groq-compatible, and Gemini adapters use injected configuration and standard `fetch`. No key is read from the environment by Brain.

The gateway accumulates token usage and estimated cost across analysis, retries, and response stages. It uses configured per-million-token rates when a provider omits actual cost. Set `maxCostUsd: 0` to disable the gateway cost ceiling. Quality scores and provider availability callbacks are host configuration, not measured automatically by the library. Provider response streaming and benchmark-driven routing are not implemented.

## Current boundaries

Context uses lexical matching rather than embeddings; retrieval, when needed, is a host-injected port rather than a Brain-owned index. Automatic durable learner-model updates are intentionally absent. The default capability planner maps clear visual requests to a registered graph, diagram, 3D demonstration, simulation, or board-update capability; Brain emits only declarative versioned payloads and never executes them.

Structured answers use response contract `2`. Canonical Markdown text is retained, while headings, paragraphs, questions, standalone math, lists, tables, and fenced code are exposed as validated blocks. Inline formatting remains in Markdown paragraph text. Semantic events are emitted after atomic commit, in order, on a bounded best-effort basis; there is no `content.delta` event because model streaming is not implemented. The complete committed response remains authoritative if event delivery is slow or incomplete.
