import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function response(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

async function currentUser() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) return { supabase, user: null };
  return { supabase, user };
}

export async function GET() {
  try {
    const { supabase, user } = await currentUser();
    if (!user) return response({ error: 'Sign in to view your profile.' }, 401);
    const { data, error } = await supabase.from('nerdlyy_profiles')
      .select('display_name,grade_level,preferred_language,avatar_url,bio,interests,accent_color,profile_style,avatar_shape,updated_at')
      .eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return response({ profile: data ?? {
      display_name: typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name.slice(0, 80) : '',
      grade_level: '',
      preferred_language: '',
      avatar_url: typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : (typeof user.user_metadata?.picture === 'string' ? user.user_metadata.picture : null),
      bio: '', interests: [], accent_color: 'blue', profile_style: 'aurora', avatar_shape: 'rounded',
      updated_at: null,
    } });
  } catch (error) {
    console.error('profile.read_failed', error);
    return response({ error: 'Your profile could not be loaded.' }, 503);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return response({ error: 'Cross-origin requests are not allowed.' }, 403);
    }
    const { supabase, user } = await currentUser();
    if (!user) return response({ error: 'Sign in to update your profile.' }, 401);
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, 'utf8') > 8_192) return response({ error: 'The profile update is too large.' }, 413);
    let body: unknown;
    try { body = JSON.parse(rawBody) as unknown; }
    catch { return response({ error: 'The profile update is not valid JSON.' }, 400); }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return response({ error: 'Enter valid profile details.' }, 400);
    }
    const value = body as Record<string, unknown>;
    const displayName = typeof value.displayName === 'string' ? value.displayName.trim() : null;
    const gradeLevel = typeof value.gradeLevel === 'string' ? value.gradeLevel.trim() : null;
    const preferredLanguage = typeof value.preferredLanguage === 'string' ? value.preferredLanguage.trim() : null;
    const bio = typeof value.bio === 'string' ? value.bio.trim() : null;
    const interests = Array.isArray(value.interests) && value.interests.every((item) => typeof item === 'string') ? value.interests.map((item: string) => item.trim()).filter(Boolean) : null;
    const accentColor = value.accentColor;
    const profileStyle = value.profileStyle;
    const avatarShape = value.avatarShape;
    if (displayName === null || gradeLevel === null || preferredLanguage === null
      || displayName.length > 80 || gradeLevel.length > 60 || preferredLanguage.length > 35
      || bio === null || bio.length > 180 || interests === null || interests.length > 8 || interests.some((item: string) => item.length > 32)
      || !['blue', 'orange', 'violet', 'mint', 'rose'].includes(String(accentColor))
      || !['aurora', 'midnight', 'minimal'].includes(String(profileStyle))
      || !['rounded', 'circle', 'square'].includes(String(avatarShape))
      || (preferredLanguage !== '' && !/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/iu.test(preferredLanguage))) {
      return response({ error: 'Check the name, learning level, and language code, then try again.' }, 400);
    }
    const { data, error } = await supabase.from('nerdlyy_profiles').upsert({
      user_id: user.id,
      display_name: displayName,
      grade_level: gradeLevel,
      preferred_language: preferredLanguage,
      bio, interests, accent_color: accentColor, profile_style: profileStyle, avatar_shape: avatarShape,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' })
      .select('display_name,grade_level,preferred_language,avatar_url,bio,interests,accent_color,profile_style,avatar_shape,updated_at').single();
    if (error) throw error;
    return response({ profile: data });
  } catch (error) {
    console.error('profile.update_failed', error);
    return response({ error: 'Your profile could not be saved.' }, 503);
  }
}
