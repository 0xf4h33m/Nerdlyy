import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Atom, Code2, FlaskConical, GraduationCap, Layers3 } from 'lucide-react';
import { ButtonLink } from '../../src/components/ui/Button';
import styles from './Subjects.module.css';

export const metadata: Metadata = {
  title: 'Subjects',
  description: 'Explore the complete Physics and Computer Science learning tracks in Nerdlyy.',
};

export default function SubjectsPage() {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.heading}>
          <span className={styles.eyebrow}>Two subjects · One learning platform</span>
          <h1>Choose what you want to understand.</h1>
          <p>
            Full Physics and Computer Science learning environments, with interactive lessons,
            practical labs, a 3D sandbox and a browser-based Python IDE.
          </p>
        </header>

        <div className={styles.subjectGrid}>
          <article className={styles.subjectCard}>
            <div className={styles.artwork}>
              <img src="/legacy/assets/illustrations/projectile-motion.svg" alt="" />
              <span className={styles.icon}><Atom size={22} /></span>
            </div>
            <div className={styles.cardBody}>
              <span className={styles.cardKicker}>Explore the physical world</span>
              <h2>Physics</h2>
              <p>
                Learn through experiments. Change variables, run accurate models, observe
                live measurements and connect equations to what happens in the laboratory.
              </p>
              <div className={styles.stats}>
                <div><strong>12</strong><span>Chapters</span></div>
                <div><strong>129</strong><span>Lessons</span></div>
                <div><strong>139</strong><span>Lab models</span></div>
              </div>
              <ButtonLink to="/physics" size="lg" icon={<ArrowRight size={17} />}>
                Explore Physics
              </ButtonLink>
              <div className={styles.subLinks}>
                <Link href="/playground"><FlaskConical size={15} /> 3D Physics Playground</Link>
                <Link href="/physics/labs">Interactive laboratories</Link>
                <Link href="/physics/curriculum">Full curriculum</Link>
              </div>
            </div>
          </article>

          <article className={styles.subjectCard}>
            <div className={styles.artwork + ' ' + styles.artworkBlue}>
              <img src="/legacy/assets/illustrations/computer-science.svg" alt="" />
              <span className={styles.icon}><Code2 size={22} /></span>
            </div>
            <div className={styles.cardBody}>
              <span className={styles.cardKicker}>Think, design and build</span>
              <h2>Computer Science</h2>
              <p>
                A complete PECTAA 2025–26 ICS Part-I Python path, with worked concepts,
                an advanced browser IDE and automatically checked programming challenges.
              </p>
              <div className={styles.stats}>
                <div><strong>10</strong><span>Modules</span></div>
                <div><strong>35</strong><span>Topics</span></div>
                <div><strong>219</strong><span>Challenges</span></div>
              </div>
              <ButtonLink to="/computer" size="lg" icon={<ArrowRight size={17} />}>
                Explore Computer Science
              </ButtonLink>
              <div className={styles.subLinks}>
                <Link href="/ide"><Code2 size={15} /> Python IDE</Link>
                <Link href="/challenges">Coding challenges</Link>
                <Link href="/computer/curriculum">Full curriculum</Link>
              </div>
            </div>
          </article>
        </div>

        <section className={styles.shared}>
          <div className={styles.sharedCopy}>
            <span className={styles.eyebrow}>Learn together</span>
            <h2>Both subjects connect to the same Nerdlyy ecosystem.</h2>
            <p>Use NOVA, keep your learning streak, and compete with other learners.</p>
          </div>
          <div className={styles.sharedLinks}>
            <ButtonLink to="/arena" variant="secondary" icon={<GraduationCap size={16} />}>Live Arena</ButtonLink>
            <ButtonLink to="/room" variant="secondary" icon={<Layers3 size={16} />}>NOVA Classroom</ButtonLink>
            <ButtonLink to="/arena/classic" variant="secondary" icon={<Code2 size={16} />}>Classic Arena</ButtonLink>
            <ButtonLink to="/leaderboard" variant="secondary" icon={<GraduationCap size={16} />}>Leaderboard</ButtonLink>
          </div>
        </section>
      </div>
    </div>
  );
}
