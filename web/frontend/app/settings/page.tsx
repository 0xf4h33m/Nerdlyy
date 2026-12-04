import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SettingsPage } from '../../src/features/settings/components/SettingsPage';
import { getSupabasePublicEnv } from '../../src/lib/supabase/env';
import { createSupabaseServerClient } from '../../src/lib/supabase/server';

export const metadata: Metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function Page() {
  if (!getSupabasePublicEnv()) {
    return (
      <section style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', padding: '2rem' }}>
        <div style={{ maxWidth: '32rem', textAlign: 'center' }}>
          <h1>Settings are unavailable</h1>
          <p style={{ marginTop: '.75rem' }}>Account settings need nerdlyy.tech account services to be configured.</p>
        </div>
      </section>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) redirect('/signin?next=/settings');

  const { data: profile, error: profileError } = await supabase
    .from('nerdlyy_profiles')
    .select('display_name,grade_level,preferred_language,avatar_url')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profileError) throw new Error('Your settings could not be loaded.');

  const createdAt = user.created_at ? new Date(user.created_at) : null;
  const memberSince = createdAt && !Number.isNaN(createdAt.valueOf())
    ? new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' }).format(createdAt)
    : '';

  const metadataName = typeof user.user_metadata?.display_name === 'string'
    ? user.user_metadata.display_name
    : typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name
      : '';

  return (
    <SettingsPage
      email={user.email ?? ''}
      memberSince={memberSince}
      displayName={profile?.display_name ?? metadataName}
      avatarUrl={profile?.avatar_url || (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : typeof user.user_metadata?.picture === 'string' ? user.user_metadata.picture : null)}
      gradeLevel={profile?.grade_level ?? ''}
      preferredLanguage={profile?.preferred_language ?? ''}
    />
  );
}
