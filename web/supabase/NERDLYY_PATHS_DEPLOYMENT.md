# Nerdlyy Paths — deployment prerequisites

Nerdlyy Paths uses the existing Nerdlyy Brain and the existing Teacher AI Teacher. It does not create a second AI orchestration service.

## Required server environment

The Next.js server uses `SUPABASE_SERVICE_ROLE_KEY` for trusted, ownership-checked database RPCs that commit validated roadmaps, checkpoints, mastery evidence, goal changes, and goal completion.

- Configure it as a sensitive server-only environment variable in local development and Vercel.
- It must belong to the same Supabase project as `NEXT_PUBLIC_SUPABASE_URL`.
- Never prefix it with `NEXT_PUBLIC_`, expose it to browser code, or commit it.
- The production Vercel environment was inspected during implementation; this variable was not present. Do not activate Paths until it has been configured.

Existing Groq/Brain provider configuration is reused. No new provider adapter or browser-side AI key is introduced.

## Deployment order (not performed)

1. Configure the server-only Supabase service-role secret.
2. Review and apply `20261130190000_nerdlyy_paths.sql` to the intended Supabase project.
3. Run `nerdlyy_paths_security.test.sql` in the Supabase test environment.
4. Deploy the Next.js application only after the database migration and secret are ready.
5. Run authenticated two-user, multi-tab, stale-version, checkpoint retry, mastery, and goal-completion tests.

## Architecture

- Prompt source: `ai-system/brain/prompts/path-tutor/v1.md`.
- Runtime server-only prompt module: `web/frontend/src/server/nova-path-tutor-prompt.ts` (versioned mirror injected into Brain requests; never imported by client components).
- Trusted prompt injection: existing Brain `TeachingTurnCommand.systemPrompt`; this field is not part of the public learner request schema.
- Path and conversation ownership: authenticated Supabase user ID and RLS.
- Authoritative writes: server-only service-role RPCs with ownership and optimistic state-version checks.
- Conversation messages remain in the existing Brain session tables.
- Realtime notifies clients of path-row changes; the database remains the source of truth.
- Goal completion requires all milestone mastery records plus a final Teacher evidence review. Roadmap exhaustion alone never marks a goal complete.
