import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const requestedNext = request.nextUrl.searchParams.get('next') || '/classroom';
  let nextUrl: URL;
  try { nextUrl = new URL(requestedNext, request.url); } catch { nextUrl = new URL('/classroom', request.url); }
  if (nextUrl.origin !== request.nextUrl.origin) nextUrl = new URL('/classroom', request.url);
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(nextUrl);
  }
  return NextResponse.redirect(new URL('/signin?message=confirmation-failed', request.url));
}
