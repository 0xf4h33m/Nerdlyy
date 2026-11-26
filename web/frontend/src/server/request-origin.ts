import type { NextRequest } from 'next/server';

/**
 * Fail-closed CSRF check for browser mutation endpoints.
 * Compare Origin/Referer to the direct request Host plus effective scheme.
 * Do not use x-forwarded-host: it is not an origin allow-list unless a trusted
 * proxy guarantees it is overwritten. Fetch Metadata independently rejects
 * cross-site requests.
 */
export function isSameOriginRequest(request: NextRequest): boolean {
  const fetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (fetchSite === 'cross-site') return false;

  const originHeader = request.headers.get('origin');
  const refererHeader = request.headers.get('referer');
  const candidate = originHeader || refererHeader;

  if (!candidate) return fetchSite === 'same-origin';

  let suppliedOrigin: string;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    suppliedOrigin = parsed.origin;
  } catch {
    return false;
  }

  const hostHeader = request.headers.get('host')?.split(',')[0]?.trim();
  if (!hostHeader) return false;

  const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim().toLowerCase();
  const requestProtocol = request.nextUrl.protocol.replace(/:$/, '').toLowerCase();
  const protocol = forwardedProtocol === 'https' || forwardedProtocol === 'http'
    ? forwardedProtocol
    : requestProtocol;

  if (protocol !== 'https' && protocol !== 'http') return false;

  try {
    const expectedOrigin = new URL(protocol + '://' + hostHeader).origin;
    return suppliedOrigin === expectedOrigin;
  } catch {
    return false;
  }
}
