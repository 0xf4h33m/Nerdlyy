import 'server-only';

import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import type { NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../lib/supabase/server';
import { getSupabasePublicEnv } from '../lib/supabase/env';

export interface RequestSupabaseAuth {
  supabase: SupabaseClient;
  user: User;
}

/**
 * Verify a Supabase access token from a static browser page or an SSR cookie.
 * Legacy pages use their own localStorage session, so their bearer token must
 * be verified instead of assuming it exists in the Next.js cookie jar.
 */
export async function getRequestSupabase(
  request: NextRequest,
  fallbackAccessToken?: string,
  allowCookieFallback = true,
): Promise<RequestSupabaseAuth | null> {
  const authorization = request.headers.get('authorization');
  let bearer: string | undefined;

  if (authorization !== null) {
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    if (!match) return null;
    bearer = match[1].trim();
    if (!bearer) return null;
  }

  const accessToken = bearer || fallbackAccessToken?.trim();
  if (accessToken) {
    if (accessToken.length > 8_192 || accessToken.split('.').length !== 3) return null;
    const config = getSupabasePublicEnv();
    if (!config) return null;

    const supabase = createClient(config.url, config.key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    });

    const { data: { user }, error } = await supabase.auth.getUser(accessToken);
    if (error || !user) return null;
    return { supabase, user };
  }

  // Static legacy clients sign out independently of Next's SSR cookie. These
  // APIs must not silently fall back to a stale cookie belonging to a former
  // account. Cookie auth remains available only to routes that opt in.
  if (!allowCookieFallback) return null;

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  return { supabase, user };
}
