/** Friendly copy for the message codes the auth callback puts on /signin. */
const authMessages = {
  'oauth-callback-failed': 'We could not finish signing you in. Please try again.',
  'oauth-denied': 'You cancelled sign-in with your provider. You can try again whenever you are ready.',
  'oauth-provider-unavailable': 'This sign-in provider is not available right now. Use another sign-in method instead.',
  'email-link-expired': 'That email link has expired. Request a new one and try again.',
  'email-link-invalid': 'That email link is not valid. Request a new one and try again.',
  'auth-link-invalid':
    'That sign-in link is invalid or was opened in a different browser. Start the sign-in again.',
  'confirmation-failed': 'We could not confirm that email link. Request a new one and try again.',
  'session-missing': 'Your session expired before we could open your classroom. Please sign in again.',
  'supabase-not-configured': 'Sign-in is temporarily unavailable because account services are not configured.',
} as const;

export type AuthMessageCode = keyof typeof authMessages;

export function authMessageFor(code: string | null | undefined): string {
  if (!code) return '';
  return authMessages[code as AuthMessageCode] ?? '';
}
