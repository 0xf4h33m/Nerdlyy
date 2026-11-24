# @nerdlyy/brain

An embeddable TypeScript teaching and decision engine (package version `0.5.0`). The host imports it and runs it directly in its backend process. Brain starts no server, owns no authentication, and requires no separate deployment.

The current response contract is version `3` and includes validated renderer-independent content blocks and a safe visual protocol alongside canonical Markdown text. The input contract remains version `1`; callers may omit its version field for compatibility.

```ts
import { createBrain, createMemoryRepositories, createModelProvider } from '@nerdlyy/brain';

const brain = createBrain({
  modelProvider: createModelProvider({
    provider: 'openai', baseUrl: process.env.MODEL_BASE_URL!,
    apiKey: process.env.MODEL_API_KEY!, model: process.env.MODEL_ID!,
  }),
  repositories: createMemoryRepositories(),
  configuration: {
    modelGateway: {
      timeoutMs: 20_000, maxInputTokens: 12_000, maxOutputTokens: 1_200,
      maxCostUsd: 0, inputUsdPerMillionTokens: 0, outputUsdPerMillionTokens: 0,
      maxRetries: 1,
    },
  },
});

const principal = { applicationId: 'classroom', tenantId: 'school-1', userId: 'student-1', roles: ['student'] };
const session = await brain.createSession(principal);
const result = await brain.processTurn({
  principal, version: '1', sessionId: session.sessionId, message: 'Explain projectile motion simply.',
});
```

Responses include teaching metadata, semantic capability and behaviour plans, a context update proposal, a bounded decision trace, usage totals, and completion status. The host may inject an `educationalContext` retrieval port; its results are bounded and treated as untrusted evidence.

Pass a host-authenticated `Principal` and host-owned repository implementations in production. `createMemoryRepositories()` is for examples, tests, and ephemeral use; it does not persist across process restarts. Model keys are supplied by the backend and must remain server-side.

With an event publisher configured, supported provider streams emit provisional `content.text.delta` events; a `content.text.reset` clears output from failed or replaced attempts. Brain still validates the complete response before emitting visual instructions or committing the turn. Groq JSON Schema mode uses its non-streaming path.

## Install and build

```sh
npm install
npm run build
npm run typecheck
npm test
```

In another local Node project, use `npm install ../brain` (adjust the path). The package exports ESM JavaScript and TypeScript declarations. The examples in [`examples/consumer-node/`](examples/consumer-node/) run the built package as a separate consumer. See [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) for host integration.

## What Brain owns

Brain coordinates intent understanding, context selection, learner evidence, teaching strategy, policy decisions, capability planning, model calls, output validation, and a versioned response. The host owns HTTP, identity verification, authorization, database lifecycle, rate limiting, secrets, and deployment.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — boundaries and direct execution.
- [INTELLIGENCE_AND_DECISION_ENGINE.md](INTELLIGENCE_AND_DECISION_ENGINE.md) — stages, decisions, budgets, and current limits.
- [MODULES.md](MODULES.md) — module and adapter responsibilities.
- [INTEGRATION_GUIDE.md](INTEGRATION_GUIDE.md) — new and existing host integration.
- [RUNTIME_COMPATIBILITY.md](RUNTIME_COMPATIBILITY.md) — verified and unverified runtimes.
- [SECURITY.md](SECURITY.md) — identity, data, capability, and provider boundaries.
- [TESTING.md](TESTING.md) — commands and verified coverage.
- [docs/BRAIN_COMPLETION_AUDIT.md](docs/BRAIN_COMPLETION_AUDIT.md) — milestone audit, completed work, verification, and remaining host-level requirements.
- [docs/REFACTOR_AUDIT.md](docs/REFACTOR_AUDIT.md) — original audit, decisions, progress, and remaining work.
