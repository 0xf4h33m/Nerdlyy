# Nerdlyy web

Next.js App Router website for Nerdlyy. It keeps the existing React pages and imports brand/NOVA art from the shared `../../assets` library. The classroom calls `@nerdlyy/brain` inside Next.js route handlers and stores user-scoped sessions, turns, messages, and learner observations in Supabase.

## Run

Use Node 22.13+ (Node 24 is supported). Copy `.env.example` to `.env.local`, set Supabase and one model provider, apply `../supabase/migrations/0001_nerdlyy_learning.sql` in the Supabase SQL editor, then run `npm install`, `npm run dev`. On Vercel set the Root Directory to `web/frontend` and add the same environment variables. Provider and service-role keys are server-only.

The marketing pages work without credentials. Sign-in, durable lessons, and progress require Supabase; lesson generation also requires a model provider key. The Brain runs in-process in a Vercel Node function and streams learner-safe progress events. No separate Brain server is introduced.
