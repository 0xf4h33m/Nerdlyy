import Link from 'next/link';
import { Heading } from '@astryxdesign/core/Heading';
import { ArrowRight, CalendarDays } from 'lucide-react';
import { profileAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import { LearnerAvatar } from '../../../components/ui/LearnerAvatar';
import { SignOutButton } from '../../dashboard/components/SignOutButton';
import { ProfileForm, type LearnerProfile } from './ProfileForm';
import styles from './ProfileView.module.css';

export interface ProfileStats {
  turns: number;
  sessions: number;
  lastLesson: string | null;
}

interface ProfileViewProps {
  email: string;
  memberSince: string;
  profile: LearnerProfile;
  stats: ProfileStats;
}

export function ProfileView({ email, memberSince, profile, stats }: ProfileViewProps) {
  const displayName = profile.displayName.trim();
  const firstName = displayName.split(/\s+/)[0] || 'learner';
  const address = email || 'Nerdlyy learner';

  return (
    <section
      className={styles.page}
      data-avatar-shape={profile.avatarShape}
    >
      <header className={styles.header} aria-labelledby="profile-title">
        <div className={styles.headerInner}>
          <div className={styles.headerCopy}>
            <p className={styles.eyebrow}>ACCOUNT</p>
            <Heading level={1} id="profile-title" className={styles.title}>
              Your profile
            </Heading>
            <p className={styles.lede}>Hi, {firstName}. Update your details and learning preferences.</p>
            {memberSince ? (
              <p className={styles.memberSince}>
                <CalendarDays aria-hidden="true" /> Member since {memberSince}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <main className={styles.body} aria-label="Profile settings">
        <section className={styles.identity} aria-labelledby="identity-title">
          <LearnerAvatar
            className={styles.avatar}
            name={displayName || 'Nerdlyy learner'}
            src={profile.avatarUrl}
            size={64}
            shape={profile.avatarShape}
          />
          <div className={styles.identityCopy}>
            <p className={styles.identityLabel}>YOUR ACCOUNT</p>
            <h2 id="identity-title" className={styles.identityName}>{displayName || 'Add your name'}</h2>
            <p className={styles.identityEmail}>{address}</p>
            {profile.bio ? <p className={styles.identityBio}>{profile.bio}</p> : null}
          </div>
          <div className={styles.stats} aria-label="Learning activity">
            <div><strong>{stats.sessions}</strong><span>Sessions</span></div>
            <div><strong>{stats.turns}</strong><span>Lesson turns</span></div>
            {stats.lastLesson ? <div><strong>{stats.lastLesson}</strong><span>Last lesson</span></div> : null}
          </div>
          <div className={styles.identityActions}>
            <ButtonLink to="/classroom" className={styles.fullButton} icon={<ArrowRight aria-hidden="true" />}>
              Continue learning
            </ButtonLink>
            <SignOutButton />
          </div>
        </section>

        <div className={styles.formColumn}>
          <ProfileForm initialProfile={profile} />
        </div>
      </main>
    </section>
  );
}

export function ProfileUnavailable() {
  return (
    <section className={styles.page}>
      <div className={styles.unavailable}>
        <img
          className={styles.unavailableMedia}
          src={profileAssets.profileIllustration.src}
          width={profileAssets.profileIllustration.width}
          height={profileAssets.profileIllustration.height}
          alt={profileAssets.profileIllustration.alt}
        />
        <p className={styles.eyebrow}>YOUR ACCOUNT</p>
        <Heading level={1} className={styles.unavailableTitle}>Your profile is almost ready.</Heading>
        <p className={styles.unavailableBody}>
          Account services are not configured in this environment yet. Add the Supabase project URL
          and anon key to enable sign-in and saved profiles.
        </p>
        <Link className={styles.unavailableLink} href="/">
          Back home <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
