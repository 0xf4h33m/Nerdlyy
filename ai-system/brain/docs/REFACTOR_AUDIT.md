# Refactor Audit and Plan

Date: 2026-11-23
Baseline commit: `0349e90`
Scope: `/home/kali/Nerdlyy/brain` only. The parent workspace was read-only during this audit.

## Audit method and baseline

Inspected the complete tracked/untracked project tree, package exports and scripts, TypeScript configs, all source import/export declarations, application/ports/contracts/adapters, examples, tests, and existing architecture/deployment/integration documents. Checked the dependency tree with `npm ls --depth=0`, searched production/test/docs for Node globals, Node built-ins, Fastify, the remote client, SQLite, and server startup references, and inspected the parent workspace package/runtime files without reading environment values.

Before refactoring, these commands all passed:

| Command | Baseline result |
|---|---|
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed. |
| `npm test` | 8 files, 30 tests passed. |
| `npm run test:integration` | 4 Fastify tests passed. |
| `npm run test:consumer` | Build and package self-import check passed. |

## Parent runtime findings

- `/home/kali/Nerdlyy` has no root `package.json` and is not a Git repository.
- The only discovered package is `dev/room-lab`, a private browser app using React 19, Vite 8, React Three Fiber, Drei, and Three.js. Its scripts are Vite development/build and Playwright browser tests.
- The room lab has no backend entry point, authentication/database/model package, Supabase dependency, `supabase/functions` tree, `deno.json`, `supabase.toml`, or other Deno/edge-runtime configuration.
- Node.js `v24.21.0` is available. Deno and Bun executables are absent, so those runtimes cannot be executed in this environment.
- Therefore there is no existing Nerdlyy backend to modify or accurately imitate. The integration example will describe how a future server-side host injects its verified principal and adapters; it will not pretend that the browser room lab is a backend or call Brain from the browser.

## Existing dependency and execution map

```text
package root -> src/sdk/index.ts -> src/sdk/client.ts -> Fetch -> remote Brain HTTP API
src/transport/http/main.ts -> src/runtime.ts -> application + built-in auth + storage + provider
src/transport/http/server.ts -> Fastify + application + auth/tenant resolver
src/runtime.ts -> SQLite or memory + provider selected from Node process environment
src/application/create-brain-application.ts -> domain + ports + modules + model gateway
src/adapters/storage/sqlite -> node:fs + node:path + better-sqlite3
src/adapters/auth/static-token -> node:crypto + Node Buffer
src/config/env.ts -> NodeJS.ProcessEnv + process.env
```

The application layer is already instantiable in-process, but the public package root exposes the HTTP client instead. The application imports `node:crypto` and `node:perf_hooks`, which blocks direct runtime-neutral imports. The deployable service stack is pulled into the package through Fastify, environment parsing, built-in authentication, and default SQLite composition.

## Component classification

| Class | Components | Decision and rationale |
|---|---|---|
| **KEEP** | TypeBox schemas and TypeScript contracts; `Principal` and scoped repository keys; application orchestration; model gateway; provider-neutral ports; Gemini/OpenAI-compatible adapters; in-memory repositories; context, prompt, strategy, safety, capability and behavior modules; logger/clock injection; model response validation; cancellation and budget checks. | These provide the intelligence, validation, isolation and replaceable integration boundaries needed by an embeddable library. They will remain available from the direct package API or focused subpaths. |
| **REFACTOR** | `createBrainApplication`, application options, port composition, root exports, provider/runtime imports, model call planning, decision trace, intent/context/strategy depth, examples, package scripts/dependencies, and architecture documentation. | Preserve existing behavior while introducing a first-class `createBrain()` factory, host-owned infrastructure, standard runtime APIs, selective analysis stages, clearer decisions, and honest compatibility claims. |
| **REMOVE** | Fastify server/bootstrap and HTTP integration tests; remote `BrainClient` and HTTP SDK tests; development/static-token authenticators and tenant resolver; Node environment parser/service runtime; SQLite implementation and its native dependency; service-only `.env.example`, server scripts, and separate deployment instructions. | The host owns HTTP, auth, environment/config loading, database lifecycle and deployment. Removing these does not remove identity scopes, repository interfaces, response schemas, provider adapters, or any reasoning module. SQLite is not required by the discovered parent, and a memory adapter remains for direct use/tests. |
| **DEFER** | Deno/Supabase runtime claim; concrete Supabase repository; hosted deployment, multi-tenant SaaS controls, OIDC/JWKS, shared SQL adapter, streaming provider transport, automatic durable memory inference, and provider-quality benchmarks. | No such host/service exists in the inspected workspace, Deno is unavailable, and these features are not needed to make Brain a direct-import library. Their ports and future work will be documented without claiming verification. |

### Why removals do not weaken intelligence

