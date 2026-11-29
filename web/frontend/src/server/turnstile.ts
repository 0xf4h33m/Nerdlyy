import 'server-only';
import { randomUUID } from 'node:crypto';

type SiteverifyResponse = {
  success?: boolean;
  hostname?: string;
  action?: string;
  'error-codes'?: string[];
};

export type TurnstileVerification =
  | { ok: true }
  | { ok: false; reason: 'missing-secret' | 'rejected' | 'unavailable' };

const DEFAULT_ALLOWED_HOSTNAMES = ['nerdlyy.vercel.app', 'localhost', '127.0.0.1'];

function allowedHostnames(): Set<string> {
  const configured = process.env.TURNSTILE_ALLOWED_HOSTNAMES
    ?.split(',')
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean);
  return new Set(configured?.length ? configured : DEFAULT_ALLOWED_HOSTNAMES);
}

export async function verifyTurnstileToken(
  token: string,
  expectedAction: 'auth-signin' | 'auth-signup',
): Promise<TurnstileVerification> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return { ok: false, reason: 'missing-secret' };

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(5_000),
      body: JSON.stringify({
        secret,
        response: token,
        idempotency_key: randomUUID(),
      }),
    });

    if (!response.ok) return { ok: false, reason: 'unavailable' };
    const result = await response.json() as SiteverifyResponse;
    const hostname = typeof result.hostname === 'string' ? result.hostname.toLowerCase() : '';

    if (
      result.success !== true
      || result.action !== expectedAction
      || !allowedHostnames().has(hostname)
    ) {
      return { ok: false, reason: 'rejected' };
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
