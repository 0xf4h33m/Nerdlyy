/**
 * Redirect helpers shared by the browser auth panel and the server callback.
 *
 * `next` values are always reduced to a same-origin path before they are used,
 * so a crafted link cannot turn the auth flow into an open redirect.
 */

export const AUTH_NEXT_COOKIE = 'nerdlyy-auth-next';
export const AUTH_NEXT_COOKIE_MAX_AGE = 600;

const INTERNAL_BASE = 'https://nerdlyy.internal';

export function safeNextPath(
  raw: string | null | undefined,
  origin?: string,
  fallback = '/classroom',
): string {
  if (!raw) return fallback;

  const base = origin ?? INTERNAL_BASE;

  try {
    const candidate = new URL(raw, base);

    if (candidate.protocol !== 'http:' && candidate.protocol !== 'https:') return fallback;
    if (candidate.origin !== base) return fallback;
    // Never bounce an auth callback back into the auth flow.
    if (candidate.pathname.startsWith('/auth/')) return fallback;

    return `${candidate.pathname}${candidate.search}${candidate.hash}` || fallback;
  } catch {
    return fallback;
  }
}

/** Stores the post-login destination without putting a query string in redirectTo. */
export function rememberAuthNext(path: string): void {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${AUTH_NEXT_COOKIE}=${encodeURIComponent(path)}; Path=/; Max-Age=${AUTH_NEXT_COOKIE_MAX_AGE}; SameSite=Lax${secure}`;
}

export function forgetAuthNext(): void {
  if (typeof document === 'undefined') return;
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${AUTH_NEXT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secure}`;
}

/** Reads a cookie value that may have been percent-encoded by the browser helper. */
export function decodeCookieValue(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
