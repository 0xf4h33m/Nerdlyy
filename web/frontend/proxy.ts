import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabasePublicEnv } from './src/lib/supabase/env';

export async function proxy(request: NextRequest) {
  // If Supabase fell back to the Site URL (`/`) after OAuth instead of
  // `/auth/callback`, forward the code or provider error straight to the callback.
  if (
    request.method === 'GET' &&
    request.nextUrl.pathname === '/' &&
    (request.nextUrl.searchParams.has('code') ||
      (request.nextUrl.searchParams.has('error') &&
        request.nextUrl.searchParams.has('error_description')))
  ) {
    const callbackUrl = new URL('/auth/callback', request.nextUrl.origin);
    callbackUrl.search = request.nextUrl.search;
    return NextResponse.redirect(callbackUrl);
  }

  const config = getSupabasePublicEnv();
  if (!config) return NextResponse.next({ request });

  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values) {
        for (const { name, value } of values) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of values) response.cookies.set(name, value, options);
      },
    },
  });
  try {
    await supabase.auth.getClaims();
  } catch {
    // A Supabase outage must not take down public pages. Session refresh will
    // retry on the next request; the marketing site keeps serving.
  }
  return response;
}

export const config = {
  // Public binary/media assets do not need Supabase cookie refresh or JWT checks.
  // This avoids a server-side auth request for every classroom GLB, HDR, decoder,
  // font, image, and audio file requested by the browser.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:avif|css|gif|glb|hdr|ico|jpe?g|js|map|mp3|ogg|otf|png|svg|ttf|wav|wasm|webm|webp|woff2?)$).*)',
  ],
};
