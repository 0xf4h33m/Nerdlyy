import { NextResponse, type NextRequest } from 'next/server';
import { getRequestSupabase } from '../../../../src/server/request-supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GET__impl(request: NextRequest) {
  const auth = await getRequestSupabase(request, undefined, true);
  if (!auth) {
    return NextResponse.json({ isAdmin: false }, {
      status: 401,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }

  const { data, error } = await auth.supabase.rpc('is_nerdlyy_admin');
  if (error) {
    console.error('admin.access_check_failed', error);
    return NextResponse.json({ isAdmin: false }, {
      status: 503,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }

  return NextResponse.json({ isAdmin: data === true }, {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}
export async function GET(request: NextRequest) {
  try {
    return await GET__impl(request);
  } catch (error) {
    console.error('admin.access_check_failed', error);
    return NextResponse.json({ error: 'Admin access could not be verified.' }, { status: 503, headers: { 'Cache-Control': 'private, no-store' } });
  }
}
