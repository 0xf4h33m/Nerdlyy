import 'server-only';
import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getSupabasePublicEnv } from './env';

export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const config = getSupabasePublicEnv();
  if (!config) throw new Error('Supabase public project URL and anon key are not configured.');
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (values) => {
        try {
          for (const { name, value, options } of values) cookieStore.set(name, value, options);
        } catch {
          // Server components cannot write cookies; proxy.ts refreshes the session.
        }
      },
    },
  });
}

