# Nerdlyy security findings — integration review

Review date: 2026-11-26
Scope: current local Nerdlyy integration, especially imported Physics/CS runtime, progress API, current Supabase migrations, NOVA API and classic Arena.

This is an internal engineering review, not a claim of a formal penetration test. The tests in `scripts/legacy-audit/` use synthetic identities and data. No production learner data was accessed, and no migration was applied to the remote Supabase project.

## High — classic Arena trusts unauthenticated room broadcasts

**Affected:** `public/legacy/js/pages/multiplayer.js`, public Supabase Realtime channel `arena:<room-code>`.

**Evidence:** The classic Arena opens a public broadcast channel using the project publishable key. A room participant can publish application message types such as `host-change`, `room-close`, `kick`, `start`, `sync`, `round-end`, `match-end` and `submit`. The envelope contains a client-generated `from` identifier. The receiver can validate the syntax of that identifier, but cannot establish that the sender actually owns it or is the host.

**Impact:** A malicious participant who knows a room code can forge other participants, impersonate host control, kick/close a match for other clients, inject false scores/results, or manipulate client-side XP payout decisions. The server-side public lobby table protects room metadata ownership, but that does not authenticate the separate Realtime broadcast stream. Client-side message checks are not an authorization boundary.

**Current mitigation:** The client now validates message types and identifier syntax, sanitizes names/avatars/scores and snapshots, ignores remote admin claims, uses prototype-free state maps, and no longer broadcasts live source code. These changes reduce malformed-message, UI-injection and accidental data-leak risk; they do **not** solve sender/host authenticity.

**Required architectural fix:** Move authoritative room membership, host role, round state, judging and payout calculation to a trusted server. Authenticate each participant using a short-lived room-scoped token or a private channel with server-enforced RLS. The server must bind transport identity to the authenticated participant and reject host-only events from non-hosts. The server must own round sequence numbers and result finalization; never award XP from a client-supplied payout. Keep the guest-by-room-code UX only if the server validates an explicit guest capability and rate-limits room joins.

**Release status:** Open. Do not describe classic Arena wagers or competitive results as cheat-proof until this is redesigned.

## Fixed — cross-player source-code disclosure during a live round

The submit object kept the source code locally for post-round reveal, but the client sent the entire object over the live broadcast. The wire serializer now sends only the score/status summary. Incoming submissions and placements are projected into bounded numeric summaries bound to the current peer roster; arbitrary properties and client-supplied names are discarded. Regressions: `arena-source-privacy.cjs` and `arena-wire-validation.cjs`.

## Fixed — cross-participant XSS through Arena reactions

The `react` event accepted an arbitrary emote and rendered it inside `innerHTML`. A participant could use markup/event-handler text as a reaction. The accepted emote set is now restricted to the six built-in reactions; output is escaped, message IDs are validated before map/selector use, names are clipped, and reaction maps have null prototypes. Regressions: `arena-reaction-security.cjs` and `arena-reaction-xss.cjs`.

## Fixed — account-crossing progress sync

The legacy progress document was global to the browser origin. Switching between signed-in accounts could upload the prior account's private notes/bookmarks to the next account. Local snapshots are now separated by authenticated user ID. The write/delete APIs require the expected user ID to match the validated bearer-token identity. Regression: `progress-sync-regression.cjs` and `request-supabase-regression.cjs`.

## Fixed — local reset/cloud wipe being undone by automatic sync

A cloud wipe could be followed by a focus/visibility sync that uploaded the same local document again. A local reset could similarly be repopulated by the monotonic merge. Automatic sync is paused after these operations; the user must deliberately invoke Sync Now to resume. Regression: `progress-sync-regression.cjs`.

## Fixed — cross-device deletions resurrected

The monotonic merge used to preserve additions but also resurrected deleted lesson marks, lab completions, bookmarks and saved snippets. Timestamped tombstones now carry intentional deletions across devices and allow a later re-add to win. The server RPC also checks the final merged document size (1 MiB) so individually valid incoming/local documents cannot merge into an oversized row. Regressions: `progress-sync-regression.cjs` plus the isolated PostgreSQL progress-size test.

## Fixed — leaderboard subject ranks calculated from the wrong subset

The client previously sorted Physics and Computer rankings from the global top-300 subset, which could give incorrect ranks. The pending SQL migration now computes independent Global/Physics/CS rank windows and returns each tab's own top 300 plus the viewer's true personal rank.

## Fixed — legacy static-client authentication did not match Next SSR cookies

Imported HTML pages stored their Supabase session in a separate localStorage session. API routes originally looked only for Next.js SSR cookies, producing 401 for a learner who appeared signed in to an imported page. Static pages now load current public config and send the Supabase access token; the server verifies that token with the public project key and continues to rely on RLS. Legacy routes do not fall back to a stale SSR cookie from another signed-in account. Regression: `request-supabase-regression.cjs`.

## Fixed — cross-origin request checks trusted forwarded host metadata

The CSRF helper formerly expanded its allow-list using forwarded headers. The helper now compares Origin/Referer to the direct Host authority and effective scheme (without trusting client-supplied forwarded-host), rejects cross-site Fetch Metadata, and fails closed when no origin metadata is supplied. The real-browser same-origin local POST regression was reproduced and corrected. Regression: `request-origin-regression.cjs`.

## Fixed — client-only AI quota could be bypassed

The local browser counter was not an authoritative cost control. A new pending migration adds server-side, per-account, serialized quotas of 6/minute, 40/hour and 80/day for signed-in learners. Concurrent PostgreSQL tests allowed exactly six of twelve simultaneous requests, and the quota log is not directly readable by anon/authenticated users. Guests have a separate 6/minute and 30/day IP-keyed in-memory bucket; it is process-local and can reset or be split across serverless instances, so it is best-effort rather than a hard distributed cost ceiling. The account quota migration is pending remote apply. Regression: `guest-ai-quota-regression.cjs`.

## Remaining activation / validation

Four migrations are present in the local repository and were tested on a temporary PostgreSQL 18 database, not on the user's remote Supabase project:

1. `20261126160000_subject_progress_sync.sql`
2. `20261126173000_classic_arena_lobby.sql`
3. `20261126180000_subject_leaderboard_optin.sql`
4. `20261126190000_ai_request_quota.sql`

Remote deployment and live signed-in end-to-end tests remain unperformed. The classic Arena authorization flaw remains open regardless of these migrations.
