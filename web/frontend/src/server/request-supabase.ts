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
 * Resolve the request's authenticated Supabase identity.
 * API callers may use a bearer token or opt into the normal SSR cookie session.
 * Bearer tokens are verified with Supabase before the user identity is returned.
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
    const bannedUntil = (user as User & { banned_until?: string | null }).banned_until;
    if (bannedUntil && Date.parse(bannedUntil) > Date.now()) return null;
    return { supabase, user };
  }

  // Routes that explicitly disable cookie fallback must not silently inherit
  // an SSR session from a different browser account.
  if (!allowCookieFallback) return null;

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return null;
  const bannedUntil = (user as User & { banned_until?: string | null }).banned_until;
  if (bannedUntil && Date.parse(bannedUntil) > Date.now()) return null;
  return { supabase, user };
}
