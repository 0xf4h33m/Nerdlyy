# Existing Nerdlyy backend integration boundary

The parent workspace currently contains only `dev/room-lab`, a browser-side Vite/React Three project. It has no backend request lifecycle, auth adapter, database client, Supabase Edge Functions, or Deno configuration, so this directory is a backend integration seam rather than a claim that Brain has been wired into Nerdlyy.

The host's existing route should authenticate and authorize the request, resolve the verified `Principal`, validate the payload, then call `createAuthenticatedTeachingHandler(brain)`. It can pass its existing persistence adapters into `createBrain()` and own the returned response, HTTP status, rate limits, and cancellation lifecycle. The browser application must call the host backend; it must not import Brain or a model secret.

`handler.ts` is a framework-neutral TypeScript example of the direct in-process call. When a server backend is added to the parent project, adapt it to that backend's actual route/runtime and inject its repository implementations. No parent files were changed for this refactor.
