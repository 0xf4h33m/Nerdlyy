import Link from 'next/link';
import { ArrowRight, CalendarDays, GraduationCap, Languages, Mail, UserRound } from 'lucide-react';
import { profileAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import { cx } from '../../../lib/cx';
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
    <section className={styles.page} data-accent={profile.accentColor} data-profile-style={profile.profileStyle} data-avatar-shape={profile.avatarShape}>
      <section className={styles.hero} aria-labelledby="profile-title">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Your account</p>
            <h1 id="profile-title" className={styles.title}>
              Hi, <span className={styles.accent}>{firstName}</span>.
            </h1>
            <p className={styles.lede}>
              Manage the details that shape your learning experience — your preferred name,
              learning level, and the language that helps ideas click.
            </p>
            <div className={styles.meta}>
              <span className={styles.metaItem}>
                <Mail aria-hidden="true" />
                {address}
              </span>
              {memberSince ? (
                <span className={styles.metaItem}>
                  <CalendarDays aria-hidden="true" />
                  Member since {memberSince}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className={styles.body} aria-label="Profile and preferences">
        <div className={styles.bodyInner}>
          <div className={styles.layout}>
            <aside className={styles.aside}>
              <section className={cx(styles.card, styles.identity)} aria-labelledby="identity-title">
                <div className={styles.identityTop}>
                  <span className={cx(styles.avatar, !profile.avatarUrl && styles.avatarEmpty)}>
                    {profile.avatarUrl
                      ? <img className={styles.avatarImage} src={profile.avatarUrl} alt={displayName ? displayName + ' profile picture' : 'Profile picture'} />
                      : <UserRound aria-hidden="true" />}
                  </span>
                  <div>
                    <span className={styles.identityLabel}>Learner</span>
                    <h2 id="identity-title" className={styles.identityName}>
                      {displayName || 'Add your name'}
                    </h2>
                    <p className={styles.identityEmail}>{address}</p>
                    {profile.bio ? <p className={styles.identityBio}>{profile.bio}</p> : null}
                    {profile.interests.length ? <div className={styles.interestTags}>{profile.interests.map((interest) => <span key={interest}>{interest}</span>)}</div> : null}
                  </div>
                </div>

                <dl className={styles.stats}>
                  <div className={styles.stat}>
                    <dt>Lesson turns</dt>
                    <dd>{stats.turns}</dd>
                  </div>
                  <div className={styles.stat}>
                    <dt>Classroom sessions</dt>
                    <dd>{stats.sessions}</dd>
                  </div>
                  <div className={styles.stat}>
                    <dt>Last lesson</dt>
                    <dd>{stats.lastLesson ?? '—'}</dd>
                  </div>
                </dl>

                <div className={styles.identityActions}>
                  <ButtonLink
                    to="/classroom"
                    className={styles.fullButton}
                    icon={<ArrowRight aria-hidden="true" />}
                  >
                    Continue learning
                  </ButtonLink>
                  <div className={styles.signOut}>
                    <SignOutButton />
                  </div>
                </div>
              </section>

              <section className={styles.learningNote} aria-label="Personalized learning">
                <p className={styles.kicker}>A more personal learning experience</p>
                <blockquote className={styles.learningQuote}>
                  “The best explanation is one that makes sense to you.”
                </blockquote>
                <p className={styles.learningCaption}>Your preferences shape each lesson.</p>
              </section>
            </aside>

            <div className={styles.formColumn}>
              <ProfileForm initialProfile={profile} />

              <section className={cx(styles.card, styles.guide)} aria-label="How Teacher uses your profile">
                <p className={styles.kicker}>How Teacher uses this</p>
                <div className={styles.guideGrid}>
                  <div className={styles.guideItem}>
                    <span className={styles.guideIcon} aria-hidden="true"><UserRound /></span>
                    <h3 className={styles.guideTitle}>Your name</h3>
                    <p className={styles.guideText}>Teacher greets you and keeps the conversation personal.</p>
                  </div>
                  <div className={styles.guideItem}>
                    <span className={styles.guideIcon} aria-hidden="true"><GraduationCap /></span>
                    <h3 className={styles.guideTitle}>Learning level</h3>
                    <p className={styles.guideText}>Explanations start at a depth that fits where you are.</p>
                  </div>
                  <div className={styles.guideItem}>
                    <span className={styles.guideIcon} aria-hidden="true"><Languages /></span>
                    <h3 className={styles.guideTitle}>Language</h3>
                    <p className={styles.guideText}>Lessons follow the language you choose to learn in.</p>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>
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
        <p className={cx(styles.kicker, styles.unavailableKicker)}>Your account</p>
        <h1 className={styles.unavailableTitle}>Your profile is almost ready.</h1>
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
