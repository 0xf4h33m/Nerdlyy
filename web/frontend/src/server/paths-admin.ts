import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv } from '../lib/supabase/env';

export function createPathsAdminClient() {
  const config = getSupabasePublicEnv();
  // Supabase projects may expose either the legacy service-role JWT or the
  // newer server-only secret key. Both are privileged server credentials;
  // never accept either value from a browser request.
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
    || process.env.SUPABASE_SECRET_KEY?.trim();
  if (!config || !secret) throw new Error('Nerdlyy Paths server database credentials are not configured.');
  return createClient(config.url, secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}
