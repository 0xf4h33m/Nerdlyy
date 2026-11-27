# Nerdlyy web

The website is a Next.js 16 App Router application in `frontend/`. It uses the existing brand and Teacher images directly from `../../assets`, calls `@nerdlyy/brain` inside Node route handlers, renders structured lessons with the existing board and SVG renderer packages, and stores authenticated lesson history in Supabase.

## Run locally

Use Node 22.13 or later. In `frontend/`, copy `.env.example` to `.env.local` and set the Supabase project URL, publishable key, Groq key, and Gemini key. Apply the migrations in `supabase/migrations/` in order. Database access uses the signed-in learner's Supabase session and row-level security; no service-role key is required by the website. The migration adds `0xf4h33m@gmail.com` to the database-checked admin allowlist. In Supabase Auth, allow the local and Vercel `/auth/callback` URLs. Then run `npm install` and `npm run dev` from `frontend/`.

For Vercel, set Root Directory to `web/frontend`, use Node 22, and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GROQ_API_KEY`, and `GEMINI_API_KEY`. The Groq key and Gemini key must remain sensitive server-only values.
