# Architecture

## Execution model

`@nerdlyy/brain` is a library. A consuming backend imports `createBrain()`, supplies a model provider, repository ports, configuration, and optionally capabilities, teaching profile, logger, clock, and event publisher. Calls such as `brain.processTurn()` execute synchronously in the host process until their asynchronous repository/model operations complete. There is no Brain listener, route, socket, HTTP client, server lifecycle, or independent deployment.

```text
Host request / job
  -> host authentication and authorization
  -> trusted Principal + validated command
  -> Brain.processTurn()
       -> bounded context, optional host retrieval, and learner evidence
       -> intent / strategy / policy decisions
       -> configured provider through ModelGateway
       -> validated BrainResponse
       -> host repository ports
  -> host response / job result
```

## Dependency direction

```text
contracts + domain
       ↑
application + modules ← ports
       ↑                   ↑
 public createBrain()   host adapters
       ↑                   ↑
       └──── model and in-memory adapters
```

The root package exports the factory, contracts, domain identity and errors, ports, provider adapters/router, memory repositories, and static capability registry. The application has no dependency on a web framework or parent Nerdlyy code. `typebox` is the sole runtime dependency. Host-specific database adapters belong in the consuming project.

## Host-owned infrastructure

The host owns HTTP and request lifecycle, authentication and authorization, user/tenant identity, database and transaction lifecycle, rate limits, deployment, environment configuration, and provider secrets. Brain accepts a verified `Principal`; it does not authenticate callers. Brain passes scope objects to every repository operation and validates generated responses, while custom repository implementations must enforce those scopes atomically.

Within one `Brain` instance, turns and session closure are serialized per scoped session so history reads follow earlier committed turns. This is an in-process consistency guard only. A multi-process or multi-instance host must also provide database locking or optimistic concurrency if it needs the same ordering across workers.

## Replaceable ports

`RepositoryPorts` groups sessions, messages, learner observations, and turns. `ModelProvider` performs one structured model call; `ModelProviderRouter` selects ordered providers based on task, reasoning depth, output-token need, route quality/latency/cost scores, and availability. Logger, clock, events, and capabilities are independently injectable. The in-memory adapter is suitable for local work but not durable production state.

`EducationalContextProvider` is optional and host-owned. Retrieval records are bounded and carried as untrusted evidence. Semantic events are transport-neutral and best effort; they are emitted after the durable turn commit, and the returned or stored versioned response is authoritative.

## Package build

TypeScript emits ESM JavaScript and declaration files to `dist/`. Package exports expose the root and focused contracts, providers, memory adapter, and test helpers. The source core imports only standard JavaScript/web-platform APIs plus TypeBox. Runtime claims and the exact verification boundary are listed in [RUNTIME_COMPATIBILITY.md](RUNTIME_COMPATIBILITY.md).
