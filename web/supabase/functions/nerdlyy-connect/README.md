# Nerdlyy Connect backend

## Trust boundary

- Browser clients may read only public channel directory data, joined-channel messages, safe community profile cards, channel membership data and their own notifications.
- Browser roles have no INSERT, UPDATE or DELETE privileges on Connect messages, memberships, reactions, pins, reports, moderation events, restrictions or notifications.
- All Connect mutations go through the `nerdlyy-connect` Edge Function with a verified Supabase user JWT.
- The function separately verifies the user, checks account/community restrictions, checks membership and channel permissions, rate-limits the action, moderates message/profile text, then persists through its server-only service-role client.
- The service-role key is read only from Supabase Edge Function environment variables. Never place it in Next.js public variables or browser code.
- Message delivery uses Postgres Changes after a successful database insert. The Realtime client cannot publish arbitrary chat broadcasts: private-topic RLS allows only presence and the tightly-shaped `typing` event.
- Rejected message bodies are not inserted into the message table or stored in moderation logs. The audit log stores SHA-256 hashes and classification metadata only.

## Required Edge Function secrets

Configure these in the Supabase project's Edge Function secrets before deploying:

- `GROQ_API_KEY` — required. If absent or the provider fails, the function rejects message/profile submissions.
- `CONNECT_ALLOWED_ORIGIN` — exact production origin, for example `https://nerdlyy.vercel.app`.
- `CONNECT_MODERATION_MODEL` — optional; defaults to `openai/gpt-oss-20b`.

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions. Confirm those environment variables are available in the target project. Do not copy any secret into source control.

## Moderation coverage

The current classifier is configured to evaluate English, Urdu, Roman Urdu, Hindi and Arabic, including mixed-language messages. It uses Unicode NFKC normalization, removes zero-width formatting characters, maps a limited set of common Cyrillic/Greek homoglyphs, and sends compact spaced/punctuation-separated and leetspeak variants to the contextual classifier.

This is a conservative initial coverage statement, not a guarantee of perfect detection. Regional South Asian languages beyond the listed set and other languages are not yet validated. They must return `uncertain` and fail closed. Confidence thresholds, false-positive/false-negative review, human moderation and periodic adversarial evaluations are required before expanding coverage.

A model response that is invalid, unavailable, timed out, uncertain, or below the language-confidence threshold does not publish the message. The sender retains their local draft and receives a temporary moderation-unavailable response for uncertain/unavailable classifications.

## Attachments

A private quarantine bucket and metadata table are defined. No client read policy exists for quarantined objects. The upload control is intentionally disabled until malware scanning, image moderation/OCR and PDF/document text extraction services are configured and tested. Do not make the bucket public or add a direct-download policy for quarantine objects.

## Local tests

- Deno unit tests: `deno test --allow-env supabase/functions/nerdlyy-connect/tests/moderation.test.ts`
- Database RLS/privilege tests: `supabase test db` after the Connect migration is applied to a local Supabase test database.
- Adversarial language fixtures are in `tests/moderation-cases.json`. They are a review matrix, not proof that a live model has passed every case.

## Controlled activation checklist

1. Review the migration and apply it to a local Supabase instance.
2. Run the pgTAP security tests and the Deno normalization tests.
3. Configure the Edge Function secrets in a non-production environment.
4. Deploy the function with JWT verification enabled.
5. Test authenticated and unauthenticated requests, direct REST writes, direct Realtime broadcasts, membership bypass, message edits, duplicate nonces, provider timeout and uncertain-language responses.
6. Run the adversarial suite in English, Urdu, Roman Urdu, Hindi and Arabic with human-reviewed expected outcomes.
7. Configure a real malware scanner and image/PDF content moderation before enabling uploads.
8. Only then consider production migration/function deployment and enabling the Connect route for learners.
