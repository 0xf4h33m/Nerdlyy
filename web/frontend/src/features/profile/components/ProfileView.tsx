import Link from 'next/link';
import { ArrowRight, CalendarDays, GraduationCap, Languages, Mail, UserRound } from 'lucide-react';
import { brandAssets, profileAssets } from '../../../assets/assetRegistry';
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
  const initial = displayName.charAt(0).toUpperCase();
  const address = email || 'Nerdlyy learner';

  return (
    <main className={styles.page}>
      <section className={styles.hero} aria-labelledby="profile-title">
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>Your account</p>
            <h1 id="profile-title" className={styles.title}>
              Hi, <span className={styles.accent}>{firstName}</span>.
            </h1>
            <p className={styles.lede}>
              Your profile is how NOVA remembers the shape of your learning — the name to use, the
              level to aim for, and the language that makes an idea click.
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

          <div className={styles.stage}>
            <div className={styles.wash} aria-hidden="true" />
            <img
              className={styles.nova}
              src={brandAssets.nova.src}
              alt={brandAssets.nova.alt}
              width={brandAssets.nova.width}
              height={brandAssets.nova.height}
              fetchPriority="high"
              decoding="async"
            />
            <p className={styles.nameplate}>
              <span className={styles.name}>NOVA</span>
              <span className={styles.role}>Teaching companion</span>
            </p>
          </div>
        </div>
      </section>

      <section className={styles.body} aria-label="Profile and preferences">
        <div className={styles.bodyInner}>
          <div className={styles.layout}>
            <aside className={styles.aside}>
              <section className={cx(styles.card, styles.identity)} aria-labelledby="identity-title">
                <div className={styles.identityTop}>
                  <span className={cx(styles.avatar, !initial && styles.avatarEmpty)} aria-hidden="true">
                    {initial ? initial : <img src={profileAssets.avatarPlaceholder.src} alt="" />}
                  </span>
                  <div>
                    <span className={styles.identityLabel}>Learner</span>
                    <h2 id="identity-title" className={styles.identityName}>
                      {displayName || 'Add your name'}
                    </h2>
                    <p className={styles.identityEmail}>{address}</p>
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

              <figure className={styles.novaCard}>
                <p className={styles.kicker}>Your teacher</p>
                <blockquote className={styles.novaQuote}>
                  “Tell me how you like to learn, and I’ll meet you there.”
                </blockquote>
                <figcaption className={styles.novaCaption}>NOVA · Teaching companion</figcaption>
                <img className={styles.novaImage} src={brandAssets.nova.src} alt="" loading="lazy" decoding="async" />
              </figure>
            </aside>

            <div className={styles.formColumn}>
              <ProfileForm initialProfile={profile} />

              <section className={cx(styles.card, styles.guide)} aria-label="How NOVA uses your profile">
                <p className={styles.kicker}>How NOVA uses this</p>
                <div className={styles.guideGrid}>
                  <div className={styles.guideItem}>
                    <span className={styles.guideIcon} aria-hidden="true"><UserRound /></span>
                    <h3 className={styles.guideTitle}>Your name</h3>
                    <p className={styles.guideText}>NOVA greets you and keeps the conversation personal.</p>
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
    </main>
  );
}

export function ProfileUnavailable() {
  return (
    <main className={styles.page}>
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
    </main>
  );
}
