'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Save } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { cx } from '../../../lib/cx';
import styles from './ProfileForm.module.css';

export type LearnerProfile = { displayName: string; gradeLevel: string; preferredLanguage: string };

export function ProfileForm({ initialProfile }: { initialProfile: LearnerProfile }) {
  const [profile, setProfile] = useState(initialProfile);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);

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
        body: JSON.stringify(profile),
      });
      const body = (await response.json()) as {
        profile?: { display_name: string; grade_level: string; preferred_language: string };
        error?: string;
      };
      if (!response.ok || !body.profile) {
        throw new Error(body.error || 'Your profile could not be saved.');
      }
      const nextProfile = {
        displayName: body.profile.display_name,
        gradeLevel: body.profile.grade_level,
        preferredLanguage: body.profile.preferred_language,
      };
      setProfile(nextProfile);
      setMessage('Profile saved to your account.');
    } catch (error) {
      setFailed(true);
      setMessage(error instanceof Error ? error.message : 'Your profile could not be saved.');
    } finally {
      setSaving(false);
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
