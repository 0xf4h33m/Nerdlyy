# Nerdlyy web

Next.js App Router website for Nerdlyy. It keeps the existing React pages and imports Teacher character art from the shared `../../assets` library. The classroom calls `@nerdlyy/brain` inside Next.js route handlers and stores user-scoped sessions, turns, messages, and learner observations in Supabase.

## Run

Use Node 22.13+ (Node 24 is supported). Copy `.env.example` to `.env.local`, set Supabase and one model provider, apply `../supabase/migrations/0001_nerdlyy_learning.sql` in the Supabase SQL editor, then run `npm install`, `npm run dev`. On Vercel set the Root Directory to `web/frontend` and add the same environment variables. Provider and service-role keys are server-only.

The marketing pages work without credentials. Sign-in, durable lessons, and progress require Supabase; lesson generation also requires a model provider key. The Brain runs in-process in a Vercel Node function and streams learner-safe progress events. No separate Brain server is introduced.

## Auth redirect URLs

In Supabase → Authentication → URL Configuration, set the Site URL to the canonical app origin and add these Redirect URLs for every origin you use (local, preview, production):

- `http://localhost:3000/auth/callback`
- `http://localhost:3000/auth/callback/reset`
- `https://your-domain.com/auth/callback`
- `https://your-domain.com/auth/callback/reset`

`redirectTo` never contains a query string because Supabase matches the allow list against the full URL. For OAuth, the post-login destination travels in a short-lived `nerdlyy-auth-next` cookie; password recovery uses the separate `/auth/callback/reset` path. The callback also accepts `?code=` (PKCE) and `?token_hash=…&type=…` (email templates that use `{{ .TokenHash }}`).

For Google, add the Supabase callback URL (`https://<project-ref>.supabase.co/auth/v1/callback`) to the Google Cloud OAuth client's Authorized redirect URIs. The app never talks to Google directly.

If you replace the default email templates, use the token-hash form so links also work when opened on another device:

- Confirmation: `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type={{ .Type }}`
- Recovery: `{{ .SiteURL }}/auth/callback/reset?token_hash={{ .TokenHash }}&type=recovery`
