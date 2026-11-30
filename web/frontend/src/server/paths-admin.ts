import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv } from '../lib/supabase/env';

export function createPathsAdminClient() {
  const config = getSupabasePublicEnv();
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !secret) throw new Error('Nerdlyy Paths server database credentials are not configured.');
  return createClient(config.url, secret, { auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false } });
}
