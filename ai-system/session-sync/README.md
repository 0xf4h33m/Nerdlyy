# @nerdlyy/session-sync

Small, transport-agnostic sequencer for validated Nerdlyy capability commands. It owns turn ordering, bounded queueing, cancellation, timeouts, stale event rejection, partial failure policy, and deterministic event replay. It does not call Brain or model providers and does not import browser, renderer, board, voice, or Three.js packages.

Each host adapter registers a capability (`text`, `voice`, `visual`, `board`, `teacher`, or `room`), validates its own engine contract, then executes a data-only command with an `AbortSignal`. The host still owns HTTP, auth, persistence, browser rendering, and provider lifecycle. Brain remains the decision maker; Session Sync executes an already-planned sequence.

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm run example`, `npm run perf`, and `npm run pack:check` from this package. Public command and event limits are defined in `src/contracts.ts`.
