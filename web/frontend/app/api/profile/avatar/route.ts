import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BUCKET = 'nerdlyy-avatars';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

function isWebp(bytes: Buffer): boolean {
  return bytes.length >= 16
    && bytes.toString('ascii', 0, 4) === 'RIFF'
    && bytes.toString('ascii', 8, 12) === 'WEBP';
}

async function authenticatedClient() {
  const supabase = await createSupabaseServerClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : user };
}

export async function POST(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);

    const { supabase, user } = await authenticatedClient();
    if (!user) return reply({ error: 'Sign in to upload a profile picture.' }, 401);

    const form = await request.formData();
    const file = form.get('avatar');
    if (!(file instanceof File)) return reply({ error: 'Choose an image to upload.' }, 400);
    if (file.type !== 'image/webp' || file.size < 16 || file.size > MAX_AVATAR_BYTES) {
      return reply({ error: 'The prepared profile picture must be WebP and no larger than 2 MB.' }, 400);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isWebp(bytes)) return reply({ error: 'The uploaded file is not a valid WebP image.' }, 415);

    const objectPath = user.id + '/avatar.webp';
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(objectPath, bytes, {
      contentType: 'image/webp',
      cacheControl: '3600',
      upsert: true,
    });
    if (uploadError) {
      console.error('profile.avatar_upload_failed', uploadError);
      return reply({ error: 'The profile picture could not be stored. Check that the avatar storage migration has been applied.' }, 503);
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
    const avatarUrl = data.publicUrl + '?v=' + Date.now();
    const { error: profileError } = await supabase.from('nerdlyy_profiles').upsert({
      user_id: user.id,
      avatar_url: avatarUrl,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (profileError) {
      await supabase.storage.from(BUCKET).remove([objectPath]);
      console.error('profile.avatar_profile_update_failed', profileError);
      return reply({ error: 'The profile picture was uploaded but could not be linked to your profile.' }, 503);
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: { avatar_url: avatarUrl, picture: avatarUrl },
    });
    if (metadataError) console.warn('profile.avatar_metadata_sync_failed', metadataError.message);

    return reply({ ok: true, avatarUrl });
  } catch (error) {
    console.error('profile.avatar_upload_failed', error);
    return reply({ error: 'The profile picture could not be uploaded.' }, 503);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) return reply({ error: 'Cross-origin requests are not allowed.' }, 403);

    const { supabase, user } = await authenticatedClient();
    if (!user) return reply({ error: 'Sign in to remove your profile picture.' }, 401);

    const objectPath = user.id + '/avatar.webp';
    const { error: removeError } = await supabase.storage.from(BUCKET).remove([objectPath]);
    if (removeError) {
      console.error('profile.avatar_remove_failed', removeError);
      return reply({ error: 'The profile picture could not be removed from storage.' }, 503);
    }

    const { error: profileError } = await supabase.from('nerdlyy_profiles').upsert({
      user_id: user.id,
      avatar_url: null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id' });
    if (profileError) {
      console.error('profile.avatar_clear_failed', profileError);
      return reply({ error: 'The stored profile picture could not be cleared.' }, 503);
    }

    const { error: metadataError } = await supabase.auth.updateUser({
      data: { avatar_url: null, picture: null },
    });
    if (metadataError) console.warn('profile.avatar_metadata_clear_failed', metadataError.message);

    return reply({ ok: true, avatarUrl: null });
  } catch (error) {
    console.error('profile.avatar_remove_failed', error);
    return reply({ error: 'The profile picture could not be removed.' }, 503);
  }
}
