import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ProfileUnavailable, ProfileView } from '../../src/features/profile/components/ProfileView';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Your profile' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!getSupabasePublicEnv()) return <ProfileUnavailable />;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/signin?next=/profile');

  const [profileQuery, sessionsQuery, turnsQuery, recentQuery] = await Promise.all([
    supabase
      .from('nerdlyy_profiles')
      .select('display_name,grade_level,preferred_language,avatar_url,bio,interests,accent_color,profile_style,avatar_shape')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('nerdlyy_sessions')
      .select('session_id', { count: 'exact', head: true })
      .eq('application_id', 'nerdlyy-web')
      .eq('tenant_id', 'default')
      .eq('user_id', user.id),
    supabase
      .from('nerdlyy_turns')
      .select('turn_id', { count: 'exact', head: true })
      .eq('application_id', 'nerdlyy-web')
      .eq('tenant_id', 'default')
      .eq('user_id', user.id),
    supabase
      .from('nerdlyy_turns')
      .select('created_at')
      .eq('application_id', 'nerdlyy-web')
      .eq('tenant_id', 'default')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1),
  ]);

  if (profileQuery.error || sessionsQuery.error || turnsQuery.error || recentQuery.error) {
    throw new Error('Your profile could not be loaded.');
  }

  const data = profileQuery.data;
  const initialProfile = {
    displayName:
      data?.display_name ??
      (typeof user.user_metadata?.full_name === 'string'
        ? user.user_metadata.full_name.slice(0, 80)
        : ''),
    gradeLevel: data?.grade_level ?? '',
    preferredLanguage: data?.preferred_language ?? '',
    avatarUrl: data ? data.avatar_url : (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : (typeof user.user_metadata?.picture === 'string' ? user.user_metadata.picture : null)),
    bio: data?.bio ?? '',
    interests: data?.interests ?? [],
    accentColor: data?.accent_color ?? 'blue',
    profileStyle: data?.profile_style ?? 'aurora',
    avatarShape: data?.avatar_shape ?? 'rounded',
  };

  const createdAt = user.created_at ? new Date(user.created_at) : null;
  const memberSince =
    createdAt && !Number.isNaN(createdAt.valueOf())
      ? new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(createdAt)
      : '';

  const lastLessonDate = recentQuery.data?.[0]?.created_at;
  const lastLesson =
    lastLessonDate && !Number.isNaN(new Date(lastLessonDate).valueOf())
      ? new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(
          new Date(lastLessonDate),
        )
      : null;

  return (
    <ProfileView
      email={user.email ?? ''}
      memberSince={memberSince}
      profile={initialProfile}
      stats={{
        turns: turnsQuery.count ?? 0,
        sessions: sessionsQuery.count ?? 0,
        lastLesson,
      }}
    />
  );
}
