# Integration guide

## Install from another Node project

For local development, run `npm install ../brain` from the consuming project. Both packages are ordinary independent codebases; the consumer compiles its own backend and imports `@nerdlyy/brain` directly. For distribution, publish the package to the host's chosen private or public npm registry and pin a release in the host lockfile.

## Initialize the library

```ts
import {
  createBrain, ConfiguredModelRouter, createModelProvider,
  StaticCapabilityRegistry,
} from '@nerdlyy/brain';

const brain = createBrain({
  modelProvider: new ConfiguredModelRouter([
    { provider: createModelProvider({ provider: 'groq', baseUrl: env.groqUrl, apiKey: env.groqKey, model: env.fastModel }),
      tasks: ['response'], quality: 0.7, latency: 0.95, costEfficiency: 0.95 },
    { provider: createModelProvider({ provider: 'openai', baseUrl: env.openAiUrl, apiKey: env.openAiKey, model: env.reasoningModel }),
      quality: 0.98, latency: 0.65, costEfficiency: 0.45 },
  ]),
  repositories: hostBrainRepositories,
  configuration: { modelGateway: {
    timeoutMs: 20_000, maxInputTokens: 12_000, maxOutputTokens: 1_200,
    maxCostUsd: 0.03, inputUsdPerMillionTokens: 1, outputUsdPerMillionTokens: 4,
    maxRetries: 1,
  } },
  capabilities: new StaticCapabilityRegistry(['show_graph', 'show_diagram']),
  teachingProfile: { id: 'college-tutor', responseStyle: 'clear with concise derivations' },
  logger: hostLogger,
});
```

The example uses a fictional `env`, repository, and logger supplied by the host. Keep provider credentials in backend-only secret storage. For a quick local example, use `createMemoryRepositories()` and `MockModelProvider` as in [`examples/consumer-node/index.mjs`](examples/consumer-node/index.mjs).

## Call from the host request lifecycle

The host authenticates and authorizes before calling Brain. It maps verified claims into a trusted `Principal`, validates the request payload, and returns Brain's structured result using its own HTTP framework. [`examples/nerdlyy-backend/handler.ts`](examples/nerdlyy-backend/handler.ts) shows the framework-neutral handler boundary.

```ts
const principal = await authenticateAndAuthorize(hostRequest);
const result = await brain.processTurn({
  principal: {
    applicationId: 'your-app', tenantId: principal.tenantId,
    userId: principal.userId, roles: principal.roles,
  },
  sessionId: parsedBody.sessionId,
  message: parsedBody.message,
  version: '1',
  signal: hostRequest.signal,
});
return hostResponse.json(result);
```

Input version `1` may be omitted for existing callers. The returned `BrainResponse` uses version `2`; consumers should check this value and render `response.blocks` with their own safe UI. `response.text` remains canonical Markdown. Existing persisted response-v1 records require a host migration before a consumer assumes every stored response has v2 blocks.

Brain does not read identity from the message or model output. Supply repository implementations that scope every read/write to `applicationId`, `tenantId`, `userId`, and where applicable `sessionId`. Turn reads and commits receive an `AbortSignal`; implement adapters so cancellation/deadline aborts database work, and make `commitTurn` atomic so an aborted transaction rolls back both messages and the turn. Host storage should enforce its own retention/encryption rules.

The package serializes turns and close operations only within the same `Brain` instance. Hosts with multiple workers should enforce session ordering and uniqueness at the durable repository/database layer. Events are emitted after commit and are bounded best effort; use the returned response or `getTurn()` as the source of truth.

## Existing Nerdlyy workspace

The inspected parent workspace has only a browser Vite/React room lab and no server backend, authentication boundary, database adapter, Supabase project, or Deno configuration. The example therefore documents the future server-side seam without claiming a real Nerdlyy integration. Do not import Brain into the browser or expose provider secrets there. Once a backend exists, install/import this package in that backend and implement its repository ports using the existing host store.

## Lifecycle methods

- `createSession(principal)` creates a scoped session.
- `processTurn({ principal, sessionId, message, signal? })` performs a turn directly in-process.
- `cancelTurn(principal, turnId)` cancels an active turn when a caller supplied its turn ID.
- `closeSession(principal, sessionId)` closes a scoped session.
- `saveLearnerObservation`, `listLearnerObservations`, and `deleteLearnerObservation` manage host-authorized learner facts.
- `capabilities()` and `diagnostics()` report registered capability names and library metadata.

Never use the in-memory repository adapter as durable multi-user production storage.
