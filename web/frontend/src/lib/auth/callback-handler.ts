import { NextResponse, type NextRequest } from 'next/server';
import { getSupabasePublicEnv } from '../supabase/env';
import { createSupabaseServerClient } from '../supabase/server';
import { AUTH_NEXT_COOKIE, decodeCookieValue, safeNextPath } from './redirect';
import { GOOGLE_TERMS_COOKIE, TERMS_VERSION } from '../legal';

const EMAIL_OTP_TYPES = ['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email'] as const;
type EmailOtpType = (typeof EMAIL_OTP_TYPES)[number];

function isEmailOtpType(value: string | null): value is EmailOtpType {
  return value !== null && (EMAIL_OTP_TYPES as readonly string[]).includes(value);
}

function firstHeaderValue(value: string | null): string | undefined {
  const first = value?.split(',')[0]?.trim();
  return first || undefined;
}

/**
 * Redirect only to an origin controlled by deployment configuration.
 * Forwarded host/proto headers are not an allow-list: a caller may be able
 * to influence them before the trusted proxy has normalized the request.
 */
function requestOrigin(request: NextRequest): string {
  const configuredSite = process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'https://nerdlyy.tech';
  const allowed = new Map<string, string>();

  const addAllowedOrigin = (raw: string | undefined, defaultProtocol = 'https') => {
    if (!raw) return;
    try {
      const value = /^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `${defaultProtocol}://${raw}`;
      const parsed = new URL(value);
      if ((parsed.protocol === 'https:' || parsed.protocol === 'http:')
        && parsed.username === '' && parsed.password === ''
        && parsed.pathname === '/' && !parsed.search && !parsed.hash) {
        allowed.set(parsed.host.toLowerCase(), parsed.origin);
      }
    } catch {
      // Invalid deployment configuration is ignored; the canonical fallback remains.
    }
  };

  addAllowedOrigin(configuredSite);
  addAllowedOrigin(process.env.VERCEL_URL);
  addAllowedOrigin(process.env.VERCEL_BRANCH_URL);

  const canonical = (() => {
    try { return new URL(configuredSite).origin; }
    catch { return 'https://nerdlyy.tech'; }
  })();

  const requestHost = firstHeaderValue(request.headers.get('host'))?.toLowerCase();
  if (requestHost) {
    const trustedOrigin = allowed.get(requestHost);
    if (trustedOrigin) return trustedOrigin;

    // Local development is the only dynamic-host exception. It cannot be used
    // to redirect a deployed callback to an arbitrary external domain.
    if (requestHost === 'localhost' || requestHost.startsWith('localhost:')
      || requestHost === '127.0.0.1' || requestHost.startsWith('127.0.0.1:')
      || requestHost === '[::1]' || requestHost.startsWith('[::1]:')) {
      return request.nextUrl.protocol === 'http:' ? `http://${requestHost}` : `https://${requestHost}`;
    }
  }

  return canonical;
}

function noStoreRedirect(target: string, origin: string): NextResponse {
  const response = NextResponse.redirect(new URL(target, origin));
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
  return response;
}

function clearTermsCookie(response: NextResponse, origin: string): NextResponse {
  response.cookies.set({
    name: GOOGLE_TERMS_COOKIE,
    value: '',
    path: '/',
    maxAge: 0,
    sameSite: 'lax',
    secure: origin.startsWith('https://'),
    httpOnly: true,
  });
  return response;
}

function clearNextCookie(response: NextResponse, origin: string): NextResponse {
  response.cookies.set({
    name: AUTH_NEXT_COOKIE,
    value: '',
    path: '/',
    maxAge: 0,
    sameSite: 'lax',
    secure: origin.startsWith('https://'),
  });
  return clearTermsCookie(response, origin);
}

function failure(origin: string, message: string, next: string): NextResponse {
  const url = new URL('/signin', origin);
  url.searchParams.set('message', message);
  if (next !== '/' && next !== '/reset-password') url.searchParams.set('next', next);
  return clearNextCookie(noStoreRedirect(url.toString(), origin), origin);
}

