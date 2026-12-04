'use client';

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import Link from 'next/link';
import { Button as AstryxButton } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';
import { profileAssets } from '../../../assets/assetRegistry';
import { cx } from '../../../lib/cx';
import styles from './ProfileForm.module.css';

export type LearnerProfile = {
  displayName: string;
  gradeLevel: string;
  preferredLanguage: string;
  avatarUrl?: string | null;
  bio: string;
  interests: string[];
  accentColor: 'blue' | 'orange' | 'violet' | 'mint' | 'rose';
  profileStyle: 'aurora' | 'midnight' | 'minimal';
  avatarShape: 'rounded' | 'circle' | 'square';
};

type ProfileResponse = {
  profile?: { display_name: string; grade_level: string; preferred_language: string; bio: string; interests: string[]; accent_color: LearnerProfile['accentColor']; profile_style: LearnerProfile['profileStyle']; avatar_shape: LearnerProfile['avatarShape'] };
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

export function ProfileForm({ initialProfile, onProfileChange }: { initialProfile: LearnerProfile; onProfileChange?: (profile: LearnerProfile) => void }) {
  const [profile, setProfile] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const persistedRef = useRef(JSON.stringify(initialProfile));
  const queuedProfileRef = useRef<LearnerProfile | null>(null);
  const savingRef = useRef(false);
  const firstRenderRef = useRef(true);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [avatarMessage, setAvatarMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const update = (key: keyof LearnerProfile, value: string | string[]) => {
    setProfile((current) => ({ ...current, [key]: value }));
    if (message) {
      setMessage('');
      setFailed(false);
    }
  };

  const persistProfile = async (snapshot: LearnerProfile) => {
    const response = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: snapshot.displayName,
        gradeLevel: snapshot.gradeLevel,
        preferredLanguage: snapshot.preferredLanguage,
        bio: snapshot.bio,
        interests: snapshot.interests,
        accentColor: snapshot.accentColor,
        profileStyle: snapshot.profileStyle,
        avatarShape: snapshot.avatarShape,
      }),
    });
    const body = (await response.json()) as ProfileResponse;
    if (!response.ok || !body.profile) throw new Error(body.error || 'Your profile could not be saved.');
    const savedProfile: LearnerProfile = {
      ...snapshot,
      displayName: body.profile.display_name,
      gradeLevel: body.profile.grade_level,
      preferredLanguage: body.profile.preferred_language,
      bio: body.profile.bio,
      interests: body.profile.interests,
      accentColor: body.profile.accent_color,
      profileStyle: body.profile.profile_style,
      avatarShape: body.profile.avatar_shape,
    };
    persistedRef.current = JSON.stringify(savedProfile);
    announceProfileUpdate(savedProfile.displayName, savedProfile.avatarUrl);
    setSavedAt(Date.now());
    setMessage('All changes saved automatically.');
    setFailed(false);
    // Do not replace newer edits with an older server response.
    setProfile((current) => JSON.stringify(current) === JSON.stringify(snapshot) ? savedProfile : current);
  };

  useEffect(() => {
    onProfileChange?.(profile);
  }, [profile, onProfileChange]);

  useEffect(() => {
    if (firstRenderRef.current) {
      firstRenderRef.current = false;
      return;
    }
    if (JSON.stringify(profile) === persistedRef.current) return;

    setMessage('Changes are being saved automatically…');
    setFailed(false);
    const timeout = window.setTimeout(() => {
      queuedProfileRef.current = profile;
      if (savingRef.current) return;
      savingRef.current = true;
      setSaving(true);
      void (async () => {
        try {
          while (queuedProfileRef.current) {
            const snapshot = queuedProfileRef.current;
            queuedProfileRef.current = null;
            if (JSON.stringify(snapshot) === persistedRef.current) continue;
            await persistProfile(snapshot);
          }
        } catch (error) {
          queuedProfileRef.current = null;
          setFailed(true);
          setMessage(error instanceof Error ? error.message : 'Your profile could not be saved. Your changes are still here; edit again to retry.');
        } finally {
          savingRef.current = false;
          setSaving(false);
        }
      })();
    }, 650);
    return () => window.clearTimeout(timeout);
  }, [profile, retryCount]);

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
      setAvatarMessage('Profile picture updated across nerdlyy.tech.');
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
        <div>
          <p className={styles.kicker}>MAKE IT YOURS</p>
          <Heading level={2} className={styles.title}>Personal details</Heading>
          <p className={styles.intro}>Update the details people see and the context Teacher uses to teach you.</p>
        </div>
        <span className={styles.autoSaveTag}><img src={profileAssets.icons.cloud} alt="" aria-hidden="true" /> Auto-save</span>
      </header>

      <section className={styles.avatarEditor} aria-labelledby="photo-title">
        <span className={styles.avatarPreview} data-shape={profile.avatarShape}>
          {profile.avatarUrl ? <img src={profile.avatarUrl} alt="Your current profile picture" /> : <img src={profileAssets.avatarPlaceholder.src} alt="" aria-hidden="true" />}
        </span>
        <div className={styles.avatarControls}>
          <div className={styles.photoTitleRow}><strong id="photo-title">Profile photo</strong><span>Shown across nerdlyy.tech</span></div>
          <p>Use a clear photo so classmates can recognize you in shared spaces.</p>
          <div className={styles.avatarActions}>
            <input ref={fileInput} className={styles.fileInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={uploadAvatar} disabled={avatarBusy} aria-label="Choose profile picture" />
            <AstryxButton type="button" label={avatarBusy ? 'Working…' : profile.avatarUrl ? 'Change photo' : 'Upload photo'} variant="secondary" size="sm" icon={<img src={profileAssets.icons.camera} alt="" aria-hidden="true" />} onClick={() => fileInput.current?.click()} isDisabled={avatarBusy} />
            {profile.avatarUrl ? <AstryxButton type="button" label="Remove" variant="destructive" size="sm" icon={<img src={profileAssets.icons.close} alt="" aria-hidden="true" />} onClick={removeAvatar} isDisabled={avatarBusy} /> : null}
          </div>
          <p className={styles.avatarHelp}>JPG, PNG or WebP · up to 12 MB before optimization</p>
          <p className={styles.avatarStatus} role="status" aria-live="polite">{avatarMessage}</p>
        </div>
      </section>

      <section className={styles.formSection} aria-labelledby="personal-section-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber}>01</span>
          <div><Heading level={3} className={styles.sectionTitle} id="personal-section-title">About you</Heading><p>Your basic learner information.</p></div>
        </div>
        <div className={styles.fields}>
          <label className={styles.field}>
            <span>Display name</span>
            <input autoComplete="name" maxLength={80} value={profile.displayName} onChange={(event) => update('displayName', event.target.value)} placeholder="What should Teacher call you?" />
          </label>
          <div className={styles.row}>
            <label className={styles.field}>
              <span>Learning level <small>Optional</small></span>
              <input maxLength={60} value={profile.gradeLevel} onChange={(event) => update('gradeLevel', event.target.value)} placeholder="Grade 9, beginner…" />
            </label>
            <label className={styles.field}>
              <span>Lesson language <small>Optional</small></span>
              <input maxLength={35} value={profile.preferredLanguage} onChange={(event) => update('preferredLanguage', event.target.value)} placeholder="en or ur-PK" aria-describedby="language-help" />
            </label>
          </div>
          <p id="language-help" className={styles.helper}>Leave language blank to follow your browser preference.</p>
        </div>
      </section>

      <section className={styles.formSection} aria-labelledby="learning-section-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionNumber}>02</span>
          <div><Heading level={3} className={styles.sectionTitle} id="learning-section-title">Learning preferences</Heading><p>Give Teacher useful context for better explanations.</p></div>
        </div>
        <div className={styles.fields}>
          <label className={styles.field}>
            <span>About your learning <small>{profile.bio.length}/180</small></span>
            <textarea maxLength={180} rows={3} value={profile.bio} onChange={(event) => update('bio', event.target.value)} placeholder="What are you curious about? What are you working toward?" />
          </label>
          <label className={styles.field}>
            <span>Topics you enjoy <small>Up to 8 · comma separated</small></span>
            <input value={profile.interests.join(', ')} onChange={(event) => update('interests', event.target.value.split(',').map((item) => item.trim()).filter(Boolean).slice(0, 8))} placeholder="Physics, Python, mathematics…" />
          </label>
        </div>
      </section>

      <footer className={styles.actions}>
        <p className={cx(styles.status, saving && styles.saving, failed && styles.error)} role="status" aria-live="polite">
          {saving ? <><img src={profileAssets.icons.cloud} alt="" aria-hidden="true" /> Saving your changes…</> : failed ? message : message || <><img src={profileAssets.icons.check} alt="" aria-hidden="true" /> Your changes save automatically.</>}
          {!saving && !failed && savedAt ? <span className={styles.savedTime}> · Saved just now</span> : null}
        </p>
        {failed ? <button className={styles.retryButton} type="button" onClick={() => setRetryCount((count) => count + 1)}>Retry save</button> : null}
        <Link className={styles.cancel} href="/dashboard">Return to dashboard <span aria-hidden="true">↗</span></Link>
      </footer>
    </form>
  );
}
