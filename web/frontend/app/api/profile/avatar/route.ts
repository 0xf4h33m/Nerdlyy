import { NextResponse, type NextRequest } from 'next/server';
import { createSupabaseServerClient } from '../../../../src/lib/supabase/server';
import { isSameOriginRequest } from '../../../../src/server/request-origin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BUCKET = 'nerdlyy-avatars';
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const MAX_AVATAR_REQUEST_BYTES = MAX_AVATAR_BYTES + 64 * 1024;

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

function ownAvatarObjectPath(avatarUrl: string | null | undefined, userId: string): string | null {
  if (!avatarUrl) return null;
  try {
    const pathname = new URL(avatarUrl).pathname;
    const marker = `/storage/v1/object/public/${BUCKET}/`;
    const markerIndex = pathname.indexOf(marker);
    if (markerIndex < 0) return null;
    const objectPath = decodeURIComponent(pathname.slice(markerIndex + marker.length));
    const segments = objectPath.split('/');
    if (segments.length < 2 || segments[0] !== userId
      || segments.some((segment) => !segment || segment === '.' || segment === '..')) return null;
    return objectPath;
  } catch {
    return null;
  }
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

    const contentType = request.headers.get('content-type') ?? '';
    if (!contentType.toLowerCase().startsWith('multipart/form-data;')) {
      return reply({ error: 'Choose a valid profile picture upload.' }, 400);
    }
    const declaredLength = Number(request.headers.get('content-length'));
    if (Number.isFinite(declaredLength) && declaredLength > MAX_AVATAR_REQUEST_BYTES) {
      return reply({ error: 'The profile picture upload is too large.' }, 413);
    }
    const reader = request.body?.getReader();
    if (!reader) return reply({ error: 'Choose an image to upload.' }, 400);
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_AVATAR_REQUEST_BYTES) {
        await reader.cancel();
        return reply({ error: 'The profile picture upload is too large.' }, 413);
      }
      chunks.push(value);
    }
    const bodyBytes = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) { bodyBytes.set(chunk, offset); offset += chunk.byteLength; }
    let form: FormData;
    try {
      form = await new Response(bodyBytes, { headers: { 'Content-Type': contentType } }).formData();
    } catch {
      return reply({ error: 'The profile picture upload is not valid multipart data.' }, 400);
    }
    const file = form.get('avatar');
    if (!(file instanceof File)) return reply({ error: 'Choose an image to upload.' }, 400);
    if (file.type !== 'image/webp' || file.size < 16 || file.size > MAX_AVATAR_BYTES) {
      return reply({ error: 'The prepared profile picture must be WebP and no larger than 2 MB.' }, 400);
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isWebp(bytes)) return reply({ error: 'The uploaded file is not a valid WebP image.' }, 415);

    const { data: previousProfile, error: previousProfileError } = await supabase.from('nerdlyy_profiles')
      .select('avatar_url').eq('user_id', user.id).maybeSingle();
    if (previousProfileError) throw previousProfileError;

    // Immutable per-upload paths keep the previous picture intact until the
    // database has successfully switched to the new object.
    const objectPath = user.id + '/' + crypto.randomUUID() + '.webp';
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(objectPath, bytes, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    });
    if (uploadError) {
      console.error('profile.avatar_upload_failed', uploadError);
      return reply({ error: 'The profile picture could not be stored. Check that the avatar storage migration has been applied.' }, 503);
    }

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(objectPath);
    const avatarUrl = data.publicUrl;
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
    if (metadataError) {
      // Keep the old object alive while auth metadata still points to it.
      console.warn('profile.avatar_metadata_sync_failed', metadataError.message);
    } else {
      const previousObjectPath = ownAvatarObjectPath(previousProfile?.avatar_url, user.id);
      if (previousObjectPath && previousObjectPath !== objectPath) {
        const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([previousObjectPath]);
        if (cleanupError) console.warn('profile.avatar_previous_object_cleanup_failed', cleanupError.message);
      }
    }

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

    const { data: previousProfile, error: previousProfileError } = await supabase.from('nerdlyy_profiles')
      .select('avatar_url').eq('user_id', user.id).maybeSingle();
    if (previousProfileError) throw previousProfileError;

    // Clear the public profile reference first. A failed storage cleanup can
    // leave an unreachable object, but can never leave a broken avatar URL.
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
    if (metadataError) {
      // Do not delete the old object while account metadata can still reference it.
      console.error('profile.avatar_metadata_clear_failed', metadataError.message);
      return reply({ error: 'The profile picture could not be fully removed. Please retry.' }, 503);
    }

    const previousObjectPath = ownAvatarObjectPath(previousProfile?.avatar_url, user.id);
    if (previousObjectPath) {
      const { error: removeError } = await supabase.storage.from(BUCKET).remove([previousObjectPath]);
      if (removeError) console.warn('profile.avatar_remove_cleanup_failed', removeError.message);
    }

    return reply({ ok: true, avatarUrl: null });
  } catch (error) {
    console.error('profile.avatar_remove_failed', error);
    return reply({ error: 'The profile picture could not be removed.' }, 503);
  }
}
