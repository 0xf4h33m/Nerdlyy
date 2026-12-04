'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { Heading } from '@astryxdesign/core/Heading';
import { profileAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import { LearnerAvatar } from '../../../components/ui/LearnerAvatar';
import { SignOutButton } from '../../dashboard/components/SignOutButton';
import { AuthoritativeLearningOverview } from './AuthoritativeLearningOverview';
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
  const [currentProfile, setCurrentProfile] = useState(profile);
  const handleProfileChange = useCallback((nextProfile: LearnerProfile) => setCurrentProfile(nextProfile), []);
  const displayName = currentProfile.displayName.trim();
  const firstName = displayName.split(/\s+/)[0] || 'learner';
  const address = email || 'nerdlyy.tech learner';
  const interests = currentProfile.interests.filter(Boolean).slice(0, 8);

  return (
    <section className={styles.page} data-avatar-shape={currentProfile.avatarShape}>
      <div className={styles.shell}>
        <header className={styles.pageHeader}>
          <div>
            <p className={styles.eyebrow}>YOUR SPACE</p>
            <Heading level={1} id="profile-title" className={styles.title}>Profile</Heading>
            <p className={styles.lede}>Your account, your learning style, all in one place.</p>
          </div>
          <Link href="/dashboard" className={styles.backLink}> <img src={profileAssets.icons.arrowUpRight} alt="" aria-hidden="true" /> Dashboard</Link>
        </header>

        <section className={styles.hero} aria-labelledby="profile-name">
          <div className={styles.heroAccent} aria-hidden="true" />
          <div className={styles.heroIdentity}>
            <LearnerAvatar
              className={styles.avatar}
              name={displayName || 'nerdlyy.tech learner'}
              src={currentProfile.avatarUrl}
              size={64}
              shape={currentProfile.avatarShape}
            />
            <div className={styles.heroCopy}>
              <span className={styles.heroLabel}><img src={profileAssets.icons.sparkles} alt="" aria-hidden="true" /> LEARNER PROFILE</span>
              <h2 id="profile-name" className={styles.heroName}>{displayName || 'Make this space yours'}</h2>
              <p className={styles.heroEmail}>{address}</p>
              {memberSince ? <p className={styles.memberSince}><img src={profileAssets.icons.calendar} alt="" aria-hidden="true" /> Learning with nerdlyy.tech since {memberSince}</p> : null}
            </div>
          </div>
          <div className={styles.heroActions}>
            <ButtonLink to="/classroom" className={styles.continueButton} icon={<img src={profileAssets.icons.bookOpen} alt="" aria-hidden="true" />}>Continue learning</ButtonLink>
          </div>
        </section>

        <div className={styles.contentGrid}>
          <main className={styles.formColumn} aria-label="Edit your profile">
            <ProfileForm initialProfile={currentProfile} onProfileChange={handleProfileChange} />
          </main>

          <aside className={styles.sidebar} aria-label="Learning overview">
            <section className={styles.sideCard} aria-labelledby="activity-title">
              <div className={styles.sideHeading}>
                <div className={styles.sideIcon}><img src={profileAssets.icons.graduationCap} alt="" aria-hidden="true" /></div>
                <div><p className={styles.sideEyebrow}>YOUR PROGRESS</p><h2 id="activity-title">Learning activity</h2></div>
              </div>
              <div className={styles.statsGrid}>
                <div className={styles.stat}><strong>{stats.sessions.toLocaleString()}</strong><span>Sessions</span></div>
                <div className={styles.stat}><strong>{stats.turns.toLocaleString()}</strong><span>Lesson turns</span></div>
              </div>
              <div className={styles.lastLesson}>
                <span>Last learning activity</span>
                <strong>{stats.lastLesson || 'No lessons yet'}</strong>
              </div>
            </section>

            <AuthoritativeLearningOverview />

            <section className={styles.sideCard} aria-labelledby="learning-style-title">
              <div className={styles.sideHeading}>
                <div className={styles.sideIcon}><img src={profileAssets.icons.translate} alt="" aria-hidden="true" /></div>
                <div><p className={styles.sideEyebrow}>PERSONALIZATION</p><h2 id="learning-style-title">Your learning style</h2></div>
              </div>
              <p className={styles.learningBio}>{currentProfile.bio.trim() || `Add a short introduction so Teacher can shape examples around what matters to you, ${firstName}.`}</p>
              <div className={styles.interestList}>
                {interests.length ? interests.map((interest) => <span key={interest}>{interest}</span>) : <span className={styles.emptyInterest}>Add interests below</span>}
              </div>
              {currentProfile.gradeLevel ? <p className={styles.metaLine}>Learning level <strong>{currentProfile.gradeLevel}</strong></p> : null}
              {currentProfile.preferredLanguage ? <p className={styles.metaLine}>Lesson language <strong>{currentProfile.preferredLanguage}</strong></p> : null}
            </section>

            <section className={styles.accountCard} aria-label="Account actions">
              <div><span className={styles.accountDot} /><strong>Account active</strong></div>
              <p>Your profile details are saved to your nerdlyy.tech account.</p>
              <SignOutButton />
            </section>
          </aside>
        </div>
      </div>
    </section>
  );
}

export function ProfileUnavailable() {
  return (
    <section className={styles.page}>
      <div className={styles.unavailable}>
        <img className={styles.unavailableMedia} src={profileAssets.profileIllustration.src} width={profileAssets.profileIllustration.width} height={profileAssets.profileIllustration.height} alt={profileAssets.profileIllustration.alt} />
        <p className={styles.eyebrow}>YOUR ACCOUNT</p>
        <Heading level={1} className={styles.unavailableTitle}>Your profile is almost ready.</Heading>
        <p className={styles.unavailableBody}>Account services are not configured in this environment yet. Add the Supabase project URL and anon key to enable sign-in and saved profiles.</p>
        <Link className={styles.unavailableLink} href="/">Back home <img src={profileAssets.icons.arrowUpRight} alt="" aria-hidden="true" /></Link>
      </div>
    </section>
  );
}
