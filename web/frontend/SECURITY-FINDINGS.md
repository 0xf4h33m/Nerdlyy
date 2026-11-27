# Nerdlyy security findings — current implementation

Review date: 2026-11-27
Scope: native Next.js learning routes, Physics/Computer Science content migration, Python runtime, Arena transport, Supabase-backed APIs and Teacher endpoints.

This is an engineering review, not a claim of a formal penetration test. The regression scripts use synthetic identities and data. No production learner data was accessed and no remote Supabase migration was applied during this migration.

## High — Arena sender identity and host authority are not server-bound

**Affected:** `src/features/arena/roomTransport.ts`, `src/features/arena/components/LiveArena.tsx`, and the Supabase Realtime room channel.

**Evidence:** The room channel name is derived from a six-character room code. Realtime envelopes contain a client-supplied `from` identifier, and the browser constructs that identifier from its own local player ID. The transport does not cryptographically bind the envelope to an authenticated room participant. The host accepts `hello` and `submit` payloads using client-supplied player IDs; non-host clients also process room snapshots without a server-verifiable host identity.

**Impact:** A participant who knows a room code may be able to forge another participant, submit on their behalf, or inject a forged host snapshot. Client-side roster checks and sanitisation are not an authorization boundary.

**Mitigations currently present:** `snapshotRoom()` projects submissions to bounded score/status fields and omits source code, solutions and probes. `applySubmission()` derives display names from the local roster, clamps test counts and recomputes code length. These reduce accidental disclosure and malformed values, but do not authenticate the sender.

**Required fix:** Move membership, host identity, round state, judging and result finalization to a trusted server. Bind every event to a verified Supabase user or short-lived room-scoped capability. The server must own room sequence numbers and payout decisions. Do not treat client-supplied `from`, `player.id`, host flags or snapshots as proof of identity.

**Release status:** Open. Do not describe competitive Arena results or XP wagers as cheat-proof. The current-browser Arena is functional, but its peer authority is not yet secure.

## Verified Arena protocol protections

- Room snapshots omit source code, reference solutions and probe payloads.
- Submission projection binds names to the room roster and bounds score/time fields.
- Unknown player IDs are ignored by the local match reducer.
- Pure match rules keep race, golf, HP and royale calculations deterministic.

Regression coverage: `scripts/security-regression/arena-protocol-regression.cjs` and `arena-payout-unit.cjs`. These cover data projection and local match rules; they do not prove remote sender authenticity.

## Verified request and cost controls

- Mutating API routes use the shared same-origin guard. It compares Origin/Referer to the direct Host authority, rejects cross-site Fetch Metadata and fails closed when origin metadata is absent.
- Bearer-only room APIs verify presented Supabase tokens and do not fall back to a different SSR cookie identity. Other routes may explicitly opt into the SSR cookie session.
- Both model-execution entry points consume the server-side AI quota before Brain creation/execution. Guest quotas are IP-keyed and process-local, so they are best-effort rather than a distributed hard limit.
- Public leaderboard entries are opt-in and rankings are computed by the Supabase RPC, not by client-submitted score claims.
- Subject-progress data is served through authenticated native learning endpoints.

Regression coverage: `request-origin-regression.cjs`, `request-supabase-regression.cjs`, `ai-entrypoint-quota-regression.cjs`, and `guest-ai-quota-regression.cjs`.

## Migration / activation status

The following migrations are in the local repository and were tested on a temporary PostgreSQL 18 database, not on the remote Supabase project:

1. `20261126160000_subject_progress_sync.sql`
2. `20261126173000_classic_arena_lobby.sql`
3. `20261126180000_subject_leaderboard_optin.sql`
4. `20261126190000_ai_request_quota.sql`

Remote deployment and signed-in end-to-end verification remain separate tasks. The Arena sender-authentication issue remains open regardless of these migrations.
