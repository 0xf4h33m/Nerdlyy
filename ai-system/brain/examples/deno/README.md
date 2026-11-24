# Deno direct-import example (not runtime-verified)

The example imports the built package entry directly in-process. Run `npm install` and `npm run build` in the Brain directory first, then from this directory run `deno run --config deno.json main.ts`.

Deno is not installed in the inspected environment, so this compatibility path is implemented but not verified. The Node package build and in-process import are verified. Do not treat this example as proof of Supabase Edge Function compatibility; an actual Edge deployment and its restrictions must be tested by the host.
