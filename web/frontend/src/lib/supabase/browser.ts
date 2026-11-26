'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabasePublicEnv } from './env';

let browserClient: SupabaseClient | undefined;

export function createSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;
  const config = getSupabasePublicEnv();
  if (!config) {
    throw new Error(
      'Supabase is not configured. Add the public project URL and anon key to the deployment environment.',
    );
  }
  browserClient = createBrowserClient(config.url, config.key);
  return browserClient;
}
