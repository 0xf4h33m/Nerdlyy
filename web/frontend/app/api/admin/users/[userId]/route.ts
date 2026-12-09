import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../../src/server/request-supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function GET__impl(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const auth = await getRequestSupabase(request, undefined, true);
  if (!auth) return reply({ error: 'Sign in to continue.' }, 401);
  const { data: allowed, error: accessError } = await auth.supabase.rpc('is_nerdlyy_admin');
  if (accessError || allowed !== true) return reply({ error: 'Administrator access is required.' }, 404);

  const { userId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return reply({ error: 'A valid user ID is required.' }, 400);
  }
  const { data, error } = await auth.supabase.rpc('get_nerdlyy_admin_user_dossier', { p_user_id: userId });
  if (error) {
    const status = error.code === 'P0002' ? 404 : error.code === '42501' ? 404 : 503;
    console.error('admin.user_dossier_failed', error);
    return reply({ error: status === 404 ? 'User not found.' : 'User details could not be loaded. Apply the admin user dossier migration.' }, status);
  }
  return reply({ user: data });
}
export async function GET(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  try {
    return await GET__impl(request, context);
  } catch (error) {
    console.error('admin.user_detail_failed', error);
    return reply({ error: 'The user account could not be loaded.' }, 503);
  }
}
