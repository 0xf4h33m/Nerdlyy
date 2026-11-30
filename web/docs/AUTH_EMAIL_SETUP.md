# Nerdlyy authentication email setup

The app now includes branded Supabase Auth templates for **email confirmation** and **password recovery**:

- `web/supabase/templates/confirmation.html`
- `web/supabase/templates/recovery.html`
- `web/supabase/config.toml` points Supabase Auth at those templates.

Both templates use Nerdlyy's name, brand colors, clear security copy, and the app's own callback routes. The callback consumes Supabase's `token_hash` directly, so an email link can be opened in a different browser without depending on the original browser's PKCE verifier.

## Important: the sender address

An email template controls the subject and message body. It cannot replace Supabase's default sender address by itself. To stop emails appearing as sent by Supabase, configure a verified custom SMTP sender for the Supabase project:

1. In Supabase, open **Authentication → SMTP Settings** and enable custom SMTP.
2. Use an email provider and a sender domain/address that you own and have verified with that provider.
3. Set the sender name to **Nerdlyy** and the sender address to the verified address (for example, `no-reply@your-verified-domain`).
4. Enter the provider's SMTP host, port, username, and password in Supabase's dashboard. Keep credentials out of Git and frontend environment variables.
5. In **Authentication → Email Templates**, select the confirmation and password-recovery templates from this repository, or link the project and push the validated `web/supabase/config.toml` using the Supabase CLI.
6. Send test confirmation and recovery emails and verify the sender, branding, callback URL, and mobile layout before relying on them in production.

`nerdlyy.vercel.app` is a hosting subdomain, not a sender domain that Nerdlyy controls. A verified email-sending domain is required for a proper `@...` sender address. No SMTP credentials or production settings are changed by this repository update.
