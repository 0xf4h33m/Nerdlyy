import { NextResponse, type NextRequest } from 'next/server';
import { getSupabasePublicEnv } from '../supabase/env';
import { createSupabaseServerClient } from '../supabase/server';
import { AUTH_NEXT_COOKIE, decodeCookieValue, safeNextPath } from './redirect';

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
 * Rebuilds the public origin from the request the browser actually made.
 * The Host header matches the cookie scope, and x-forwarded-* covers TLS
 * termination and reverse proxies.
 */
function requestOrigin(request: NextRequest): string {
  const forwardedProto = firstHeaderValue(request.headers.get('x-forwarded-proto'));
  const protocol =
    forwardedProto === 'http' || forwardedProto === 'https'
      ? forwardedProto
      : request.nextUrl.protocol.replace(':', '');

  const candidates = [
    firstHeaderValue(request.headers.get('x-forwarded-host')),
    request.headers.get('host'),
    request.nextUrl.host,
  ];

  for (const host of candidates) {
    if (host && /^(\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::\d+)?$/i.test(host)) {
      return `${protocol}://${host}`;
    }
  }

  return request.nextUrl.origin;
}

function noStoreRedirect(target: string, origin: string): NextResponse {
  const response = NextResponse.redirect(new URL(target, origin));
  response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  response.headers.set('Pragma', 'no-cache');
  response.headers.set('Expires', '0');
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
  return response;
}

function failure(origin: string, message: string, next: string): NextResponse {
  const url = new URL('/signin', origin);
  url.searchParams.set('message', message);
  if (next !== '/classroom' && next !== '/reset-password') url.searchParams.set('next', next);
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
  defaultNext = '/classroom',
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
      if (!error) return success(origin, next);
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
