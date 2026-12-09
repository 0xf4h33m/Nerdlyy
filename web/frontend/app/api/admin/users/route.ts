import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
const allowed = {
  status: ['all', 'active', 'suspended'],
  role: ['all', 'admin', 'learner'],
  verification: ['all', 'verified', 'unverified'],
  provider: ['all', 'google', 'email', 'github', 'apple'],
  sort: ['newest', 'oldest', 'recent', 'ai'],
} as const;
function choice<T extends readonly string[]>(value: string | null, values: T): T[number] {
  return values.includes(value as T[number]) ? value as T[number] : values[0];
}
async function GET__impl(request: NextRequest) {
  const auth = await getRequestSupabase(request, undefined, true);
  if (!auth) return reply({ error: 'Sign in to continue.' }, 401);
  const { data: isAdmin, error: accessError } = await auth.supabase.rpc('is_nerdlyy_admin');
  if (accessError || isAdmin !== true) return reply({ error: 'Administrator access is required.' }, 404);
  const params = request.nextUrl.searchParams;
  const limit = Math.min(100, Math.max(1, Number(params.get('limit')) || 25));
  const offset = Math.min(100000, Math.max(0, Number(params.get('offset')) || 0));
  const { data, error } = await auth.supabase.rpc('get_nerdlyy_admin_user_directory', {
    p_query: (params.get('q') ?? '').trim().slice(0, 100),
    p_status: choice(params.get('status'), allowed.status),
    p_role: choice(params.get('role'), allowed.role),
    p_verification: choice(params.get('verification'), allowed.verification),
    p_provider: choice(params.get('provider'), allowed.provider),
    p_sort: choice(params.get('sort'), allowed.sort),
    p_limit: limit,
    p_offset: offset,
  });
  if (error) {
    console.error('admin.user_directory_failed', error);
    return reply({ error: 'User directory could not load. Apply the user directory migration.' }, error.code === '42501' ? 404 : 503);
  }
  return reply({ ok: true, directory: data });
}
export async function GET(request: NextRequest) {
  try {
    return await GET__impl(request);
  } catch (error) {
    console.error('admin.users_directory_failed', error);
    return reply({ error: 'The user directory could not be loaded.' }, 503);
  }
}
