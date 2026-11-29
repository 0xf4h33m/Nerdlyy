'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { Camera, Save, Trash2, UserRound } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { cx } from '../../../lib/cx';
import styles from './ProfileForm.module.css';

export type LearnerProfile = {
  displayName: string;
  gradeLevel: string;
  preferredLanguage: string;
  avatarUrl?: string | null;
};

type ProfileResponse = {
  profile?: { display_name: string; grade_level: string; preferred_language: string };
  error?: string;
};

function announceProfileUpdate(displayName: string, avatarUrl?: string | null) {
  window.dispatchEvent(new CustomEvent('nerdlyy:profile-updated', {
    detail: { displayName, avatarUrl },
  }));
}

async function prepareAvatar(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser could not prepare the image.');
    context.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.86));
    if (!blob || blob.type !== 'image/webp') throw new Error('Your browser could not convert this image to WebP.');
    if (blob.size > 2 * 1024 * 1024) throw new Error('This image is still too large after optimization. Choose a smaller image.');
    return blob;
  } finally {
    bitmap.close();
  }
}

export function ProfileForm({ initialProfile }: { initialProfile: LearnerProfile }) {
  const [profile, setProfile] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [avatarMessage, setAvatarMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const update = (key: keyof LearnerProfile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
    if (message) {
      setMessage('');
      setFailed(false);
    }
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setFailed(false);
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: profile.displayName,
          gradeLevel: profile.gradeLevel,
          preferredLanguage: profile.preferredLanguage,
        }),
      });
      const body = (await response.json()) as ProfileResponse;
      if (!response.ok || !body.profile) throw new Error(body.error || 'Your profile could not be saved.');
      const nextProfile = {
        ...profile,
        displayName: body.profile.display_name,
        gradeLevel: body.profile.grade_level,
        preferredLanguage: body.profile.preferred_language,
      };
      setProfile(nextProfile);
      announceProfileUpdate(nextProfile.displayName, nextProfile.avatarUrl);
      setMessage('Profile saved to your account.');
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : 'Your profile could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarMessage('Choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setAvatarMessage('Choose an image smaller than 12 MB.');
      return;
    }

    setAvatarBusy(true);
    setAvatarMessage('Preparing your image…');
    try {
      const optimized = await prepareAvatar(file);
      const form = new FormData();
      form.append('avatar', optimized, 'avatar.webp');
      const response = await fetch('/api/profile/avatar', { method: 'POST', body: form });
      const body = await response.json() as { avatarUrl?: string; error?: string };
      if (!response.ok || !body.avatarUrl) throw new Error(body.error || 'The profile picture could not be uploaded.');
      setProfile((current) => ({ ...current, avatarUrl: body.avatarUrl }));
      announceProfileUpdate(profile.displayName, body.avatarUrl);
      setAvatarMessage('Profile picture updated across Nerdlyy.');
    } catch (error) {
      setAvatarMessage(error instanceof Error ? error.message : 'The profile picture could not be uploaded.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const removeAvatar = async () => {
    if (!profile.avatarUrl || avatarBusy) return;
    setAvatarBusy(true);
    setAvatarMessage('');
    try {
      const response = await fetch('/api/profile/avatar', { method: 'DELETE' });
      const body = await response.json() as { avatarUrl?: string | null; error?: string };
      if (!response.ok) throw new Error(body.error || 'The profile picture could not be removed.');
      setProfile((current) => ({ ...current, avatarUrl: null }));
      announceProfileUpdate(profile.displayName, null);
      setAvatarMessage('Profile picture removed.');
    } catch (error) {
      setAvatarMessage(error instanceof Error ? error.message : 'The profile picture could not be removed.');
    } finally {
      setAvatarBusy(false);
    }
  };

  return (
    <form className={styles.card} onSubmit={save}>
      <header className={styles.head}>
        <p className={styles.kicker}>Profile &amp; preferences</p>
        <h2 className={styles.title}>Make the classroom yours.</h2>
        <p className={styles.intro}>
          These details are saved to your account and used to personalize every lesson.
        </p>
      </header>

      <section className={styles.avatarEditor} aria-label="Profile picture">
        <span className={styles.avatarPreview}>
          {profile.avatarUrl
            ? <img src={profile.avatarUrl} alt="Your current profile picture" />
            : <UserRound aria-hidden="true" />}
        </span>
        <div className={styles.avatarControls}>
          <strong>Profile picture</strong>
          <p>Used in your account menu, Arena and shared leaderboard profile.</p>
          <div className={styles.avatarActions}>
            <input
              ref={fileInput}
              className={styles.fileInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={uploadAvatar}
              disabled={avatarBusy}
              aria-label="Choose profile picture"
            />
            <button
              type="button"
              className={styles.avatarUpload}
              onClick={() => fileInput.current?.click()}
              disabled={avatarBusy}
            >
              <Camera size={15} aria-hidden="true" />
              {avatarBusy ? 'Working…' : profile.avatarUrl ? 'Change picture' : 'Upload picture'}
            </button>
            {profile.avatarUrl ? (
              <button type="button" className={styles.avatarRemove} onClick={removeAvatar} disabled={avatarBusy}>
                <Trash2 size={14} aria-hidden="true" /> Remove
              </button>
            ) : null}
          </div>
          <p className={styles.avatarHelp}>PNG, JPG or WebP · optimized to 512 px · maximum 2 MB after optimization</p>
          <p className={styles.avatarStatus} role="status" aria-live="polite">{avatarMessage}</p>
        </div>
      </section>

      <div className={styles.fields}>
        <label className={styles.field}>
          <span>Display name</span>
          <input
            autoComplete="name"
            maxLength={80}
            value={profile.displayName}
            onChange={(event) => update('displayName', event.target.value)}
            placeholder="What should Teacher call you?"
          />
        </label>

        <div className={styles.row}>
          <label className={styles.field}>
            <span>
              Learning level <small>Optional</small>
            </span>
            <input
              maxLength={60}
              value={profile.gradeLevel}
              onChange={(event) => update('gradeLevel', event.target.value)}
              placeholder="For example, Grade 9 or beginner"
            />
          </label>

          <label className={styles.field}>
            <span>
              Lesson language <small>Optional</small>
            </span>
            <input
              maxLength={35}
              value={profile.preferredLanguage}
              onChange={(event) => update('preferredLanguage', event.target.value)}
              placeholder="Language code, e.g. en, ur, or ur-PK"
              aria-describedby="language-help"
            />
          </label>
        </div>

        <p id="language-help" className={styles.helper}>
          Leave the language blank to follow the language set by your browser.
        </p>
      </div>

      <div className={styles.actions}>
        <Button type="submit" icon={<Save aria-hidden="true" />} disabled={saving}>
          {saving ? 'Saving…' : 'Save profile'}
        </Button>
        <Link className={styles.cancel} href="/dashboard">
          Back to learning space
        </Link>
        <p className={cx(styles.status, failed && styles.error)} role="status" aria-live="polite">
          {message}
        </p>
      </div>
    </form>
  );
}
