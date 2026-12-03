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

const DEFAULT_ALLOWED_HOSTNAMES = ['www.nerdlyy.tech', 'nerdlyy.tech', 'nerdlyy.vercel.app', 'localhost', '127.0.0.1'];

export function getTurnstileConfiguration(): { enabled: boolean; misconfigured: boolean } {
  const hasSiteKey = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim());
  const hasSecret = Boolean(process.env.TURNSTILE_SECRET_KEY?.trim());
  return {
    enabled: hasSiteKey && hasSecret,
    misconfigured: hasSiteKey !== hasSecret,
  };
}

function allowedHostnames(): Set<string> {
  const configured = process.env.TURNSTILE_ALLOWED_HOSTNAMES
    ?.split(',')
    .map((hostname) => hostname.trim().toLowerCase())
    .filter(Boolean) ?? [];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelHosts = [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter((value): value is string => Boolean(value?.trim()))
    .map((value) => value.trim().toLowerCase().replace(/^https?:\/\//, '').split('/')[0]);
  let siteHostname = '';
  if (siteUrl) {
    try {
      siteHostname = new URL(siteUrl).hostname.toLowerCase();
    } catch {
      // An invalid optional site URL must not weaken hostname validation.
    }
  }
  return new Set([
    ...DEFAULT_ALLOWED_HOSTNAMES,
    ...configured,
    ...vercelHosts,
    ...(siteHostname ? [siteHostname] : []),
  ]);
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
