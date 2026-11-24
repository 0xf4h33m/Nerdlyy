# Runtime compatibility

The package is written against standard TypeScript/JavaScript and web-platform APIs. Compatibility is stated per runtime and based on the inspected environment, not inferred from a successful TypeScript compile alone.

The inspected Nerdlyy parent workspace has no backend package or runtime to test against. It contains a browser-side room lab only. Node compatibility is library/consumer evidence, not proof of an existing production Nerdlyy integration.

## Verified

| Runtime | Status | Evidence |
|---|---|---|
| Node.js 24.21.0, ESM | Verified | `npm run build`, `npm run typecheck`, tests, and the separately installed local consumer example ran in this environment. |

## Implemented, not runtime-verified

| Runtime | Status | Reason |
|---|---|---|
| Deno | Direct ESM package import example provided; unverified | Deno is not installed here. `examples/deno/` imports the built `dist/index.js` through an import map. |
| Supabase Edge Functions | Not verified | No Supabase project or Edge Function runtime/config exists in the inspected Nerdlyy workspace. The Deno example is not proof of Edge compatibility. |
| Other server-side JavaScript runtimes | Potentially compatible | Must supply supported web APIs, run the package build/consumer check, and validate their module/dependency constraints before claiming support. |

## Unsupported or not intended

- Browser-side application use: Brain expects a trusted backend principal, private provider credentials, and host-controlled data access. Do not bundle it into a frontend.
- Environments without ESM, `fetch`, `AbortController`, `AbortSignal.timeout/any`, Web Crypto `randomUUID`, `performance.now`, `Map`, `Array.prototype.toSorted`, and Unicode property escapes.
- Runtimes that cannot load the TypeBox dependency.

## Compatibility-affecting dependencies and APIs

- Runtime dependency: `typebox` (schema construction and validation).
- Provider adapters use global `fetch`, `Request`/`Response`, and `AbortSignal`.
- The application uses global Web Crypto UUID generation, performance timing, abort signals, standard collections, and modern ECMAScript APIs.
- The published package is ESM with `.js` specifiers and TypeScript declaration files; a host bundler/runtime must honor the package `exports` map.

Node support is declared in `package.json` as `^22.13.0 || ^24.0.0 || >=26.0.0`, but this task directly ran only Node 24.21.0. Test other declared Node lines in CI before making a deployment-specific compatibility claim.
