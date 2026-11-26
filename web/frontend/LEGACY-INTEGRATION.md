# Legacy Physics + Computer Science integration

This is an integration into the current Nerdlyy application, not a parallel deployment of the old repository.

## Source and current app boundaries

- Read-only source: `~/OLD_NERDLYY_IF_YOU_ARE_AGENT_DONT_TOUCH_THIS_IS_NOT_NERDLYY/Nerdlyy_v6`.
- Imported runtime/content: `web/frontend/public/legacy/` (2,116 files, 296 HTML pages, approximately 32 MB).
- Original legacy project is not edited.
- Current Next.js app, React components, design tokens, Supabase schema and Brain remain authoritative for the main product.
- Do not copy the old `.env`, Supabase settings, serverless API or old backend migrations. The imported `js/config.js` is a local-first placeholder, and `/api/legacy-config` supplies only the current project's public Supabase URL and publishable key.
- The old root `multiplayer.html` now redirects to the current React `/arena`. The preserved richer classic experience is at `/arena/classic`.

## Subject content

### Physics
- 12 chapters/modules.
- 129 topic/lesson records and lesson pages.
- 139 lab metadata entries.
- 207 procedural/registered 3D models.
- 3D Playground, guided experiments, workbenches, equation studio and model gallery remain in the imported runtime.

### Computer Science
- 10 modules.
- 35 topic records.
- 219 Python challenges.
- The full browser IDE, CPython/Pyodide runtime, editor, multi-file workspace, terminal, stdin, debugger and package tooling are retained.

These are mounted as first-party URLs:
- `/subjects`, `/physics`, `/computer`
- `/playground`, `/ide`, `/challenges`
- subject curriculum, lesson, lab and practice aliases under `/physics/*` and `/computer/*`.

## Theme and runtime

- The generated legacy theme bridge is `public/legacy/css/nerdlyy-current.css`.
- Its blue primary action is `#8DB5F4`; coral/orange `#FF6B50` is an accent, not the primary fill.
- `scripts/integrate-legacy-subjects.mjs` adds the theme stylesheet and corrects the root asset base while keeping nested-page relative paths.
- `next.config.ts` applies COOP/COEP only to `/legacy/:path*`, which is needed by the local WebAssembly/SharedArrayBuffer Python runtime. Do not move these headers to the whole site without testing the other app routes.

## Current Nerdlyy adapters

- `/api/ai-teacher`: translates the old NOVA client contract into the current authenticated Nerdlyy Brain session API. It does not call the retired Edge Function.
- `/api/legacy-progress`: bridges the legacy offline-first progress document to the current authenticated account. Local progress remains usable while signed out.
- `/api/legacy-config`: exposes only the current public Supabase URL and publishable key to the classic Arena's Realtime client.
- `/api/legacy-arena/rooms`: current-project, same-origin API for the classic Arena public lobby metadata. Gameplay/chat use Realtime broadcasts; the old `arena_rooms` table is not queried by the active imported script.
- `/api/legacy-leaderboard`: current-project leaderboard read + same-origin opt-in preference endpoint. The active page never calls the old Edge Function.
- `/leaderboard`: first-party route for the preserved three-tab Global/Physics/Computer leaderboard.
- `public/legacy/js/core/cloud-supabase-legacy.js` and `public/legacy/js/pages/multiplayer-supabase-legacy.js` are archival copies of the old clients; the active replacements are `cloud.js` and `multiplayer.js`.

## Database work still requiring a separate apply

Four SQL migrations have been added to the current project but have **not** been applied to Supabase or deployed:

1. `web/supabase/migrations/20261126160000_subject_progress_sync.sql` — private per-user legacy subject progress document, deletion-aware merge and 1 MiB merged-size guard.
2. `web/supabase/migrations/20261126173000_classic_arena_lobby.sql` — authenticated, owner-scoped public classic Arena room metadata and heartbeat/list/close RPCs.
3. `web/supabase/migrations/20261126180000_subject_leaderboard_optin.sql` — default-off leaderboard consent plus a server-side aggregate RPC with independent Global/Physics/CS ranks.
4. `web/supabase/migrations/20261126190000_ai_request_quota.sql` — server-enforced per-account NOVA request budget (6/minute, 40/hour, 80/day).

Until those migrations are applied:
- Offline Physics/Computer Science progress works locally; cross-device cloud progress sync cannot persist yet.
- Classic Arena Realtime matches and joining by code work; signed-in public-room listing/heartbeat persistence is not available yet. Guests can still play by code.
- The Leaderboard page and privacy control are integrated, but the live ranking/opt-in switch remain disabled with a clear migration-pending message. No learner is publicly listed by default.
- NOVA's new server-side quota RPC will not be available, so the API safely returns an error rather than using only a browser-side quota.

## Security review

See `SECURITY-FINDINGS.md` for confirmed defects, regression coverage and the outstanding classic Arena trust-boundary issue. In particular, the classic Arena still uses a public broadcast channel where the client cannot authenticate the sender or prove host authority. Client-side checks reduce malformed input but do not make match results, host commands or XP wagers authoritative. A server-authenticated room protocol and server-side judging/payout path are required before claiming competitive integrity.

## Preservation / concurrency rules

- Do not delete or replace anything in `public/legacy/` wholesale; it is the imported subject/runtime tree.
- Keep the active current Arena at `/arena`; classic Arena remains separate at `/arena/classic`.
- Do not restore the old Supabase configuration or old direct `arena_rooms` queries into the active classic Arena.
- Do not overwrite the current React Code Studio or current Python Track with the legacy IDE. The legacy IDE is an additional, more complete browser IDE route.
- Do not reset, stage, commit, or deploy the existing worktree during concurrent agent work without explicit direction.
- The original old repository must remain read-only.