function success(origin: string, next: string, mode?: 'hash'): NextResponse {
  if (next === '/reset-password' && !mode) {
    return clearNextCookie(noStoreRedirect('/reset-password', origin), origin);
  }
  const url = new URL('/auth/complete', origin);
  url.searchParams.set('next', next);
  if (mode) url.searchParams.set('mode', mode);
  return clearNextCookie(noStoreRedirect(url.toString(), origin), origin);
}

function classifyVerificationError(error: { code?: string; message?: string }, emailFlow: boolean): string {
  const text = `${error.code ?? ''} ${error.message ?? ''}`.toLowerCase();
  if (text.includes('expired') || text.includes('otp_expired')) return 'email-link-expired';
  if (text.includes('provider') && text.includes('not enabled')) return 'oauth-provider-unavailable';
  if (
    text.includes('pkce') ||
    text.includes('flow_state') ||
    text.includes('code verifier') ||
    text.includes('invalid_grant')
  ) {
    return 'auth-link-invalid';
  }
  return emailFlow ? 'email-link-invalid' : 'oauth-callback-failed';
}

export async function handleAuthCallback(
  request: NextRequest,
  defaultNext = '/',
): Promise<NextResponse> {
  const origin = requestOrigin(request);
  const params = request.nextUrl.searchParams;
  const type = params.get('type');
  const recoveryRoute = defaultNext === '/reset-password';

  const cookieNext = recoveryRoute
    ? null
    : decodeCookieValue(request.cookies.get(AUTH_NEXT_COOKIE)?.value);
  const next = safeNextPath(params.get('next') ?? cookieNext, origin, defaultNext);

  const providerError = params.get('error');
  const errorCode = params.get('error_code');
  const description = params.get('error_description') ?? '';

  if (providerError || errorCode) {
    const text = `${providerError ?? ''} ${errorCode ?? ''} ${description}`.toLowerCase();
    if (text.includes('otp_expired') || text.includes('expired')) {
      return failure(origin, 'email-link-expired', next);
    }
    if (providerError === 'access_denied' || errorCode === 'access_denied') {
      return failure(origin, 'oauth-denied', next);
    }
    if (text.includes('provider') && text.includes('not enabled')) {
      return failure(origin, 'oauth-provider-unavailable', next);
    }
    return failure(origin, 'oauth-callback-failed', next);
  }

  const code = params.get('code');
  const tokenHash = params.get('token_hash');
  const emailFlow = Boolean(tokenHash && isEmailOtpType(type));

  // If Supabase returned an implicit `#access_token` or `#error` fragment,
  // the browser holds the hash; hand off to `/auth/complete?mode=hash`.
  if (!code && !emailFlow && !tokenHash && !type) {
    if (!getSupabasePublicEnv()) {
      return failure(origin, 'supabase-not-configured', next);
    }
    return success(origin, next, 'hash');
  }

  if (!code && !emailFlow) {
    return failure(origin, 'email-link-invalid', next);
  }

  if (!getSupabasePublicEnv()) {
    return failure(origin, 'supabase-not-configured', next);
  }

  let message = emailFlow ? 'email-link-invalid' : 'oauth-callback-failed';

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const acceptedTermsVersion = request.cookies.get(GOOGLE_TERMS_COOKIE)?.value;
        if (acceptedTermsVersion === TERMS_VERSION) {
          const { error: termsError } = await supabase.auth.updateUser({
            data: {
              terms_accepted: true,
              terms_version: TERMS_VERSION,
              terms_accepted_at: new Date().toISOString(),
            },
          });
          if (termsError) {
            // The user already holds a valid session; bouncing them to the
            // sign-in form while signed in is a dead end. Log the bookkeeping
            // failure and continue — the app re-confirms terms in-app if needed.
            console.error('auth.terms.acceptance_record_failed', termsError);
          }
        }
        return success(origin, next);
      }
      message = classifyVerificationError(error, false);
    } else if (tokenHash && isEmailOtpType(type)) {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      if (!error) return success(origin, next);
      message = classifyVerificationError(error, true);
    }
  } catch {
    // A missing configuration or network failure should never surface as a 500.
  }

  return failure(origin, message, next);
}
