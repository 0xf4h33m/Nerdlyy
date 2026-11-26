import { getSupabasePublicEnv } from '../../../src/lib/supabase/env';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getSupabasePublicEnv();
  const payload = {
    SUPABASE_URL: config?.url ?? '',
    SUPABASE_PUBLISHABLE_KEY: config?.key ?? '',
  };
  const script = 'window.NERDLYY_ENV = Object.freeze(' + JSON.stringify(payload) + ');';

  return new Response(script, {
    status: 200,
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Cross-Origin-Resource-Policy': 'same-origin',
    },
  });
}
