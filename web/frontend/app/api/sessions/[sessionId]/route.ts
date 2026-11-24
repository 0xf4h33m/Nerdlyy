import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  try {
    const { sessionId } = await params;
    const auth = await createSupabaseServerClient();
    const { data: { user }, error } = await auth.auth.getUser();
    if (error || !user) return NextResponse.json({ error: 'Sign in to load this lesson.' }, { status: 401 });
    const db = auth;
    const { data: session, error: sessionError } = await db.from('nerdlyy_sessions').select('*')
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default')
      .eq('user_id', user.id).eq('session_id', sessionId).maybeSingle();
    if (sessionError) throw sessionError;
    if (!session) return NextResponse.json({ error: 'This lesson was not found.' }, { status: 404 });
    const { data: messages, error: messagesError } = await db.from('nerdlyy_messages').select('message_id,role,content,created_at')
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id)
      .eq('session_id', sessionId).order('created_at', { ascending: true }).limit(100);
    if (messagesError) throw messagesError;
    const { data: turns, error: turnsError } = await db.from('nerdlyy_turns').select('turn_id,response,created_at')
      .eq('application_id', 'nerdlyy-web').eq('tenant_id', 'default').eq('user_id', user.id)
      .eq('session_id', sessionId).order('created_at', { ascending: true }).limit(50);
    if (turnsError) throw turnsError;
    return NextResponse.json({ session, messages: messages ?? [], turns: turns ?? [] }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    console.error('sessions.read_failed', error);
    return NextResponse.json({ error: 'This lesson could not be loaded.' }, { status: 503 });
  }
}
