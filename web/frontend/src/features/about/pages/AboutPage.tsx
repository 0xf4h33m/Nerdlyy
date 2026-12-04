import { ArrowRight, ExternalLink } from 'lucide-react';
import { brandAssets } from '../../../assets/assetRegistry';
import { ButtonLink } from '../../../components/ui/Button';
import { PageHeader } from '../../../components/ui/PageHeader';
import styles from './AboutPage.module.css';

const engines = [
  'AI Brain — in-process Node runtime',
  'Supabase sign-in and saved lessons',
  'Structured digital lesson board',
  'Validated SVG diagrams and graphs',
  'Browser speech input and playback',
  'Session history and learning overview',
];

export default function AboutPage() {

  return (
    <>
      <div className={styles.introWrap}>
        <div className={styles.container}>
          <PageHeader
            kicker="About nerdlyy.tech"
            title="Meet Teacher, your AI Teacher."
            intro="nerdlyy.tech is an interactive learning studio built around Teacher, its custom robotic AI Teacher. Its classroom connects a server-side teaching Brain, Supabase accounts and saved sessions, a structured digital board, and a safe browser renderer."
            className={styles.aboutPageHeader}
          />
        </div>
      </div>

      <section className={styles.story} aria-labelledby="story-title">
        <div className={`${styles.container} ${styles.storyGrid}`}>
          <h2 id="story-title" className={styles.sectionTitle}>
            The idea
          </h2>
          <div className={styles.prose}>
            <p>
              Most learning software gives you a page and a progress bar. A conversation gives you
              something better: the chance to say “not yet” and have the explanation change.
            </p>
            <p>
              nerdlyy.tech is built around that exchange. Teacher speaks, listens, and uses the board to make
              an idea visible. The interface stays out of the way so the explanation can take the
              time it needs.
            </p>
          </div>
        </div>
      </section>

      <section id="teacher" className={styles.teacherSection} aria-labelledby="teacher-title">
        <div className={`${styles.container} ${styles.teacherGrid}`}>
          <div className={styles.teacherMedia}>
            <img
              src={brandAssets.teacherCutout.src}
              alt={brandAssets.teacherCutout.alt}
              width={brandAssets.teacherCutout.width}
              height={brandAssets.teacherCutout.height}
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className={styles.teacherCopy}>
            <p className={styles.kicker}>The character</p>
            <h2 id="teacher-title" className={styles.sectionTitle}>
              Teacher
            </h2>
            <p className={styles.teacherBody}>
              Teacher is nerdlyy.tech’s custom robotic AI Teacher. The existing character art gives the classroom its
              teacher; the web experience uses the approved Teacher portrait while interactive animation
              integration continues.
            </p>
            <dl className={styles.facts}>
              <div className={styles.fact}>
                <dt>Form</dt>
                <dd>Custom robotic teacher</dd>
              </div>
              <div className={styles.fact}>
                <dt>Motion</dt>
                <dd>Animation integration in progress</dd>
              </div>
              <div className={styles.fact}>
                <dt>Source</dt>
                <dd>Existing Blender source and runtime exports</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <section className={styles.build} aria-labelledby="build-title">
        <div className={`${styles.container} ${styles.buildGrid}`}>
          <div>
            <p className={styles.kicker}>Inside the build</p>
            <h2 id="build-title" className={styles.sectionTitle}>
              Separate engines, one room.
            </h2>
          </div>
          <div>
            <p className={styles.buildBody}>
              The platform is not one monolith. The Brain runs inside the trusted Node backend while the
              browser renders board content, diagrams, and the classroom interface.
            </p>
            <ul className={styles.engineList}>
              {engines.map((engine) => (
                <li key={engine}>{engine}</li>
              ))}
            </ul>
            <p className={styles.status}>
              <span className={styles.statusDot} aria-hidden="true" />
              The classroom now saves real lessons and presents structured explanations on its board.
            </p>
          </div>
        </div>
      </section>

      <section className={styles.socials} aria-labelledby="about-socials-title">
        <div className={`${styles.container} ${styles.socialsInner}`}>
          <div className={styles.socialsCopy}>
            <p className={styles.kicker}>Connect</p>
            <h2 id="about-socials-title" className={styles.sectionTitle}>
              Follow the work.
            </h2>
            <p>
              nerdlyy.tech is built and maintained by Faheem. Follow along or explore the code and other projects.
            </p>
          </div>
          <div className={styles.socialLinks}>
            <a
              className={styles.socialCard}
              href="https://instagram.com/fah33m9xx"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram profile @fah33m9xx (opens in a new tab)"
            >
              <span className={styles.socialIcon}><img src="/social-icons/instagram.svg" alt="" width="22" height="22" aria-hidden="true" /></span>
              <span className={styles.socialCardCopy}>
                <strong>Instagram</strong>
                <small>@fah33m9xx</small>
              </span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
            <a
              className={styles.socialCard}
              href="https://hackerone.com/0xf4h33m"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="HackerOne profile 0xf4h33m (opens in a new tab)"
            >
              <span className={styles.socialIcon}><img src="/social-icons/hackerone.svg" alt="" width="22" height="22" aria-hidden="true" /></span>
              <span className={styles.socialCardCopy}>
                <strong>HackerOne</strong>
                <small>hackerone.com/0xf4h33m</small>
              </span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
            <a
              className={styles.socialCard}
              href="https://github.com/0xf4h33m"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile 0xf4h33m (opens in a new tab)"
            >
              <span className={styles.socialIcon}><img src="/social-icons/github.svg" alt="" width="22" height="22" aria-hidden="true" /></span>
              <span className={styles.socialCardCopy}>
                <strong>GitHub</strong>
                <small>github.com/0xf4h33m</small>
              </span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section className={styles.cta} aria-labelledby="about-cta-title">
        <div className={`${styles.container} ${styles.ctaInner}`}>
          <div>
            <h2 id="about-cta-title" className={styles.ctaTitle}>
              See where the classroom stands.
            </h2>
            <p className={styles.ctaBody}>
              Open a saved classroom, ask Teacher a question, and review your recent lessons.
            </p>
          </div>
          <ButtonLink to="/classroom" size="lg" icon={<ArrowRight aria-hidden="true" />}>
            Open classroom
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
