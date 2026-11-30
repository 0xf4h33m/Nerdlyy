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
  { href: '/physics', label: 'Physics', detail: 'See the forces, fields, and ideas shaping the world.', tag: 'Understand the world', icon: Atom, tone: 'blue' },
  { href: '/maths', label: 'Mathematics', detail: 'Make patterns visible and turn abstract problems into steps.', tag: 'Find the pattern', icon: BookOpenText, tone: 'orange' },
  { href: '/computer', label: 'Computer science', detail: 'Learn how software works, then make something of your own.', tag: 'Think in systems', icon: Code2, tone: 'blue' },
];

const experiences = [
  { href: '/classroom', label: 'NOVA teaching room', detail: 'Work through a question with Teacher and a live visual board.', icon: Presentation },
  { href: '/studio', label: 'Learning Studio', detail: 'Follow structured learning and keep building your understanding.', icon: BookOpenText },
  { href: '/labs', label: 'Interactive labs', detail: 'Experiment with ideas instead of only reading about them.', icon: FlaskConical },
  { href: '/ide', label: 'CodeStudio', detail: 'Write, run, and improve code in your own workspace.', icon: Code2 },
  { href: '/arena', label: 'Arena', detail: 'Put your skills to the test with challenges and competition.', icon: Medal },
  { href: '/connect', label: 'Nerdlyy Connect', detail: 'Share questions and learn alongside other curious minds.', icon: UsersRound },
];

export function Explore() {
  return (
    <>
      <section className={styles.subjects} aria-labelledby="subjects-title">
        <div className={styles.inner}>
          <div className={styles.sectionHead}>
            <p className={styles.kicker}>Start with a question</p>
            <h2 id="subjects-title" className={styles.title}>Three fields. A thousand ways in.</h2>
            <p className={styles.intro}>Follow the subject that has your attention today. Each one is built for understanding, practice, and discovery.</p>
          </div>
          <div className={styles.subjectGrid}>
            {destinations.map(({ href, label, detail, tag, icon: Icon, tone }) => (
              <Link className={styles.subjectCard} href={href} key={href}>
                <span className={`${styles.subjectIcon} ${tone === 'orange' ? styles.orange : ''}`}><Icon aria-hidden="true" /></span>
                <span className={styles.subjectTag}>{tag}</span>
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
              <p className={styles.kicker}>More than a lesson</p>
              <h2 id="experiences-title" className={styles.title}>A place to put ideas into motion.</h2>
            </div>
            <p className={styles.intro}>Learning does not stop when the explanation ends. Move from practice to making, from making to challenge, and from challenge to community.</p>
          </div>
          <div className={styles.experienceGrid}>
            {experiences.map(({ href, label, detail, icon: Icon }, index) => (
              <Link className={styles.experienceCard} href={href} key={href}>
                <span className={styles.experienceIndex}>0{index + 1}</span>
                <span className={styles.experienceIcon}><Icon aria-hidden="true" /></span>
                <span className={styles.experienceName}>{label}</span>
                <span className={styles.experienceDetail}>{detail}</span>
                <ArrowUpRight className={styles.experienceArrow} size={19} aria-hidden="true" />
              </Link>
            ))}
          </div>
          <div className={styles.communityNote}>
            <span className={styles.communityIcon}><MessageCircle aria-hidden="true" /></span>
            <p><strong>Learning is better when it travels.</strong> Keep your progress moving between lessons, experiments, projects, and people.</p>
            <Link href="/connect">Find your community <ArrowUpRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
      </section>
    </>
  );
}
