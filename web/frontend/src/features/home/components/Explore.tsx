'use client';

import Link from 'next/link';
import {
  ArrowUpRight,
  MessageCircle,
} from 'lucide-react';
import styles from './Explore.module.css';
import { useInViewReveal } from '../../../lib/useInViewReveal';
import { NerdlyyGlyph, type NerdlyyGlyphName } from '../../../components/ui/NerdlyyGlyph';

const destinations = [
  {
    href: '/physics',
    label: 'Physics',
    detail: 'Mechanics, waves, electricity and the labs that show them working.',
    meta: '12 chapters · 129 lessons',
    icon: 'physics' as const,
  },
  {
    href: '/maths',
    label: 'Mathematics',
    detail: 'Number systems, matrices, sequences and trigonometry, with worked examples.',
    meta: '14 chapters · 70 lessons',
    icon: 'maths' as const,
  },
  {
    href: '/computer-science',
    label: 'Computer science',
    detail: 'Class XI curriculum: software development, Python, algorithms, data, and more.',
    meta: '9 chapters · 219 challenges',
    icon: 'computer' as const,
  },
];

const experiences = [
  { href: '/classroom', label: 'Teacher classroom', detail: 'Ask a question and work through it on the live board.', icon: 'classroom' as const },
  { href: '/python-track', label: 'Python Track', detail: 'Follow structured Python lessons and keep a record of what you complete.', icon: 'python' as const },
  { href: '/labs', label: 'Interactive labs', detail: 'Change the variables and watch the model respond.', icon: 'labs' as const },
  { href: '/ide', label: 'Python IDE', detail: 'Write and run Python in the browser, with checked exercises.', icon: 'ide' as const },
  { href: '/arena', label: 'Arena', detail: 'Solve timed challenges against other learners.', icon: 'arena' as const },
  { href: '/connect', label: 'Nerdlyy Connect', detail: 'Compare answers and share what worked.', icon: 'connect' as const },
];

export function Explore() {
  const { ref: revealRef, className: revealClassName } = useInViewReveal<HTMLElement>();

  return (
    <>
    <section ref={revealRef} className={`${styles.subjects} ${revealClassName}`} aria-labelledby="subjects-title">
        <div className={styles.inner}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Start here</p>
            <h2 id="subjects-title" className={styles.title}>All your subjects, one classroom</h2>
            <p className={styles.intro}>
              Choose a subject to browse its syllabus, lessons, practice, and interactive labs.
            </p>
          </div>
          <div className={styles.subjectGrid}>
            {destinations.map(({ href, label, detail, meta, icon }) => (
              <Link className={styles.subjectCard} data-motion="surface lift" href={href} key={href}>
                <span className={styles.subjectIcon}><NerdlyyGlyph name={icon as NerdlyyGlyphName} /></span>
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
              <h2 id="experiences-title" className={styles.title}>More ways to practice.</h2>
            </div>
            <p className={styles.intro}>
              Work through a Python course, run code, explore a model, or try a timed challenge.
            </p>
          </div>
          <ul className={styles.experienceList}>
            {experiences.map(({ href, label, detail, icon }) => (
              <li key={href}>
                <Link className={styles.experienceItem} data-motion="surface" href={href}>
                  <span className={styles.experienceIcon}><NerdlyyGlyph name={icon as NerdlyyGlyphName} /></span>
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
            <span>Discuss a solution with other learners.</span>
            <Link href="/connect">Visit Nerdlyy Connect</Link>
          </p>
        </div>
      </section>
    </>
  );
}
