import Link from 'next/link';
import {
  ArrowUpRight,
  Atom,
  BookOpenText,
  Code2,
  FlaskConical,
  Medal,
  MessageCircle,
  Presentation,
  UsersRound,
} from 'lucide-react';
import styles from './Explore.module.css';

const destinations = [
  {
    href: '/physics',
    label: 'Physics',
    detail: 'Mechanics, waves, electricity and the labs that show them working.',
    meta: '12 chapters · 129 lessons',
    icon: Atom,
  },
  {
    href: '/maths',
    label: 'Mathematics',
    detail: 'Number systems, matrices, sequences and trigonometry, with worked examples.',
    meta: '14 chapters · 70 lessons',
    icon: BookOpenText,
  },
  {
    href: '/computer',
    label: 'Computer science',
    detail: 'PECTAA ICS Part I: Python fundamentals through to files and functions.',
    meta: '10 modules · 219 challenges',
    icon: Code2,
  },
];

const experiences = [
  { href: '/classroom', label: 'Teacher classroom', detail: 'Ask a question and work through it on the live board.', icon: Presentation },
  { href: '/studio', label: 'Learning Studio', detail: 'Follow structured lessons and keep a record of what you complete.', icon: BookOpenText },
  { href: '/labs', label: 'Interactive labs', detail: 'Change the variables and watch the model respond.', icon: FlaskConical },
  { href: '/ide', label: 'Python IDE', detail: 'Write and run Python in the browser, with checked exercises.', icon: Code2 },
  { href: '/arena', label: 'Arena', detail: 'Solve timed challenges against other learners.', icon: Medal },
  { href: '/connect', label: 'Nerdlyy Connect', detail: 'Compare answers and share what worked.', icon: UsersRound },
];

export function Explore() {
  return (
    <>
      <section className={styles.subjects} aria-labelledby="subjects-title">
        <div className={styles.inner}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Start here</p>
            <h2 id="subjects-title" className={styles.title}>Three subjects, one classroom.</h2>
            <p className={styles.intro}>
              Physics, mathematics and computer science, each with lessons, practice and interactive
              labs.
            </p>
          </div>
          <div className={styles.subjectGrid}>
            {destinations.map(({ href, label, detail, meta, icon: Icon }) => (
              <Link className={styles.subjectCard} href={href} key={href}>
                <span className={styles.subjectIcon}><Icon aria-hidden="true" /></span>
                <span className={styles.subjectMeta}>{meta}</span>
                <span className={styles.subjectName}>{label}</span>
                <span className={styles.subjectDetail}>{detail}</span>
                <span className={styles.cardArrow}>Explore <ArrowUpRight size={17} aria-hidden="true" /></span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={styles.experiences} aria-labelledby="experiences-title">
        <div className={styles.inner}>
          <div className={styles.experienceHead}>
            <div>
              <p className={styles.kicker}>Where to go next</p>
              <h2 id="experiences-title" className={styles.title}>Lessons, labs, code and competition.</h2>
            </div>
            <p className={styles.intro}>
              The classroom is one part of Nerdlyy. Every subject connects to practice, labs and the
              rest of the platform.
            </p>
          </div>
          <ul className={styles.experienceList}>
            {experiences.map(({ href, label, detail, icon: Icon }) => (
              <li key={href}>
                <Link className={styles.experienceItem} href={href}>
                  <span className={styles.experienceIcon}><Icon aria-hidden="true" /></span>
                  <span className={styles.experienceCopy}>
                    <span className={styles.experienceName}>{label}</span>
                    <span className={styles.experienceDetail}>{detail}</span>
                  </span>
                  <ArrowUpRight className={styles.experienceArrow} size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          <p className={styles.communityNote}>
            <MessageCircle aria-hidden="true" />
            <span>Nerdlyy Connect is where learners compare answers and share what worked.</span>
            <Link href="/connect">Open Connect</Link>
          </p>
        </div>
      </section>
    </>
  );
}