- Fastify, the server bootstrap, and HTTP client only transport the existing application calls. `createBrain()` will invoke the same application/use-case path directly, so no reasoning stage is removed.
- Built-in authenticators are infrastructure policy. The host supplies an already verified `Principal`; the library continues to scope sessions, messages, turns, and memory by that identity and will not accept identity from the user message or model output.
- SQLite is persistence, not intelligence. Repository interfaces stay intact, and the in-memory adapter remains available for tests and small examples. Hosts can inject their existing database.
- Node environment parsing chooses a deployment composition; it does not add reasoning. Typed `BrainConfiguration` and injected providers/repositories replace it.
- The remote SDK duplicates a call boundary across a network. Direct typed methods replace it and preserve the structured response protocol.

## Refactor plan

1. Add this audit before changing implementation; retain the baseline results above.
2. Create runtime-neutral `BrainConfiguration`, `CreateBrainOptions`, `createBrain()`, and root ESM/type exports. Keep trusted identity and repository ports; remove auth/tenant-resolver ports from the core composition.
3. Replace Node-only UUID/timing calls in application code with standard Web APIs, then remove service transport, remote SDK, Node env/bootstrap, built-in authentication, and SQLite after their dependencies have been traced as above.
4. Improve the retained intelligence path: richer typed intent analysis with a short path for simple requests, relevant/recency-aware context selection, learner-state-aware strategy selection, structured deterministic decision traces and vetoes, model/provider routing and safe fallbacks, while retaining cancellation, limits, safety, capability allowlists, and response validation.
5. Add direct Node consumer and host-handler integration examples, plus a Deno import example only if its compatibility boundary can be represented honestly. Verify available runtimes; otherwise mark them implemented-but-unverified.
6. Replace the contradictory service documentation with the requested concise authoritative library docs. Document removals, actual host integration, runtime support, and remaining intelligence/runtime limits.
7. Remove obsolete packages/lock entries, run tests/typecheck/lint/build and packed-package consumer checks, audit the final production import graph for Node/server coupling, and commit the refactor inside `brain/`.

## Progress and remaining work

The initial in-process library refactor is implemented in the Brain repository, and Brain remains an in-progress project. The original audit was committed before code changes as `4c9d8fe` (`docs: audit in-process library refactor`). The public API builds from the existing application and intelligence modules; the service transport, remote client, built-in auth, Node environment composition, and SQLite adapter have been removed. Existing educational modules remain, with selective analysis, ranked context/memory, routed model calls, bounded decisions, scoped persistence, and validated response traces.

Final verification on Node.js 24.21.0:

| Command/check | Result |
|---|---|
| `npm ci --ignore-scripts` | Passed; dependency tree contains TypeBox and development tooling only. |
| `npm run typecheck` | Passed for source, tests, and TypeScript examples. |
| `npm run lint` | Passed. |
| `npm test` | 5 files, 38 tests passed after review fixes. |
| `npm run build` | Passed from a clean `dist/`; generated output contains only current source modules. |
| `npm run test:consumer` | Passed; separately installed local consumer initialized Brain and processed a turn in-process. |
| `npm run pack:check` | Passed; package contains no stale server, auth, SDK, or SQLite build artifacts. |
| Source boundary scan | No Node built-ins, Fastify, SQLite, or environment reads under `src/`. |

### TODO / deferred verification

- Run the Deno direct-import example when Deno is available; this environment has no Deno executable.
- Verify Supabase Edge compatibility only after an actual Edge project/runtime and host adapter exist. The inspected Nerdlyy workspace currently has no backend, Supabase configuration, or Deno entry point.
- Add and integration-test the real host repository adapter when the consuming backend and database contract are established. No production database adapter is included by design.
- Exercise the declared Node support range in CI. This workspace directly verified Node 24.21.0 only.
- Add provider contract and educational-quality evaluations against the host's selected real models; current provider routing scores are configured by the host, not benchmarked by Brain.

The README and seven focused root documents now match the implemented direct-import library. Deno/Supabase and absent-host integrations remain explicitly unverified rather than reported as complete.

## Post-refactor code review

The initial refactor was reviewed again, and the following code review fixes were applied:

- Moved learner memory, model-derived objective hints, and request-controlled style/locale into user-role prompt data; filtered malformed stored `system` messages so host history cannot promote user content into system instructions.
- Reserved turn IDs synchronously before async repository checks, preventing same-process duplicate model calls. Turn cancellation/deadlines now race provider and repository reads; repository interfaces receive optional abort signals, and atomic turn commits must roll back on abort.
- Made logger/event failures best-effort after persistence, validated direct API inputs and profile limits, and required user identity for learner memory reads/deletes.
- Prevented capability requests on clarification/fallback responses, preserved deterministic interruption vetoes, allowed local clarification when response model budget/routes are unavailable, and aligned safe-fallback action metadata.
- Added model-output nonblank validation and response fallback, and fixed zero-limit message retrieval and memory-adapter reference leaks/upserts.

The post-review checks passed: `npm run typecheck`, `npm run lint`, `npm test` (38 tests), `npm run test:consumer`, and `npm run pack:check`. The local Node consumer still initializes and processes a turn in-process. Host repository adapters must observe the new optional `AbortSignal` parameters to guarantee transactional cancellation semantics; no real Nerdlyy backend exists in the inspected parent workspace to validate such an adapter yet.
