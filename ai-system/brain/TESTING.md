# Testing and validation

## Commands

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run test:consumer
npm run pack:check
```

`test:consumer` builds the package, installs it from the local package directory into `examples/consumer-node`, then runs that separate consumer's import and direct-turn check. It starts no Brain server.

## Coverage areas

Tests cover intent/context/memory/strategy/decision behavior; bounded educational retrieval; v1 request validation; response-v3 content and visual contracts; direct session and turn processing; simple one-stage and complex two-stage selection; clarification and interruption; cancellation and deadlines; same-session ordering and closure; tenant/user isolation; typed context/memory/commit failures; unavailable-provider fallback; event isolation; Gemini/OpenAI-compatible SSE mapping; JSON text delta decoding/reset; malformed structured output; route ranking/failover; and direct public package imports.

## Verified in this refactor

Milestone verification on Node.js 24.21.0:

| Command | Result |
|---|---|
| `npm run typecheck` | Passed. |
| `npm run lint` | Passed. |
| `npm test` | 5 files, 57 tests passed. |
| `npm run build` | Passed. |
| `npm run test:consumer` | Passed; the separately installed package processed a turn in-process. |
| `npm run pack:check` | Passed. |

The Deno example is not claimed as runtime-tested because Deno is unavailable in the inspected environment. Supabase Edge compatibility remains unverified. The full scope and remaining limits are in [`docs/BRAIN_COMPLETION_AUDIT.md`](docs/BRAIN_COMPLETION_AUDIT.md).

This suite verifies behavior and package boundaries; it does not replace host-specific integration tests, database transaction/row-security tests, provider contract tests against real paid services, load tests, or educational-quality evaluations with human review.
